import { MCBoxplotChart } from '../charts/mc-boxplot-chart';
import {
  MCBoxplotItem,
  MCBoxplotOutlierItem
} from '../presentation/items/boxplot.item';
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
export * from '../models/boxplot.model';
export * from '../presentation/items/boxplot.item';
export * from '../presentation/layers/boxplot.layers';
export * from '../charts/mc-boxplot-chart';

export const BOXPLOT_COMPONENT_REGISTRY: Record<
  string,
  CustomElementConstructor
> = {
  ...CORE_COMPONENT_REGISTRY,
  'mc-boxplot-item': MCBoxplotItem,
  'mc-boxplot-outlier': MCBoxplotOutlierItem,
  'mc-boxplot-chart': MCBoxplotChart
};

/**
 * Registers `<mc-boxplot-chart>`, `<mc-boxplot-item>`, `<mc-boxplot-outlier>`,
 * and shared core capability components idempotently.
 */
export function registerBoxplotChart(
  options?: ChartBootstrapOptions | ChartFeaturesConfig
): Promise<void> {
  return registerChartComponents(
    {
      'mc-boxplot-item': MCBoxplotItem,
      'mc-boxplot-outlier': MCBoxplotOutlierItem,
      'mc-boxplot-chart': MCBoxplotChart
    },
    options
  );
}

registerComponentDefinitions(BOXPLOT_COMPONENT_REGISTRY);
