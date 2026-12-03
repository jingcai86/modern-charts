import type { ChartConfig } from '../../../src/index';

/** Read current overrides, falling back to the deprecated singular config. */
export function getLabelOverrides(config: ChartConfig<any>): NonNullable<ChartConfig<any>['labels']> {
  const source = Array.isArray(config.labels) ? config.labels : config.label;
  const entries = Array.isArray(source) ? source : [source];
  return entries.filter((entry): entry is NonNullable<ChartConfig<any>['labels']>[number] =>
    Boolean(entry) && typeof entry === 'object' && !Array.isArray(entry)
  );
}

/** Emit the canonical array while accepting configurations edited with the older alias. */
export function withCanonicalLabels(config: ChartConfig<any>): ChartConfig<any> {
  if (config.label === undefined) return config;
  const { label: _legacyLabel, ...rest } = config;
  return { ...rest, labels: getLabelOverrides(config) };
}
