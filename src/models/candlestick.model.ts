import { formatAxisDate, isMultiYearDateSpan } from '../core/format';
import { buildAxisScale } from '../core/scale-manager';
import type {
  CandlestickDatum,
  CandlestickDirection,
  ChartRenderContext,
  ThresholdEvaluationResult,
  ThresholdMatchedItem
} from '../core/types';

const DEFAULT_UP_COLOR_LIGHT = '#16a34a';
const DEFAULT_UP_COLOR_DARK = '#22c55e';
const DEFAULT_DOWN_COLOR_LIGHT = '#dc2626';
const DEFAULT_DOWN_COLOR_DARK = '#ef4444';

export interface ComputedCandlestickItemModel {
  id: string;
  index: number;
  total: number;
  label: string;
  rawDate: string | number | Date;
  open: number;
  high: number;
  low: number;
  close: number;
  change: number;
  changePercent: number;
  direction: CandlestickDirection;
  centerX: number;
  bodyX: number;
  bodyY: number;
  bodyWidth: number;
  bodyHeight: number;
  wickTopY: number;
  wickBottomY: number;
  wickWidth: number;
  borderRadius: number;
  fillColor: string;
  borderColor: string;
  hollow: boolean;
  threshold: ThresholdEvaluationResult;
  datum: CandlestickDatum;
}

export interface CandlestickChartModel {
  candles: ComputedCandlestickItemModel[];
  displayLabels: ReadonlyMap<string, string>;
  indexBy: string;
  upColor: string;
  downColor: string;
  upBorderColor: string;
  downBorderColor: string;
  neutralColor: string;
  hollowUp: boolean;
  wickWidth: number;
  borderRadius: number;
  padding: number;
  innerWidth: number;
  innerHeight: number;
  xTitle?: string;
  yTitle?: string;
}

