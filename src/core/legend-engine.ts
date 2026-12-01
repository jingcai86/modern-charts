import { createSequentialColorScale, type SequentialColorScale } from './color-schemes';
import { renderContinuousLegend } from './legend-continuous';
import { renderLegendItems } from './legend-items';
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

export { computeLegendLayout } from './legend-layout';
export type { ComputedLegendLayout, PositionedLegendItem } from './legend-layout';

export const DEFAULT_LEGEND_PADDING: LegendPadding = {
  top: 8,
  right: 12,
  bottom: 12,
  left: 12
};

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
    top:
      input?.top !== undefined && Number.isFinite(input.top)
        ? Math.max(0, input.top)
        : DEFAULT_LEGEND_PADDING.top,
    right:
      input?.right !== undefined && Number.isFinite(input.right)
        ? Math.max(0, input.right)
        : DEFAULT_LEGEND_PADDING.right,
    bottom:
      input?.bottom !== undefined && Number.isFinite(input.bottom)
        ? Math.max(0, input.bottom)
        : DEFAULT_LEGEND_PADDING.bottom,
    left:
      input?.left !== undefined && Number.isFinite(input.left)
        ? Math.max(0, input.left)
        : DEFAULT_LEGEND_PADDING.left
  };
}

export function createDefaultLegendConfig(
  input?: boolean | LegendConfig,
  fallbackPosition: LegendPosition = 'bottom'
): ResolvedLegendConfig {
  if (typeof input === 'boolean') {
    return {
      enabled: input,
      position: fallbackPosition,
      align: 'middle',
      labelPlacement: 'ends',
      padding: { ...DEFAULT_LEGEND_PADDING },
      wrap: true,
      enableTooltip: true,
      tooltip: { enabled: true },
      itemGap: 14,
      rowGap: 8,
      swatchSize: 10
    };
  }

  const rawTooltip = input?.tooltip;
  const tooltipObj: TooltipConfig<LegendItem> =
    typeof rawTooltip === 'boolean'
      ? { enabled: rawTooltip }
      : { ...(rawTooltip ?? {}) };

  const enableTooltip =
    input?.enableTooltip === false ||
    rawTooltip === false ||
    tooltipObj.enabled === false
      ? false
      : true;

  tooltipObj.enabled = enableTooltip;

  return {
    enabled: input?.enabled !== false,
    type: input?.type,
    position: input?.position ?? fallbackPosition,
    align: input?.align ?? 'middle',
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
    borderRadius: input?.borderRadius !== undefined && Number.isFinite(input.borderRadius)
      ? Math.max(0, input.borderRadius)
      : undefined,
    blockGap: input?.blockGap !== undefined && Number.isFinite(input.blockGap)
      ? Math.max(0, input.blockGap)
      : undefined,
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
    itemGap:
      input?.itemGap !== undefined && Number.isFinite(input.itemGap)
        ? Math.max(2, input.itemGap)
        : 14,
    rowGap:
      input?.rowGap !== undefined && Number.isFinite(input.rowGap)
        ? Math.max(2, input.rowGap)
        : 8,
    swatchSize:
      input?.swatchSize !== undefined && Number.isFinite(input.swatchSize)
        ? Math.max(4, input.swatchSize)
        : 10,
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
    const chartScheme = ctx.config.colorScheme;
    const scheme = cfg.colorScheme ||
      (typeof chartScheme === 'string' ? chartScheme : undefined) ||
      ctx.scaleConfig?.color?.scheme;
    const ramp = resolveSequentialColorRamp(ctx, scheme);
    return createSequentialColorScale(ramp, [minVal, maxVal]).clamp(true);
  };

  if (effectiveType === 'continuous') {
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
