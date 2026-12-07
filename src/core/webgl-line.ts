import { line as d3Line, type CurveFactory } from 'd3';
import { getD3CurveFactory } from '../models/line-geometry';
import {
  computePartialClipPlan,
  type PartialClipPlan,
  type PixelInterval
} from './threshold-clip';
import type {
  ChartRenderContext,
  LineSeries,
  ScatterSymbolType
} from './types';
import type {
  ComputedLinePointModel,
  ComputedLineSeriesModel,
  LineChartModel
} from '../models/line.model';
import type { WebGLLineRenderOptions } from './webgl-renderer.types';

export {
  LINE_AREA_FRAG,
  LINE_AREA_VERT,
  LINE_SEG_FRAG,
  LINE_SEG_VERT,
  type LineAreaProgramHandles,
  type LineSegProgramHandles
} from './webgl-line-shaders';
export {
  mountLineWebGLInteraction,
  registerLineWebGLSelection,
  type ResolvePlotCoordsFn
} from './webgl-line-interaction';

const SMOOTH_SUBDIVISION_POINT_LIMIT = 1500;
const UNCLIPPED_BOUND = 1e6;
const UNCLIPPED_CLIP_BOUNDS: readonly [number, number, number, number] = [
  -UNCLIPPED_BOUND,
  -UNCLIPPED_BOUND,
  UNCLIPPED_BOUND,
  UNCLIPPED_BOUND
];

export type LineNormalizedRgba = readonly [number, number, number, number];

export type ResolveRgbaFn = (
  rawColor: string,
  cache: Map<string, LineNormalizedRgba>,
  opacityMultiplier?: number
) => LineNormalizedRgba;

export interface LineWebGLGeometry {
  areaTop: Float32Array;
  areaBotAlpha: Float32Array;
  areaColor: Float32Array;
  areaGroup: Float32Array;
  areaClipBounds: Float32Array;
  areaGradY: Float32Array;
  areaCount: number;
  segPoints: Float32Array;
  segColor: Float32Array;
  segStyle: Float32Array;
  segGroup: Float32Array;
  segClipBounds: Float32Array;
  segCount: number;
  pointPosRadRot: Float32Array;
  pointFill: Float32Array;
  pointStroke: Float32Array;
  pointSymbol: Float32Array;
  pointGroup: Float32Array;
  pointCount: number;
  pointStrokeWidth: number;
  groupNames: string[];
}

interface SampledVertex {
  px: number;
  py: number;
  py0: number;
}

interface AreaBandSpec {
  color: string;
  topAlpha: number;
  botAlpha: number;
  clipBounds: readonly [number, number, number, number];
  axis: 'x' | 'y' | null;
  interval: PixelInterval | null;
}

interface LineBandSpec {
  color: string;
  strokeWidth: number;
  strokeOpacity: number;
  dashLen: number;
  gapLen: number;
  clipBounds: readonly [number, number, number, number];
  axis: 'x' | 'y' | null;
  interval: PixelInterval | null;
}

function parseDashPattern(raw?: string): [number, number] {
  if (!raw) return [0, 0];
  const nums = raw
    .trim()
    .split(/[\s,]+/)
    .map((tok) => Number.parseFloat(tok))
    .filter((n) => Number.isFinite(n) && n >= 0);
  if (nums.length === 0) return [0, 0];
  if (nums.length === 1) return [nums[0], nums[0]];
  return [nums[0], nums[1]];
}

function collectContiguousRuns(
  points: readonly ComputedLinePointModel[],
  connectNulls: boolean
): ComputedLinePointModel[][] {
  const runs: ComputedLinePointModel[][] = [];
  if (connectNulls) {
    const run = points.filter(
      (p) => p.defined && Number.isFinite(p.px) && Number.isFinite(p.py)
    );
    if (run.length > 0) runs.push(run);
    return runs;
  }
  let current: ComputedLinePointModel[] = [];
  for (const pt of points) {
    if (pt.defined && Number.isFinite(pt.px) && Number.isFinite(pt.py)) {
      current.push(pt);
    } else if (current.length > 0) {
      runs.push(current);
      current = [];
    }
  }
  if (current.length > 0) runs.push(current);
  return runs;
}

