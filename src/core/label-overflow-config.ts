import type {
  LabelDescriptor,
  LabelOverflowConfig,
  LabelOverflowStrategy,
  LabelStyleOverride,
  ResolvedLabelOverflowConfig,
  TooltipConfig
} from './types';

export const DEFAULT_TRUNCATE_ELLIPSIS = '…';
export const DEFAULT_MAX_ROTATION = 45;

/**
 * Normalizes a label overflow strategy string.
 */
export function normalizeOverflowStrategy(
  raw?: string | null
): LabelOverflowStrategy | undefined {
  if (!raw) return undefined;
  const lower = raw.trim().toLowerCase();
  if (
    lower === 'truncate' ||
    lower === 'rotate' ||
    lower === 'both' ||
    lower === 'wrap' ||
    lower === 'wrap-truncate' ||
    lower === 'rotate-wrap-truncate' ||
    lower === 'skip' ||
    lower === 'skip-rotate' ||
    lower === 'skip-wrap' ||
    lower === 'none'
  ) {
    return lower;
  }
  return undefined;
}

/**
 * Normalizes `LabelOverflowStrategy | LabelOverflowConfig` into a partial config object.
 */
export function normalizeOverflowInput(
  input?: LabelOverflowStrategy | LabelOverflowConfig
): Partial<LabelOverflowConfig> {
  if (!input) return {};
  if (typeof input === 'string') {
    const strategy = normalizeOverflowStrategy(input);
    return strategy ? { strategy } : {};
  }
  return { ...input };
}

/**
 * Resolves the effective overflow configuration from a `LabelDescriptor` or
 * `LabelStyleOverride`, defaulting strategy to `'truncate'`, `maxRotation` to `45`,
 * `ellipsis` to `'…'`, and `enableTooltip` to `false`.
 */
export function resolveLabelOverflowConfig(
  source: Partial<LabelDescriptor | LabelStyleOverride> = {}
): ResolvedLabelOverflowConfig {
  const fromOverflow = normalizeOverflowInput(source.overflow);

  const strategy: LabelOverflowStrategy =
    normalizeOverflowStrategy(fromOverflow.strategy) ?? 'truncate';

  const maxWidth =
    source.maxWidth !== undefined ? source.maxWidth : fromOverflow.maxWidth;
  const maxChars =
    source.maxChars !== undefined ? source.maxChars : fromOverflow.maxChars;
  const maxLines =
    source.maxLines !== undefined ? source.maxLines : fromOverflow.maxLines;
  const ellipsis =
    source.ellipsis !== undefined
      ? source.ellipsis
      : fromOverflow.ellipsis !== undefined
      ? fromOverflow.ellipsis
      : DEFAULT_TRUNCATE_ELLIPSIS;

  const rawMaxRotation =
    source.maxRotation !== undefined
      ? source.maxRotation
      : fromOverflow.maxRotation;
  const maxRotation =
    rawMaxRotation !== undefined && Number.isFinite(rawMaxRotation)
      ? rawMaxRotation
      : DEFAULT_MAX_ROTATION;

  const rawSkipGap = fromOverflow.skipGap;
  const skipGap =
    rawSkipGap !== undefined && Number.isFinite(rawSkipGap)
      ? Math.max(0, rawSkipGap)
      : undefined;

  const rawTooltip =
    source.tooltip !== undefined ? source.tooltip : fromOverflow.tooltip;
  const tooltipConfig: TooltipConfig<LabelDescriptor> | undefined =
    rawTooltip && typeof rawTooltip === 'object' ? rawTooltip : undefined;

  const explicitEnable =
    source.enableTooltip !== undefined
      ? source.enableTooltip
      : fromOverflow.enableTooltip;

  const tooltipRequested = explicitEnable ?? (rawTooltip === true || tooltipConfig !== undefined);
  const enableTooltip = tooltipRequested && rawTooltip !== false && tooltipConfig?.enabled !== false;

  return {
    strategy,
    maxWidth:
      maxWidth !== undefined && Number.isFinite(maxWidth) && maxWidth > 0
        ? maxWidth
        : undefined,
    maxChars:
      maxChars !== undefined && Number.isFinite(maxChars) && maxChars > 0
        ? Math.floor(maxChars)
        : undefined,
    maxLines:
      maxLines !== undefined && Number.isFinite(maxLines) && maxLines > 0
        ? Math.max(1, Math.floor(maxLines))
        : undefined,
    ellipsis,
    maxRotation,
    skipGap,
    enableTooltip,
    tooltip: tooltipConfig
  };
}
