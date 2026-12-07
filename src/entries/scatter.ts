import { MCScatterChart } from '../charts/mc-scatter-chart';
import { MCScatterItem } from '../presentation/items/scatter.item';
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
export * from '../models/scatter.model';
export * from '../presentation/items/scatter.item';
export * from '../presentation/layers/scatter.layers';
export * from '../charts/mc-scatter-chart';

export const SCATTER_COMPONENT_REGISTRY: Record<
  string,
  CustomElementConstructor
> = {
  ...CORE_COMPONENT_REGISTRY,
  'mc-scatter-item': MCScatterItem,
  'mc-scatter-chart': MCScatterChart
};

/**
 * Registers `<mc-scatter-chart>`, `<mc-scatter-item>`, and shared core
 * capability components idempotently.
 */
export function registerScatterChart(
  options?: ChartBootstrapOptions | ChartFeaturesConfig
): Promise<void> {
  const ready = registerChartComponents(
    {
      'mc-scatter-item': MCScatterItem,
      'mc-scatter-chart': MCScatterChart
    },
    options
  );
  const preloadWebGL =
    (options as ChartBootstrapOptions | undefined)?.features?.webgl ??
    (options as ChartFeaturesConfig | undefined)?.webgl;
  if (preloadWebGL) {
    const load = loadWebGLRendererChunk('scatter', () => import('../core/webgl-render-scatter'));
    if (load) return Promise.all([ready, load]).then(() => undefined);
  }
  return ready;
}

registerComponentDefinitions(SCATTER_COMPONENT_REGISTRY);
