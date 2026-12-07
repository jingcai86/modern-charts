import type { ChartBootstrapOptions } from '../../src/core/types';

export const STUDIO_BOOTSTRAP_OPTIONS = {
  features: {
    zoom: true,
    csvExport: true,
    imageExport: true,
    selection: true,
    chartState: true,
    tooltip: true,
    webgl: true
  }
} satisfies ChartBootstrapOptions;

export const STUDIO_PREVIEW_OPTIONS = {
  features: {
    zoom: false,
    csvExport: false,
    imageExport: false,
    selection: false,
    chartState: false,
    tooltip: false,
    webgl: false
  }
} satisfies ChartBootstrapOptions;

const chartModules = new Map<string, () => Promise<unknown>>([
  ['line', () => import('../../src/entries/line')],
  ['bar', () => import('../../src/entries/bar')],
  ['candlestick', () => import('../../src/entries/candlestick')],
  ['pie', () => import('../../src/entries/pie')],
  ['heatmap', () => import('../../src/entries/heatmap')],
  ['radar', () => import('../../src/entries/radar')],
  ['sunburst', () => import('../../src/entries/sunburst')],
  ['sankey', () => import('../../src/entries/sankey')],
  ['chord', () => import('../../src/entries/chord')],
  ['scatter', () => import('../../src/entries/scatter')],
  ['treemap', () => import('../../src/entries/treemap')],
  ['tree', () => import('../../src/entries/tree')],
  ['circle-packing', () => import('../../src/entries/circle-packing')],
  ['gauge', () => import('../../src/entries/gauge')],
  ['funnel', () => import('../../src/entries/funnel')],
  ['bump', () => import('../../src/entries/bump')],
  ['boxplot', () => import('../../src/entries/boxplot')],
  ['radial-bar', () => import('../../src/entries/radial-bar')]
]);
const loading = new Map<string, Promise<void>>();

/** Register the element without changing the active route's feature settings. */
export function loadChartById(id: string): Promise<void> {
  const tagName = `mc-${id}-chart`;
  if (customElements.get(tagName)) return Promise.resolve();
  const pending = loading.get(id);
  if (pending) return pending;

  const importModule = chartModules.get(id);
  if (!importModule) return Promise.reject(new Error(`Unknown chart: ${id}`));

  const result = importModule().then(() => {
    if (!customElements.get(tagName)) {
      throw new Error(`Chart module did not register ${tagName}`);
    }
  }).finally(() => loading.delete(id));
  loading.set(id, result);
  return result;
}

let studioD3: Promise<void> | undefined;

/** Shared D3 helpers are used by editable layers in the playground and guides. */
export function loadStudioD3(): Promise<void> {
  studioD3 ??= import('../../src/core/d3-curated')
    .then(({ registerCuratedChartD3 }) => {
      registerCuratedChartD3();
    })
    .catch(error => {
      studioD3 = undefined;
      throw error;
    });
  return studioD3;
}