function expandStepVertices(
  base: readonly SampledVertex[],
  curve: string
): SampledVertex[] {
  const out: SampledVertex[] = [base[0]];
  for (let i = 0; i < base.length - 1; i++) {
    const a = base[i];
    const b = base[i + 1];
    if (curve === 'stepAfter') {
      out.push({ ...a, px: b.px }, b);
    } else if (curve === 'stepBefore') {
      out.push({ ...b, px: a.px }, b);
    } else {
      const midX = (a.px + b.px) * 0.5;
      out.push({ ...a, px: midX }, { ...b, px: midX });
    }
  }
  if (curve === 'step') {
    out.push(base[base.length - 1]);
  }
  return out;
}

export function sampleD3CurveCoords(
  coords: ReadonlyArray<{ x: number; y: number }>,
  curve: string | CurveFactory,
  forcedSteps?: readonly number[]
): { pts: Array<{ x: number; y: number }>; spanSteps: number[] } {
  const factory = typeof curve === 'string' ? getD3CurveFactory(curve) : curve;
  const pts: Array<{ x: number; y: number }> = [];
  const spanSteps: number[] = [];
  let curX = coords[0].x;
  let curY = coords[0].y;
  let spanIdx = 0;

  const recorder = {
    moveTo(x: number, y: number) {
      curX = x;
      curY = y;
      pts.push({ x, y });
    },
    lineTo(x: number, y: number) {
      curX = x;
      curY = y;
      pts.push({ x, y });
    },
    bezierCurveTo(
      cx1: number,
      cy1: number,
      cx2: number,
      cy2: number,
      x: number,
      y: number
    ) {
      const x0 = curX;
      const y0 = curY;
      const chord = Math.hypot(x - x0, y - y0);
      const steps =
        forcedSteps?.[spanIdx] ??
        Math.min(16, Math.max(4, Math.ceil(chord / 8)));
      spanSteps.push(steps);
      spanIdx++;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const mt = 1 - t;
        const mt2 = mt * mt;
        const t2 = t * t;
        pts.push({
          x:
            mt2 * mt * x0 +
            3 * mt2 * t * cx1 +
            3 * mt * t2 * cx2 +
            t2 * t * x,
          y:
            mt2 * mt * y0 +
            3 * mt2 * t * cy1 +
            3 * mt * t2 * cy2 +
            t2 * t * y
        });
      }
      curX = x;
      curY = y;
    }
  };

  d3Line<{ x: number; y: number }>()
    .x((d) => d.x)
    .y((d) => d.y)
    .curve(factory)
    .context(recorder as any)(coords);

  return {
    pts: pts.length >= 2 ? pts : coords.map((p) => ({ x: p.x, y: p.y })),
    spanSteps
  };
}

function interpolatePolylineY(
  poly: ReadonlyArray<{ x: number; y: number }>,
  targetX: number,
  afterEqual = false
): number {
  if (poly.length === 0) return 0;
  if (targetX <= poly[0].x) return poly[0].y;
  for (let i = 1; i < poly.length; i++) {
    const prev = poly[i - 1];
    const curr = poly[i];
    if (targetX <= curr.x) {
      const dx = curr.x - prev.x;
      if (Math.abs(dx) <= 1e-6) return curr.y;
      const t = (targetX - prev.x) / dx;
      return prev.y + (curr.y - prev.y) * t;
    }
  }
  return poly[poly.length - 1].y;
}

function expandSmoothVertices(
  base: readonly SampledVertex[],
  curveName: string
): SampledVertex[] {
  const topSampled = sampleD3CurveCoords(
    base.map((v) => ({ x: v.px, y: v.py })),
    curveName
  );
  const firstPy0 = base[0].py0;
  const constantBaseline = base.every(
    (v) => Math.abs(v.py0 - firstPy0) <= 1e-4
  );
  if (constantBaseline) {
    return topSampled.pts.map((p) => ({ px: p.x, py: p.y, py0: firstPy0 }));
  }

  const botSampled = sampleD3CurveCoords(
    base.map((v) => ({ x: v.px, y: v.py0 })),
    curveName,
    topSampled.spanSteps
  );
  const matchedLength = botSampled.pts.length === topSampled.pts.length;
  return topSampled.pts.map((p, idx) => ({
    px: p.x,
    py: p.y,
    py0: matchedLength
      ? botSampled.pts[idx].y
      : interpolatePolylineY(botSampled.pts, p.x)
  }));
}

