import type {
  ChartEventTargetRegistration,
  ChartRenderContext,
  HierarchyNode
} from './types';
import type {
  ComputedSunburstArcModel,
  SunburstChartModel
} from '../models/sunburst.model';
import type {
  SunburstWebGLCallbacks,
  WebGLViewportTransform
} from './webgl-renderer.types';

const SVG_NS = 'http://www.w3.org/2000/svg';
const TWO_PI = Math.PI * 2;
const FULL_CIRCLE_EPS = 1e-4;

export type NormalizedRgba = readonly [number, number, number, number];

export interface SunburstProgramHandles {
  program: WebGLProgram;
  vao: WebGLVertexArrayObject;
  quadVbo: WebGLBuffer;
  centerRadiiVbo: WebGLBuffer;
  anglesPadStrokeVbo: WebGLBuffer;
  fillVbo: WebGLBuffer;
  strokeVbo: WebGLBuffer;
  uCanvasSize: WebGLUniformLocation | null;
  uMargin: WebGLUniformLocation | null;
  uZoom: WebGLUniformLocation | null;
}

export interface SunburstPackedInstances {
  centerRadii: Float32Array;
  anglesPadStroke: Float32Array;
  fillColors: Float32Array;
  strokeColors: Float32Array;
}

export interface SunburstDrawDims {
  width: number;
  height: number;
  marginLeft: number;
  marginTop: number;
}

export interface SunburstInteractionHelpers {
  resolvePlotCoords: (e: MouseEvent, ctx: ChartRenderContext<any>) => { x: number; y: number };
  resolveHighlightAnchor: (
    el: SVGElement,
    fallback: { left: number; top: number; width: number; height: number; relative?: boolean }
  ) => { left: number; top: number; width: number; height: number; relative?: boolean };
  baseFillColors: Float32Array;
  onFocusFillUpdate: (nextFillColors: Float32Array) => void;
  callbacks?: SunburstWebGLCallbacks;
}

const SUNBURST_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuadPos;
layout(location = 1) in vec4 aCenterRadii;
layout(location = 2) in vec4 aAnglesPadStroke;
layout(location = 3) in vec4 aFillColor;
layout(location = 4) in vec4 aStrokeColor;

uniform vec2 uCanvasSize;
uniform vec2 uMargin;
uniform vec3 uZoom;

out vec2 vLocal;
flat out vec2 vRadii;
flat out vec2 vMidCS;
flat out vec2 vHalfSweepSC;
flat out float vIsFull;
flat out float vStrokeWidth;
flat out vec4 vFill;
flat out vec4 vStroke;

const float TWO_PI = 6.28318530718;
const float HALF_PI = 1.57079632679;
const float PI = 3.14159265359;

bool angleInSpan(float target, float aMin, float sweep) {
  float diff = mod(target - aMin, TWO_PI);
  return diff <= sweep;
}

void main() {
  float rIn = max(0.0, aCenterRadii.z);
  float rOut = max(rIn, aCenterRadii.w);
  float aMin = min(aAnglesPadStroke.x, aAnglesPadStroke.y);
  float aMax = max(aAnglesPadStroke.x, aAnglesPadStroke.y);
  float sweep = max(0.0, aMax - aMin);
  float strokeW = max(0.0, aAnglesPadStroke.w);
  bool isFull = sweep >= TWO_PI - 0.0001;

  float halfPad = isFull ? 0.0 : min(aAnglesPadStroke.z * 0.5, sweep * 0.45);
  float effMin = aMin + halfPad;
  float effMax = aMax - halfPad;
  float mid = 0.5 * (effMin + effMax);
  float halfSweep = max(0.0, 0.5 * (effMax - effMin));

  vec2 bbMin;
  vec2 bbMax;
  if (isFull) {
    bbMin = vec2(-rOut);
    bbMax = vec2(rOut);
  } else {
    vec2 dir0 = vec2(sin(aMin), -cos(aMin));
    vec2 dir1 = vec2(sin(aMax), -cos(aMax));
    vec2 p0 = dir0 * rIn;
    vec2 p1 = dir0 * rOut;
    vec2 p2 = dir1 * rIn;
    vec2 p3 = dir1 * rOut;
    bbMin = min(min(p0, p1), min(p2, p3));
    bbMax = max(max(p0, p1), max(p2, p3));
    if (angleInSpan(0.0, aMin, sweep)) bbMin.y = min(bbMin.y, -rOut);
    if (angleInSpan(HALF_PI, aMin, sweep)) bbMax.x = max(bbMax.x, rOut);
    if (angleInSpan(PI, aMin, sweep)) bbMax.y = max(bbMax.y, rOut);
    if (angleInSpan(PI + HALF_PI, aMin, sweep)) bbMin.x = min(bbMin.x, -rOut);
  }

  float padPx = strokeW + 2.0;
  bbMin -= vec2(padPx);
  bbMax += vec2(padPx);

  vec2 local = mix(bbMin, bbMax, aQuadPos);
  vec2 plotPos = aCenterRadii.xy + local;
  vec2 screenPos = (plotPos + uMargin) * uZoom.z + uZoom.xy;
  vec2 clipPos = vec2(
    (screenPos.x / max(1.0, uCanvasSize.x)) * 2.0 - 1.0,
    1.0 - (screenPos.y / max(1.0, uCanvasSize.y)) * 2.0
  );

  gl_Position = vec4(clipPos, 0.0, 1.0);
  vLocal = local;
  vRadii = vec2(rIn, rOut);
  vMidCS = vec2(sin(mid), cos(mid));
  vHalfSweepSC = vec2(sin(halfSweep), cos(halfSweep));
  vIsFull = isFull ? 1.0 : 0.0;
  vStrokeWidth = strokeW;
  vFill = aFillColor;
  vStroke = aStrokeColor;
}
`;

const SUNBURST_FRAG = `#version 300 es
precision highp float;

