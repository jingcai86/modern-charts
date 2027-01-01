import { area, line } from 'd3';
import { buildAxisScale, getScalePosition } from '../core/scale-manager';
import { createOrdinalColorScale } from '../core/theme';
import type {
  ChartRenderContext,
  LineCrosshairType,
  LineSeries,
  LineStrokeStyle,
  ScatterSymbolType,
  ThresholdEvaluationResult,
  ThresholdMatchedItem
} from '../core/types';

import { getD3CurveFactory } from './line-geometry';

export { computeLineTransitionFrame, getD3CurveFactory, interpolateLineFrame } from './line-geometry';
export type { InterpolatedLineFrame, LinePointCoord, LineSeriesTransitionFrame } from './line-geometry';

export interface ComputedLinePointModel {
  id: string;
  globalIndex: number;
  pointIndex: number;
  totalPoints: number;
  seriesId: string;
  originalColor: string;
  color: string;
  xValue: any;
  yValue: number;
  y0Value: number;
  px: number;
  py: number;
  py0: number;
  radius: number;
  borderWidth: number;
  symbol: ScatterSymbolType;
  defined: boolean;
  label: string;
  threshold: ThresholdEvaluationResult;
  raw: any;
}

export interface ComputedLineSeriesModel {
  id: string;
  index: number;
  color: string;
  linePathD: string;
  areaPathD: string;
  strokeWidth: number;
  lineStyle: LineStrokeStyle;
  strokeDasharray?: string;
  areaOpacity: number;
  symbol: ScatterSymbolType;
  hasThresholdMatches: boolean;
  points: ComputedLinePointModel[];
  /** First defined point holding the series minimum (only computed when `showMin` is on). */
  minPoint?: ComputedLinePointModel;
  /** First defined point holding the series maximum (only computed when `showMax` is on). */
  maxPoint?: ComputedLinePointModel;
}

export interface LineChartModel {
  series: ComputedLineSeriesModel[];
  curve: string;
  enableArea: boolean;
  areaBaselineValue?: number;
  lineStyle: LineStrokeStyle;
  symbol: ScatterSymbolType;
  pointBorderWidth: number;
  stacked: boolean;
  connectNulls: boolean;
  crosshairType: LineCrosshairType;
  enablePointLabels: boolean;
  showMax: boolean;
  showMin: boolean;
  enableSlices: boolean;
  xTitle?: string;
  yTitle?: string;
}

export interface LineModelInput {
  curve: string;
  enableArea: boolean;
  areaOpacity: number;
  areaBaselineValue?: number;
  lineWidth: number;
  lineStyle?: LineStrokeStyle;
  pointSize: number;
  pointBorderWidth?: number;
  symbol?: ScatterSymbolType;
  stacked?: boolean;
  connectNulls?: boolean;
  crosshairType?: LineCrosshairType;
  enablePointLabels: boolean;
  showMax?: boolean;
  showMin?: boolean;
  enableSlices: boolean;
  xTitle?: string;
  yTitle?: string;
  setupThresholds: (ctx: ChartRenderContext<LineSeries[]>) => void;
  recordThresholdItem?: (
    item: Omit<
      ThresholdMatchedItem,
      | 'effectiveColor'
      | 'isUnderThreshold'
      | 'isAboveThreshold'
      | 'matchedMarkerIds'
      | 'style'
    >,
    evalResult: ThresholdEvaluationResult
  ) => ThresholdMatchedItem;
}

function resolveLineDasharray(style: LineStrokeStyle): string | undefined {
  if (style === 'dashed') return '8 5';
  if (style === 'dotted') return '2 4';
  return undefined;
}

/**
 * Pure Model Layer for `<mc-line-chart>`.
 * Computes D3 scales, path strings (`linePathD`, `areaPathD`), point coordinates,
 * and threshold evaluations without touching the DOM.
 */
