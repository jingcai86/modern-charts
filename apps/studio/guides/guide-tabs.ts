import type { MCBaseChart } from '../../../src/index';

export interface GuideTabSpec {
  id: string;
  group?: 'reference' | 'use-cases' | 'api';
  label: string;
  cards: HTMLElement[];
}

const GROUP_LABELS: Record<NonNullable<GuideTabSpec['group']>, string> = {
  reference: 'Reference',
  'use-cases': 'Use Cases',
  api: 'API'
};

interface GuideTabsOptions {
  name: 'Layers' | 'Labels' | 'Events' | 'Accessibility' | 'Internationalization' | 'Canvas WebGL' | 'Bootstrapping';
  id?: string;
  tabs: readonly GuideTabSpec[];
  legacyIds: Record<string, string>;
  initialTab?: string;
}

function readStoredTab(storageKey: string, tabs: readonly GuideTabSpec[], legacyIds: Record<string, string>): string {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      const id = Object.hasOwn(legacyIds, saved) ? legacyIds[saved] : saved;
      if (tabs.some((tab) => tab.id === id)) return id;
    }
  } catch {
    // Use the default tab when storage is unavailable.
  }
  return tabs[0]?.id ?? 'overview';
}

function resizeChartsIn(container: ParentNode): void {
  const trigger = () => {
    for (const chart of container.querySelectorAll<MCBaseChart<any>>(
      'mc-bar-chart, mc-candlestick-chart, mc-line-chart, mc-pie-chart, mc-scatter-chart, mc-heatmap-chart, mc-radar-chart, mc-gauge-chart, mc-sankey-chart, mc-chord-chart, mc-treemap-chart, mc-tree-chart, mc-circle-packing-chart, mc-sunburst-chart, mc-funnel-chart, mc-bump-chart, mc-boxplot-chart, mc-radial-bar-chart'
    )) {
      if (typeof chart.resize === 'function') chart.resize();
    }
  };
  trigger();
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(trigger);
}

function storeTab(storageKey: string, tabId: string): void {
  try {
    localStorage.setItem(storageKey, tabId);
  } catch {
    // Ignore storage failures in restricted contexts.
  }
}

export function appendGuideTabs(container: HTMLElement, { name, id, tabs, legacyIds, initialTab }: GuideTabsOptions): void {
  const guideId = id ?? name.toLowerCase();
  const storageKey = `modern-charts-studio-${guideId}-guide-tab`;
  const requestedTab = tabs.find(tab => tab.id === initialTab);
  const activeTabId = requestedTab?.id ?? readStoredTab(storageKey, tabs, legacyIds);
  if (requestedTab) storeTab(storageKey, requestedTab.id);

  const layout = document.createElement('div');
  layout.className = 'layers-guide-layout';

  const sidebar = document.createElement('aside');
  sidebar.className = 'layers-sidebar';
  sidebar.setAttribute('aria-label', `${name} topics`);

  const tablist = document.createElement('div');
  tablist.className = 'layers-vtablist';
  tablist.id = `guide-${guideId}-tablist`;
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-orientation', 'vertical');
  tablist.setAttribute('focusgroup', 'tablist block nomemory');
  tablist.setAttribute('aria-label', `${name} guide sections`);

  const tabpanels = document.createElement('div');
  tabpanels.className = 'overview-tabpanels';
  tabpanels.id = `guide-${guideId}-tabpanels`;

  let lastGroup: GuideTabSpec['group'];
  const entries = tabs.map((spec) => {
    if (spec.group && spec.group !== lastGroup) {
      const groupLabel = document.createElement('span');
      groupLabel.className = 'layers-vtab-group-label';
      groupLabel.dataset.guideTabGroup = spec.group;
      if (lastGroup) groupLabel.classList.add('layers-vtab-group-label--spaced');
      groupLabel.setAttribute('role', 'presentation');
      groupLabel.textContent = GROUP_LABELS[spec.group];
      tablist.append(groupLabel);
    }
    lastGroup = spec.group;

    const button = document.createElement('button');
    button.type = 'button';
    button.id = `${guideId}-tab-${spec.id}`;
    button.className = 'layers-vtab';
    button.setAttribute('role', 'tab');
    button.setAttribute(`data-${guideId}-tab`, spec.id);
    if (spec.group === 'api') button.dataset.guideTabGroup = spec.group;
    button.textContent = spec.label;
    tablist.append(button);

    const panel = document.createElement('div');
    panel.className = 'overview-tabpanel';
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', button.id);

    // Keep the panel itself unpadded so hidden="until-found" leaves no empty strip.
    const body = document.createElement('div');
    body.className = 'layers-tab-body';
    body.append(...spec.cards);
    panel.append(body);
    tabpanels.append(panel);

    const syncSelected = (selected: boolean) => {
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
      button.toggleAttribute('focusgroupstart', selected);
      if (selected) {
        panel.removeAttribute('hidden');
      } else {
        panel.setAttribute('hidden', 'until-found');
      }
    };
    syncSelected(spec.id === activeTabId);
    return { id: spec.id, button, panel, syncSelected };
  });

  const selectTab = (active: (typeof entries)[number]) => {
    storeTab(storageKey, active.id);
    for (const entry of entries) entry.syncSelected(entry === active);
    active.button.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    resizeChartsIn(active.panel);
  };

  entries.forEach((entry, index) => {
    entry.button.addEventListener('click', () => selectTab(entry));
    entry.button.addEventListener('keydown', (event) => {
      let targetIndex: number;
      switch (event.key) {
        case 'ArrowDown':
        case 'ArrowRight':
          targetIndex = (index + 1) % entries.length;
          break;
        case 'ArrowUp':
        case 'ArrowLeft':
          targetIndex = (index - 1 + entries.length) % entries.length;
          break;
        case 'Home':
          targetIndex = 0;
          break;
        case 'End':
          targetIndex = entries.length - 1;
          break;
        default:
          return;
      }
      event.preventDefault();
      const target = entries[targetIndex];
      target.button.focus();
      selectTab(target);
    });
    entry.panel.addEventListener('beforematch', () => selectTab(entry));
  });

  sidebar.append(tablist);
  layout.append(sidebar, tabpanels);
  container.append(layout);
}
