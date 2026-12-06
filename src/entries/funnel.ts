import { MCFunnelChart } from '../charts/mc-funnel-chart';
import { MCFunnelItem } from '../presentation/items/funnel.item';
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
export * from '../models/funnel.model';
export {
  MCFunnelItem,
  renderFunnelStageItem
} from '../presentation/items/funnel.item';
export * from '../presentation/layers/funnel.layers';
export * from '../charts/mc-funnel-chart';

export const FUNNEL_COMPONENT_REGISTRY: Record<
  string,
  CustomElementConstructor
> = {
  ...CORE_COMPONENT_REGISTRY,
  'mc-funnel-item': MCFunnelItem,
  'mc-funnel-chart': MCFunnelChart
};

/**
 * Registers `<mc-funnel-chart>`, `<mc-funnel-item>`, and shared core capability
 * components idempotently.
 */
export function registerFunnelChart(
  options?: ChartBootstrapOptions | ChartFeaturesConfig
): Promise<void> {
  return registerChartComponents(
    {
      'mc-funnel-item': MCFunnelItem,
      'mc-funnel-chart': MCFunnelChart
    },
    options
  );
}

registerComponentDefinitions(FUNNEL_COMPONENT_REGISTRY);
