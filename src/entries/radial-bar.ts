import { MCRadialBarChart } from '../charts/mc-radial-bar-chart';
import { MCRadialBarItem } from '../presentation/items/radial-bar.item';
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
export * from '../models/radial-bar.model';
export * from '../presentation/items/radial-bar.item';
export * from '../presentation/layers/radial-bar.layers';
export * from '../charts/mc-radial-bar-chart';

export const RADIAL_BAR_COMPONENT_REGISTRY: Record<
  string,
  CustomElementConstructor
> = {
  ...CORE_COMPONENT_REGISTRY,
  'mc-radial-bar-item': MCRadialBarItem,
  'mc-radial-bar-chart': MCRadialBarChart
};

/**
 * Registers `<mc-radial-bar-chart>`, `<mc-radial-bar-item>`, and shared core
 * capability components idempotently.
 */
export function registerRadialBarChart(
  options?: ChartBootstrapOptions | ChartFeaturesConfig
): Promise<void> {
  return registerChartComponents(
    {
      'mc-radial-bar-item': MCRadialBarItem,
      'mc-radial-bar-chart': MCRadialBarChart
    },
    options
  );
}

registerComponentDefinitions(RADIAL_BAR_COMPONENT_REGISTRY);
