import { SUNBURST_FRAG, SUNBURST_VERT } from './webgl-sunburst-shaders';
import {
  packSunburstBoundary,
  pointInSunburstBoundary,
  SUNBURST_BOUNDARY_STRIDE,
  SUNBURST_FULL_CIRCLE
} from './webgl-sunburst-boundary';
import type {
  ChartEventTargetRegistration,
  ChartRenderContext,
  HierarchyNode
} from './types';
import { computeSunburstFocusSet } from '../models/sunburst-focus';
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
  arcBoundsVbo: WebGLBuffer;
  fillVbo: WebGLBuffer;
  boundaryVbo: WebGLBuffer;
  uCanvasSize: WebGLUniformLocation | null;
  uMargin: WebGLUniformLocation | null;
  uZoom: WebGLUniformLocation | null;
}

export interface SunburstPackedInstances {
  centerRadii: Float32Array;
  arcBounds: Float32Array;
  fillColors: Float32Array;
  boundary: Float32Array;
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
  packed: SunburstPackedInstances;
  onFocusFillUpdate: (nextFillColors: Float32Array) => void;
  callbacks?: SunburstWebGLCallbacks;
}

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
  const arcBoundsVbo = gl.createBuffer();
  const fillVbo = gl.createBuffer();
  const boundaryVbo = gl.createBuffer();

  if (
    !program ||
    !vao ||
    !quadVbo ||
    !centerRadiiVbo ||
    !arcBoundsVbo ||
    !fillVbo ||
    !boundaryVbo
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
  bindInstancedFloatAttr(gl, 2, arcBoundsVbo, 4);
  bindInstancedFloatAttr(gl, 3, fillVbo, 4);
  gl.bindBuffer(gl.ARRAY_BUFFER, boundaryVbo);
  const stride = SUNBURST_BOUNDARY_STRIDE * Float32Array.BYTES_PER_ELEMENT;
  for (let i = 0; i < SUNBURST_BOUNDARY_STRIDE / 4; i++) {
    const location = 4 + i;
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 4, gl.FLOAT, false, stride, i * 4 * Float32Array.BYTES_PER_ELEMENT);
    gl.vertexAttribDivisor(location, 1);
  }
  gl.bindVertexArray(null);

  return {
    program,
    vao,
    quadVbo,
    centerRadiiVbo,
    arcBoundsVbo,
    fillVbo,
    boundaryVbo,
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
  gl.deleteBuffer(handles.arcBoundsVbo);
  gl.deleteBuffer(handles.fillVbo);
  gl.deleteBuffer(handles.boundaryVbo);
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
  const arcBounds = new Float32Array(count * 4);
  const fillColors = new Float32Array(count * 4);
  const boundary = new Float32Array(count * SUNBURST_BOUNDARY_STRIDE);
  const colorCache = new Map<string, NormalizedRgba>();

  for (let i = 0; i < count; i++) {
    const arc = arcs[i];
    const g = arc.geometry;
    const o4 = i * 4;

    centerRadii[o4] = model.cx;
    centerRadii[o4 + 1] = model.cy;
    centerRadii[o4 + 2] = g.innerRadius;
    centerRadii[o4 + 3] = g.outerRadius;

    arcBounds[o4] = g.startAngle;
    arcBounds[o4 + 1] = g.endAngle;
    arcBounds[o4 + 2] = g.padAngle;
    arcBounds[o4 + 3] = packSunburstBoundary(g, arc.pathD, boundary, i * SUNBURST_BOUNDARY_STRIDE);

    const fill = resolveColor(resolveSunburstArcFill(arc, ctx), colorCache, 1);
    fillColors[o4] = fill[0];
    fillColors[o4 + 1] = fill[1];
    fillColors[o4 + 2] = fill[2];
    fillColors[o4 + 3] = fill[3];
  }

  return { centerRadii, arcBounds, fillColors, boundary };
}

export function uploadSunburstBuffers(
  gl: WebGL2RenderingContext,
  handles: SunburstProgramHandles,
  packed: SunburstPackedInstances
): void {
  gl.bindVertexArray(handles.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, handles.centerRadiiVbo);
  gl.bufferData(gl.ARRAY_BUFFER, packed.centerRadii, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, handles.arcBoundsVbo);
  gl.bufferData(gl.ARRAY_BUFFER, packed.arcBounds, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, handles.fillVbo);
  gl.bufferData(gl.ARRAY_BUFFER, packed.fillColors, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, handles.boundaryVbo);
  gl.bufferData(gl.ARRAY_BUFFER, packed.boundary, gl.DYNAMIC_DRAW);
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
  contains: (x: number, y: number) => boolean;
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
  theta: number,
  x: number,
  y: number
): boolean {
  const g = entry.arc.geometry;
  if (r < Math.min(g.innerRadius, g.outerRadius) || r > Math.max(g.innerRadius, g.outerRadius)) return false;
  const delta = normalizePositiveAngle(theta - entry.aMin);
  return (entry.sweep >= TWO_PI - FULL_CIRCLE_EPS || delta <= entry.sweep) && entry.contains(x, y);
}

function pickFromRingBucket(
  bucket: PolarRingBucket,
  r: number,
  theta: number,
  relTheta: number,
  x: number,
  y: number,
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
      if (relTheta <= entry.relMax && matchesArcPolar(entry, r, theta, x, y)) {
        return entry.arc;
      }
    }
  }

  for (let i = 0; i < entries.length; i++) {
    if (matchesArcPolar(entries[i], r, theta, x, y)) {
      return entries[i].arc;
    }
  }
  return null;
}

export function createSunburstPolarPicker(
  model: SunburstChartModel,
  packed: SunburstPackedInstances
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
    const segmentCount = packed.arcBounds[i * 4 + 3];
    const contains = (x: number, y: number): boolean =>
      segmentCount === SUNBURST_FULL_CIRCLE ||
      (segmentCount > 0 && pointInSunburstBoundary(
        x, y, packed.boundary, i * SUNBURST_BOUNDARY_STRIDE, segmentCount
      ));
    const minRadius = Math.min(g.innerRadius, g.outerRadius);
    const maxRadius = Math.max(g.innerRadius, g.outerRadius);
    const entry: PolarRingEntry = {
      arc,
      contains,
      aMin,
      aMax,
      sweep: aMax - aMin,
      relMin: aMin - modelMinAngle,
      relMax: aMax - modelMinAngle
    };
    let bucket = ringMap.get(arc.depth);
    if (!bucket) {
      bucket = {
        minInner: minRadius,
        maxOuter: maxRadius,
        entries: []
      };
      ringMap.set(arc.depth, bucket);
    } else {
      if (minRadius < bucket.minInner) bucket.minInner = minRadius;
      if (maxRadius > bucket.maxOuter) bucket.maxOuter = maxRadius;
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
      const hit = pickFromRingBucket(ring, r, theta, relTheta, dx, dy, canBinarySearch);
      if (hit) return hit;
    }
    return null;
  };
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

  const pickArc = createSunburstPolarPicker(model, helpers.packed);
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
      helpers.onFocusFillUpdate(helpers.packed.fillColors);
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
          const activeSet = computeSunburstFocusSet(model, arc.pathNames);
          if (activeSet) {
            focusDimmed = true;
            helpers.onFocusFillUpdate(
              buildDimmedFillColors(model, helpers.packed.fillColors, activeSet)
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
