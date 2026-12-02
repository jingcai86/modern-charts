import type {
  ChartEventTargetRegistration,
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

const SVG_NS = 'http://www.w3.org/2000/svg';
const SMOOTH_SUBDIVISION_POINT_LIMIT = 1500;

export type LineNormalizedRgba = readonly [number, number, number, number];

export type ResolveRgbaFn = (
  rawColor: string,
  cache: Map<string, LineNormalizedRgba>,
  opacityMultiplier?: number
) => LineNormalizedRgba;

export type ResolvePlotCoordsFn = (
  e: MouseEvent,
  ctx: ChartRenderContext<any>
) => { x: number; y: number };

export type ResolveHighlightAnchorFn = (
  el: SVGElement,
  fallback: {
    left: number;
    top: number;
    width: number;
    height: number;
    relative?: boolean;
  }
) => {
  left: number;
  top: number;
  width: number;
  height: number;
  relative?: boolean;
};

export const LINE_AREA_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuadPos;
layout(location = 1) in vec4 aTop;
layout(location = 2) in vec4 aBotAndAlpha;
layout(location = 3) in vec4 aColor;
layout(location = 4) in float aGroupId;

uniform vec2 uCanvasSize;
uniform vec2 uMargin;
uniform vec3 uZoom;
uniform vec4 uBrushRect;
uniform vec3 uHighlight;

out vec4 vColor;

void main() {
  float x = mix(aTop.x, aTop.z, aQuadPos.x);
  float yTop = mix(aTop.y, aTop.w, aQuadPos.x);
  float yBot = mix(aBotAndAlpha.x, aBotAndAlpha.y, aQuadPos.x);
  float y = mix(yTop, yBot, aQuadPos.y);
  float gradAlpha = mix(aBotAndAlpha.z, aBotAndAlpha.w, aQuadPos.y);

  vec2 plotPos = vec2(x, y);
  vec2 screenPos = (plotPos + uMargin) * uZoom.z + uZoom.xy;
  vec2 clipPos = vec2(
    (screenPos.x / max(1.0, uCanvasSize.x)) * 2.0 - 1.0,
    1.0 - (screenPos.y / max(1.0, uCanvasSize.y)) * 2.0
  );

  float alphaScale = 1.0;
  if (uBrushRect.z > uBrushRect.x && uBrushRect.w > uBrushRect.y) {
    vec2 midPlot = vec2(
      (aTop.x + aTop.z) * 0.5,
      (aTop.y + aTop.w) * 0.5
    );
    vec2 midScreen = (midPlot + uMargin) * uZoom.z + uZoom.xy;
    bool inBrush =
      midScreen.x >= uBrushRect.x &&
      midScreen.x <= uBrushRect.z &&
      midScreen.y >= uBrushRect.y &&
      midScreen.y <= uBrushRect.w;
    if (!inBrush) alphaScale = min(alphaScale, uHighlight.z);
  }
  if (uHighlight.y >= 0.0 && abs(aGroupId - uHighlight.y) > 0.5) {
    alphaScale = min(alphaScale, uHighlight.z);
  }

  gl_Position = vec4(clipPos, 0.0, 1.0);
  vColor = vec4(aColor.rgb, aColor.a * gradAlpha * alphaScale);
}
`;

export const LINE_AREA_FRAG = `#version 300 es
precision highp float;

in vec4 vColor;

out vec4 outColor;

void main() {
  if (vColor.a <= 0.002) discard;
  outColor = vColor;
}
`;

export const LINE_SEG_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuadPos;
layout(location = 1) in vec4 aPoints;
layout(location = 2) in vec4 aColor;
layout(location = 3) in vec4 aStyle;
layout(location = 4) in float aGroupId;

uniform vec2 uCanvasSize;
uniform vec2 uMargin;
uniform vec3 uZoom;
uniform vec4 uBrushRect;
uniform vec3 uHighlight;

out vec2 vLocal;
out float vSegLen;
out float vHalfWidth;
out vec3 vDash;
out vec4 vColor;

void main() {
  vec2 p0 = aPoints.xy;
  vec2 p1 = aPoints.zw;
  vec2 dir = p1 - p0;
  float segLen = length(dir);
  vec2 tangent = segLen > 1e-5 ? dir / segLen : vec2(1.0, 0.0);
  vec2 normal = vec2(-tangent.y, tangent.x);

  float halfW = max(0.25, aStyle.x * 0.5);
  float aaPad = 1.5 / max(uZoom.z, 0.25);
  float capPad = halfW + aaPad;

  float along = mix(-capPad, segLen + capPad, aQuadPos.x * 0.5 + 0.5);
  float across = aQuadPos.y * capPad;

  vec2 plotPos = p0 + tangent * along + normal * across;
  vec2 screenPos = (plotPos + uMargin) * uZoom.z + uZoom.xy;
  vec2 clipPos = vec2(
    (screenPos.x / max(1.0, uCanvasSize.x)) * 2.0 - 1.0,
    1.0 - (screenPos.y / max(1.0, uCanvasSize.y)) * 2.0
  );

  float alphaScale = 1.0;
  if (uBrushRect.z > uBrushRect.x && uBrushRect.w > uBrushRect.y) {
    vec2 midScreen = ((p0 + p1) * 0.5 + uMargin) * uZoom.z + uZoom.xy;
    bool inBrush =
      midScreen.x >= uBrushRect.x &&
      midScreen.x <= uBrushRect.z &&
      midScreen.y >= uBrushRect.y &&
      midScreen.y <= uBrushRect.w;
    if (!inBrush) alphaScale = min(alphaScale, uHighlight.z);
  }
  if (uHighlight.y >= 0.0 && abs(aGroupId - uHighlight.y) > 0.5) {
    alphaScale = min(alphaScale, uHighlight.z);
  }

  gl_Position = vec4(clipPos, 0.0, 1.0);
  vLocal = vec2(along, across);
  vSegLen = segLen;
  vHalfWidth = halfW;
  vDash = aStyle.yzw;
  vColor = vec4(aColor.rgb, aColor.a * alphaScale);
}
`;

export const LINE_SEG_FRAG = `#version 300 es
precision highp float;

in vec2 vLocal;
in float vSegLen;
in float vHalfWidth;
in vec3 vDash;
in vec4 vColor;

out vec4 outColor;

void main() {
  float clampedX = clamp(vLocal.x, 0.0, vSegLen);
  float d = length(vec2(vLocal.x - clampedX, vLocal.y)) - vHalfWidth;
  float aa = max(fwidth(d), 0.5);
  float alpha = 1.0 - smoothstep(-aa, aa, d);

  float dashLen = vDash.x;
  float gapLen = vDash.y;
  float period = dashLen + gapLen;
  if (period > 0.001 && gapLen > 0.001) {
    float distAlong = vDash.z + clampedX;
    float p = mod(distAlong + gapLen * 0.5, period) - period * 0.5;
    float sdDash = abs(p) - dashLen * 0.5;
    alpha *= 1.0 - smoothstep(-aa, aa, sdDash);
  }

  float finalAlpha = vColor.a * alpha;
  if (finalAlpha <= 0.002) discard;
  outColor = vec4(vColor.rgb, finalAlpha);
}
`;

export interface LineAreaProgramHandles {
  program: WebGLProgram;
  vao: WebGLVertexArrayObject;
  quadVbo: WebGLBuffer;
  topVbo: WebGLBuffer;
  botAlphaVbo: WebGLBuffer;
  colorVbo: WebGLBuffer;
  groupVbo: WebGLBuffer;
  uCanvasSize: WebGLUniformLocation | null;
  uMargin: WebGLUniformLocation | null;
  uZoom: WebGLUniformLocation | null;
  uBrushRect: WebGLUniformLocation | null;
  uHighlight: WebGLUniformLocation | null;
}

export interface LineSegProgramHandles {
  program: WebGLProgram;
  vao: WebGLVertexArrayObject;
  quadVbo: WebGLBuffer;
  pointsVbo: WebGLBuffer;
  colorVbo: WebGLBuffer;
  styleVbo: WebGLBuffer;
  groupVbo: WebGLBuffer;
  uCanvasSize: WebGLUniformLocation | null;
  uMargin: WebGLUniformLocation | null;
  uZoom: WebGLUniformLocation | null;
  uBrushRect: WebGLUniformLocation | null;
  uHighlight: WebGLUniformLocation | null;
}

export interface LineWebGLGeometry {
  areaTop: Float32Array;
  areaBotAlpha: Float32Array;
  areaColor: Float32Array;
  areaGroup: Float32Array;
  areaCount: number;
  segPoints: Float32Array;
  segColor: Float32Array;
  segStyle: Float32Array;
  segGroup: Float32Array;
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
  strokeColor: string;
  strokeWidth: number;
  strokeOpacity: number;
  areaColor: string;
}

interface SeriesStrokeDefaults {
  strokeColor: string;
  strokeWidth: number;
  strokeOpacity: number;
  dashLen: number;
  gapLen: number;
  areaColor: string;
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

function computeSmoothTangents(
  xs: readonly number[],
  ys: readonly number[],
  monotone: boolean
): number[] {
  const n = xs.length;
  const slopes = new Array<number>(n - 1);
  for (let i = 0; i < n - 1; i++) {
    const dx = xs[i + 1] - xs[i];
    slopes[i] = Math.abs(dx) > 1e-6 ? (ys[i + 1] - ys[i]) / dx : 0;
  }
  const tangents = new Array<number>(n);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];
  for (let i = 1; i < n - 1; i++) {
    const s0 = slopes[i - 1];
    const s1 = slopes[i];
    if (monotone && s0 * s1 <= 0) {
      tangents[i] = 0;
    } else {
      let m = (s0 + s1) * 0.5;
      if (monotone) {
        const limit = 3 * Math.min(Math.abs(s0), Math.abs(s1));
        if (Math.abs(m) > limit) m = Math.sign(m) * limit;
      }
      tangents[i] = m;
    }
  }
  return tangents;
}

function evalHermite(
  y0: number,
  y1: number,
  m0: number,
  m1: number,
  dx: number,
  t: number
): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * y0 +
    (t3 - 2 * t2 + t) * dx * m0 +
    (-2 * t3 + 3 * t2) * y1 +
    (t3 - t2) * dx * m1
  );
}

