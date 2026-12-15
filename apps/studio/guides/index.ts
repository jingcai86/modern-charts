import type { MCBaseChart } from '../../../src/core/base-chart';
import type { ChartBootstrapOptions, ChartFeaturesConfig, ThemeModePreference } from '../../../src/core/types';
import { loadChartById, loadStudioD3 } from '../chart-loader';
import type { GuideId } from './types';

export { renderGuideHeader } from './shared';
export { GUIDES_CATALOG, type GuideId, type GuideMeta } from './types';

type GuideRenderer = (
  body: HTMLElement,
  themeMode: ThemeModePreference,
  initialTab?: string
) => MCBaseChart<any>[];

export interface LoadedGuide {
  render: GuideRenderer;
  bootstrap: ChartBootstrapOptions;
}

interface GuideDefinition {
  load: () => Promise<GuideRenderer>;
  charts: readonly string[];
  features?: ChartFeaturesConfig;
  usesD3?: boolean;
}

const defaultFeatures = {
  zoom: false,
  csvExport: false,
  imageExport: false,
  selection: false,
  chartState: true,
  tooltip: true,
  webgl: false
} satisfies Required<ChartFeaturesConfig>;

const guides: Record<GuideId, GuideDefinition> = {
  layers: {
    load: () => import('./custom-layers').then(module => module.renderCustomLayersGuide),
    charts: ['bar', 'line'],
    usesD3: true
  },
  themes: {
    load: () => import('./themes').then(module => module.renderThemesGuide),
    charts: ['bar', 'pie', 'line', 'heatmap']
  },
  d3: {
    load: () => import('./d3').then(module => module.renderD3Guide),
    charts: ['line', 'scatter'],
    usesD3: true
  },
  labels: {
    load: () => import('./labels').then(module => module.renderLabelsGuide),
    charts: ['bar', 'pie']
  },
  tooltips: {
    load: () => import('./tooltips').then(module => module.renderTooltipsGuide),
    charts: ['bar', 'line', 'pie']
  },
  events: {
    load: () => import('./events').then(module => module.renderEventsGuide),
    charts: ['bar', 'pie'],
    features: { zoom: true, selection: true, csvExport: true }
  },
  accessibility: {
    load: () => import('./accessibility').then(module => module.renderAccessibilityGuide),
    charts: ['bar']
  },
  'auto-size': {
    load: () => import('./auto-size').then(module => module.renderAutoSizeGuide),
    charts: ['bar', 'pie']
  },
  ssr: {
    load: () => import('./ssr').then(module => module.renderSsrGuide),
    charts: []
  },
  i18n: {
    load: () => import('./i18n').then(module => module.renderI18nGuide),
    charts: ['bar', 'pie', 'line']
  },
  'dynamic-updates': {
    load: () => import('./dynamic-updates').then(module => module.renderDynamicUpdatesGuide),
    charts: ['bar', 'line', 'pie', 'heatmap', 'radar', 'sunburst', 'sankey', 'scatter', 'treemap', 'gauge']
  },
  'json-rendering': {
    load: () => import('./json-rendering').then(module => module.renderJsonRenderingGuide),
    charts: []
  },
  'chart-state': {
    load: () => import('./chart-state').then(module => module.renderChartStateGuide),
    charts: ['bar', 'line', 'pie']
  },
  patterns: {
    load: () => import('./patterns').then(module => module.renderPatternsGuide),
    charts: ['bar', 'pie', 'line', 'gauge']
  },
  'view-zoom': {
    load: () => import('./view-zoom').then(module => module.renderViewZoomGuide),
    charts: ['radar', 'pie'],
    features: { zoom: true }
  },
  'csv-export': {
    load: () => import('./csv-export').then(module => module.renderCsvExportGuide),
    charts: ['bar', 'pie'],
    features: { csvExport: true }
  },
  'image-export': {
    load: () => import('./image-export').then(module => module.renderImageExportGuide),
    charts: ['bar', 'line', 'pie', 'scatter'],
    features: { imageExport: true, webgl: true }
  },
  selection: {
    load: () => import('./selection').then(module => module.renderSelectionGuide),
    charts: ['bar', 'heatmap'],
    features: { selection: true }
  },
  bootstrapping: {
    load: () => import('./bootstrapping').then(module => module.renderBootstrappingGuide),
    charts: ['bar'],
    features: { chartState: false, tooltip: false }
  },
  webgl: {
    load: () => import('./webgl').then(module => module.renderWebGLGuide),
    charts: ['scatter'],
    features: { webgl: true, zoom: true }
  }
};

export async function loadGuide(id: GuideId): Promise<LoadedGuide> {
  const guide = guides[id];
  const [render] = await Promise.all([
    guide.load(),
    Promise.all(guide.charts.map(chartId => loadChartById(chartId))),
    guide.usesD3 ? loadStudioD3() : undefined
  ]);
  return {
    render,
    bootstrap: { features: { ...defaultFeatures, ...guide.features } }
  };
}