function expandRunVertices(
  run: readonly ComputedLinePointModel[],
  curve: string,
  subdivideSmooth: boolean
): SampledVertex[] {
  const base: SampledVertex[] = run.map((pt) => ({
    px: pt.px,
    py: pt.py,
    py0: Number.isFinite(pt.py0) ? pt.py0 : pt.py
  }));
  if (base.length < 2 || curve === 'linear') return base;
  if (curve === 'step' || curve === 'stepAfter' || curve === 'stepBefore') {
    return expandStepVertices(base, curve);
  }
  if (subdivideSmooth && base.length >= 3) {
    return expandSmoothVertices(base, curve);
  }
  return base;
}

function resolveSeriesPartialPlan(
  series: ComputedLineSeriesModel,
  ctx: ChartRenderContext<LineSeries[]>,
  includeBaseline: boolean
): PartialClipPlan {
  let minY = Infinity;
  let maxY = -Infinity;
  let minX = Infinity;
  let maxX = -Infinity;
  for (const pt of series.points) {
    if (!pt.defined) continue;
    if (Number.isFinite(pt.py)) {
      if (pt.py < minY) minY = pt.py;
      if (pt.py > maxY) maxY = pt.py;
    }
    if (includeBaseline && Number.isFinite(pt.py0)) {
      if (pt.py0 < minY) minY = pt.py0;
      if (pt.py0 > maxY) maxY = pt.py0;
    }
    if (Number.isFinite(pt.px)) {
      if (pt.px < minX) minX = pt.px;
      if (pt.px > maxX) maxX = pt.px;
    }
  }
  const yPlan = computePartialClipPlan(
    'y',
    Number.isFinite(minY) ? minY : 0,
    Number.isFinite(maxY) ? maxY : ctx.innerHeight,
    ctx
  );
  if (yPlan.isPartial || yPlan.isFullMatch) {
    return yPlan;
  }
  return computePartialClipPlan(
    'x',
    Number.isFinite(minX) ? minX : 0,
    Number.isFinite(maxX) ? maxX : ctx.innerWidth,
    ctx
  );
}

function intervalToClipBounds(
  axis: 'x' | 'y',
  iv: PixelInterval
): readonly [number, number, number, number] {
  return axis === 'y'
    ? [-UNCLIPPED_BOUND, iv.start, UNCLIPPED_BOUND, iv.end]
    : [iv.start, -UNCLIPPED_BOUND, iv.end, UNCLIPPED_BOUND];
}

function resolveAreaGradientAlphas(opacity: number): [number, number] {
  return opacity > 0 ? [Math.min(0.65, opacity * 1.9), 0.02] : [0, 0];
}

