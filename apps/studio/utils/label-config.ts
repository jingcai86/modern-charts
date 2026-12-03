import type { ChartConfig } from '../../../src/index';

/** Read editable label overrides as a new array. */
export function getLabelOverrides(config: ChartConfig<any>): NonNullable<ChartConfig<any>['labels']> {
  if (!Array.isArray(config.labels)) return [];
  return config.labels.filter(entry => entry && typeof entry === 'object' && !Array.isArray(entry));
}
