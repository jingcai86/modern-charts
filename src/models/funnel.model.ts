import { formatGroupedNumber } from '../core/format';
import { createOrdinalColorScale } from '../core/theme';
import type {
  ChartRenderContext,
  FunnelDatum,
  FunnelLabelFormatter,
  FunnelValueFormatter
} from '../core/types';

export interface FunnelStageGeometry {
  start: number;
  end: number;
  center: number;
  startHalf: number;
  endHalf: number;
  curveFactor: number;
  /** `0` = vertical (top-to-bottom), `1` = horizontal (left-to-right). */
  horizontal: number;
}

export interface ComputedFunnelStageModel {
  index: number;
  totalCount: number;
  data: FunnelDatum;
  id: string;
  label: string;
  value: number;
  formattedValue: string;
  isZeroStage: boolean;
  /** Conversion percentage relative to stage 0 (`0..100+`), or `null` if stage 0 has value `0`. */
  conversionFromFirst: number | null;
  /** Conversion percentage relative to stage `index - 1` (`0..100+`), or `null` if stage 0 is `0` or previous stage has value `0`. */
  conversionFromPrevious: number | null;
  /** Alias for `conversionFromFirst`. */
  fromFirstPct: number | null;
  /** Alias for `conversionFromPrevious`. */
  fromPreviousPct: number | null;
  /** Alias for `conversionFromFirst`. */
  overallConversion: number | null;
  /** Alias for `conversionFromPrevious`. */
  stepConversion: number | null;
  formattedConversionFromFirst: string;
  formattedConversionFromPrevious: string;
  color: string;
  geometry: FunnelStageGeometry;
  hoverGeometry: FunnelStageGeometry;
  pathD: string;
  hoverPathD: string;
  centroid: [number, number];
  /** Intrinsic value-proportional breadth in pixels (always monotonically scaled by `value`). */
  valueSize: number;
  /** Stage width in pixels (in SVG inner coordinates). */
  width: number;
  /** Stage height in pixels (in SVG inner coordinates). */
  height: number;
  /** Top-left X of the stage bounding box in SVG inner coordinates. */
  x: number;
  /** Top-left Y of the stage bounding box in SVG inner coordinates. */
  y: number;
}

export interface FunnelChartModel {
  layout: 'vertical' | 'horizontal';
  shapeBlending: number;
  spacing: number;
  zeroStageMinSize: number;
  currentPartSizeExtension: number;
  enableLabels: boolean;
  showConversion: boolean;
  enableBeforeSeparators: boolean;
  enableAfterSeparators: boolean;
  labelFormat?: FunnelLabelFormatter;
  maxValue: number;
  firstValue: number;
  stages: ComputedFunnelStageModel[];
}

export interface FunnelModelInput {
  layout?: 'vertical' | 'horizontal';
  shapeBlending?: number;
  spacing?: number;
  zeroStageMinSize?: number;
  currentPartSizeExtension?: number;
  enableLabels?: boolean;
  showConversion?: boolean;
  enableBeforeSeparators?: boolean;
  enableAfterSeparators?: boolean;
  valueFormat?: FunnelValueFormatter;
  labelFormat?: FunnelLabelFormatter;
}

