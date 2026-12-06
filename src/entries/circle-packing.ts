import { MCCirclePackingChart } from '../charts/mc-circle-packing-chart';
import { MCCirclePackingItem } from '../presentation/items/circle-packing.item';
import {
  CORE_COMPONENT_REGISTRY,
  configureChartFeatures,
  getChartFeatures,
  isChartFeatureEnabled,
  registerChartComponents
} from '../core/registry';
import { registerComponentDefinitions } from '../core/dom';
import type { ChartBootstrapOptions, ChartFeaturesConfig } from '../core/types';

export { configureChartFeatures, getChartFeatures, isChartFeatureEnabled };
export type * from '../core/types';
export * from '../models/circle-packing.model';
export * from '../presentation/items/circle-packing.item';
export * from '../presentation/layers/circle-packing.layers';
export * from '../charts/mc-circle-packing-chart';

export const CIRCLE_PACKING_COMPONENT_REGISTRY: Record<
  string,
  CustomElementConstructor
> = {
  ...CORE_COMPONENT_REGISTRY,
  'mc-circle-packing-item': MCCirclePackingItem,
  'mc-circle-packing-chart': MCCirclePackingChart
};

/**
 * Registers `<mc-circle-packing-chart>`, `<mc-circle-packing-item>`, and shared
 * core capability components idempotently.
 */
export function registerCirclePackingChart(
  options?: ChartBootstrapOptions | ChartFeaturesConfig
): Promise<void> {
  return registerChartComponents(
    {
      'mc-circle-packing-item': MCCirclePackingItem,
      'mc-circle-packing-chart': MCCirclePackingChart
    },
    options
  );
}

registerComponentDefinitions(CIRCLE_PACKING_COMPONENT_REGISTRY);
