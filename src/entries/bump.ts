import { MCBumpChart } from '../charts/mc-bump-chart';
import {
  MCBumpPointItem,
  MCBumpSeriesItem
} from '../presentation/items/bump.item';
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
export * from '../models/bump.model';
export * from '../presentation/items/bump.item';
export * from '../presentation/layers/bump.layers';
export * from '../charts/mc-bump-chart';

export const BUMP_COMPONENT_REGISTRY: Record<string, CustomElementConstructor> =
  {
    ...CORE_COMPONENT_REGISTRY,
    'mc-bump-series-item': MCBumpSeriesItem,
    'mc-bump-point-item': MCBumpPointItem,
    'mc-bump-chart': MCBumpChart
  };

/**
 * Registers `<mc-bump-chart>`, `<mc-bump-series-item>`, `<mc-bump-point-item>`,
 * and shared core capability components idempotently.
 */
export function registerBumpChart(
  options?: ChartBootstrapOptions | ChartFeaturesConfig
): Promise<void> {
  return registerChartComponents(
    {
      'mc-bump-series-item': MCBumpSeriesItem,
      'mc-bump-point-item': MCBumpPointItem,
      'mc-bump-chart': MCBumpChart
    },
    options
  );
}

registerComponentDefinitions(BUMP_COMPONENT_REGISTRY);