function roundCoord(value: number): number {
  return Number(value.toFixed(2));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function sanitizeStageValue(raw: unknown): number {
  const numeric = Number(raw);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : 0;
}

/**
 * Generates an SVG path `d` string for a single funnel stage.
 * Supports smooth cubic Bézier curves (`curveFactor > 0`) as well as crisp straight
 * trapezoids/rectangles (`curveFactor === 0`), in both vertical and horizontal layouts.
 */
export function funnelStagePath(geometry: FunnelStageGeometry): string {
  const start = geometry.start;
  const end = geometry.end;
  const center = geometry.center;
  const h0 = Math.max(0, geometry.startHalf);
  const h1 = Math.max(0, geometry.endHalf);
  const span = end - start;
  const cf = clamp(geometry.curveFactor, 0, 0.5);

  if (geometry.horizontal >= 0.5) {
    const x0 = roundCoord(start);
    const x1 = roundCoord(end);
    const t0 = roundCoord(center - h0);
    const t1 = roundCoord(center - h1);
    const b1 = roundCoord(center + h1);
    const b0 = roundCoord(center + h0);
    if (cf > 0.001) {
      const cx1 = roundCoord(start + span * cf);
      const cx2 = roundCoord(end - span * cf);
      return `M ${x0} ${t0} C ${cx1} ${t0} ${cx2} ${t1} ${x1} ${t1} L ${x1} ${b1} C ${cx2} ${b1} ${cx1} ${b0} ${x0} ${b0} Z`;
    }
    return `M ${x0} ${t0} L ${x1} ${t1} L ${x1} ${b1} L ${x0} ${b0} Z`;
  }

  const y0 = roundCoord(start);
  const y1 = roundCoord(end);
  const l0 = roundCoord(center - h0);
  const r0 = roundCoord(center + h0);
  const r1 = roundCoord(center + h1);
  const l1 = roundCoord(center - h1);
  if (cf > 0.001) {
    const cy1 = roundCoord(start + span * cf);
    const cy2 = roundCoord(end - span * cf);
    return `M ${l0} ${y0} L ${r0} ${y0} C ${r0} ${cy1} ${r1} ${cy2} ${r1} ${y1} L ${l1} ${y1} C ${l1} ${cy2} ${l0} ${cy1} ${l0} ${y0} Z`;
  }
  return `M ${l0} ${y0} L ${r0} ${y0} L ${r1} ${y1} L ${l1} ${y1} Z`;
}

/**
 * Returns the visual centroid `[x, y]` of a funnel stage geometry in SVG inner coordinates.
 */
export function funnelStageCentroid(
  geometry: FunnelStageGeometry
): [number, number] {
  const mid = (geometry.start + geometry.end) / 2;
  return geometry.horizontal >= 0.5
    ? [mid, geometry.center]
    : [geometry.center, mid];
}

function formatConversionPercent(
  pct: number | null,
  ctx: ChartRenderContext<FunnelDatum[]>
): string {
  if (pct === null || !Number.isFinite(pct)) return '—';
  return ctx.i18n.formatPercent(pct / 100, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
    useGrouping: false
  });
}

/**
 * Pure Model Layer for `<mc-funnel-chart>`.
 * Preserves input stage order, computes conversion rates from both the first and
 * previous stages with explicit zero-stage handling (no `NaN` or `Infinity`),
 * and builds smooth Nivo-style vertical or horizontal stage geometry.
 */