export function computeLineChartModel(
  ctx: ChartRenderContext<LineSeries[]>,
  input: LineModelInput
): LineChartModel {
  const seriesList = Array.isArray(ctx.data) ? ctx.data : [];
  const allX: any[] = [];
  const allY: number[] = [];

  const isDefinedY = (v: unknown): boolean =>
    v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v));

  seriesList.forEach((s) => {
    (s.data ?? []).forEach((pt) => {
      if (!pt) return;
      allX.push(pt.x);
      if (isDefinedY(pt.y)) {
        allY.push(Number(pt.y));
      }
    });
  });

  const stacked =
    input.stacked === true || ctx.scaleConfig.y.stacked === true;
  const connectNulls = input.connectNulls !== false;
  const defaultLineStyle: LineStrokeStyle = input.lineStyle ?? 'solid';
  const defaultSymbol: ScatterSymbolType = input.symbol ?? 'circle';
  const pointBorderWidth = Number.isFinite(input.pointBorderWidth)
    ? Math.max(0, Number(input.pointBorderWidth))
    : 2.2;
  const crosshairType: LineCrosshairType = input.crosshairType ?? 'x';
  const xTotals = new Map<string, number>();

  if (stacked) {
    seriesList.forEach((s) => {
      (s.data ?? []).forEach((pt) => {
        if (!pt || !isDefinedY(pt.y)) return;
        const key = String(pt.x);
        const prev = xTotals.get(key) ?? 0;
        xTotals.set(key, prev + Number(pt.y));
      });
    });
    if (ctx.scaleConfig.y.type !== 'log') {
      allY.push(0);
    }
    allY.push(...Array.from(xTotals.values()));
  } else if (
    ctx.scaleConfig.y.min === 'auto' &&
    ctx.scaleConfig.y.type !== 'log'
  ) {
    const minVal = allY.length > 0 ? Math.min(...allY) : 0;
    if (minVal >= 0) allY.push(0);
  }
  if (
    input.areaBaselineValue !== undefined &&
    Number.isFinite(input.areaBaselineValue)
  ) {
    allY.push(Number(input.areaBaselineValue));
  }

  ctx.xScale = buildAxisScale(ctx.scaleConfig.x, allX, [0, ctx.innerWidth]);
  ctx.yScale = buildAxisScale(ctx.scaleConfig.y, allY, [ctx.innerHeight, 0]);
  ctx.colorScale = createOrdinalColorScale(
    ctx.theme,
    seriesList.map((s) => s.id)
  );

  input.setupThresholds(ctx);

  const curveFactory = getD3CurveFactory(input.curve);
  const baseRadius = input.pointSize / 2;
  const totalPoints = seriesList.reduce(
    (acc, s) =>
      acc + (s.data ?? []).filter((pt) => pt && isDefinedY(pt.y)).length,
    0
  );
  let globalIndex = 0;

  const defaultBaselineVal =
    input.areaBaselineValue !== undefined &&
    Number.isFinite(input.areaBaselineValue)
      ? Number(input.areaBaselineValue)
      : (ctx.yScale.domain()[0] ?? 0);

  const runningStack = new Map<string, number>();
  const series: ComputedLineSeriesModel[] = seriesList.map((s, sIdx) => {
    const baseColor = s.color || ctx.colorScale(s.id);
    const seriesLineStyle: LineStrokeStyle = s.lineStyle ?? defaultLineStyle;
    const seriesSymbol: ScatterSymbolType = s.symbol ?? defaultSymbol;

    const points: ComputedLinePointModel[] = (s.data ?? []).map((pt, ptIdx) => {
      const defined = Boolean(pt && isDefinedY(pt.y));
      const rawY = defined ? Number(pt.y) : 0;
      const key = String(pt?.x ?? ptIdx);
      const y0 = stacked ? runningStack.get(key) ?? 0 : defaultBaselineVal;
      const yVal = stacked ? y0 + rawY : rawY;
      if (stacked && defined) runningStack.set(key, yVal);

      const px = getScalePosition(ctx.xScale, pt.x);
      const py = getScalePosition(ctx.yScale, yVal);
      const py0 = getScalePosition(
        ctx.yScale,
        stacked ? y0 : defaultBaselineVal
      );

      const evalResult = defined
        ? ctx.evaluateThresholds(
            rawY,
            { ...pt, seriesId: s.id, x: pt.x, y: rawY },
            'y',
            baseColor
          )
        : {
            matched: false,
            isUnderThreshold: false,
            isAboveThreshold: false,
            matchedMarkers: [],
            matchedMarkerIds: [],
            effectiveColor: baseColor,
            style: {}
          };
      const effectiveColor = evalResult.effectiveColor || baseColor;

      if (defined) {
        input.recordThresholdItem?.(
          {
            id: `${s.id}-${pt.x}`,
            seriesId: s.id,
            category: String(pt.x),
            value: rawY,
            px,
            py,
            originalColor: baseColor,
            datum: { ...pt, seriesId: s.id, x: pt.x, y: rawY }
          },
          evalResult
        );
      }

      const itemModel: ComputedLinePointModel = {
        id: `${s.id}-${pt.x}`,
        globalIndex: defined ? globalIndex++ : -1,
        pointIndex: ptIdx,
        totalPoints,
        seriesId: s.id,
        originalColor: baseColor,
        color: effectiveColor,
        xValue: pt.x,
        yValue: defined ? rawY : Number.NaN,
        y0Value: y0,
        px,
        py,
        py0,
        radius: defined ? (evalResult.style.radius ?? baseRadius) : 0,
        borderWidth: pointBorderWidth,
        symbol: seriesSymbol,
        defined,
        label:
          pt.label !== undefined
            ? String(pt.label)
            : defined
              ? String(rawY)
              : '',
        threshold: evalResult,
        raw: pt
      };
      return itemModel;
    });

    // Issue #381: locate first-occurrence min/max points for extreme value labels
    let minPoint: ComputedLinePointModel | undefined;
    let maxPoint: ComputedLinePointModel | undefined;
    if (input.showMin === true || input.showMax === true) {
      for (const p of points) {
        if (!p.defined) continue;
        if (!minPoint || p.yValue < minPoint.yValue) minPoint = p;
        if (!maxPoint || p.yValue > maxPoint.yValue) maxPoint = p;
      }
    }

    const pathPoints = connectNulls
      ? points.filter((p) => p.defined)
      : points;

    const lineGen = line<ComputedLinePointModel>()
      .defined((d) => d.defined)
      .x((d) => d.px)
      .y((d) => d.py)
      .curve(curveFactory);

    const areaGen = area<ComputedLinePointModel>()
      .defined((d) => d.defined)
      .x((d) => d.px)
      .y0((d) => d.py0)
      .y1((d) => d.py)
      .curve(curveFactory);

    return {
      id: s.id,
      index: sIdx,
      color: baseColor,
      linePathD: pathPoints.length > 0 ? lineGen(pathPoints) || '' : '',
      areaPathD: pathPoints.length > 0 ? areaGen(pathPoints) || '' : '',
      strokeWidth: input.lineWidth,
      lineStyle: seriesLineStyle,
      strokeDasharray: resolveLineDasharray(seriesLineStyle),
      areaOpacity: input.areaOpacity,
      symbol: seriesSymbol,
      hasThresholdMatches: points.some((p) => p.defined && p.threshold.matched),
      points,
      minPoint,
      maxPoint
    };
  });

  return {
    series,
    curve: input.curve,
    enableArea: input.enableArea,
    areaBaselineValue: input.areaBaselineValue,
    lineStyle: defaultLineStyle,
    symbol: defaultSymbol,
    pointBorderWidth,
    stacked,
    connectNulls,
    crosshairType,
    enablePointLabels: input.enablePointLabels,
    showMax: input.showMax === true,
    showMin: input.showMin === true,
    enableSlices: input.enableSlices,
    xTitle: input.xTitle,
    yTitle: input.yTitle
  };
}