function resolveSeriesBands(
  series: ComputedLineSeriesModel,
  ctx: ChartRenderContext<LineSeries[]>
): { areaBands: AreaBandSpec[]; lineBands: LineBandSpec[] } {
  const linePlan = resolveSeriesPartialPlan(series, ctx, false);
  const areaPlan =
    linePlan.isPartial || linePlan.isFullMatch
      ? resolveSeriesPartialPlan(series, ctx, true)
      : linePlan;

  const itemScopeMarker = ctx.markers.find(
    (m) =>
      m.condition &&
      (m.matchScope === 'item' || typeof m.condition === 'function')
  );
  const itemScopeActive = Boolean(series.hasThresholdMatches && itemScopeMarker);

  // Resolve area bands (matching src/presentation/items/line.item.ts)
  const areaBands: AreaBandSpec[] = [];
  const [baseTopA, baseBotA] = resolveAreaGradientAlphas(series.areaOpacity);
  if (areaPlan.isPartial) {
    for (const iv of areaPlan.baseIntervals) {
      areaBands.push({
        color: series.color,
        topAlpha: baseTopA,
        botAlpha: baseBotA,
        clipBounds: intervalToClipBounds(areaPlan.axis, iv),
        axis: areaPlan.axis,
        interval: iv
      });
    }
    for (const overlay of areaPlan.overlays) {
      const ovColor =
        overlay.style.fill || overlay.style.color || series.color;
      const ovOpacity = overlay.style.opacity ?? series.areaOpacity;
      const [ovTopA, ovBotA] = resolveAreaGradientAlphas(ovOpacity);
      for (const iv of overlay.intervals) {
        areaBands.push({
          color: ovColor,
          topAlpha: ovTopA,
          botAlpha: ovBotA,
          clipBounds: intervalToClipBounds(areaPlan.axis, iv),
          axis: areaPlan.axis,
          interval: iv
        });
      }
    }
  } else {
    const fullOverlay = areaPlan.isFullMatch
      ? areaPlan.overlays[areaPlan.overlays.length - 1]
      : undefined;
    const areaColor = fullOverlay
      ? fullOverlay.style.fill || fullOverlay.style.color || series.color
      : itemScopeActive && itemScopeMarker
        ? itemScopeMarker.matchStyle?.color ||
          itemScopeMarker.matchStyle?.stroke ||
          series.color
        : series.color;
    const areaOp = fullOverlay?.style.opacity ?? series.areaOpacity;
    const [topA, botA] = resolveAreaGradientAlphas(areaOp);
    areaBands.push({
      color: areaColor,
      topAlpha: topA,
      botAlpha: botA,
      clipBounds: UNCLIPPED_CLIP_BOUNDS,
      axis: null,
      interval: null
    });
  }

  // Resolve line stroke bands (matching src/presentation/items/line.item.ts)
  const lineBands: LineBandSpec[] = [];
  const [baseDash, baseGap] = parseDashPattern(series.strokeDasharray);
  if (linePlan.isPartial) {
    for (const iv of linePlan.baseIntervals) {
      lineBands.push({
        color: series.color,
        strokeWidth: series.strokeWidth,
        strokeOpacity: 1,
        dashLen: baseDash,
        gapLen: baseGap,
        clipBounds: intervalToClipBounds(linePlan.axis, iv),
        axis: linePlan.axis,
        interval: iv
      });
    }
    for (const overlay of linePlan.overlays) {
      const [ovDash, ovGap] = parseDashPattern(
        overlay.style.strokeDasharray ?? series.strokeDasharray
      );
      for (const iv of overlay.intervals) {
        lineBands.push({
          color: overlay.style.stroke || overlay.style.color || series.color,
          strokeWidth: overlay.style.strokeWidth ?? series.strokeWidth,
          strokeOpacity: overlay.style.opacity ?? 1,
          dashLen: ovDash,
          gapLen: ovGap,
          clipBounds: intervalToClipBounds(linePlan.axis, iv),
          axis: linePlan.axis,
          interval: iv
        });
      }
    }
  } else {
    const fullOverlay = linePlan.isFullMatch
      ? linePlan.overlays[linePlan.overlays.length - 1]
      : undefined;
    let strokeColor = series.color;
    let strokeWidth = series.strokeWidth;
    let strokeDasharray = series.strokeDasharray;
    let strokeOpacity = 1;
    if (fullOverlay) {
      strokeColor =
        fullOverlay.style.stroke || fullOverlay.style.color || series.color;
      strokeWidth = fullOverlay.style.strokeWidth ?? series.strokeWidth;
      strokeDasharray =
        fullOverlay.style.strokeDasharray ?? series.strokeDasharray;
      strokeOpacity = fullOverlay.style.opacity ?? 1;
    } else if (itemScopeActive && itemScopeMarker) {
      strokeColor =
        itemScopeMarker.matchStyle?.stroke ||
        itemScopeMarker.matchStyle?.color ||
        itemScopeMarker.stroke ||
        '#ef4444';
      strokeWidth =
        itemScopeMarker.matchStyle?.strokeWidth ?? series.strokeWidth;
      strokeDasharray =
        itemScopeMarker.matchStyle?.strokeDasharray ?? series.strokeDasharray;
      strokeOpacity = itemScopeMarker.matchStyle?.opacity ?? 1;
    }
    const [dashLen, gapLen] = parseDashPattern(strokeDasharray);
    lineBands.push({
      color: strokeColor,
      strokeWidth,
      strokeOpacity,
      dashLen,
      gapLen,
      clipBounds: UNCLIPPED_CLIP_BOUNDS,
      axis: null,
      interval: null
    });
  }

  return { areaBands, lineBands };
}