function resolvePointVertex(
  pt: ComputedLinePointModel,
  defaults: SeriesStrokeDefaults,
  itemScopeActive: boolean
): SampledVertex {
  const matched = !itemScopeActive && pt.threshold.matched;
  const style = pt.threshold.style;
  return {
    px: pt.px,
    py: pt.py,
    py0: Number.isFinite(pt.py0) ? pt.py0 : pt.py,
    strokeColor: matched
      ? style.stroke || style.color || pt.color
      : defaults.strokeColor,
    strokeWidth: matched
      ? (style.strokeWidth ?? defaults.strokeWidth)
      : defaults.strokeWidth,
    strokeOpacity: matched
      ? (style.opacity ?? defaults.strokeOpacity)
      : defaults.strokeOpacity,
    areaColor: matched
      ? style.color || pt.color
      : defaults.areaColor
  };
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

function expandSmoothVertices(
  base: readonly SampledVertex[],
  monotone: boolean
): SampledVertex[] {
  const xs = base.map((v) => v.px);
  const ys = base.map((v) => v.py);
  const y0s = base.map((v) => v.py0);
  const my = computeSmoothTangents(xs, ys, monotone);
  const my0 = computeSmoothTangents(xs, y0s, monotone);

  const out: SampledVertex[] = [base[0]];
  for (let i = 0; i < base.length - 1; i++) {
    const a = base[i];
    const b = base[i + 1];
    const dx = b.px - a.px;
    const dist = Math.hypot(dx, b.py - a.py);
    const steps = Math.min(8, Math.max(2, Math.ceil(dist / 16)));
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      out.push({
        ...(t < 0.5 ? a : b),
        px: a.px + dx * t,
        py: evalHermite(a.py, b.py, my[i], my[i + 1], dx, t),
        py0: evalHermite(a.py0, b.py0, my0[i], my0[i + 1], dx, t)
      });
    }
    out.push(b);
  }
  return out;
}

