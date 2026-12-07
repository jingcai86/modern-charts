import type { ChartCatalogEntry } from './catalog';
import { configureChartFeatures } from '../../src/core/features';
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

const chartModules = new Map<string, () => Promise<unknown>>([
  ['line', () => import('../../src/entries/line')],
  ['bar', () => import('../../src/entries/bar')],
  ['candlestick', () => import('../../src/entries/candlestick')],
  ['pie', () => import('../../src/entries/pie')],
  ['heatmap', () => Promise.all([import('../../src/entries/heatmap'), import('../../src/entries/webgl')])],
  ['radar', () => import('../../src/entries/radar')],
  ['sunburst', () => import('../../src/entries/sunburst')],
  ['sankey', () => import('../../src/entries/sankey')],
  ['chord', () => import('../../src/entries/chord')],
  ['scatter', () => Promise.all([import('../../src/entries/scatter'), import('../../src/entries/webgl')])],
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

/** Share a pending chart import between its preview and playground. */
export function loadChart(entry: ChartCatalogEntry): Promise<void> {
  void configureChartFeatures(STUDIO_BOOTSTRAP_OPTIONS);
  if (customElements.get(entry.tagName)) return Promise.resolve();
  const pending = loading.get(entry.id);
  if (pending) return pending;

  const importModule = chartModules.get(entry.id);
  if (!importModule) return Promise.reject(new Error(`Unknown chart: ${entry.id}`));

  const result = Promise.all([
    importModule(),
    configureChartFeatures(STUDIO_BOOTSTRAP_OPTIONS)
  ]).then(() => {
    if (!customElements.get(entry.tagName)) {
      throw new Error(`Chart module did not register ${entry.tagName}`);
    }
  }).finally(() => loading.delete(entry.id));
  loading.set(entry.id, result);
  return result;
}