interface PreparedRun {
  verts: SampledVertex[];
  groupId: number;
  gradMinY: number;
  gradMaxY: number;
  areaBands: AreaBandSpec[];
  lineBands: LineBandSpec[];
}

function areaSegmentOverlapsBand(
  a: SampledVertex,
  b: SampledVertex,
  band: AreaBandSpec
): boolean {
  if (!band.axis || !band.interval) return true;
  if (band.axis === 'y') {
    const lo = Math.min(a.py, b.py, a.py0, b.py0);
    const hi = Math.max(a.py, b.py, a.py0, b.py0);
    return hi >= band.interval.start && lo <= band.interval.end;
  }
  const lo = Math.min(a.px, b.px);
  const hi = Math.max(a.px, b.px);
  return hi >= band.interval.start && lo <= band.interval.end;
}

function lineSegmentOverlapsBand(
  a: SampledVertex,
  b: SampledVertex,
  band: LineBandSpec
): boolean {
  if (!band.axis || !band.interval) return true;
  const pad = band.strokeWidth * 0.5 + 2;
  if (band.axis === 'y') {
    const lo = Math.min(a.py, b.py) - pad;
    const hi = Math.max(a.py, b.py) + pad;
    return hi >= band.interval.start && lo <= band.interval.end;
  }
  const lo = Math.min(a.px, b.px) - pad;
  const hi = Math.max(a.px, b.px) + pad;
  return hi >= band.interval.start && lo <= band.interval.end;
}

function countLinePoints(
  model: LineChartModel,
  renderPoints: boolean
): { totalDefined: number; visiblePoints: number } {
  let totalDefined = 0;
  let visiblePoints = 0;
  for (const s of model.series) {
    for (const pt of s.points) {
      if (!pt.defined || !Number.isFinite(pt.px) || !Number.isFinite(pt.py)) {
        continue;
      }
      totalDefined++;
      if (renderPoints && pt.radius > 0) visiblePoints++;
    }
  }
  return { totalDefined, visiblePoints };
}

function collectPreparedRuns(
  model: LineChartModel,
  ctx: ChartRenderContext<LineSeries[]>,
  subdivideSmooth: boolean,
  renderAreas: boolean,
  renderLines: boolean
): { runs: PreparedRun[]; areaCount: number; segCount: number } {
  const preparedRuns: PreparedRun[] = [];
  let areaCount = 0;
  let segCount = 0;

  for (let seriesIndex = 0; seriesIndex < model.series.length; seriesIndex++) {
    const s = model.series[seriesIndex];
    const { areaBands, lineBands } = resolveSeriesBands(s, ctx);
    const runs = collectContiguousRuns(s.points, model.connectNulls);
    const expandedRuns: SampledVertex[][] = [];

    let seriesMinY = Infinity;
    let seriesMaxY = -Infinity;
    for (const run of runs) {
      if (run.length < 2) continue;
      const verts = expandRunVertices(run, model.curve, subdivideSmooth);
      if (verts.length < 2) continue;
      expandedRuns.push(verts);
      for (const v of verts) {
        if (v.py < seriesMinY) seriesMinY = v.py;
        if (v.py > seriesMaxY) seriesMaxY = v.py;
        if (v.py0 < seriesMinY) seriesMinY = v.py0;
        if (v.py0 > seriesMaxY) seriesMaxY = v.py0;
      }
    }

    const gradMinY = Number.isFinite(seriesMinY) ? seriesMinY : 0;
    const gradMaxY =
      Number.isFinite(seriesMaxY) && seriesMaxY - gradMinY > 1e-4
        ? seriesMaxY
        : gradMinY + 1;

    for (const verts of expandedRuns) {
      if (renderAreas) {
        for (const band of areaBands) {
          for (let i = 0; i < verts.length - 1; i++) {
            if (areaSegmentOverlapsBand(verts[i], verts[i + 1], band)) {
              areaCount++;
            }
          }
        }
      }
      if (renderLines) {
        for (const band of lineBands) {
          for (let i = 0; i < verts.length - 1; i++) {
            if (lineSegmentOverlapsBand(verts[i], verts[i + 1], band)) {
              segCount++;
            }
          }
        }
      }
      preparedRuns.push({
        verts,
        groupId: seriesIndex,
        gradMinY,
        gradMaxY,
        areaBands,
        lineBands
      });
    }
  }

  return { runs: preparedRuns, areaCount, segCount };
}