function expandRunVertices(
  run: readonly ComputedLinePointModel[],
  curve: string,
  subdivideSmooth: boolean,
  defaults: SeriesStrokeDefaults,
  itemScopeActive: boolean
): SampledVertex[] {
  const base = run.map((pt) => resolvePointVertex(pt, defaults, itemScopeActive));
  if (base.length < 2 || curve === 'linear') return base;
  if (curve === 'step' || curve === 'stepAfter' || curve === 'stepBefore') {
    return expandStepVertices(base, curve);
  }
  if (subdivideSmooth && base.length >= 3) {
    return expandSmoothVertices(base, curve === 'monotoneX');
  }
  return base;
}

function resolveSeriesDefaults(
  series: ComputedLineSeriesModel,
  ctx: ChartRenderContext<LineSeries[]>
): { defaults: SeriesStrokeDefaults; itemScopeActive: boolean } {
  const itemScopeMarker = ctx.markers.find(
    (m) =>
      m.condition &&
      (m.matchScope === 'item' || typeof m.condition === 'function')
  );
  const itemScopeActive = Boolean(series.hasThresholdMatches && itemScopeMarker);

  let strokeColor = series.color;
  let strokeWidth = series.strokeWidth;
  let strokeDasharray = series.strokeDasharray;
  let strokeOpacity = 1;
  let areaColor = series.color;

  if (itemScopeActive && itemScopeMarker) {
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
    areaColor =
      itemScopeMarker.matchStyle?.color ||
      itemScopeMarker.matchStyle?.stroke ||
      series.color;
  }

  const [dashLen, gapLen] = parseDashPattern(strokeDasharray);
  return {
    defaults: {
      strokeColor,
      strokeWidth,
      strokeOpacity,
      dashLen,
      gapLen,
      areaColor
    },
    itemScopeActive
  };
}

