import { MCTreeChart } from '../charts/mc-tree-chart';
import {
  MCTreeLinkItem,
  MCTreeNodeItem
} from '../presentation/items/tree.item';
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
export * from '../models/tree.model';
export * from '../presentation/items/tree.item';
export * from '../presentation/layers/tree.layers';
export * from '../charts/mc-tree-chart';

export const TREE_COMPONENT_REGISTRY: Record<
  string,
  CustomElementConstructor
> = {
  ...CORE_COMPONENT_REGISTRY,
  'mc-tree-node-item': MCTreeNodeItem,
  'mc-tree-link-item': MCTreeLinkItem,
  'mc-tree-chart': MCTreeChart
};

/**
 * Registers `<mc-tree-chart>`, `<mc-tree-node-item>`, `<mc-tree-link-item>`,
 * and shared core capability components idempotently.
 */
export function registerTreeChart(
  options?: ChartBootstrapOptions | ChartFeaturesConfig
): Promise<void> {
  return registerChartComponents(
    {
      'mc-tree-node-item': MCTreeNodeItem,
      'mc-tree-link-item': MCTreeLinkItem,
      'mc-tree-chart': MCTreeChart
    },
    options
  );
}

registerComponentDefinitions(TREE_COMPONENT_REGISTRY);