function fillPointBuffers(
  model: LineChartModel,
  ctx: ChartRenderContext<LineSeries[]>,
  visiblePointCount: number,
  colorCache: Map<string, LineNormalizedRgba>,
  resolveRgba: ResolveRgbaFn,
  symbolCodes: Record<ScatterSymbolType, number>
) {
  const pointPosRadRot = new Float32Array(visiblePointCount * 4);
  const pointFill = new Float32Array(visiblePointCount * 4);
  const pointStroke = new Float32Array(visiblePointCount * 4);
  const pointSymbol = new Float32Array(visiblePointCount);
  const pointGroup = new Float32Array(visiblePointCount);
  if (visiblePointCount === 0) {
    return { pointPosRadRot, pointFill, pointStroke, pointSymbol, pointGroup };
  }

  let ptIdx = 0;
  for (let seriesIndex = 0; seriesIndex < model.series.length; seriesIndex++) {
    const s = model.series[seriesIndex];
    for (const pt of s.points) {
      if (
        !pt.defined ||
        pt.radius <= 0 ||
        !Number.isFinite(pt.px) ||
        !Number.isFinite(pt.py)
      ) {
        continue;
      }
      const o4 = ptIdx * 4;
      pointPosRadRot[o4] = pt.px;
      pointPosRadRot[o4 + 1] = pt.py;
      pointPosRadRot[o4 + 2] = pt.radius;
      pointPosRadRot[o4 + 3] = 0;

      const opacity = pt.threshold.style.opacity ?? 1;
      const fillCol = resolveRgba(
        pt.threshold.matched ? pt.color : ctx.theme.background,
        colorCache,
        opacity
      );
      pointFill[o4] = fillCol[0];
      pointFill[o4 + 1] = fillCol[1];
      pointFill[o4 + 2] = fillCol[2];
      pointFill[o4 + 3] = fillCol[3];

      const strokeCol = resolveRgba(
        pt.threshold.style.stroke || pt.color,
        colorCache,
        opacity
      );
      pointStroke[o4] = strokeCol[0];
      pointStroke[o4 + 1] = strokeCol[1];
      pointStroke[o4 + 2] = strokeCol[2];
      pointStroke[o4 + 3] = strokeCol[3];

      pointSymbol[ptIdx] = symbolCodes[pt.symbol] ?? 0;
      pointGroup[ptIdx] = seriesIndex;
      ptIdx++;
    }
  }
  return { pointPosRadRot, pointFill, pointStroke, pointSymbol, pointGroup };
}

