import { MCCandlestickChart } from '../charts/mc-candlestick-chart';
import { MCCandlestickItem } from '../presentation/items/candlestick.item';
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
export * from '../models/candlestick.model';
export * from '../presentation/items/candlestick.item';
export * from '../presentation/layers/candlestick.layers';
export * from '../charts/mc-candlestick-chart';

export const CANDLESTICK_COMPONENT_REGISTRY: Record<
  string,
  CustomElementConstructor
> = {
  ...CORE_COMPONENT_REGISTRY,
  'mc-candlestick-item': MCCandlestickItem,
  'mc-candlestick-chart': MCCandlestickChart
};

/**
 * Registers `<mc-candlestick-chart>`, `<mc-candlestick-item>`, and shared core
 * capability components idempotently.
 */
export function registerCandlestickChart(
  options?: ChartBootstrapOptions | ChartFeaturesConfig
): Promise<void> {
  return registerChartComponents(
    {
      'mc-candlestick-item': MCCandlestickItem,
      'mc-candlestick-chart': MCCandlestickChart
    },
    options
  );
}

registerComponentDefinitions(CANDLESTICK_COMPONENT_REGISTRY);
