import { createSequentialColorScale, type SequentialColorScale } from './color-schemes';
import { renderContinuousLegend } from './legend-continuous';
import { renderLegendItems } from './legend-items';
import { getLegendPlacementAlign, isLegendPosition } from './legend-layout';
import { buildMarkerLegendItems } from './marker-engine';
import { resolveSequentialColorRamp } from './theme';
import type {
  ChartRenderContext,
  LegendConfig,
  LegendItem,
  LegendPadding,
  LegendPosition,
  ResolvedLegendConfig,
  TooltipConfig
} from './types';

export {
  computeLegendLayout,
  getLegendMarginSide,
  isLegendPosition,
  LEGEND_POSITIONS
} from './legend-layout';
export type { ComputedLegendLayout, LegendMarginSide, PositionedLegendItem } from './legend-layout';

export const DEFAULT_LEGEND_PADDING: LegendPadding = {
  top: 8,
  right: 12,
  bottom: 12,
  left: 12
};

function clampLegendNumber<Fallback extends number | undefined>(
  value: number | undefined,
  minimum: number,
  fallback: Fallback
): number | Fallback {
  return value !== undefined && Number.isFinite(value) ? Math.max(minimum, value) : fallback;
}

export function resolveLegendPadding(
  input?: number | Partial<LegendPadding>
): LegendPadding {
  if (typeof input === 'number') {
    if (Number.isFinite(input)) {
      const p = Math.max(0, input);
      return { top: p, right: p, bottom: p, left: p };
    }
    return { ...DEFAULT_LEGEND_PADDING };
  }
  return {
    top: clampLegendNumber(input?.top, 0, DEFAULT_LEGEND_PADDING.top),
    right: clampLegendNumber(input?.right, 0, DEFAULT_LEGEND_PADDING.right),
    bottom: clampLegendNumber(input?.bottom, 0, DEFAULT_LEGEND_PADDING.bottom),
    left: clampLegendNumber(input?.left, 0, DEFAULT_LEGEND_PADDING.left)
  };
}

export function createDefaultLegendConfig(
  input?: boolean | LegendConfig,
  fallbackPosition: LegendPosition = 'bottom'
): ResolvedLegendConfig {
  const fallback = isLegendPosition(fallbackPosition) ? fallbackPosition : 'bottom';
  if (typeof input === 'boolean') {
    return {
      enabled: input,
      position: fallback,
      align: getLegendPlacementAlign(fallback),
      labelPlacement: 'ends',
      padding: { ...DEFAULT_LEGEND_PADDING },
      wrap: true,
      enableTooltip: true,
      tooltip: { enabled: true },
      itemGap: 14,
      rowGap: 8,
      swatchSize: 10,
      swatchGap: 5,
      lineSwatchWidth: 16
    };
  }

  const rawTooltip = input?.tooltip;
  const tooltipObj: TooltipConfig<LegendItem> =
    typeof rawTooltip === 'boolean'
      ? { enabled: rawTooltip }
      : { ...(rawTooltip ?? {}) };

  const enableTooltip = input?.enableTooltip !== false && tooltipObj.enabled !== false;

  tooltipObj.enabled = enableTooltip;

  const position = isLegendPosition(input?.position) ? input.position : fallback;
  return {
    enabled: input?.enabled !== false,
    type: input?.type,
    position,
    align: getLegendPlacementAlign(position, input?.align),
    min: input?.min,
    max: input?.max,
    colorScheme: input?.colorScheme,
    steps: input?.steps,
    width: input?.width !== undefined && Number.isFinite(input.width) && input.width > 0
      ? input.width
      : undefined,
    height: input?.height !== undefined && Number.isFinite(input.height) && input.height > 0
      ? input.height
      : undefined,
    borderRadius: clampLegendNumber(input?.borderRadius, 0, undefined),
    blockGap: clampLegendNumber(input?.blockGap, 0, undefined),
    labelPlacement: input?.labelPlacement === 'none' || (
      input?.type === 'discrete' && input.labelPlacement === 'ticks'
    ) ? input.labelPlacement : 'ends',
    minLabel: input?.minLabel,
    maxLabel: input?.maxLabel,
    tickFormat: input?.tickFormat,
    calculable: input?.calculable,
    padding: resolveLegendPadding(input?.padding),
    wrap: input?.wrap !== false,
    enableTooltip,
    tooltip: tooltipObj,
    itemGap: clampLegendNumber(input?.itemGap, 2, 14),
    rowGap: clampLegendNumber(input?.rowGap, 2, 8),
    swatchSize: clampLegendNumber(input?.swatchSize, 4, 10),
    swatchGap: clampLegendNumber(input?.swatchGap, 0, 5),
    lineSwatchWidth: clampLegendNumber(input?.lineSwatchWidth, 4, 16),
    maxItemWidth: input?.maxItemWidth,
    fontSize: input?.fontSize
  };
}