export interface CandlestickModelInput {
  indexBy?: string;
  upColor?: string;
  downColor?: string;
  upBorderColor?: string;
  downBorderColor?: string;
  neutralColor?: string;
  candleWidth?: number;
  wickWidth?: number;
  borderRadius?: number;
  padding?: number;
  hollowUp?: boolean;
  min?: number;
  max?: number;
  xTitle?: string;
  yTitle?: string;
  setupThresholds?: (ctx: ChartRenderContext<CandlestickDatum[]>) => void;
  recordThresholdItem?: (
    item: Omit<
      ThresholdMatchedItem,
      | 'effectiveColor'
      | 'isUnderThreshold'
      | 'isAboveThreshold'
      | 'matchedMarkerIds'
      | 'style'
    >,
    evaluation: ThresholdEvaluationResult
  ) => void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function formatPeriodLabel(
  raw: unknown,
  index: number,
  ctx: ChartRenderContext<CandlestickDatum[]>,
  includeYear = false
): string {
  if (raw instanceof Date) {
    return Number.isNaN(raw.getTime())
      ? String(index + 1)
      : formatAxisDate(raw, ctx.i18n, includeYear);
  }
  if (raw === undefined || raw === null || raw === '') {
    return String(index + 1);
  }
  return String(raw);
}

/**
 * Pure Model Layer for `<mc-candlestick-chart>`.
 * Computes band X-scale, tight padded linear Y-scale across OHLC lows & highs,
 * bullish/bearish colors, wick coordinates, and candle body rectangles.
 */
export function computeCandlestickChartModel(
  ctx: ChartRenderContext<CandlestickDatum[]>,
  input: CandlestickModelInput = {}
): CandlestickChartModel {
  const indexBy = input.indexBy || 'date';
  const isDark = ctx.theme.mode === 'dark';
  const upColor =
    (typeof input.upColor === 'string' && input.upColor.trim()) ||
    (isDark ? DEFAULT_UP_COLOR_DARK : DEFAULT_UP_COLOR_LIGHT);
  const downColor =
    (typeof input.downColor === 'string' && input.downColor.trim()) ||
    (isDark ? DEFAULT_DOWN_COLOR_DARK : DEFAULT_DOWN_COLOR_LIGHT);
  const upBorderColor =
    (typeof input.upBorderColor === 'string' && input.upBorderColor.trim()) ||
    upColor;
  const downBorderColor =
    (typeof input.downBorderColor === 'string' && input.downBorderColor.trim()) ||
    downColor;
  const neutralColor =
    (typeof input.neutralColor === 'string' && input.neutralColor.trim()) ||
    upColor;
  const hollowUp = Boolean(input.hollowUp);
  const wickWidth = Number.isFinite(input.wickWidth)
    ? clamp(Number(input.wickWidth), 0.75, 6)
    : 1.75;
  const borderRadius = Number.isFinite(input.borderRadius)
    ? clamp(Number(input.borderRadius), 0, 12)
    : 2;
  const padding = Number.isFinite(input.padding)
    ? clamp(Number(input.padding), 0.05, 0.85)
    : 0.32;

  const rawList = Array.isArray(ctx.data) ? ctx.data : [];
  const periodCounts = new Map<string, number>();
  const usedIds = new Set<string>();

  const normalized: Array<{
    id: string;
    label: string;
    rawDate: string | number | Date;
    open: number;
    high: number;
    low: number;
    close: number;
    datum: CandlestickDatum;
  }> = [];

  const includeYear = isMultiYearDateSpan(
    rawList.map((row) =>
      row && typeof row === 'object'
        ? (row as Record<string, unknown>)[indexBy] ?? row.date ?? row.x
        : undefined
    )
  );

  for (let i = 0; i < rawList.length; i++) {
    const row = rawList[i];
    if (!row || typeof row !== 'object') continue;
    const open = Number(row.open);
    const high = Number(row.high);
    const low = Number(row.low);
    const close = Number(row.close);
    if (
      !Number.isFinite(open) ||
      !Number.isFinite(high) ||
      !Number.isFinite(low) ||
      !Number.isFinite(close)
    ) {
      continue;
    }

    const rawDate = (row as Record<string, unknown>)[indexBy] ?? row.date ?? row.x ?? i + 1;
    const label = formatPeriodLabel(rawDate, i, ctx, includeYear);
    // Localized dates are display labels. Use the timestamp for selection and data joins.
    const period = rawDate instanceof Date && Number.isFinite(rawDate.getTime())
      ? rawDate.toISOString()
      : label;
    let occurrence = (periodCounts.get(period) ?? 0) + 1;
    let id = occurrence === 1 ? period : `${period}#${occurrence}`;
    while (usedIds.has(id)) id = `${period}#${++occurrence}`;
    periodCounts.set(period, occurrence);
    usedIds.add(id);

    normalized.push({
      id,
      label,
      rawDate: rawDate as string | number | Date,
      open,
      high,
      low,
      close,
      datum: row
    });
  }

  const domainIds = normalized.map((item) => item.id);
  const displayLabels = new Map(normalized.map((item) => [item.id, item.label]));

  let minVal = Infinity;
  let maxVal = -Infinity;
  for (const item of normalized) {
    const lo = Math.min(item.low, item.open, item.close);
    const hi = Math.max(item.high, item.open, item.close);
    if (lo < minVal) minVal = lo;
    if (hi > maxVal) maxVal = hi;
  }

  if (!Number.isFinite(minVal) || !Number.isFinite(maxVal)) {
    minVal = 0;
    maxVal = 100;
  }

  const span = maxVal - minVal;
  const padAmount = span > 0 ? span * 0.06 : Math.max(1, Math.abs(maxVal) * 0.05);
  const valueScaleType = ctx.scaleConfig.y.type === 'log' ? 'log' : 'linear';
  // Additive padding can push a positive logarithmic domain below zero.
  const computedMin = valueScaleType === 'log' ? minVal : minVal - padAmount;
  const computedMax = maxVal + padAmount;

  const explicitMin =
    input.min !== undefined && Number.isFinite(input.min)
      ? Number(input.min)
      : typeof ctx.scaleConfig.y.min === 'number' && Number.isFinite(ctx.scaleConfig.y.min)
        ? ctx.scaleConfig.y.min
        : computedMin;
  const explicitMax =
    input.max !== undefined && Number.isFinite(input.max)
      ? Number(input.max)
      : typeof ctx.scaleConfig.y.max === 'number' && Number.isFinite(ctx.scaleConfig.y.max)
        ? ctx.scaleConfig.y.max
        : computedMax;

  ctx.xScale = buildAxisScale(
    {
      ...ctx.scaleConfig.x,
      type: 'band',
      padding
    },
    domainIds,
    [0, ctx.innerWidth]
  );

  ctx.yScale = buildAxisScale(
    {
      ...ctx.scaleConfig.y,
      type: valueScaleType,
      min: explicitMin,
      max: explicitMax,
      nice: ctx.scaleConfig.y.nice ?? true
    },
    [explicitMin, explicitMax],
    [ctx.innerHeight, 0]
  );

  input.setupThresholds?.(ctx);

  const bandwidth =
    typeof ctx.xScale.bandwidth === 'function' ? ctx.xScale.bandwidth() : 24;
  const bodyWidth =
    input.candleWidth !== undefined &&
    Number.isFinite(input.candleWidth) &&
    Number(input.candleWidth) > 0
      ? Math.min(bandwidth, Math.max(2, Number(input.candleWidth)))
      : Math.min(bandwidth, 36);

  const candles: ComputedCandlestickItemModel[] = normalized.map((item, index) => {
    const bandX = Number(ctx.xScale(item.id) ?? 0);
    const centerX = bandX + bandwidth / 2;
    const bodyX = centerX - bodyWidth / 2;

    const wickHigh = Math.max(item.high, item.open, item.close);
    const wickLow = Math.min(item.low, item.open, item.close);
    const bodyTopVal = Math.max(item.open, item.close);
    const bodyBottomVal = Math.min(item.open, item.close);

    const wickTopY = Number(ctx.yScale(wickHigh));
    const wickBottomY = Number(ctx.yScale(wickLow));
    const rawBodyTopY = Number(ctx.yScale(bodyTopVal));
    const rawBodyBottomY = Number(ctx.yScale(bodyBottomVal));

    const bodyY = Math.min(rawBodyTopY, rawBodyBottomY);
    const bodyHeight = Math.max(2, Math.abs(rawBodyBottomY - rawBodyTopY));

    const direction: CandlestickDirection =
      item.close > item.open ? 'up' : item.close < item.open ? 'down' : 'neutral';
    const change = item.close - item.open;
    const changePercent = item.open !== 0 ? (change / item.open) * 100 : 0;

    const baseColor =
      direction === 'up'
        ? upColor
        : direction === 'down'
          ? downColor
          : neutralColor;
    const baseBorder =
      direction === 'up'
        ? upBorderColor
        : direction === 'down'
          ? downBorderColor
          : neutralColor;

    const threshold = ctx.evaluateThresholds(
      item.close,
      {
        ...item.datum,
        id: item.id,
        category: item.label,
        seriesId: direction,
        value: item.close
      },
      'y',
      baseColor
    );

    if (threshold.matched) {
      input.recordThresholdItem?.(
        {
          id: item.id,
          seriesId: direction,
          category: item.label,
          value: item.close,
          px: centerX,
          py: bodyY,
          width: bodyWidth,
          height: bodyHeight,
          originalColor: baseColor,
          datum: item.datum
        },
        threshold
      );
    }

    const effectiveColor: string =
      (threshold.matched && threshold.effectiveColor) || baseColor;
    const effectiveBorder: string =
      (threshold.matched && threshold.style.stroke) ||
      (threshold.matched ? effectiveColor : baseBorder);
    const hollow = hollowUp && direction === 'up';

    return {
      id: item.id,
      index,
      total: normalized.length,
      label: item.label,
      rawDate: item.rawDate,
      open: item.open,
      high: item.high,
      low: item.low,
      close: item.close,
      change,
      changePercent,
      direction,
      centerX,
      bodyX,
      bodyY,
      bodyWidth,
      bodyHeight,
      wickTopY: Math.min(wickTopY, wickBottomY),
      wickBottomY: Math.max(wickTopY, wickBottomY),
      wickWidth: Math.min(wickWidth, bandwidth),
      borderRadius,
      fillColor: hollow ? ctx.theme.background : effectiveColor,
      borderColor: effectiveBorder,
      hollow,
      threshold,
      datum: item.datum
    };
  });

  return {
    candles,
    displayLabels,
    indexBy,
    upColor,
    downColor,
    upBorderColor,
    downBorderColor,
    neutralColor,
    hollowUp,
    wickWidth,
    borderRadius,
    padding,
    innerWidth: ctx.innerWidth,
    innerHeight: ctx.innerHeight,
    xTitle: input.xTitle,
    yTitle: input.yTitle
  };
}
