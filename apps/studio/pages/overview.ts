import type { MCBaseChart } from '../../../src/index';
import { CHART_CATALOG, type ChartCatalogEntry } from '../catalog';
import { loadChart } from '../chart-loader';
import {
  DEFAULT_OPEN_GUIDE_GROUP_COUNT,
  GUIDE_GROUPS,
  GUIDES_CATALOG,
  wireGuideGroupPersistence,
  type GuideId
} from '../guides/types';
import { escapeHtml } from '../utils/html';
import { getOrInitChartConfig } from '../state/config-store';
import { getGlobalThemeMode } from '../state/theme';
import { GUIDE_PREVIEW_SVGS } from './overview-guide-previews';

type HomeTabId = 'examples' | 'guides';

const HOME_TAB_STORAGE_KEY = 'modern-charts-studio-home-tab';
const overviewCleanups = new WeakMap<HTMLElement, () => void>();

export function disposeOverviewPage(root: HTMLElement): void {
  overviewCleanups.get(root)?.();
  overviewCleanups.delete(root);
}

function readStoredHomeTab(): HomeTabId {
  try {
    return localStorage.getItem(HOME_TAB_STORAGE_KEY) === 'guides'
      ? 'guides'
      : 'examples';
  } catch {
    return 'examples';
  }
}

export function writeStoredHomeTab(tab: HomeTabId): void {
  try {
    localStorage.setItem(HOME_TAB_STORAGE_KEY, tab);
  } catch {
    // Ignore storage failures in restricted contexts
  }
}

interface GuideCard {
  id: GuideId | 'ai-context';
  href: string;
  external?: boolean;
  icon: string;
  title: string;
  summary: string;
}

function createGuideGroup(id: string, title: string, cards: GuideCard[], defaultOpen = false): HTMLDetailsElement {
  const group = document.createElement('details');
  group.className = 'overview-guide-group';
  const summary = document.createElement('summary');
  summary.className = 'overview-guide-group-summary';
  const heading = document.createElement('h2');
  heading.id = `overview-guide-group-${id}`;
  heading.className = 'overview-guide-group-title';
  heading.textContent = title;
  group.setAttribute('aria-labelledby', heading.id);
  summary.appendChild(heading);
  wireGuideGroupPersistence(group, summary, id, defaultOpen);

  const guidesGrid = document.createElement('div');
  guidesGrid.className = 'overview-guides-grid';

  cards.forEach((item) => {
    const link = document.createElement('a');
    link.className = 'overview-guide-card';
    link.href = item.href;
    if (item.external) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    link.innerHTML = `
      <div class="overview-guide-card-header">
        <h3 class="overview-guide-card-title">${item.icon} ${escapeHtml(item.title)}</h3>
        <span class="overview-guide-arrow" aria-hidden="true">${item.external ? '↗' : '→'}</span>
      </div>
      <div class="overview-guide-preview">
        ${GUIDE_PREVIEW_SVGS[item.id]}
      </div>
      <p class="overview-guide-summary">${escapeHtml(item.summary)}</p>
    `;
    guidesGrid.appendChild(link);
  });

  group.append(summary, guidesGrid);
  return group;
}

function createGuideGroups(): DocumentFragment {
  const groups = document.createDocumentFragment();
  for (const [index, { id, title, guides }] of GUIDE_GROUPS.entries()) {
    const cards = guides.map((guide) => ({ ...guide, href: `#/guide/${guide.id}` }));
    groups.appendChild(createGuideGroup(id, title, cards, index < DEFAULT_OPEN_GUIDE_GROUP_COUNT));
  }
  groups.appendChild(createGuideGroup('resources', 'Resources', [{
    id: 'ai-context',
    href: './llms.txt',
    external: true,
    icon: '🤖',
    title: 'AI Context (llms.txt)',
    summary:
      'Machine-readable llms.txt index, full reference, per-chart specs, and JSON schema for coding agents.'
  }]));
  return groups;
}