export function buildLineWebGLGeometry(
  model: LineChartModel,
  ctx: ChartRenderContext<LineSeries[]>,
  options: WebGLLineRenderOptions,
  resolveRgba: ResolveRgbaFn,
  symbolCodes: Record<ScatterSymbolType, number>
): LineWebGLGeometry {
  const renderAreas =
    options.renderAreas ??
    Boolean(model.enableArea || model.stacked || ctx.scaleConfig.y.stacked);
  const renderLines = options.renderLines !== false;
  const renderPoints = options.renderPoints !== false;

  const { totalDefined, visiblePoints } = countLinePoints(model, renderPoints);
  const subdivideSmooth = totalDefined <= SMOOTH_SUBDIVISION_POINT_LIMIT;
  const colorCache = new Map<string, LineNormalizedRgba>();

  const { runs: preparedRuns, areaCount, segCount } =
    renderAreas || renderLines
      ? collectPreparedRuns(model, ctx, subdivideSmooth, renderAreas, renderLines)
      : { runs: [], areaCount: 0, segCount: 0 };

  const areaTop = new Float32Array(areaCount * 4);
  const areaBotAlpha = new Float32Array(areaCount * 4);
  const areaColor = new Float32Array(areaCount * 4);
  const areaGroup = new Float32Array(areaCount);
  const areaClipBounds = new Float32Array(areaCount * 4);
  const areaGradY = new Float32Array(areaCount * 2);

  const segPoints = new Float32Array(segCount * 4);
  const segColor = new Float32Array(segCount * 4);
  const segStyle = new Float32Array(segCount * 4);
  const segGroup = new Float32Array(segCount);
  const segClipBounds = new Float32Array(segCount * 4);

  let areaIdx = 0;
  let segIdx = 0;
  for (const run of preparedRuns) {
    const verts = run.verts;
    if (renderAreas) {
      for (const band of run.areaBands) {
        const col = resolveRgba(band.color, colorCache, 1);
        for (let i = 0; i < verts.length - 1; i++) {
          const a = verts[i];
          const b = verts[i + 1];
          if (!areaSegmentOverlapsBand(a, b, band)) continue;
          const o4 = areaIdx * 4;
          const o2 = areaIdx * 2;
          areaTop[o4] = a.px;
          areaTop[o4 + 1] = a.py;
          areaTop[o4 + 2] = b.px;
          areaTop[o4 + 3] = b.py;

          areaBotAlpha[o4] = a.py0;
          areaBotAlpha[o4 + 1] = b.py0;
          areaBotAlpha[o4 + 2] = band.topAlpha;
          areaBotAlpha[o4 + 3] = band.botAlpha;

          areaColor[o4] = col[0];
          areaColor[o4 + 1] = col[1];
          areaColor[o4 + 2] = col[2];
          areaColor[o4 + 3] = col[3];

          areaClipBounds[o4] = band.clipBounds[0];
          areaClipBounds[o4 + 1] = band.clipBounds[1];
          areaClipBounds[o4 + 2] = band.clipBounds[2];
          areaClipBounds[o4 + 3] = band.clipBounds[3];

          areaGradY[o2] = run.gradMinY;
          areaGradY[o2 + 1] = run.gradMaxY;

          areaGroup[areaIdx] = run.groupId;
          areaIdx++;
        }
      }
    }

    if (renderLines) {
      for (const band of run.lineBands) {
        const col = resolveRgba(band.color, colorCache, band.strokeOpacity);
        let dashOffset = 0;
        for (let i = 0; i < verts.length - 1; i++) {
          const a = verts[i];
          const b = verts[i + 1];
          const segLen = Math.hypot(b.px - a.px, b.py - a.py);
          if (lineSegmentOverlapsBand(a, b, band)) {
            const o4 = segIdx * 4;
            segPoints[o4] = a.px;
            segPoints[o4 + 1] = a.py;
            segPoints[o4 + 2] = b.px;
            segPoints[o4 + 3] = b.py;

            segColor[o4] = col[0];
            segColor[o4 + 1] = col[1];
            segColor[o4 + 2] = col[2];
            segColor[o4 + 3] = col[3];

            segStyle[o4] = band.strokeWidth;
            segStyle[o4 + 1] = band.dashLen;
            segStyle[o4 + 2] = band.gapLen;
            segStyle[o4 + 3] = dashOffset;

            segClipBounds[o4] = band.clipBounds[0];
            segClipBounds[o4 + 1] = band.clipBounds[1];
            segClipBounds[o4 + 2] = band.clipBounds[2];
            segClipBounds[o4 + 3] = band.clipBounds[3];

            segGroup[segIdx] = run.groupId;
            segIdx++;
          }
          dashOffset += segLen;
        }
      }
    }
  }

  const pointCount = renderPoints ? visiblePoints : 0;
  const { pointPosRadRot, pointFill, pointStroke, pointSymbol, pointGroup } =
    fillPointBuffers(model, ctx, pointCount, colorCache, resolveRgba, symbolCodes);

  return {
    areaTop,
    areaBotAlpha,
    areaColor,
    areaGroup,
    areaClipBounds,
    areaGradY,
    areaCount,
    segPoints,
    segColor,
    segStyle,
    segGroup,
    segClipBounds,
    segCount,
    pointPosRadRot,
    pointFill,
    pointStroke,
    pointSymbol,
    pointGroup,
    pointCount,
    pointStrokeWidth: model.pointBorderWidth,
    groupNames: model.series.map((s) => s.id)
  };
}