export function computeFunnelChartModel(
  ctx: ChartRenderContext<FunnelDatum[]>,
  input: FunnelModelInput
): FunnelChartModel {
  const rawItems = Array.isArray(ctx.data)
    ? ctx.data.filter(
        (d): d is FunnelDatum => Boolean(d && typeof d === 'object')
      )
    : [];

  const layout: 'vertical' | 'horizontal' =
    input.layout === 'horizontal' ? 'horizontal' : 'vertical';
  const isHorizontal = layout === 'horizontal';

  const shapeBlending = clamp(
    Number.isFinite(input.shapeBlending) ? Number(input.shapeBlending) : 0.66,
    0,
    1
  );
  const requestedSpacing = Math.max(
    0,
    Number.isFinite(input.spacing) ? Number(input.spacing) : 4
  );
  const zeroStageMinSize = Math.max(
    0,
    Number.isFinite(input.zeroStageMinSize) ? Number(input.zeroStageMinSize) : 4
  );
  const currentPartSizeExtension = Math.max(
    0,
    Number.isFinite(input.currentPartSizeExtension)
      ? Number(input.currentPartSizeExtension)
      : 8
  );
  const enableLabels = input.enableLabels !== false;
  const showConversion = input.showConversion !== false;
  const enableBeforeSeparators = input.enableBeforeSeparators === true;
  const enableAfterSeparators = input.enableAfterSeparators === true;

  const values = rawItems.map((d) => sanitizeStageValue(d.value));
  const maxValue = values.length > 0 ? Math.max(...values, 0) : 0;
  const firstValue = values.length > 0 ? values[0] : 0;

  ctx.colorScale = createOrdinalColorScale(
    ctx.theme,
    rawItems.map((d) => String(d.id))
  );

  const count = rawItems.length;
  const primarySpan = Math.max(1, isHorizontal ? ctx.innerWidth : ctx.innerHeight);
  const crossSpan = Math.max(1, isHorizontal ? ctx.innerHeight : ctx.innerWidth);
  // Reserve room for hover expansion so hovered stages stay cleanly inside bounds.
  const usableCrossSpan = Math.max(
    4,
    crossSpan - Math.min(currentPartSizeExtension * 2, crossSpan * 0.2)
  );
  const maxHalf = usableCrossSpan / 2;
  const minHalf = Math.min(maxHalf, zeroStageMinSize / 2);
  const center = crossSpan / 2;

  const maxAllowedSpacing =
    count > 1 ? Math.max(0, (primarySpan - count * 2) / (count - 1)) : 0;
  const spacing = Math.min(requestedSpacing, maxAllowedSpacing);
  // Dense funnels need fractional stage lengths to fit along the flow axis.
  const stepLength =
    count > 0 ? (primarySpan - spacing * (count - 1)) / count : 0;

  // Compute each stage's intrinsic half-breadth from its value.
  const intrinsicHalves = values.map((v) => {
    if (v <= 0 || maxValue <= 0) return minHalf;
    return Math.max(minHalf, (v / maxValue) * maxHalf);
  });

  const curveFactor = shapeBlending * 0.45;

  const stages: ComputedFunnelStageModel[] = rawItems.map((datum, index) => {
    const id = String(datum.id ?? `stage-${index + 1}`);
    const label = datum.label ? String(datum.label) : id;
    const value = values[index];
    const isZeroStage = value <= 0;

    const conversionFromFirst: number | null =
      firstValue > 0 ? (value / firstValue) * 100 : null;
    const prevValue = index > 0 ? values[index - 1] : value;
    const conversionFromPrevious: number | null =
      index === 0
        ? value > 0
          ? 100
          : null
        : prevValue > 0
        ? (value / prevValue) * 100
        : null;

    const ownHalf = intrinsicHalves[index];
    let startHalf = ownHalf;
    let endHalf = ownHalf;

    // Zero stages keep a crisp minimal sliver width so they never falsely bulge toward neighbors.
    if (!isZeroStage && shapeBlending > 0) {
      if (index > 0) {
        const prevMid = (intrinsicHalves[index - 1] + ownHalf) / 2;
        startHalf = ownHalf + (prevMid - ownHalf) * shapeBlending;
      }
      if (index < count - 1) {
        const nextMid = (ownHalf + intrinsicHalves[index + 1]) / 2;
        endHalf = ownHalf + (nextMid - ownHalf) * shapeBlending;
      }
    }

    const start = index * (stepLength + spacing);
    const end = start + stepLength;
    const geometry: FunnelStageGeometry = {
      start,
      end,
      center,
      startHalf,
      endHalf,
      curveFactor: isZeroStage ? 0 : curveFactor,
      horizontal: isHorizontal ? 1 : 0
    };

    const hoverExtension = Math.min(
      currentPartSizeExtension,
      Math.max(2, crossSpan / 2 - Math.max(startHalf, endHalf))
    );
    const hoverGeometry: FunnelStageGeometry = {
      ...geometry,
      startHalf: startHalf + hoverExtension,
      endHalf: endHalf + hoverExtension
    };

    const color = datum.color || ctx.colorScale(id);
    const pathD = funnelStagePath(geometry);
    const hoverPathD = funnelStagePath(hoverGeometry);
    const centroid = funnelStageCentroid(geometry);
    const maxStageHalf = Math.max(startHalf, endHalf, 1);

    const width = isHorizontal ? stepLength : maxStageHalf * 2;
    const height = isHorizontal ? maxStageHalf * 2 : stepLength;
    const x = isHorizontal ? start : center - maxStageHalf;
    const y = isHorizontal ? center - maxStageHalf : start;

    const formattedConversionFromFirst = formatConversionPercent(
      conversionFromFirst,
      ctx
    );
    const formattedConversionFromPrevious = formatConversionPercent(
      conversionFromPrevious,
      ctx
    );

    const stage: ComputedFunnelStageModel = {
      index,
      totalCount: count,
      data: datum,
      id,
      label,
      value,
      formattedValue: formatGroupedNumber(value, ctx.i18n),
      isZeroStage,
      conversionFromFirst,
      conversionFromPrevious,
      fromFirstPct: conversionFromFirst,
      fromPreviousPct: conversionFromPrevious,
      overallConversion: conversionFromFirst,
      stepConversion: conversionFromPrevious,
      formattedConversionFromFirst,
      formattedConversionFromPrevious,
      color,
      geometry,
      hoverGeometry,
      pathD,
      hoverPathD,
      centroid,
      valueSize: ownHalf * 2,
      width,
      height,
      x,
      y
    };

    if (typeof input.valueFormat === 'function') {
      stage.formattedValue = input.valueFormat(value, stage);
    }

    return stage;
  });

  return {
    layout,
    shapeBlending,
    spacing,
    zeroStageMinSize,
    currentPartSizeExtension,
    enableLabels,
    showConversion,
    enableBeforeSeparators,
    enableAfterSeparators,
    labelFormat: input.labelFormat,
    maxValue,
    firstValue,
    stages
  };
}
