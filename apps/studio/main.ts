import {
  VERSION,
  type ThemeModePreference
} from '../../src/core/types';
import type { MCBaseChart } from '../../src/core/base-chart';
import { configureChartFeatures } from '../../src/core/features';
import { CHART_CATALOG, type ChartCatalogEntry } from './catalog';
import { loadChartById, loadStudioD3, STUDIO_PREVIEW_OPTIONS } from './chart-loader';
import { createGuideNavigationGroups } from './guides/navigation';
import {
  GUIDES_CATALOG,
  readStoredGuideGroups,
  wireGuideGroupPersistence,
  type GuideId
} from './guides/types';
import { disposeOverviewPage, renderOverviewPage, writeStoredHomeTab } from './pages/overview';
import {
  getStoredChartFeatures,
  syncAllStoredConfigsPalette,
  syncAllStoredConfigsTheme
} from './state/config-store';
import { createStudioInterfaceLocalizer } from './state/interface-language';
import {
  initializeStudioLanguage,
  setStudioLanguage,
  subscribeStudioLanguageChanges
} from './state/language';
import {
  getGlobalPalette,
  getGlobalThemeMode,
  setGlobalPalette,
  setGlobalThemeMode,
  subscribePaletteChanges,
  subscribeThemeChanges,
  type StudioPaletteName
} from './state/theme';

// Keep Studio header pill and page title synchronized with the active package VERSION
const versionPill = document.querySelector('.version-pill');
if (versionPill) {
  versionPill.textContent = `v${VERSION}`;
}
document.title = `modern-charts v${VERSION} — Composable Web Component Charts`;

let activeOverviewCharts: MCBaseChart<any>[] = [];
let activeDetailEntry: ChartCatalogEntry | null = null;
interface ActiveGuide {
  mount?: (themeMode: ThemeModePreference, initialTab?: string) => void;
}
let activeGuide: ActiveGuide | null = null;
let chartDetailPage: typeof import('./pages/chart-detail') | undefined;
let destinationFade: Animation | undefined;

// Primary Navigation Popover Dropdown
const siteNav = document.querySelector('.site-nav') as HTMLElement | null;
const navTrigger = document.getElementById(
  'nav-pages-trigger'
) as HTMLButtonElement | null;
const navCurrentLabel = document.getElementById(
  'nav-pages-current-label'
) as HTMLSpanElement | null;
const navMenu = document.getElementById('studio-pages-menu') as HTMLElement | null;
const homeTabs = document.getElementById('studio-home-tabs');

function openGuideMenuGroup(link: Element | null): void {
  const group = link?.closest<HTMLDetailsElement>('details.nav-dropdown-group');
  if (group) group.open = true;
}

function positionPopoverFallback(trigger: HTMLElement, panel: HTMLElement): void {
  if (typeof CSS !== 'undefined' && CSS.supports('position-area', 'block-end')) {
    return;
  }
  const triggerRect = trigger.getBoundingClientRect();
  const gap = 8;
  const availableSpace = Math.max(triggerRect.top, window.innerHeight - triggerRect.bottom);
  panel.style.maxBlockSize = `${Math.max(0, availableSpace - gap * 2)}px`;
  const panelRect = panel.getBoundingClientRect();
  let top = triggerRect.bottom + gap;
  if (top + panelRect.height > window.innerHeight - gap) {
    top = Math.max(gap, triggerRect.top - panelRect.height - gap);
  }
  const maxLeft = Math.max(gap, window.innerWidth - panelRect.width - gap);
  const left = Math.max(
    gap,
    Math.min(triggerRect.right - panelRect.width, maxLeft)
  );
  panel.style.top = `${Math.round(top)}px`;
  panel.style.left = `${Math.round(left)}px`;
}