interface PreparedRun {
  verts: SampledVertex[];
  dashLen: number;
  gapLen: number;
  topAlpha: number;
  botAlpha: number;
  groupId: number;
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
  subdivideSmooth: boolean
): { runs: PreparedRun[]; totalSegments: number } {
  const preparedRuns: PreparedRun[] = [];
  let totalSegments = 0;

  for (let seriesIndex = 0; seriesIndex < model.series.length; seriesIndex++) {
    const s = model.series[seriesIndex];
    const { defaults, itemScopeActive } = resolveSeriesDefaults(s, ctx);
    const runs = collectContiguousRuns(s.points, model.connectNulls);
    const topAlpha =
      s.areaOpacity > 0 ? Math.min(0.65, s.areaOpacity * 1.9) : 0;
    const botAlpha = s.areaOpacity > 0 ? 0.02 : 0;

    for (const run of runs) {
      if (run.length < 2) continue;
      const verts = expandRunVertices(
        run,
        model.curve,
        subdivideSmooth,
        defaults,
        itemScopeActive
      );
      const segs = verts.length - 1;
      if (segs <= 0) continue;
      preparedRuns.push({
        verts,
        dashLen: defaults.dashLen,
        gapLen: defaults.gapLen,
        topAlpha,
        botAlpha,
        groupId: seriesIndex
      });
      totalSegments += segs;
    }
  }

  return { runs: preparedRuns, totalSegments };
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

  const { runs: preparedRuns, totalSegments } =
    renderAreas || renderLines
      ? collectPreparedRuns(model, ctx, subdivideSmooth)
      : { runs: [], totalSegments: 0 };

  const areaCount = renderAreas ? totalSegments : 0;
  const segCount = renderLines ? totalSegments : 0;
  const areaTop = new Float32Array(areaCount * 4);
  const areaBotAlpha = new Float32Array(areaCount * 4);
  const areaColor = new Float32Array(areaCount * 4);
  const areaGroup = new Float32Array(areaCount);
  const segPoints = new Float32Array(segCount * 4);
  const segColor = new Float32Array(segCount * 4);
  const segStyle = new Float32Array(segCount * 4);
  const segGroup = new Float32Array(segCount);

  let areaIdx = 0;
  let segIdx = 0;
  for (const run of preparedRuns) {
    let dashOffset = 0;
    const verts = run.verts;
    for (let i = 0; i < verts.length - 1; i++) {
      const a = verts[i];
      const b = verts[i + 1];

      if (renderAreas) {
        const o4 = areaIdx * 4;
        areaTop[o4] = a.px;
        areaTop[o4 + 1] = a.py;
        areaTop[o4 + 2] = b.px;
        areaTop[o4 + 3] = b.py;

        areaBotAlpha[o4] = a.py0;
        areaBotAlpha[o4 + 1] = b.py0;
        areaBotAlpha[o4 + 2] = run.topAlpha;
        areaBotAlpha[o4 + 3] = run.botAlpha;

        const col = resolveRgba(a.areaColor, colorCache, 1);
        areaColor[o4] = col[0];
        areaColor[o4 + 1] = col[1];
        areaColor[o4 + 2] = col[2];
        areaColor[o4 + 3] = col[3];
        areaGroup[areaIdx] = run.groupId;
        areaIdx++;
      }

      if (renderLines) {
        const o4 = segIdx * 4;
        segPoints[o4] = a.px;
        segPoints[o4 + 1] = a.py;
        segPoints[o4 + 2] = b.px;
        segPoints[o4 + 3] = b.py;

        const col = resolveRgba(a.strokeColor, colorCache, a.strokeOpacity);
        segColor[o4] = col[0];
        segColor[o4 + 1] = col[1];
        segColor[o4 + 2] = col[2];
        segColor[o4 + 3] = col[3];

        segStyle[o4] = a.strokeWidth;
        segStyle[o4 + 1] = run.dashLen;
        segStyle[o4 + 2] = run.gapLen;
        segStyle[o4 + 3] = dashOffset;
        segGroup[segIdx] = run.groupId;
        segIdx++;
      }

      dashOffset += Math.hypot(b.px - a.px, b.py - a.py);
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
    areaCount,
    segPoints,
    segColor,
    segStyle,
    segGroup,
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

interface IndexedSeriesPoints {
  points: ComputedLinePointModel[];
  sortedX: boolean;
  maxHitR: number;
}

function isSortedByPx(points: readonly ComputedLinePointModel[]): boolean {
  for (let i = 1; i < points.length; i++) {
    if (points[i].px < points[i - 1].px) return false;
  }
  return true;
}

function lowerBoundPx(
  points: readonly ComputedLinePointModel[],
  targetX: number
): number {
  let lo = 0;
  let hi = points.length;
  while (lo < hi) {
    const mid = Math.trunc((lo + hi) / 2);
    if (points[mid].px < targetX) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function pickClosestInSeries(
  entry: IndexedSeriesPoints,
  lx: number,
  ly: number,
  best: { point: ComputedLinePointModel | null; distSq: number }
): void {
  const pts = entry.points;
  const start = entry.sortedX ? lowerBoundPx(pts, lx - entry.maxHitR) : 0;
  for (let i = start; i < pts.length; i++) {
    const pt = pts[i];
    if (entry.sortedX && pt.px > lx + entry.maxHitR) break;
    const hitR = Math.max(pt.radius + 4, 8);
    const dx = pt.px - lx;
    const dy = pt.py - ly;
    const dSq = dx * dx + dy * dy;
    if (dSq <= hitR * hitR && dSq <= best.distSq) {
      best.distSq = dSq;
      best.point = pt;
    }
  }
}

function createLinePicker(model: LineChartModel) {
  const indexedSeries: IndexedSeriesPoints[] = model.series.map((s) => {
    const pts = s.points.filter(
      (p) => p.defined && Number.isFinite(p.px) && Number.isFinite(p.py)
    );
    let maxR = 4.5;
    for (let i = 0; i < pts.length; i++) {
      if (pts[i].radius > maxR) maxR = pts[i].radius;
    }
    return {
      points: pts,
      sortedX: isSortedByPx(pts),
      maxHitR: Math.max(maxR + 4, 8)
    };
  });

  const firstPoints = model.series[0]?.points ?? [];
  const firstSorted =
    firstPoints.length > 0 &&
    firstPoints.every((p) => Number.isFinite(p.px)) &&
    isSortedByPx(firstPoints);

  const pickPoint = (lx: number, ly: number): ComputedLinePointModel | null => {
    const best = {
      point: null as ComputedLinePointModel | null,
      distSq: Infinity
    };
    for (let sIdx = 0; sIdx < indexedSeries.length; sIdx++) {
      if (indexedSeries[sIdx].points.length > 0) {
        pickClosestInSeries(indexedSeries[sIdx], lx, ly, best);
      }
    }
    return best.point;
  };

  const pickSliceIndex = (lx: number): number => {
    const n = firstPoints.length;
    if (n === 0) return -1;
    if (firstSorted) {
      const idx = lowerBoundPx(firstPoints, lx);
      if (idx <= 0) return 0;
      if (idx >= n) return n - 1;
      return Math.abs(firstPoints[idx - 1].px - lx) <=
        Math.abs(firstPoints[idx].px - lx)
        ? idx - 1
        : idx;
    }
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < n; i++) {
      const d = Math.abs(firstPoints[i].px - lx);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  };

  return { pickPoint, pickSliceIndex, firstPoints };
}

function buildLinePointEventReg(
  pt: ComputedLinePointModel
): ChartEventTargetRegistration {
  return {
    target: 'linePoint',
    category: 'item',
    id: pt.id,
    data: {
      id: pt.id,
      seriesId: pt.seriesId,
      x: pt.xValue,
      y: pt.yValue,
      value: pt.yValue,
      index: pt.globalIndex,
      pointIndex: pt.pointIndex,
      count: pt.totalPoints,
      total: pt.totalPoints,
      color: pt.color,
      position: { x: pt.px, y: pt.py },
      threshold: pt.threshold,
      datum: pt.raw
    }
  };
}

function buildLineSliceEventReg(
  model: LineChartModel,
  sliceIdx: number
): ChartEventTargetRegistration | null {
  const firstPoints = model.series[0]?.points ?? [];
  const pt = firstPoints[sliceIdx];
  if (!pt) return null;

  const slicePoints = model.series
    .map((s) => {
      const p = s.points[sliceIdx];
      if (!p) return null;
      return {
        seriesId: s.id,
        x: p.xValue,
        y: p.yValue,
        value: p.yValue,
        color: p.color,
        datum: p.raw
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  return {
    target: 'lineSlice',
    category: 'item',
    id: String(pt.xValue),
    data: {
      x: pt.xValue,
      index: sliceIdx,
      count: firstPoints.length,
      seriesCount: model.series.length,
      points: slicePoints
    }
  };
}

function createCrosshairLine(
  cls: string,
  stroke: string,
  attrs: Record<string, string>
): SVGLineElement {
  const line = document.createElementNS(SVG_NS, 'line');
  line.setAttribute('class', `mc-crosshair ${cls}`);
  for (const [k, v] of Object.entries(attrs)) {
    line.setAttribute(k, v);
  }
  line.setAttribute('stroke', stroke);
  line.setAttribute('stroke-width', '1');
  line.setAttribute('stroke-dasharray', '3 3');
  line.style.opacity = '0';
  line.style.pointerEvents = 'none';
  return line;
}

function updatePointHighlight(
  highlight: SVGCircleElement,
  pt: ComputedLinePointModel | null,
  themeStroke: string
): void {
  if (!pt) {
    highlight.setAttribute('display', 'none');
    highlight.removeAttribute('data-series-id');
    highlight.removeAttribute('data-point-index');
    return;
  }
  const r = Math.max(3, pt.radius) + 2;
  highlight.setAttribute('cx', String(pt.px));
  highlight.setAttribute('cy', String(pt.py));
  highlight.setAttribute('r', String(r));
  highlight.setAttribute('fill', pt.color);
  highlight.setAttribute('stroke', pt.threshold.style.stroke || themeStroke);
  highlight.setAttribute(
    'stroke-width',
    String(pt.threshold.style.strokeWidth ?? pt.borderWidth ?? 2.2)
  );
  highlight.setAttribute('data-series-id', pt.seriesId);
  highlight.setAttribute('data-point-index', String(pt.pointIndex));
  highlight.removeAttribute('display');
}

function formatLineX(value: unknown, ctx: ChartRenderContext<any>): string {
  const v = ctx.scaleConfig.x.type === 'time' ? new Date(value as string | number | Date) : value;
  if (v instanceof Date) {
    return Number.isNaN(v.getTime())
      ? ''
      : ctx.i18n.formatDate(v, { month: 'short', day: '2-digit' });
  }
  if (typeof v === 'number') {
    return ctx.i18n.formatNumber(v, { useGrouping: false });
  }
  return v == null ? '' : String(v);
}

function showLinePointTooltip(
  pt: ComputedLinePointModel,
  highlight: SVGCircleElement,
  ctx: ChartRenderContext<LineSeries[]>,
  clientX: number,
  clientY: number,
  resolveHighlightAnchor: ResolveHighlightAnchorFn
): void {
  const formattedX = formatLineX(pt.xValue, ctx);
  const fallbackAnchor = {
    left: ctx.margin.left + pt.px - pt.radius,
    top: ctx.margin.top + pt.py - pt.radius,
    width: pt.radius * 2,
    height: pt.radius * 2,
    relative: true
  };
  ctx.showTooltip(
    {
      title: pt.seriesId,
      label: formattedX,
      seriesId: pt.seriesId,
      category: formattedX,
      value: pt.yValue,
      formattedValue: ctx.i18n.formatNumber(pt.yValue, { useGrouping: false }),
      color: pt.color,
      badge: pt.threshold.isUnderThreshold
        ? `⚠ ${ctx.i18n.messages.underThreshold} (${pt.threshold.matchedMarkerIds.join(', ')})`
        : undefined,
      threshold: pt.threshold,
      anchor: resolveHighlightAnchor(highlight, fallbackAnchor),
      datum: {
        seriesId: pt.seriesId,
        x: pt.xValue,
        y: pt.yValue,
        ...pt.raw
      }
    },
    clientX,
    clientY
  );
}

function showLineSliceTooltip(
  model: LineChartModel,
  sliceIdx: number,
  highlight: SVGCircleElement,
  ctx: ChartRenderContext<LineSeries[]>,
  clientX: number,
  clientY: number,
  resolveHighlightAnchor: ResolveHighlightAnchorFn
): { px: number; topPy: number; closestPoint: ComputedLinePointModel | null } | null {
  const firstPt = model.series[0]?.points[sliceIdx];
  if (!firstPt) return null;

  const items = model.series
    .map((s) => {
      const p = s.points[sliceIdx];
      if (!p || p.defined === false) return null;
      return {
        id: s.id,
        label: s.id,
        value: p.yValue,
        formattedValue: ctx.i18n.formatNumber(p.yValue, { useGrouping: false }),
        color: p.color,
        badge: p.threshold.isUnderThreshold ? '⚠' : undefined,
        datum: {
          seriesId: s.id,
          x: p.xValue,
          y: p.yValue,
          isUnderThreshold: p.threshold.isUnderThreshold,
          ...p.raw
        }
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  let topPy = firstPt.py;
  let closestPoint: ComputedLinePointModel | null = null;
  for (const s of model.series) {
    const p = s.points[sliceIdx];
    if (p && p.defined !== false) {
      if (!closestPoint || p.py < topPy) {
        topPy = p.py;
        closestPoint = p;
      }
    }
  }

  const formattedX = formatLineX(firstPt.xValue, ctx);
  const fallbackAnchor = {
    left: ctx.margin.left + firstPt.px - 6,
    top: ctx.margin.top + topPy - 6,
    width: 12,
    height: 12,
    relative: true
  };
  ctx.showTooltip(
    {
      title: formattedX,
      category: formattedX,
      items,
      anchor: resolveHighlightAnchor(highlight, fallbackAnchor),
      datum: {
        x: firstPt.xValue,
        points: items.map((it) => it.datum)
      }
    },
    clientX,
    clientY
  );

  return { px: firstPt.px, topPy, closestPoint };
}

export function mountLineWebGLInteraction(
  model: LineChartModel,
  ctx: ChartRenderContext<LineSeries[]>,
  options: WebGLLineRenderOptions,
  resolvePlotCoords: ResolvePlotCoordsFn,
  resolveHighlightAnchor: ResolveHighlightAnchorFn
): void {
  if (ctx.isInteractive === false || model.series.length === 0) return;

  const picker = createLinePicker(model);
  const slicesEnabled =
    (options.enableSlices ?? model.enableSlices) &&
    picker.firstPoints.length > 0;

  const hitRect = document.createElementNS(SVG_NS, 'rect');
  hitRect.setAttribute('class', 'mc-line-webgl-hit');
  hitRect.setAttribute('x', '0');
  hitRect.setAttribute('y', '0');
  hitRect.setAttribute('width', String(Math.max(0, ctx.innerWidth)));
  hitRect.setAttribute('height', String(Math.max(0, ctx.innerHeight)));
  hitRect.setAttribute('fill', 'transparent');
  if (slicesEnabled) hitRect.style.cursor = 'crosshair';

  let crosshairX: SVGLineElement | null = null;
  let crosshairY: SVGLineElement | null = null;
  if (slicesEnabled) {
    const crosshairType = model.crosshairType ?? 'x';
    if (crosshairType === 'x' || crosshairType === 'cross') {
      crosshairX = createCrosshairLine(
        'mc-crosshair--x',
        ctx.theme.mutedTextColor,
        { y1: '0', y2: String(ctx.innerHeight) }
      );
      ctx.layerGroup.appendChild(crosshairX);
    }
    if (crosshairType === 'y' || crosshairType === 'cross') {
      crosshairY = createCrosshairLine(
        'mc-crosshair--y',
        ctx.theme.mutedTextColor,
        { x1: '0', x2: String(ctx.innerWidth) }
      );
      ctx.layerGroup.appendChild(crosshairY);
    }
  }

  const highlight = document.createElementNS(SVG_NS, 'circle');
  highlight.setAttribute('class', 'mc-line-webgl-highlight');
  highlight.setAttribute('pointer-events', 'none');
  highlight.setAttribute('display', 'none');

  ctx.layerGroup.appendChild(hitRect);
  ctx.layerGroup.appendChild(highlight);

  ctx.registerEventTargetResolver?.(hitRect, (ev) => {
    if (typeof (ev as MouseEvent).clientX !== 'number') return null;
    const { x, y } = resolvePlotCoords(ev as MouseEvent, ctx);
    const directPt = picker.pickPoint(x, y);
    if (directPt) return buildLinePointEventReg(directPt);
    if (slicesEnabled) {
      const sliceIdx = picker.pickSliceIndex(x);
      if (sliceIdx >= 0) return buildLineSliceEventReg(model, sliceIdx);
    }
    return null;
  });

  const updateCrosshairs = (cx: number, cy: number) => {
    if (crosshairX) {
      crosshairX.setAttribute('x1', String(cx));
      crosshairX.setAttribute('x2', String(cx));
      crosshairX.style.opacity = '0.75';
    }
    if (crosshairY) {
      crosshairY.setAttribute('y1', String(cy));
      crosshairY.setAttribute('y2', String(cy));
      crosshairY.style.opacity = '0.75';
    }
  };

  hitRect.addEventListener('mousemove', (e) => {
    const me = e as MouseEvent;
    const { x, y } = resolvePlotCoords(me, ctx);
    const directPt = picker.pickPoint(x, y);

    if (directPt && (!slicesEnabled || model.series.length === 1)) {
      updatePointHighlight(highlight, directPt, ctx.theme.textColor);
      if (!slicesEnabled) hitRect.style.cursor = 'pointer';
      if (slicesEnabled) updateCrosshairs(directPt.px, directPt.py);
      showLinePointTooltip(
        directPt,
        highlight,
        ctx,
        me.clientX,
        me.clientY,
        resolveHighlightAnchor
      );
      return;
    }

    if (slicesEnabled) {
      const sliceIdx = picker.pickSliceIndex(x);
      if (sliceIdx >= 0) {
        const res = showLineSliceTooltip(
          model,
          sliceIdx,
          highlight,
          ctx,
          me.clientX,
          me.clientY,
          resolveHighlightAnchor
        );
        if (res) {
          updateCrosshairs(res.px, res.topPy);
          updatePointHighlight(
            highlight,
            directPt ?? res.closestPoint,
            ctx.theme.textColor
          );
          return;
        }
      }
    }

    updatePointHighlight(highlight, null, ctx.theme.textColor);
    if (!slicesEnabled) hitRect.style.cursor = 'default';
    if (crosshairX) crosshairX.style.opacity = '0';
    if (crosshairY) crosshairY.style.opacity = '0';
    ctx.hideTooltip();
  });

  hitRect.addEventListener('mouseleave', () => {
    updatePointHighlight(highlight, null, ctx.theme.textColor);
    if (!slicesEnabled) hitRect.style.cursor = 'default';
    if (crosshairX) crosshairX.style.opacity = '0';
    if (crosshairY) crosshairY.style.opacity = '0';
    ctx.hideTooltip();
  });
}