in vec2 vLocal;
flat in vec2 vRadii;
flat in vec2 vMidCS;
flat in vec2 vHalfSweepSC;
flat in float vIsFull;
flat in float vStrokeWidth;
flat in vec4 vFill;
flat in vec4 vStroke;

out vec4 outColor;

void main() {
  float r = length(vLocal);
  float rIn = vRadii.x;
  float rOut = vRadii.y;
  float dRadial = max(r - rOut, rIn - r);

  float d;
  if (vIsFull > 0.5) {
    d = dRadial;
  } else {
    float px = vLocal.x * vMidCS.y + vLocal.y * vMidCS.x;
    float py = vLocal.x * vMidCS.x - vLocal.y * vMidCS.y;
    vec2 q = vec2(abs(px), py);
    float dLine = q.x * vHalfSweepSC.y - q.y * vHalfSweepSC.x;
    float proj = clamp(q.x * vHalfSweepSC.x + q.y * vHalfSweepSC.y, rIn, rOut);
    float distToEdge = length(q - vHalfSweepSC * proj);
    d = dLine > 0.0 ? distToEdge : max(dRadial, -distToEdge);
  }

  float aa = max(fwidth(d), 0.75);
  float outerAlpha = 1.0 - smoothstep(-aa, aa, d);
  if (outerAlpha <= 0.002) discard;

  float strokeFactor =
    vStrokeWidth > 0.001 && vStroke.a > 0.001
      ? smoothstep(-vStrokeWidth - aa, -vStrokeWidth + aa, d)
      : 0.0;
  vec4 col = mix(vFill, vStroke, strokeFactor);
  col.a *= outerAlpha;
  if (col.a <= 0.002) discard;
  outColor = col;
}
`;

export function createSunburstProgram(
  gl: WebGL2RenderingContext,
  linkProgram: (gl: WebGL2RenderingContext, vert: string, frag: string) => WebGLProgram | null,
  bindInstancedFloatAttr: (
    gl: WebGL2RenderingContext,
    location: number,
    vbo: WebGLBuffer,
    size: number
  ) => void
): SunburstProgramHandles | null {
  const program = linkProgram(gl, SUNBURST_VERT, SUNBURST_FRAG);
  const vao = gl.createVertexArray();
  const quadVbo = gl.createBuffer();
  const centerRadiiVbo = gl.createBuffer();
  const anglesPadStrokeVbo = gl.createBuffer();
  const fillVbo = gl.createBuffer();
  const strokeVbo = gl.createBuffer();

  if (
    !program ||
    !vao ||
    !quadVbo ||
    !centerRadiiVbo ||
    !anglesPadStrokeVbo ||
    !fillVbo ||
    !strokeVbo
  ) {
    return null;
  }

  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]),
    gl.STATIC_DRAW
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  bindInstancedFloatAttr(gl, 1, centerRadiiVbo, 4);
  bindInstancedFloatAttr(gl, 2, anglesPadStrokeVbo, 4);
  bindInstancedFloatAttr(gl, 3, fillVbo, 4);
  bindInstancedFloatAttr(gl, 4, strokeVbo, 4);
  gl.bindVertexArray(null);

  return {
    program,
    vao,
    quadVbo,
    centerRadiiVbo,
    anglesPadStrokeVbo,
    fillVbo,
    strokeVbo,
    uCanvasSize: gl.getUniformLocation(program, 'uCanvasSize'),
    uMargin: gl.getUniformLocation(program, 'uMargin'),
    uZoom: gl.getUniformLocation(program, 'uZoom')
  };
}

export function destroySunburstProgram(
  gl: WebGL2RenderingContext,
  handles: SunburstProgramHandles,
  deleteProgram = true
): void {
  gl.deleteBuffer(handles.quadVbo);
  gl.deleteBuffer(handles.centerRadiiVbo);
  gl.deleteBuffer(handles.anglesPadStrokeVbo);
  gl.deleteBuffer(handles.fillVbo);
  gl.deleteBuffer(handles.strokeVbo);
  gl.deleteVertexArray(handles.vao);
  if (deleteProgram) {
    gl.deleteProgram(handles.program);
  }
}

function resolveSunburstArcFill(
  arc: ComputedSunburstArcModel,
  ctx: ChartRenderContext<HierarchyNode>
): string {
  const resolved = ctx.resolveFill?.({
    id: arc.name,
    seriesId: arc.pathNames[0] || arc.name,
    category: arc.pathNames[0] || arc.name,
    index: arc.index,
    value: arc.value,
    color: arc.color,
    chartType: 'sunburst',
    target: 'arc',
    datum: {
      id: arc.name,
      name: arc.name,
      breadcrumb: arc.breadcrumb,
      pathNames: arc.pathNames,
      depth: arc.depth,
      value: arc.value
    }
  });
  if (resolved && !resolved.trim().startsWith('url(')) {
    return resolved;
  }
  return arc.color;
}

export function packSunburstInstances(
  model: SunburstChartModel,
  ctx: ChartRenderContext<HierarchyNode>,
  resolveColor: (
    raw: string,
    cache: Map<string, NormalizedRgba>,
    opacityMultiplier?: number
  ) => NormalizedRgba
): SunburstPackedInstances {
  const arcs = model.arcs;
  const count = arcs.length;
  const centerRadii = new Float32Array(count * 4);
  const anglesPadStroke = new Float32Array(count * 4);
  const fillColors = new Float32Array(count * 4);
  const strokeColors = new Float32Array(count * 4);
  const colorCache = new Map<string, NormalizedRgba>();
  const bgStroke = resolveColor(ctx.theme.background, colorCache, 1);

  for (let i = 0; i < count; i++) {
    const arc = arcs[i];
    const g = arc.geometry;
    const o4 = i * 4;

    centerRadii[o4] = model.cx;
    centerRadii[o4 + 1] = model.cy;
    centerRadii[o4 + 2] = g.innerRadius;
    centerRadii[o4 + 3] = g.outerRadius;

    const strokeWidth = arc.arcLength > 4 && arc.ringThickness > 4 ? 0.75 : 0;
    anglesPadStroke[o4] = g.startAngle;
    anglesPadStroke[o4 + 1] = g.endAngle;
    anglesPadStroke[o4 + 2] = g.padAngle;
    anglesPadStroke[o4 + 3] = strokeWidth;

    const fill = resolveColor(resolveSunburstArcFill(arc, ctx), colorCache, 1);
    fillColors[o4] = fill[0];
    fillColors[o4 + 1] = fill[1];
    fillColors[o4 + 2] = fill[2];
    fillColors[o4 + 3] = fill[3];

    strokeColors[o4] = bgStroke[0];
    strokeColors[o4 + 1] = bgStroke[1];
    strokeColors[o4 + 2] = bgStroke[2];
    strokeColors[o4 + 3] = bgStroke[3];
  }

  return { centerRadii, anglesPadStroke, fillColors, strokeColors };
}

export function uploadSunburstBuffers(
  gl: WebGL2RenderingContext,
  handles: SunburstProgramHandles,
  packed: SunburstPackedInstances
): void {
  gl.bindVertexArray(handles.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, handles.centerRadiiVbo);
  gl.bufferData(gl.ARRAY_BUFFER, packed.centerRadii, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, handles.anglesPadStrokeVbo);
  gl.bufferData(gl.ARRAY_BUFFER, packed.anglesPadStroke, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, handles.fillVbo);
  gl.bufferData(gl.ARRAY_BUFFER, packed.fillColors, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, handles.strokeVbo);
  gl.bufferData(gl.ARRAY_BUFFER, packed.strokeColors, gl.DYNAMIC_DRAW);
  gl.bindVertexArray(null);
}

export function uploadSunburstFillColors(
  gl: WebGL2RenderingContext,
  handles: SunburstProgramHandles,
  fillColors: Float32Array
): void {
  gl.bindBuffer(gl.ARRAY_BUFFER, handles.fillVbo);
  gl.bufferData(gl.ARRAY_BUFFER, fillColors, gl.DYNAMIC_DRAW);
}

export function drawSunburstInstances(
  gl: WebGL2RenderingContext,
  handles: SunburstProgramHandles,
  dims: SunburstDrawDims,
  transform: WebGLViewportTransform,
  count: number
): void {
  gl.useProgram(handles.program);
  gl.uniform2f(handles.uCanvasSize, dims.width, dims.height);
  gl.uniform2f(handles.uMargin, dims.marginLeft, dims.marginTop);
  gl.uniform3f(handles.uZoom, transform.x, transform.y, transform.k);

  gl.bindVertexArray(handles.vao);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count);
  gl.bindVertexArray(null);
}

export function buildSunburstArcEventReg(
  arc: ComputedSunburstArcModel
): ChartEventTargetRegistration {
  return {
    target: 'sunburstArc',
    category: 'item',
    id: arc.name,
    data: {
      id: arc.name,
      name: arc.name,
      breadcrumb: arc.breadcrumb,
      pathNames: arc.pathNames,
      depth: arc.depth,
      value: arc.value,
      percentage: arc.percentage,
      index: arc.index,
      count: arc.totalCount,
      hasChildren: arc.hasChildren,
      color: arc.color
    }
  };
}

interface PolarRingEntry {
  arc: ComputedSunburstArcModel;
  aMin: number;
  aMax: number;
  sweep: number;
  relMin: number;
  relMax: number;
}

interface PolarRingBucket {
  minInner: number;
  maxOuter: number;
  entries: PolarRingEntry[];
}

function normalizePositiveAngle(angle: number): number {
  const m = angle % TWO_PI;
  return m < 0 ? m + TWO_PI : m;
}

function matchesArcPolar(
  entry: PolarRingEntry,
  r: number,
  theta: number
): boolean {
  const g = entry.arc.geometry;
  if (r < g.innerRadius || r > g.outerRadius) return false;
  if (entry.sweep >= TWO_PI - FULL_CIRCLE_EPS) return true;
  const delta = normalizePositiveAngle(theta - entry.aMin);
  return delta <= entry.sweep;
}

function pickFromRingBucket(
  bucket: PolarRingBucket,
  r: number,
  theta: number,
  relTheta: number,
  canBinarySearch: boolean
): ComputedSunburstArcModel | null {
  const entries = bucket.entries;
  if (canBinarySearch && entries.length > 16) {
    let lo = 0;
    let hi = entries.length - 1;
    let candidate = -1;
    while (lo <= hi) {
      const mid = Math.trunc((lo + hi) / 2);
      if (entries[mid].relMin <= relTheta) {
        candidate = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    if (candidate >= 0) {
      const entry = entries[candidate];
      if (relTheta <= entry.relMax && matchesArcPolar(entry, r, theta)) {
        return entry.arc;
      }
    }
  }

  for (let i = 0; i < entries.length; i++) {
    if (matchesArcPolar(entries[i], r, theta)) {
      return entries[i].arc;
    }
  }
  return null;
}

export function createSunburstPolarPicker(
  model: SunburstChartModel
): (lx: number, ly: number) => ComputedSunburstArcModel | null {
  if (model.arcs.length === 0) return () => null;

  const startRad = (model.startAngle * Math.PI) / 180;
  const endRad = (model.endAngle * Math.PI) / 180;
  const modelMinAngle = Math.min(startRad, endRad);
  const canBinarySearch = Math.abs(endRad - startRad) <= TWO_PI + FULL_CIRCLE_EPS;

  const ringMap = new Map<number, PolarRingBucket>();
  for (let i = 0; i < model.arcs.length; i++) {
    const arc = model.arcs[i];
    const g = arc.geometry;
    const aMin = Math.min(g.startAngle, g.endAngle);
    const aMax = Math.max(g.startAngle, g.endAngle);
    const entry: PolarRingEntry = {
      arc,
      aMin,
      aMax,
      sweep: aMax - aMin,
      relMin: aMin - modelMinAngle,
      relMax: aMax - modelMinAngle
    };
    let bucket = ringMap.get(arc.depth);
    if (!bucket) {
      bucket = {
        minInner: g.innerRadius,
        maxOuter: g.outerRadius,
        entries: []
      };
      ringMap.set(arc.depth, bucket);
    } else {
      if (g.innerRadius < bucket.minInner) bucket.minInner = g.innerRadius;
      if (g.outerRadius > bucket.maxOuter) bucket.maxOuter = g.outerRadius;
    }
    bucket.entries.push(entry);
  }

  const rings = Array.from(ringMap.values());
  if (canBinarySearch) {
    for (const ring of rings) {
      ring.entries.sort((a, b) => a.relMin - b.relMin);
    }
  }

  return (lx: number, ly: number): ComputedSunburstArcModel | null => {
    const dx = lx - model.cx;
    const dy = ly - model.cy;
    const r = Math.hypot(dx, dy);
    const theta = Math.atan2(dx, -dy);
    const relTheta = normalizePositiveAngle(theta - modelMinAngle);

    for (let i = 0; i < rings.length; i++) {
      const ring = rings[i];
      if (r < ring.minInner || r > ring.maxOuter) continue;
      const hit = pickFromRingBucket(ring, r, theta, relTheta, canBinarySearch);
      if (hit) return hit;
    }
    return null;
  };
}

function computeFocusPathKeys(
  model: SunburstChartModel,
  hoveredPathNames: string[]
): Set<string> | null {
  const mode = model.focusMode;
  if (!mode || mode === 'none' || hoveredPathNames.length === 0) return null;

  const activePathKeys = new Set<string>();
  if (mode === 'ancestor') {
    for (let len = 1; len <= hoveredPathNames.length; len++) {
      activePathKeys.add(hoveredPathNames.slice(0, len).join('/'));
    }
    return activePathKeys;
  }

  for (const arcItem of model.arcs) {
    if (arcItem.pathNames.length < hoveredPathNames.length) continue;
    let match = true;
    for (let i = 0; i < hoveredPathNames.length; i++) {
      if (arcItem.pathNames[i] !== hoveredPathNames[i]) {
        match = false;
        break;
      }
    }
    if (match) activePathKeys.add(arcItem.pathKey);
  }
  return activePathKeys;
}

function buildDimmedFillColors(
  model: SunburstChartModel,
  baseFillColors: Float32Array,
  activeSet: Set<string>
): Float32Array {
  const next = new Float32Array(baseFillColors);
  for (let i = 0; i < model.arcs.length; i++) {
    if (!activeSet.has(model.arcs[i].pathKey)) {
      next[i * 4 + 3] = baseFillColors[i * 4 + 3] * 0.25;
    }
  }
  return next;
}

function showSunburstTooltip(
  arc: ComputedSunburstArcModel,
  model: SunburstChartModel,
  ctx: ChartRenderContext<HierarchyNode>,
  highlight: SVGPathElement,
  e: MouseEvent,
  resolveHighlightAnchor: SunburstInteractionHelpers['resolveHighlightAnchor']
): void {
  const fallbackAnchor = {
    left: ctx.margin.left + model.cx + arc.centroid[0] - 8,
    top: ctx.margin.top + model.cy + arc.centroid[1] - 8,
    width: 16,
    height: 16,
    relative: true
  };
  ctx.showTooltip(
    {
      title: arc.breadcrumb,
      label: arc.name,
      category: arc.pathNames[0] || arc.name,
      value: arc.value,
      formattedValue: `${ctx.i18n.formatNumber(arc.value, { useGrouping: false })} (${ctx.i18n.formatPercent(arc.percentage / 100, { minimumFractionDigits: 1, maximumFractionDigits: 1 })})`,
      color: arc.color,
      percentage: arc.percentage,
      anchor: resolveHighlightAnchor(highlight, fallbackAnchor),
      datum: {
        name: arc.name,
        breadcrumb: arc.breadcrumb,
        pathNames: arc.pathNames,
        depth: arc.depth,
        value: arc.value,
        percentage: arc.percentage
      }
    },
    e.clientX,
    e.clientY
  );
}

export function mountSunburstInteraction(
  model: SunburstChartModel,
  ctx: ChartRenderContext<HierarchyNode>,
  helpers: SunburstInteractionHelpers
): void {
  if (ctx.isInteractive === false || model.arcs.length === 0) return;

  const hitRect = document.createElementNS(SVG_NS, 'rect');
  hitRect.setAttribute('class', 'mc-sunburst-webgl-hit');
  hitRect.setAttribute('x', '0');
  hitRect.setAttribute('y', '0');
  hitRect.setAttribute('width', String(Math.max(0, ctx.innerWidth)));
  hitRect.setAttribute('height', String(Math.max(0, ctx.innerHeight)));
  hitRect.setAttribute('fill', 'transparent');

  const highlight = document.createElementNS(SVG_NS, 'path');
  highlight.setAttribute('class', 'mc-sunburst-webgl-highlight');
  highlight.setAttribute('transform', `translate(${model.cx}, ${model.cy})`);
  highlight.setAttribute('fill', 'none');
  highlight.setAttribute('stroke', ctx.theme.textColor);
  highlight.setAttribute('stroke-width', '2');
  highlight.setAttribute('pointer-events', 'none');
  highlight.setAttribute('display', 'none');

  ctx.layerGroup.appendChild(hitRect);
  ctx.layerGroup.appendChild(highlight);

  const pickArc = createSunburstPolarPicker(model);
  const pickFromEvent = (ev: Event): ComputedSunburstArcModel | null => {
    if (typeof (ev as MouseEvent).clientX !== 'number') return null;
    const { x, y } = helpers.resolvePlotCoords(ev as MouseEvent, ctx);
    return pickArc(x, y);
  };

  ctx.registerEventTargetResolver?.(hitRect, (ev) => {
    const arc = pickFromEvent(ev);
    return arc ? buildSunburstArcEventReg(arc) : null;
  });

  const hasFocusMode = Boolean(model.focusMode && model.focusMode !== 'none');
  let hoveredArc: ComputedSunburstArcModel | null = null;
  let focusDimmed = false;

  const clearHoverVisuals = () => {
    hoveredArc = null;
    highlight.setAttribute('display', 'none');
    highlight.removeAttribute('data-name');
    highlight.removeAttribute('data-path');
    highlight.removeAttribute('data-active-index');
    hitRect.style.cursor = 'default';
    if (focusDimmed) {
      focusDimmed = false;
      helpers.onFocusFillUpdate(helpers.baseFillColors);
    }
  };

  hitRect.addEventListener('mousemove', (e) => {
    const arc = pickFromEvent(e);
    if (arc !== hoveredArc) {
      hoveredArc = arc;
      if (!arc) {
        clearHoverVisuals();
      } else {
        highlight.setAttribute('d', arc.pathD);
        highlight.setAttribute('data-name', arc.name);
        highlight.setAttribute('data-path', arc.pathKey);
        highlight.setAttribute('data-active-index', String(arc.index));
        highlight.removeAttribute('display');
        hitRect.style.cursor =
          model.interactiveDrilldown && arc.hasChildren ? 'pointer' : 'default';

        if (hasFocusMode) {
          const activeSet = computeFocusPathKeys(model, arc.pathNames);
          if (activeSet) {
            focusDimmed = true;
            helpers.onFocusFillUpdate(
              buildDimmedFillColors(model, helpers.baseFillColors, activeSet)
            );
          }
        }
      }
    }

    if (arc) {
      showSunburstTooltip(
        arc,
        model,
        ctx,
        highlight,
        e as MouseEvent,
        helpers.resolveHighlightAnchor
      );
    } else {
      ctx.hideTooltip();
    }
  });

  hitRect.addEventListener('mouseleave', () => {
    clearHoverVisuals();
    ctx.hideTooltip();
  });

  if (model.interactiveDrilldown && helpers.callbacks?.onDrilldown) {
    const onDrilldown = helpers.callbacks.onDrilldown;
    hitRect.addEventListener('click', (e) => {
      if (ctx.isSelectionEnabled) return;
      const arc = pickFromEvent(e);
      if (arc?.hasChildren) {
        ctx.hideTooltip();
        onDrilldown(arc.pathNames);
      }
    });
  }
}
