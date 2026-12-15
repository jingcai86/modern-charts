import { buildAxisScale } from '../core/scale-manager';
import { createOrdinalColorScale } from '../core/theme';
import type {
  BoxplotDatum,
  BoxplotLayout,
  ChartRenderContext,
  ThresholdEvaluationResult,
  ThresholdMatchedItem
} from '../core/types';

export interface BoxplotLineSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface BoxplotRectBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ComputedBoxplotItemModel {
  id: string;
  index: number;
  total: number;
  category: string;
  label: string;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  iqr: number;
  outliers: number[];
  outlierCount: number;
  isHorizontal: boolean;
  bandCenter: number;
  boxThickness: number;
  capSpan: number;
  boxX: number;
  boxY: number;
  boxWidth: number;
  boxHeight: number;
  medianLine: BoxplotLineSegment;
  lowerStem: BoxplotLineSegment;
  upperStem: BoxplotLineSegment;
  lowerCap: BoxplotLineSegment;
  upperCap: BoxplotLineSegment;
  hitRect: BoxplotRectBounds;
  whiskerMinPos: number;
  whiskerMaxPos: number;
  medianPos: number;
  color: string;
  borderColor: string;
  fillOpacity: number;
  borderWidth: number;
  whiskerWidth: number;
  medianWidth: number;
  borderRadius: number;
  threshold: ThresholdEvaluationResult;
  datum: BoxplotDatum;
}

export interface ComputedBoxplotOutlierModel {
  id: string;
  boxId: string;
  category: string;
  label: string;
  boxIndex: number;
  outlierIndex: number;
  index: number;
  total: number;
  value: number;
  cx: number;
  cy: number;
  radius: number;
  color: string;
  isAbove: boolean;
  isBelow: boolean;
  isHorizontal: boolean;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  iqr: number;
  datum: BoxplotDatum;
}

export interface BoxplotChartModel {
  boxes: ComputedBoxplotItemModel[];
  outliers: ComputedBoxplotOutlierModel[];
  displayLabels: ReadonlyMap<string, string>;
  layout: BoxplotLayout;
  indexBy: string;
  padding: number;
  boxFillOpacity: number;
  boxBorderWidth: number;
  whiskerWidth: number;
  whiskerCapRatio: number;
  medianWidth: number;
  borderRadius: number;
  showOutliers: boolean;
  outlierRadius: number;
  enableLabels: boolean;
  innerWidth: number;
  innerHeight: number;
  xTitle?: string;
  yTitle?: string;
}