if (navTrigger && navMenu) {
  const resourcesItem = navMenu.querySelector('#studio-pages-resources');
  navMenu.insertBefore(createGuideNavigationGroups(), resourcesItem);
  const resourcesDetails = resourcesItem?.querySelector<HTMLDetailsElement>(
    'details.nav-dropdown-group'
  );
  const resourcesSummary = resourcesDetails?.querySelector<HTMLElement>('summary');
  if (resourcesDetails && resourcesSummary) {
    wireGuideGroupPersistence(resourcesDetails, resourcesSummary, 'resources', false);
  }
  navMenu.addEventListener('toggle', (event) => {
    const isOpen = (event as ToggleEvent).newState === 'open';
    navTrigger.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) {
      const stored = readStoredGuideGroups();
      navMenu
        .querySelectorAll<HTMLDetailsElement>('details.nav-dropdown-group[data-guide-group-id]')
        .forEach((group) => {
          const id = group.dataset.guideGroupId!;
          if (typeof stored[id] === 'boolean') {
            group.open = stored[id];
          }
        });
      openGuideMenuGroup(navMenu.querySelector('[aria-current="page"]'));
      positionPopoverFallback(navTrigger, navMenu);
    }
  });

  navMenu.addEventListener('click', (event) => {
    const link = (event.target as HTMLElement | null)?.closest('a');
    if (link) {
      if (link.dataset.navRoute === 'overview') {
        writeStoredHomeTab('examples');
        if (window.location.hash === '#/' || window.location.hash === '') {
          handleRoute();
        }
      }
      if (typeof navMenu.hidePopover === 'function') {
        navMenu.hidePopover();
      }
    }
  });
}

// Display & language settings popover
const settingsTrigger = document.getElementById(
  'studio-settings-trigger'
) as HTMLButtonElement | null;
const settingsMenu = document.getElementById('studio-settings-menu') as HTMLElement | null;
if (settingsTrigger && settingsMenu) {
  settingsMenu.addEventListener('toggle', (event) => {
    const isOpen = (event as ToggleEvent).newState === 'open';
    settingsTrigger.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) {
      positionPopoverFallback(settingsTrigger, settingsMenu);
    }
  });
}

const brandHomeLink = document.getElementById('brand-home-link');
brandHomeLink?.addEventListener('click', () => {
  writeStoredHomeTab('examples');
  if (window.location.hash === '#/' || window.location.hash === '') {
    handleRoute();
  }
});

function syncTopNavActiveState(activeKey: string, showDropdown: boolean): void {
  if (siteNav) {
    siteNav.hidden = !showDropdown;
  }
  if (!showDropdown && navMenu && typeof navMenu.hidePopover === 'function') {
    try {
      navMenu.hidePopover();
    } catch {
      // ignore if already closed
    }
  }

  let activeLabel = '⊞ All Charts';
  document
    .querySelectorAll<HTMLAnchorElement>('#studio-pages-menu [data-nav-route]')
    .forEach((link) => {
      const isCurrent = link.dataset.navRoute === activeKey;
      if (isCurrent) {
        link.setAttribute('aria-current', 'page');
        openGuideMenuGroup(link);
        activeLabel = link.dataset.navLabel || link.textContent?.trim() || activeLabel;
      } else {
        link.removeAttribute('aria-current');
      }
    });
  if (navCurrentLabel) {
    navCurrentLabel.textContent = activeLabel;
  }
}

function fadeInDestination(root: HTMLElement): void {
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    destinationFade = root.animate?.(
      [{ opacity: 0 }, { opacity: 1 }],
      { duration: 240, easing: 'ease-out' }
    );
  }
}

async function loadGuidePage(
  root: HTMLElement,
  id: GuideId,
  hash: string,
  fromOverview: boolean,
  initialTab?: string
): Promise<void> {
  const guide: ActiveGuide = {};
  activeGuide = guide;
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.textContent = 'Loading guide…';
  root.replaceChildren(status);
  const isCurrent = () => activeGuide === guide && window.location.hash === hash;

  try {
    const { loadGuide, renderGuideHeader } = await import('./guides/index');
    const page = await loadGuide(id);
    if (!isCurrent()) return;
    await configureChartFeatures(page.bootstrap);
    if (!isCurrent()) return;
    guide.mount = (themeMode, tab) => {
      const body = document.createElement('div');
      body.className = 'guide-body-stack';
      root.replaceChildren(renderGuideHeader(id), body);
      page.render(body, themeMode, tab);
    };
    guide.mount(getGlobalThemeMode(), initialTab);
    if (fromOverview) fadeInDestination(root);
  } catch {
    if (isCurrent()) {
      status.textContent = 'Could not load this guide. Reload the page to try again.';
      root.replaceChildren(status);
    }
  }
}

