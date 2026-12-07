import { MCSankeyChart } from '../charts/mc-sankey-chart';
import {
  MCSankeyLinkItem,
  MCSankeyNodeItem
} from '../presentation/items/sankey.item';
import {
  CORE_COMPONENT_REGISTRY,
  configureChartFeatures,
  getChartFeatures,
  isChartFeatureEnabled,
  registerChartComponents
} from '../core/registry';
import { registerComponentDefinitions } from '../core/dom';
import { loadWebGLRendererChunk } from '../core/webgl-loader';
import type { ChartBootstrapOptions, ChartFeaturesConfig } from '../core/types';

export { configureChartFeatures, getChartFeatures, isChartFeatureEnabled };
export type * from '../core/types';
export * from '../models/sankey.model';
export * from '../presentation/items/sankey.item';
export * from '../presentation/layers/sankey.layers';
export * from '../charts/mc-sankey-chart';

export const SANKEY_COMPONENT_REGISTRY: Record<
  string,
  CustomElementConstructor
> = {
  ...CORE_COMPONENT_REGISTRY,
  'mc-sankey-node-item': MCSankeyNodeItem,
  'mc-sankey-link-item': MCSankeyLinkItem,
  'mc-sankey-chart': MCSankeyChart
};

/**
 * Registers `<mc-sankey-chart>`, `<mc-sankey-node-item>`, `<mc-sankey-link-item>`,
 * and shared core capability components idempotently.
 */
export function registerSankeyChart(
  options?: ChartBootstrapOptions | ChartFeaturesConfig
): Promise<void> {
  const ready = registerChartComponents(
    {
      'mc-sankey-node-item': MCSankeyNodeItem,
      'mc-sankey-link-item': MCSankeyLinkItem,
      'mc-sankey-chart': MCSankeyChart
    },
    options
  );
  const preloadWebGL =
    (options as ChartBootstrapOptions | undefined)?.features?.webgl ??
    (options as ChartFeaturesConfig | undefined)?.webgl;
  if (preloadWebGL) {
    const load = loadWebGLRendererChunk('sankey', () => import('../core/webgl-render-sankey'));
    if (load) return Promise.all([ready, load]).then(() => undefined);
  }
  return ready;
}

registerComponentDefinitions(SANKEY_COMPONENT_REGISTRY);