/**
 * Renders the unified SVG legend layer shared across charts (`bar`, `line`, `pie`,
 * `radar`, `scatter`, `sunburst`, `treemap`, `sankey`), using `@chenglou/pretext`
 * for exact centering & wrapping and triggering the dedicated legend `<mc-tooltip>`
 * on both pointer hover and keyboard Tab focus.
 */
export function renderUnifiedLegendLayer(
  ctx: ChartRenderContext<any>,
  items: LegendItem[],
  fallbackPosition: LegendPosition = 'bottom'
): void {
  const cfg: ResolvedLegendConfig =
    ctx.legendConfig ??
    createDefaultLegendConfig(ctx.config.legend, fallbackPosition);

  if (!cfg.enabled) return;

  const model = ctx.state?.model as
    | {
        minVal?: number;
        maxVal?: number;
        seqScale?: SequentialColorScale;
      }
    | undefined;
  const effectiveType =
    cfg.type ??
    (ctx.chartType === 'heatmap' && (!items || items.length === 0)
      ? 'continuous'
      : 'categorical');

  const getSequentialScale = (minVal: number, maxVal: number) => {
    if (!cfg.colorScheme && model?.seqScale) {
      if (cfg.min === undefined && cfg.max === undefined) return model.seqScale;
      return model.seqScale.copy().domain([minVal, maxVal]);
    }
    const ramp = resolveSequentialColorRamp(ctx);
    return createSequentialColorScale(ramp, [minVal, maxVal]).clamp(true);
  };

  if (effectiveType === 'continuous') {
    if (ctx.state?.__measureLegendOnly) return;
    const minVal =
      cfg.min !== undefined && Number.isFinite(cfg.min)
        ? cfg.min
        : model?.minVal ?? 0;
    const maxVal =
      cfg.max !== undefined && Number.isFinite(cfg.max)
        ? cfg.max
        : model?.maxVal ?? 100;
    const seqScale = getSequentialScale(minVal, maxVal);
    renderContinuousLegend(ctx, cfg, minVal, maxVal, seqScale);
    return;
  }

  let baseItems: LegendItem[] = items ?? [];
  if (effectiveType === 'piecewise' && baseItems.length === 0) {
    const minVal =
      cfg.min !== undefined && Number.isFinite(cfg.min)
        ? cfg.min
        : model?.minVal ?? 0;
    const maxVal =
      cfg.max !== undefined && Number.isFinite(cfg.max)
        ? cfg.max
        : model?.maxVal ?? 100;
    const steps = Math.max(2, cfg.steps ?? 5);
    const seqScale = getSequentialScale(minVal, maxVal);
    const stepSpan = (maxVal - minVal) / steps;
    baseItems = Array.from({ length: steps }, (_, i) => {
      const lo = Number((minVal + i * stepSpan).toFixed(1));
      const hi = Number((minVal + (i + 1) * stepSpan).toFixed(1));
      const mid = (lo + hi) / 2;
      return {
        id: `piece-${i}`,
        label: `${lo} – ${hi}`,
        color: seqScale(mid),
        value: `${lo} – ${hi}`
      };
    });
  }

  const markerLegendItems = buildMarkerLegendItems(ctx.markers ?? []);
  const existingIds = new Set(baseItems.map((it) => it.id));
  const combinedItems: LegendItem[] = [
    ...baseItems,
    ...markerLegendItems.filter((mItem) => !existingIds.has(mItem.id))
  ];
  if (combinedItems.length === 0) return;

  renderLegendItems(ctx, combinedItems, cfg, effectiveType);
}