async function showChartDetailPage(
  root: HTMLElement,
  entry: ChartCatalogEntry,
  hash: string,
  fromOverview: boolean
): Promise<void> {
  activeDetailEntry = null;
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.textContent = 'Loading chart…';
  root.replaceChildren(status);

  // The same chart may be opened again before an earlier request finishes.
  const isCurrent = () => status.parentElement === root && window.location.hash === hash;
  try {
    const [page] = await Promise.all([
      chartDetailPage ?? import('./pages/chart-detail'),
      loadChartById(entry.id),
      loadStudioD3(),
      configureChartFeatures({ features: getStoredChartFeatures(entry.id) })
    ]);
    chartDetailPage = page;
  } catch {
    if (isCurrent()) status.textContent = 'Could not load this chart. Reload the page to try again.';
    return;
  }
  if (!isCurrent()) return;
  chartDetailPage.renderChartDetailPage(root, entry);
  activeDetailEntry = entry;
  if (fromOverview) fadeInDestination(root);
}

function handleRoute(event?: HashChangeEvent): void {
  const root = document.getElementById('app-root');
  if (!root || !homeTabs) return;

  destinationFade?.cancel();
  destinationFade = undefined;
  const fromOverview = !homeTabs.hidden;
  const hash = window.location.hash || '#/';

  const guideMatch = hash.match(/^#\/guides?(?:\/([a-z0-9-]+))?$/i);
  if (guideMatch) {
    disposeOverviewPage(root);
    const rawRequested = (guideMatch[1] ?? 'layers').toLowerCase();
    const labelsTab = rawRequested === 'custom-labels' ? 'customization'
      : rawRequested === 'truncation' ? 'overflow' : undefined;
    const requested = rawRequested === 'custom-layers' ? 'layers'
      : labelsTab ? 'labels' : rawRequested;
    if (rawRequested === 'custom-layers') {
      window.history.replaceState(null, '', '#/guide/layers');
    }
    const found = GUIDES_CATALOG.find((g) => g.id === requested);
    const resolvedId: GuideId = found ? found.id : 'layers';
    const currentHash = window.location.hash || hash;
    activeDetailEntry = null;
    activeOverviewCharts = [];
    void loadGuidePage(root, resolvedId, currentHash, fromOverview, labelsTab);
    syncTopNavActiveState(`guide:${resolvedId}`, true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  const chartMatch = hash.match(/^#\/chart\/([a-z0-9-]+)$/i);
  if (chartMatch) {
    const chartId = chartMatch[1].toLowerCase();
    const entry = CHART_CATALOG.find((c) => c.id === chartId);
    if (entry) {
      disposeOverviewPage(root);
      activeGuide = null;
      activeOverviewCharts = [];
      void showChartDetailPage(root, entry, hash, fromOverview);
      syncTopNavActiveState('overview', true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
  }

  activeDetailEntry = null;
  activeGuide = null;
  activeOverviewCharts = renderOverviewPage(root, homeTabs);
  void configureChartFeatures(STUDIO_PREVIEW_OPTIONS);
  syncTopNavActiveState('overview', false);
  if (event && !fromOverview) fadeInDestination(root);
}

window.addEventListener('hashchange', handleRoute);

// Theme controls the light/dark surfaces independently of the design-system palette.
const globalAppearanceSelect = document.getElementById(
  'global-appearance-select'
) as HTMLSelectElement | null;

if (globalAppearanceSelect) {
  globalAppearanceSelect.value = getGlobalThemeMode();
}

function syncActiveViewTheme(pref: ThemeModePreference): void {
  if (globalAppearanceSelect && globalAppearanceSelect.value !== pref) {
    globalAppearanceSelect.value = pref;
  }

  syncAllStoredConfigsTheme(pref);

  const root = document.getElementById('app-root')!;
  if (activeGuide) {
    activeGuide.mount?.(pref);
  } else if (activeDetailEntry) {
    chartDetailPage?.renderChartDetailPage(root, activeDetailEntry);
  } else {
    activeOverviewCharts.forEach((chart) => {
      chart.setConfig({
        ...chart.config,
        themeMode: pref,
        isInteractive: false,
        animate: false,
        xTitle: undefined,
        yTitle: undefined,
        view: chart.config.view
          ? { ...chart.config.view, showControls: false }
          : undefined
      });
    });
  }
}

globalAppearanceSelect?.addEventListener('change', (e) => {
  const target = (e.target as HTMLSelectElement).value as ThemeModePreference;
  const nextPref = setGlobalThemeMode(target);
  syncActiveViewTheme(nextPref);
});

subscribeThemeChanges((nextPref) => {
  syncActiveViewTheme(nextPref);
});

const globalPaletteSelect = document.getElementById('global-palette-select') as HTMLSelectElement | null;
if (globalPaletteSelect) globalPaletteSelect.value = getGlobalPalette();

function syncActiveViewPalette(palette: StudioPaletteName): void {
  if (globalPaletteSelect) globalPaletteSelect.value = palette;
  syncAllStoredConfigsPalette(palette);
  const root = document.getElementById('app-root');
  if (!root) return;
  if (activeGuide) {
    activeGuide.mount?.(getGlobalThemeMode());
  } else if (activeDetailEntry) {
    chartDetailPage?.renderChartDetailPage(root, activeDetailEntry);
  } else {
    activeOverviewCharts.forEach((chart) => chart.setConfig({ ...chart.config, palette }));
  }
}

globalPaletteSelect?.addEventListener('change', () => {
  syncActiveViewPalette(setGlobalPalette(globalPaletteSelect.value));
});
subscribePaletteChanges(syncActiveViewPalette);

const globalLanguageSelect = document.querySelector<HTMLSelectElement>('#global-language-select');
const localizeStudioInterface = createStudioInterfaceLocalizer(document, VERSION);
const syncStudioLanguage = (language: ReturnType<typeof initializeStudioLanguage>) => {
  if (globalLanguageSelect) globalLanguageSelect.value = language;
  if (activeDetailEntry?.id === 'funnel') {
    chartDetailPage?.localizeFunnelConversionPercentages(document, language);
  }
  void localizeStudioInterface(language);
};
syncStudioLanguage(initializeStudioLanguage());
globalLanguageSelect?.addEventListener('change', () => {
  syncStudioLanguage(setStudioLanguage(globalLanguageSelect.value));
});
subscribeStudioLanguageChanges(syncStudioLanguage);

const searchTrigger = document.getElementById('studio-search-trigger') as HTMLButtonElement | null;
const searchTriggerKbd = searchTrigger?.querySelector<HTMLElement>('.studio-search-kbd');
if (searchTriggerKbd) {
  const platform =
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ??
    navigator.platform ??
    navigator.userAgent ??
    '';
  searchTriggerKbd.textContent = /mac|iphone|ipad|ipod/i.test(platform) ? '⌘K' : 'Ctrl K';
}

let studioSearchReady: Promise<void> | undefined;
const ensureStudioSearch = (): Promise<void> => {
  if (!studioSearchReady) {
    searchTrigger?.removeEventListener('click', handleInitialSearchClick);
    window.removeEventListener('keydown', handleInitialSearchKeydown);
    studioSearchReady = import('./search/studio-search')
      .then(({ initStudioSearch }) => {
        initStudioSearch({ trigger: searchTrigger }).open();
      })
      .catch(() => {
        studioSearchReady = undefined;
        searchTrigger?.addEventListener('click', handleInitialSearchClick);
        window.addEventListener('keydown', handleInitialSearchKeydown);
      });
  }
  return studioSearchReady;
};

function handleInitialSearchClick(): void {
  void ensureStudioSearch();
}

function handleInitialSearchKeydown(event: KeyboardEvent): void {
  const isShortcut =
    ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'k') ||
    (event.key === '/' &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey &&
      !(event.target instanceof HTMLElement &&
        (event.target.isContentEditable ||
          Boolean(event.target.closest('input, textarea, select, [contenteditable="true"]')))));
  if (!isShortcut) return;
  event.preventDefault();
  void ensureStudioSearch();
}

searchTrigger?.addEventListener('click', handleInitialSearchClick);
window.addEventListener('keydown', handleInitialSearchKeydown);

handleRoute();
