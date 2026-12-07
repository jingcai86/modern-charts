import {
  registerModernCharts,
  type ChartRendererMode,
  type ThemeModePreference
} from '../../src/index';
import '../../src/entries/webgl';
import { renderA11yI18nPage } from './pages/a11y-i18n';
import { renderAttributeLabPage } from './pages/attribute-lab';
import { renderEdgeCasesPage } from './pages/edge-cases';
import { renderLayersFeaturesPage } from './pages/layers-features';
import { renderLayoutAutosizePage } from './pages/layout-autosize';
import { renderOverviewMatrixPage } from './pages/overview-matrix';
import { renderSelfTestRunnerPage } from './pages/self-test-runner';
import type { TestbedGlobalState, TestbedPageCleanup } from './types';

// Enable every chart and every optional feature chunk in the QA Testbed.
void registerModernCharts({
  features: {
    tooltip: true,
    chartState: true,
    zoom: true,
    csvExport: true,
    imageExport: true,
    selection: true,
    webgl: true
  }
});

const state: TestbedGlobalState = {
  themeMode: 'dark',
  palette: 'shadcn',
  renderer: 'auto',
  locale: 'en-US',
  direction: 'ltr'
};

let activeCleanup: TestbedPageCleanup | null = null;

function syncDocumentTheme(mode: ThemeModePreference): void {
  const resolved =
    mode === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : mode;
  document.documentElement.dataset.theme = resolved;
}

function syncActiveNav(routeKey: string): void {
  document.querySelectorAll<HTMLAnchorElement>('.tb-nav-link').forEach((link) => {
    const isCurrent = link.dataset.route === routeKey;
    link.classList.toggle('is-active', isCurrent);
    if (isCurrent) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

function renderRoute(): void {
  const root = document.getElementById('testbed-root');
  if (!root) return;

  activeCleanup?.();
  activeCleanup = null;

  const hash = window.location.hash || '#/';
  const attrMatch = hash.match(/^#\/attributes(?:\/([a-z0-9-]+))?$/i);
  if (attrMatch) {
    syncActiveNav('attributes');
    activeCleanup = renderAttributeLabPage(root, state, attrMatch[1]?.toLowerCase());
    return;
  }
  if (hash === '#/layout') {
    syncActiveNav('layout');
    activeCleanup = renderLayoutAutosizePage(root, state);
    return;
  }
  if (hash === '#/edge-cases') {
    syncActiveNav('edge-cases');
    activeCleanup = renderEdgeCasesPage(root, state);
    return;
  }
  if (hash === '#/features') {
    syncActiveNav('features');
    activeCleanup = renderLayersFeaturesPage(root, state);
    return;
  }
  if (hash === '#/a11y-i18n') {
    syncActiveNav('a11y-i18n');
    activeCleanup = renderA11yI18nPage(root, state);
    return;
  }
  if (hash === '#/runner') {
    syncActiveNav('runner');
    activeCleanup = renderSelfTestRunnerPage(root, state);
    return;
  }

  syncActiveNav('matrix');
  activeCleanup = renderOverviewMatrixPage(root, state);
}

const themeSelect = document.getElementById('tb-global-theme') as HTMLSelectElement | null;
const paletteSelect = document.getElementById('tb-global-palette') as HTMLSelectElement | null;
const rendererSelect = document.getElementById('tb-global-renderer') as HTMLSelectElement | null;
const localeSelect = document.getElementById('tb-global-locale') as HTMLSelectElement | null;

themeSelect?.addEventListener('change', () => {
  state.themeMode = themeSelect.value as ThemeModePreference;
  syncDocumentTheme(state.themeMode);
  renderRoute();
});

paletteSelect?.addEventListener('change', () => {
  state.palette = paletteSelect.value;
  renderRoute();
});

rendererSelect?.addEventListener('change', () => {
  state.renderer = rendererSelect.value as ChartRendererMode;
  renderRoute();
});

localeSelect?.addEventListener('change', () => {
  state.locale = localeSelect.value;
  state.direction = state.locale.startsWith('ar') ? 'rtl' : 'ltr';
  renderRoute();
});

window.addEventListener('hashchange', renderRoute);
syncDocumentTheme(state.themeMode);
renderRoute();