export interface BoxplotModelInput {
  indexBy?: string;
  layout?: BoxplotLayout;
  padding?: number;
  boxWidth?: number;
  boxFillOpacity?: number;
  boxBorderWidth?: number;
  whiskerWidth?: number;
  whiskerCapRatio?: number;
  medianWidth?: number;
  borderRadius?: number;
  showOutliers?: boolean;
  outlierRadius?: number;
  enableLabels?: boolean;
  min?: number;
  max?: number;
  xTitle?: string;
  yTitle?: string;
  setupThresholds?: (ctx: ChartRenderContext<BoxplotDatum[]>) => void;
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

function resolveCategoryLabel(
  row: BoxplotDatum,
  indexBy: string,
  index: number
): { category: string; label: string } {
  const rawCategory =
    (row as Record<string, unknown>)[indexBy] ??
    row.category ??
    (row as Record<string, unknown>).id ??
    row.label ??
    `Group ${index + 1}`;
  const category =
    rawCategory === undefined || rawCategory === null || rawCategory === ''
      ? `Group ${index + 1}`
      : String(rawCategory);
  const label =
    typeof row.label === 'string' && row.label.trim().length > 0
      ? row.label.trim()
      : category;
  return { category, label };
}

/**
 * Pure Model Layer for `<mc-boxplot-chart>`.
 * Computes categorical band scale + padded numeric value scale across five-number
 * summaries and outliers for both vertical and horizontal layouts.
 */
export function computeBoxplotChartModel(
  ctx: ChartRenderContext<BoxplotDatum[]>,
  input: BoxplotModelInput = {}
): BoxplotChartModel {
  const indexBy = input.indexBy || 'category';
  const layout: BoxplotLayout =
    input.layout === 'horizontal' ? 'horizontal' : 'vertical';
  const isHorizontal = layout === 'horizontal';

  const padding = Number.isFinite(input.padding)
    ? clamp(Number(input.padding), 0.05, 0.85)
    : 0.36;
  const boxFillOpacity = Number.isFinite(input.boxFillOpacity)
    ? clamp(Number(input.boxFillOpacity), 0, 1)
    : 0.32;
  const boxBorderWidth = Number.isFinite(input.boxBorderWidth)
    ? clamp(Number(input.boxBorderWidth), 0.5, 6)
    : 1.75;
  const whiskerWidth = Number.isFinite(input.whiskerWidth)
    ? clamp(Number(input.whiskerWidth), 0.75, 6)
    : 1.75;
  const whiskerCapRatio = Number.isFinite(input.whiskerCapRatio)
    ? clamp(Number(input.whiskerCapRatio), 0, 1)
    : 0.55;
  const medianWidth = Number.isFinite(input.medianWidth)
    ? clamp(Number(input.medianWidth), 1, 6)
    : 2.5;
  const borderRadius = Number.isFinite(input.borderRadius)
    ? clamp(Number(input.borderRadius), 0, 12)
    : 3;
  const showOutliers = input.showOutliers !== false;
  const outlierRadius = Number.isFinite(input.outlierRadius)
    ? clamp(Number(input.outlierRadius), 1.5, 12)
    : 4;
  const enableLabels = input.enableLabels === true;

  const rawList = Array.isArray(ctx.data) ? ctx.data : [];
  const idCounts = new Map<string, number>();
  const usedIds = new Set<string>();

  const normalized: Array<{
    id: string;
    category: string;
    label: string;
    min: number;
    q1: number;
    median: number;
    q3: number;
    max: number;
    iqr: number;
    outliers: number[];
    customColor?: string;
    datum: BoxplotDatum;
  }> = [];

  for (let i = 0; i < rawList.length; i++) {
    const row = rawList[i];
    if (!row || typeof row !== 'object') continue;
    const min = Number(row.min);
    const q1 = Number(row.q1);
    const median = Number(row.median);
    const q3 = Number(row.q3);
    const max = Number(row.max);
    if (
      !Number.isFinite(min) ||
      !Number.isFinite(q1) ||
      !Number.isFinite(median) ||
      !Number.isFinite(q3) ||
      !Number.isFinite(max)
    ) {
      continue;
    }
    // A five-number summary is order-independent input: clients occasionally
    // hand over swapped quartiles, and drawing q1 > q3 produces an inverted,
    // misleading box. Sort the five values onto their slots so the box always
    // renders min ≤ q1 ≤ median ≤ q3 ≤ max. Well-formed rows are untouched.
    const [minN, q1N, medianN, q3N, maxN] = [min, q1, median, q3, max].sort(
      (a, b) => a - b
    );

    const { category, label } = resolveCategoryLabel(row, indexBy, i);
    let occurrence = (idCounts.get(category) ?? 0) + 1;
    let id = occurrence === 1 ? category : `${category}#${occurrence}`;
    while (usedIds.has(id)) id = `${category}#${++occurrence}`;
    idCounts.set(category, occurrence);
    usedIds.add(id);

    const outliers = Array.isArray(row.outliers)
      ? row.outliers
          .map((v) => Number(v))
          .filter((v) => Number.isFinite(v))
      : [];

    const customColor =
      typeof row.color === 'string' && row.color.trim().length > 0
        ? row.color.trim()
        : undefined;

    normalized.push({
      id,
      category,
      label,
      min: minN,
      q1: q1N,
      median: medianN,
      q3: q3N,
      max: maxN,
      iqr: Math.max(0, q3N - q1N),
      outliers,
      customColor,
      datum: row
    });
  }

  const domainIds = normalized.map((item) => item.id);
  const displayLabels = new Map(normalized.map((item) => [item.id, item.label]));

  let minVal = Infinity;
  let maxVal = -Infinity;
  for (const item of normalized) {
    const lo = Math.min(item.min, item.q1, item.median, item.q3, item.max);
    const hi = Math.max(item.min, item.q1, item.median, item.q3, item.max);
    if (lo < minVal) minVal = lo;
    if (hi > maxVal) maxVal = hi;
    if (showOutliers) {
      for (const outlier of item.outliers) {
        if (outlier < minVal) minVal = outlier;
        if (outlier > maxVal) maxVal = outlier;
      }
    }
  }

  if (!Number.isFinite(minVal) || !Number.isFinite(maxVal)) {
    minVal = 0;
    maxVal = 100;
  }

  const span = maxVal - minVal;
  const padAmount = span > 0 ? span * 0.08 : Math.max(1, Math.abs(maxVal) * 0.08);
  const computedMin = minVal - padAmount;
  const computedMax = maxVal + padAmount;

  const valueScaleCfg = isHorizontal ? ctx.scaleConfig.x : ctx.scaleConfig.y;
  const bandScaleCfg = isHorizontal ? ctx.scaleConfig.y : ctx.scaleConfig.x;

  const valueScaleType =
    valueScaleCfg.type === 'log' ||
    valueScaleCfg.type === 'symlog' ||
    valueScaleCfg.type === 'sqrt'
      ? valueScaleCfg.type
      : 'linear';

  const explicitMin =
    input.min !== undefined && Number.isFinite(input.min)
      ? Number(input.min)
      : typeof valueScaleCfg.min === 'number' && Number.isFinite(valueScaleCfg.min)
        ? valueScaleCfg.min
        : valueScaleType === 'log'
          ? (minVal > 0 ? minVal : 0.0001)
          : computedMin;
  const explicitMax =
    input.max !== undefined && Number.isFinite(input.max)
      ? Number(input.max)
      : typeof valueScaleCfg.max === 'number' && Number.isFinite(valueScaleCfg.max)
        ? valueScaleCfg.max
        : computedMax;

  if (isHorizontal) {
    ctx.xScale = buildAxisScale(
      {
        ...valueScaleCfg,
        type: valueScaleType,
        min: explicitMin,
        max: explicitMax,
        nice: valueScaleCfg.nice ?? true
      },
      [explicitMin, explicitMax],
      [0, ctx.innerWidth]
    );
    ctx.yScale = buildAxisScale(
      {
        ...bandScaleCfg,
        type: 'band',
        padding
      },
      domainIds,
      [0, ctx.innerHeight]
    );
  } else {
    ctx.xScale = buildAxisScale(
      {
        ...bandScaleCfg,
        type: 'band',
        padding
      },
      domainIds,
      [0, ctx.innerWidth]
    );
    ctx.yScale = buildAxisScale(
      {
        ...valueScaleCfg,
        type: valueScaleType,
        min: explicitMin,
        max: explicitMax,
        nice: valueScaleCfg.nice ?? true
      },
      [explicitMin, explicitMax],
      [ctx.innerHeight, 0]
    );
  }

  ctx.colorScale = createOrdinalColorScale(ctx.theme, domainIds);
  input.setupThresholds?.(ctx);

  const bandScale = isHorizontal ? ctx.yScale : ctx.xScale;
  const valueScale = isHorizontal ? ctx.xScale : ctx.yScale;
  const bandwidth =
    typeof bandScale.bandwidth === 'function' ? bandScale.bandwidth() : 36;

  const boxThickness =
    input.boxWidth !== undefined &&
    Number.isFinite(input.boxWidth) &&
    Number(input.boxWidth) > 0
      ? clamp(Number(input.boxWidth), 6, Math.max(6, bandwidth))
      : clamp(bandwidth, 10, 56);
  const capSpan = boxThickness * whiskerCapRatio;
  const halfBox = boxThickness / 2;
  const halfCap = capSpan / 2;

  const valueAxis: 'x' | 'y' = isHorizontal ? 'x' : 'y';
  const boxes: ComputedBoxplotItemModel[] = [];
  const rawOutliers: Array<Omit<ComputedBoxplotOutlierModel, 'index' | 'total'>> = [];

  normalized.forEach((item, index) => {
    const bandStart = Number(bandScale(item.id) ?? 0);
    const bandCenter = bandStart + bandwidth / 2;

    const whiskerLowVal = Math.min(item.min, item.q1, item.median, item.q3, item.max);
    const whiskerHighVal = Math.max(item.min, item.q1, item.median, item.q3, item.max);
    const boxLowVal = Math.min(item.q1, item.q3);
    const boxHighVal = Math.max(item.q1, item.q3);

    const minPos = Number(valueScale(whiskerLowVal));
    const q1Pos = Number(valueScale(boxLowVal));
    const medianPos = Number(valueScale(item.median));
    const q3Pos = Number(valueScale(boxHighVal));
    const maxPos = Number(valueScale(whiskerHighVal));

    const baseColor = item.customColor || ctx.colorScale(item.id);
    const threshold = ctx.evaluateThresholds(
      item.median,
      {
        ...item.datum,
        id: item.id,
        category: item.label,
        seriesId: item.label,
        value: item.median,
        min: item.min,
        q1: item.q1,
        median: item.median,
        q3: item.q3,
        max: item.max,
        iqr: item.iqr
      },
      valueAxis,
      baseColor
    );

    const effectiveColor =
      (threshold.matched && threshold.effectiveColor) || baseColor;
    const effectiveBorder =
      (threshold.matched && threshold.style.stroke) || effectiveColor;

    let boxX: number;
    let boxY: number;
    let boxWidth: number;
    let boxHeight: number;
    let medianLine: BoxplotLineSegment;
    let lowerStem: BoxplotLineSegment;
    let upperStem: BoxplotLineSegment;
    let lowerCap: BoxplotLineSegment;
    let upperCap: BoxplotLineSegment;
    let hitRect: BoxplotRectBounds;

    if (isHorizontal) {
      const boxStartX = Math.min(q1Pos, q3Pos);
      const rawBoxW = Math.abs(q3Pos - q1Pos);
      boxWidth = Math.max(2, rawBoxW);
      boxX = rawBoxW < 2 ? (q1Pos + q3Pos) / 2 - 1 : boxStartX;
      boxY = bandCenter - halfBox;
      boxHeight = boxThickness;

      const boxRightX = boxX + boxWidth;
      const whiskerLeftX = Math.min(minPos, maxPos);
      const whiskerRightX = Math.max(minPos, maxPos);

      medianLine = {
        x1: medianPos,
        y1: boxY,
        x2: medianPos,
        y2: boxY + boxHeight
      };
      lowerStem = {
        x1: whiskerLeftX,
        y1: bandCenter,
        x2: boxX,
        y2: bandCenter
      };
      upperStem = {
        x1: boxRightX,
        y1: bandCenter,
        x2: whiskerRightX,
        y2: bandCenter
      };
      lowerCap = {
        x1: whiskerLeftX,
        y1: bandCenter - halfCap,
        x2: whiskerLeftX,
        y2: bandCenter + halfCap
      };
      upperCap = {
        x1: whiskerRightX,
        y1: bandCenter - halfCap,
        x2: whiskerRightX,
        y2: bandCenter + halfCap
      };

      const hitH = Math.max(boxThickness + 8, 20);
      const hitW = Math.max(16, whiskerRightX - whiskerLeftX + 8);
      hitRect = {
        x: whiskerLeftX - 4,
        y: bandCenter - hitH / 2,
        width: hitW,
        height: hitH
      };
    } else {
      const boxStartY = Math.min(q1Pos, q3Pos);
      const rawBoxH = Math.abs(q1Pos - q3Pos);
      boxHeight = Math.max(2, rawBoxH);
      boxY = rawBoxH < 2 ? (q1Pos + q3Pos) / 2 - 1 : boxStartY;
      boxX = bandCenter - halfBox;
      boxWidth = boxThickness;

      const boxBottomY = boxY + boxHeight;
      const whiskerTopY = Math.min(minPos, maxPos);
      const whiskerBottomY = Math.max(minPos, maxPos);

      medianLine = {
        x1: boxX,
        y1: medianPos,
        x2: boxX + boxWidth,
        y2: medianPos
      };
      lowerStem = {
        x1: bandCenter,
        y1: boxBottomY,
        x2: bandCenter,
        y2: whiskerBottomY
      };
      upperStem = {
        x1: bandCenter,
        y1: whiskerTopY,
        x2: bandCenter,
        y2: boxY
      };
      lowerCap = {
        x1: bandCenter - halfCap,
        y1: whiskerBottomY,
        x2: bandCenter + halfCap,
        y2: whiskerBottomY
      };
      upperCap = {
        x1: bandCenter - halfCap,
        y1: whiskerTopY,
        x2: bandCenter + halfCap,
        y2: whiskerTopY
      };

      const hitW = Math.max(boxThickness + 8, 20);
      const hitH = Math.max(16, whiskerBottomY - whiskerTopY + 8);
      hitRect = {
        x: bandCenter - hitW / 2,
        y: whiskerTopY - 4,
        width: hitW,
        height: hitH
      };
    }

    if (threshold.matched) {
      input.recordThresholdItem?.(
        {
          id: item.id,
          seriesId: item.label,
          category: item.label,
          value: item.median,
          px: isHorizontal ? medianPos : bandCenter,
          py: isHorizontal ? bandCenter : medianPos,
          width: boxWidth,
          height: boxHeight,
          originalColor: baseColor,
          datum: item.datum
        },
        threshold
      );
    }

    boxes.push({
      id: item.id,
      index,
      total: normalized.length,
      category: item.category,
      label: item.label,
      min: item.min,
      q1: item.q1,
      median: item.median,
      q3: item.q3,
      max: item.max,
      iqr: item.iqr,
      outliers: item.outliers,
      outlierCount: item.outliers.length,
      isHorizontal,
      bandCenter,
      boxThickness,
      capSpan,
      boxX,
      boxY,
      boxWidth,
      boxHeight,
      medianLine,
      lowerStem,
      upperStem,
      lowerCap,
      upperCap,
      hitRect,
      whiskerMinPos: minPos,
      whiskerMaxPos: maxPos,
      medianPos,
      color: effectiveColor,
      borderColor: effectiveBorder,
      fillOpacity: boxFillOpacity,
      borderWidth: boxBorderWidth,
      whiskerWidth,
      medianWidth,
      borderRadius,
      threshold,
      datum: item.datum
    });

    if (showOutliers && item.outliers.length > 0) {
      item.outliers.forEach((outlierVal, outlierIndex) => {
        const valPos = Number(valueScale(outlierVal));
        if (!Number.isFinite(valPos)) return;
        let id = `${item.id}::outlier-${outlierIndex}`;
        while (usedIds.has(id)) id += '#';
        usedIds.add(id);
        rawOutliers.push({
          id,
          boxId: item.id,
          category: item.category,
          label: item.label,
          boxIndex: index,
          outlierIndex,
          value: outlierVal,
          cx: isHorizontal ? valPos : bandCenter,
          cy: isHorizontal ? bandCenter : valPos,
          radius: outlierRadius,
          color: effectiveBorder,
          isAbove: outlierVal > whiskerHighVal,
          isBelow: outlierVal < whiskerLowVal,
          isHorizontal,
          min: item.min,
          q1: item.q1,
          median: item.median,
          q3: item.q3,
          max: item.max,
          iqr: item.iqr,
          datum: item.datum
        });
      });
    }
  });

  const outliers: ComputedBoxplotOutlierModel[] = rawOutliers.map((o, idx) => ({
    ...o,
    index: idx,
    total: rawOutliers.length
  }));

  return {
    boxes,
    outliers,
    displayLabels,
    layout,
    indexBy,
    padding,
    boxFillOpacity,
    boxBorderWidth,
    whiskerWidth,
    whiskerCapRatio,
    medianWidth,
    borderRadius,
    showOutliers,
    outlierRadius,
    enableLabels,
    innerWidth: ctx.innerWidth,
    innerHeight: ctx.innerHeight,
    xTitle: input.xTitle,
    yTitle: input.yTitle
  };
}