/**
 * Renders the Home Overview page (`#/`) with a clean two-tab interface:
 * - Tab 1: Chart Examples (live previews mount as their cards approach the viewport)
 * - Tab 2: Guides & Resources (all documentation guides + AI Context)
 * The returned array is populated as previews mount so the theme switcher can update them in-place.
 */
export function renderOverviewPage(root: HTMLElement, tabsHost: HTMLElement): MCBaseChart<any>[] {
  const mountedCharts: MCBaseChart<any>[] = [];
  disposeOverviewPage(root);
  root.replaceChildren();

  const initialTab = readStoredHomeTab();
  const guideCount = GUIDES_CATALOG.length + 1;

  // Tablist bar
  const tablist = document.createElement('div');
  tablist.className = 'overview-tablist';
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('focusgroup', 'tablist nomemory');
  tablist.setAttribute('aria-label', 'Studio sections');

  const createTabButton = (
    id: HomeTabId,
    label: string,
    count: number,
    selected: boolean
  ): HTMLButtonElement => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = `overview-tab-${id}`;
    btn.className = 'overview-tab';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-controls', `overview-panel-${id}`);
    btn.setAttribute('aria-selected', String(selected));
    btn.tabIndex = selected ? 0 : -1;
    if (selected) {
      btn.setAttribute('focusgroupstart', '');
    }
    btn.dataset.tabId = id;
    btn.innerHTML = `
      <span class="overview-tab-label">${escapeHtml(label)}</span>
      <span class="overview-tab-count">${count}</span>
    `;
    return btn;
  };

  const examplesTab = createTabButton(
    'examples',
    'Chart Types',
    CHART_CATALOG.length,
    initialTab === 'examples'
  );
  const guidesTab = createTabButton(
    'guides',
    'Guides & Resources',
    guideCount,
    initialTab === 'guides'
  );
  tablist.append(examplesTab, guidesTab);

  // Shared grid cell container so hidden="until-found" panels never add empty gap space
  const panelsContainer = document.createElement('div');
  panelsContainer.className = 'overview-tabpanels';

  let cardActivation: Animation | undefined;
  const cancelCardActivation = () => {
    cardActivation?.cancel();
    cardActivation = undefined;
  };
  panelsContainer.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
    const card = event.target.closest<HTMLAnchorElement>('a:is(.overview-card, .overview-guide-card)');
    if (!card) return;

    cancelCardActivation();
    if (typeof card.animate !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const animation = card.animate([
      { scale: '1' },
      { scale: '0.97', offset: 0.4 },
      { scale: '1' }
    ], { duration: 150, easing: 'ease-out' });
    cardActivation = animation;

    const hash = card.getAttribute('href') ?? '';
    // Only same-tab Studio routes wait for the press. External links open normally.
    const opensStudioPage = !card.target && hash.startsWith('#/');
    if (opensStudioPage) event.preventDefault();
    void animation.finished.then(() => {
      if (cardActivation !== animation) return;
      cardActivation = undefined;
      if (opensStudioPage) window.location.hash = hash;
    }, () => {});
  });

  // Panel 1: Chart Examples
  const examplesPanel = document.createElement('div');
  examplesPanel.className = 'overview-tabpanel';
  examplesPanel.id = 'overview-panel-examples';
  examplesPanel.setAttribute('role', 'tabpanel');
  examplesPanel.setAttribute('aria-labelledby', examplesTab.id);
  if (initialTab !== 'examples') {
    (examplesPanel as any).hidden = 'until-found';
  }

  const examplesGrid = document.createElement('section');
  examplesGrid.className = 'overview-grid';

  const previews = new Map<Element, { entry: ChartCatalogEntry; stage: HTMLElement }>();
  const nearbyCards = new Set<Element>();
  const loadingCards = new Set<Element>();
  const readyCards = new Set<Element>();
  let isDrainingQueue = false;
  let disposed = false;

  function canMount(card: Element): boolean {
    return !disposed && !examplesPanel.hidden && nearbyCards.has(card) && card.isConnected;
  }

  function mountChart(entry: ChartCatalogEntry, stage: HTMLElement): void {
    const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
    // Prevent internal layer notifications during connection from drawing extra frames.
    chart.setAttribute('data-defer-initial-render', '');
    const cfg = getOrInitChartConfig(entry);
    chart.setConfig({
      ...cfg,
      themeMode: getGlobalThemeMode(),
      isInteractive: false,
      isFocusable: false,
      animate: false,
      xTitle: undefined,
      yTitle: undefined,
      view: cfg.view ? { ...cfg.view, showControls: false } : undefined
    });
    stage.appendChild(chart);
    mountedCharts.push(chart);
    chart.removeAttribute('data-defer-initial-render');
    chart.render();
  }

  async function yieldToMain(): Promise<void> {
    const g = globalThis as any;
    if (g.scheduler && typeof g.scheduler.yield === 'function') {
      await g.scheduler.yield();
      return;
    }
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }

  async function drainRenderQueue(): Promise<void> {
    if (isDrainingQueue || examplesPanel.hidden || disposed || readyCards.size === 0) return;
    isDrainingQueue = true;
    await new Promise<void>((resolve) => {
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => resolve());
      } else {
        setTimeout(resolve, 0);
      }
    });
    try {
      while (readyCards.size > 0) {
        await yieldToMain();
        if (examplesPanel.hidden || disposed) break;
        const card = readyCards.values().next().value;
        if (!card) break;
        readyCards.delete(card);
        const preview = previews.get(card);
        if (!preview || !canMount(card)) continue;
        finishPreview(card);
        mountChart(preview.entry, preview.stage);
      }
    } finally {
      isDrainingQueue = false;
    }
  }

  function finishPreview(card: Element): void {
    cardObserver?.unobserve(card);
    previews.delete(card);
    nearbyCards.delete(card);
  }

  function queuePreview(card: Element): void {
    if (!canMount(card) || !previews.has(card)) return;
    readyCards.add(card);
    void drainRenderQueue();
  }

  function loadPreview(card: Element): void {
    const preview = previews.get(card);
    if (!preview || !canMount(card) || loadingCards.has(card)) return;
    if (customElements.get(preview.entry.tagName)) {
      queuePreview(card);
      return;
    }

    loadingCards.add(card);
    void loadChart(preview.entry).then(
      () => {
        loadingCards.delete(card);
        queuePreview(card);
      },
      () => {
        loadingCards.delete(card);
        if (disposed || !card.isConnected) return;
        finishPreview(card);
        const message = document.createElement('p');
        message.className = 'overview-preview-message';
        message.textContent = 'Preview unavailable';
        preview.stage.appendChild(message);
      }
    );
  }

  const cardObserver =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(
          (entries) => {
            if (disposed || examplesPanel.hidden) return;
            for (const entry of entries) {
              if (entry.isIntersecting && previews.has(entry.target)) {
                nearbyCards.add(entry.target);
                loadPreview(entry.target);
              } else {
                nearbyCards.delete(entry.target);
                readyCards.delete(entry.target);
              }
            }
          },
          { rootMargin: '160px 0px' }
        )
      : null;
  overviewCleanups.set(root, () => {
    disposed = true;
    cancelCardActivation();
    tablist.remove();
    tabsHost.hidden = true;
    readyCards.clear();
    nearbyCards.clear();
    loadingCards.clear();
    previews.clear();
    cardObserver?.disconnect();
  });

  function observePreviews(): void {
    for (const card of previews.keys()) {
      if (cardObserver) {
        cardObserver.observe(card);
      } else {
        nearbyCards.add(card);
        loadPreview(card);
      }
    }
  }

  CHART_CATALOG.forEach((entry) => {
    const card = document.createElement('a');
    card.className = 'overview-card';
    card.href = `#/chart/${entry.id}`;
    card.setAttribute('aria-labelledby', `preview-title-${entry.id}`);

    card.innerHTML = `
      <div class="overview-card-header">
        <h2 class="overview-card-title" id="preview-title-${entry.id}">${escapeHtml(entry.title)}</h2>
      </div>
      <div class="overview-preview-stage" id="preview-stage-${entry.id}" aria-hidden="true"></div>
    `;

    examplesGrid.appendChild(card);

    const stage = card.querySelector(
      `#preview-stage-${entry.id}`
    ) as HTMLElement;
    previews.set(card, { entry, stage });
  });

  examplesPanel.appendChild(examplesGrid);

  // Panel 2: Guides & Resources
  const guidesPanel = document.createElement('div');
  guidesPanel.className = 'overview-tabpanel';
  guidesPanel.id = 'overview-panel-guides';
  guidesPanel.setAttribute('role', 'tabpanel');
  guidesPanel.setAttribute('aria-labelledby', guidesTab.id);
  if (initialTab !== 'guides') {
    (guidesPanel as any).hidden = 'until-found';
  }
  guidesPanel.appendChild(createGuideGroups());

  panelsContainer.append(examplesPanel, guidesPanel);
  root.appendChild(panelsContainer);
  tabsHost.append(tablist);
  tabsHost.hidden = false;
  if (initialTab === 'examples') observePreviews();

  const tabs: Array<{ id: HomeTabId; btn: HTMLButtonElement; panel: HTMLElement }> = [
    { id: 'examples', btn: examplesTab, panel: examplesPanel },
    { id: 'guides', btn: guidesTab, panel: guidesPanel }
  ];

  const selectTab = (nextId: HomeTabId): void => {
    writeStoredHomeTab(nextId);
    cancelCardActivation();
    for (const item of tabs) {
      const isSelected = item.id === nextId;
      item.btn.setAttribute('aria-selected', String(isSelected));
      item.btn.tabIndex = isSelected ? 0 : -1;
      item.btn.toggleAttribute('focusgroupstart', isSelected);
      if (isSelected) {
        if (item.panel.hasAttribute('hidden')) {
          const leftToRight = getComputedStyle(tablist).direction === 'ltr';
          const entersFromRight = (item.id === 'guides') === leftToRight;
          item.panel.dataset.overviewSlideFrom = entersFromRight ? 'right' : 'left';
        }
        item.panel.hidden = false;
      } else {
        item.panel.setAttribute('hidden', 'until-found');
        delete item.panel.dataset.overviewSlideFrom;
      }
    }
    const activeBtn = tabs.find((t) => t.id === nextId)?.btn;
    activeBtn?.scrollIntoView({ block: 'nearest', inline: 'nearest' });

    // Re-render overview charts once Examples becomes visible so responsive widths are exact
    if (nextId === 'examples') {
      requestAnimationFrame(() => {
        if (disposed || examplesPanel.hidden) return;
        mountedCharts.forEach((chart) => {
          if (typeof chart.render === 'function') chart.render();
        });
      });
      observePreviews();
    } else {
      cardObserver?.disconnect();
      nearbyCards.clear();
      readyCards.clear();
    }
  };

  // Click activation + keyboard roving fallback (ArrowLeft/Right/Home/End) for browsers without focusgroup
  tabs.forEach((item, idx) => {
    item.btn.addEventListener('click', () => {
      selectTab(item.id);
    });

    item.btn.addEventListener('keydown', (e) => {
      let targetIdx: number | null = null;
      if (e.key === 'ArrowRight') {
        targetIdx = (idx + 1) % tabs.length;
      } else if (e.key === 'ArrowLeft') {
        targetIdx = (idx - 1 + tabs.length) % tabs.length;
      } else if (e.key === 'Home') {
        targetIdx = 0;
      } else if (e.key === 'End') {
        targetIdx = tabs.length - 1;
      }
      if (targetIdx !== null) {
        e.preventDefault();
        tabs[targetIdx].btn.focus();
      }
    });

    // Sync tab state automatically if browser Find-in-Page matches content in a hidden="until-found" panel
    item.panel.addEventListener('beforematch', () => {
      selectTab(item.id);
    });
  });

  return mountedCharts;
}
