import { MCChordChart } from '../charts/mc-chord-chart';
import {
  MCChordArcItem,
  MCChordRibbonItem
} from '../presentation/items/chord.item';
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
export * from '../models/chord.model';
export * from '../presentation/items/chord.item';
export * from '../presentation/layers/chord.layers';
export * from '../charts/mc-chord-chart';

export const CHORD_COMPONENT_REGISTRY: Record<
  string,
  CustomElementConstructor
> = {
  ...CORE_COMPONENT_REGISTRY,
  'mc-chord-arc-item': MCChordArcItem,
  'mc-chord-ribbon-item': MCChordRibbonItem,
  'mc-chord-chart': MCChordChart
};

/**
 * Registers `<mc-chord-chart>`, `<mc-chord-arc-item>`, `<mc-chord-ribbon-item>`,
 * and shared core capability components idempotently.
 */
export function registerChordChart(
  options?: ChartBootstrapOptions | ChartFeaturesConfig
): Promise<void> {
  return registerChartComponents(
    {
      'mc-chord-arc-item': MCChordArcItem,
      'mc-chord-ribbon-item': MCChordRibbonItem,
      'mc-chord-chart': MCChordChart
    },
    options
  );
}

registerComponentDefinitions(CHORD_COMPONENT_REGISTRY);
