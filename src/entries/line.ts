import { MCLineChart } from '../charts/mc-line-chart';
import { MCLineItem, MCPointItem } from '../presentation/items/line.item';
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
export * from '../models/line.model';
export * from '../presentation/items/line.item';
export * from '../presentation/layers/line.layers';
export * from '../charts/mc-line-chart';

export const LINE_COMPONENT_REGISTRY: Record<string, CustomElementConstructor> =
  {
    ...CORE_COMPONENT_REGISTRY,
    'mc-line-item': MCLineItem,
    'mc-point-item': MCPointItem,
    'mc-line-chart': MCLineChart
  };

/**
 * Registers `<mc-line-chart>`, `<mc-line-item>`, `<mc-point-item>`, and shared
 * core capability components idempotently.
 */
export function registerLineChart(
  options?: ChartBootstrapOptions | ChartFeaturesConfig
): Promise<void> {
  const ready = registerChartComponents(
    {
      'mc-line-item': MCLineItem,
      'mc-point-item': MCPointItem,
      'mc-line-chart': MCLineChart
    },
    options
  );
  const preloadWebGL =
    (options as ChartBootstrapOptions | undefined)?.features?.webgl ??
    (options as ChartFeaturesConfig | undefined)?.webgl;
  if (preloadWebGL) {
    const load = loadWebGLRendererChunk('line', () => import('../core/webgl-render-line'));
    if (load) return Promise.all([ready, load]).then(() => undefined);
  }
  return ready;
}

registerComponentDefinitions(LINE_COMPONENT_REGISTRY);
