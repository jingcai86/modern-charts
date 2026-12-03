import { resolveChartPointAnchor } from './tooltip-anchor';
import type { WebGLSankeyRenderOptions } from './webgl-renderer.types';
import type {
  ChartEventTargetRegistration,
  ChartRenderContext,
  SankeyData
} from './types';
import { computeSankeyFocusSet } from '../models/sankey-focus';
import type {
  ComputedSankeyLinkModel,
  ComputedSankeyNodeModel,
  SankeyChartModel
} from '../models/sankey.model';

const SVG_NS = 'http://www.w3.org/2000/svg';

export const SANKEY_RIBBON_SEGMENTS = 24;
export const SANKEY_RIBBON_VERTEX_COUNT = SANKEY_RIBBON_SEGMENTS * 6;

export type SankeyNormalizedRgba = readonly [number, number, number, number];

export interface WebGLSankeyDeps {
  linkProgram: (
    gl: WebGL2RenderingContext,
    vertSource: string,
    fragSource: string
  ) => WebGLProgram | null;
  bindInstancedFloatAttr: (
    gl: WebGL2RenderingContext,
    location: number,
    vbo: WebGLBuffer,
    size: number
  ) => void;
  resolveRgba: (
    rawColor: string,
    cache: Map<string, SankeyNormalizedRgba>,
    opacityMultiplier?: number
  ) => SankeyNormalizedRgba;
  resolvePlotCoords: (
    e: MouseEvent,
    ctx: ChartRenderContext<any>
  ) => { x: number; y: number };
  resolveHighlightAnchor: (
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
}

export interface SankeyRibbonProgramHandles {
  program: WebGLProgram;
  vao: WebGLVertexArrayObject;
  stripVbo: WebGLBuffer;
  endpointsVbo: WebGLBuffer;
  paramsVbo: WebGLBuffer;
  sourceColorVbo: WebGLBuffer;
  targetColorVbo: WebGLBuffer;
  uCanvasSize: WebGLUniformLocation | null;
  uMargin: WebGLUniformLocation | null;
  uZoom: WebGLUniformLocation | null;
}

export interface SankeyGpuBufferSet {
  linkEndpoints: Float32Array;
  linkParams: Float32Array;
  linkSourceColors: Float32Array;
  linkTargetColors: Float32Array;
  linkPaintAlphas: Float32Array;
  nodeRects: Float32Array;
  nodeColors: Float32Array;
  nodeCornerShape: Float32Array;
}

export type SankeyHoverTarget =
  | { kind: 'node'; id: string; node: ComputedSankeyNodeModel }
  | { kind: 'link'; id: string; link: ComputedSankeyLinkModel };

const SANKEY_RIBBON_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aRibbonUV;
layout(location = 1) in vec4 aEndpoints;
layout(location = 2) in vec3 aParams;
layout(location = 3) in vec4 aSourceColor;
layout(location = 4) in vec4 aTargetColor;

uniform vec2 uCanvasSize;
uniform vec2 uMargin;
uniform vec3 uZoom;

out vec4 vColor;
out float vEdgeDist;
out float vHalfWidth;

void main() {
  float t = aRibbonUV.x;
  float v = aRibbonUV.y;
  float u = 1.0 - t;

  float width = max(0.5, aParams.x);
  float c = aParams.y;
  float isVert = aParams.z;

  float sMajor = 3.0 * u * u * t * c + 3.0 * u * t * t * (1.0 - c) + t * t * t;
  float sMinor = 3.0 * u * t * t + t * t * t;

  float aaPad = 1.0 / max(0.25, uZoom.z);
  float halfW = width * 0.5;
  float offset = v * (halfW + aaPad);

  vec2 plotPos;
  if (isVert > 0.5) {
    plotPos = vec2(
      mix(aEndpoints.x, aEndpoints.z, sMinor) + offset,
      mix(aEndpoints.y, aEndpoints.w, sMajor)
    );
  } else {
    plotPos = vec2(
      mix(aEndpoints.x, aEndpoints.z, sMajor),
      mix(aEndpoints.y, aEndpoints.w, sMinor) + offset
    );
  }

  vec2 screenPos = (plotPos + uMargin) * uZoom.z + uZoom.xy;
  vec2 clipPos = vec2(
    (screenPos.x / max(1.0, uCanvasSize.x)) * 2.0 - 1.0,
    1.0 - (screenPos.y / max(1.0, uCanvasSize.y)) * 2.0
  );

  gl_Position = vec4(clipPos, 0.0, 1.0);
  vColor = mix(aSourceColor, aTargetColor, sMajor);
  vEdgeDist = offset;
  vHalfWidth = halfW;
}
`;

const SANKEY_RIBBON_FRAG = `#version 300 es
precision highp float;

in vec4 vColor;
in float vEdgeDist;
in float vHalfWidth;

out vec4 outColor;

void main() {
  float d = abs(vEdgeDist) - vHalfWidth;
  float aa = max(fwidth(d), 0.5);
  float edgeAlpha = 1.0 - smoothstep(-aa, aa, d);
  float alpha = vColor.a * edgeAlpha;
  if (alpha <= 0.002) discard;
  outColor = vec4(vColor.rgb, alpha);
}
`;

function buildRibbonStripMesh(segments: number): Float32Array {
  const vertices = new Float32Array(segments * 6 * 2);
  let cursor = 0;
  for (let i = 0; i < segments; i++) {
    const t0 = i / segments;
    const t1 = (i + 1) / segments;
    vertices[cursor++] = t0;
    vertices[cursor++] = -1;
    vertices[cursor++] = t1;
    vertices[cursor++] = -1;
    vertices[cursor++] = t0;
    vertices[cursor++] = 1;
    vertices[cursor++] = t0;
    vertices[cursor++] = 1;
    vertices[cursor++] = t1;
    vertices[cursor++] = -1;
    vertices[cursor++] = t1;
    vertices[cursor++] = 1;
  }
  return vertices;
}

export function createSankeyRibbonProgram(
  gl: WebGL2RenderingContext,
  deps: Pick<WebGLSankeyDeps, 'linkProgram' | 'bindInstancedFloatAttr'>
): SankeyRibbonProgramHandles | null {
  const program = deps.linkProgram(gl, SANKEY_RIBBON_VERT, SANKEY_RIBBON_FRAG);
  const vao = gl.createVertexArray();
  const stripVbo = gl.createBuffer();
  const endpointsVbo = gl.createBuffer();
  const paramsVbo = gl.createBuffer();
  const sourceColorVbo = gl.createBuffer();
  const targetColorVbo = gl.createBuffer();
  if (
    !program ||
    !vao ||
    !stripVbo ||
    !endpointsVbo ||
    !paramsVbo ||
    !sourceColorVbo ||
    !targetColorVbo
  ) {
    return null;
  }

  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, stripVbo);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    buildRibbonStripMesh(SANKEY_RIBBON_SEGMENTS),
    gl.STATIC_DRAW
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  deps.bindInstancedFloatAttr(gl, 1, endpointsVbo, 4);
  deps.bindInstancedFloatAttr(gl, 2, paramsVbo, 3);
  deps.bindInstancedFloatAttr(gl, 3, sourceColorVbo, 4);
  deps.bindInstancedFloatAttr(gl, 4, targetColorVbo, 4);
  gl.bindVertexArray(null);

  return {
    program,
    vao,
    stripVbo,
    endpointsVbo,
    paramsVbo,
    sourceColorVbo,
    targetColorVbo,
    uCanvasSize: gl.getUniformLocation(program, 'uCanvasSize'),
    uMargin: gl.getUniformLocation(program, 'uMargin'),
    uZoom: gl.getUniformLocation(program, 'uZoom')
  };
}

export function destroySankeyRibbonProgram(
  gl: WebGL2RenderingContext,
  handles: SankeyRibbonProgramHandles,
  deleteProgram = true
): void {
  gl.deleteBuffer(handles.stripVbo);
  gl.deleteBuffer(handles.endpointsVbo);
  gl.deleteBuffer(handles.paramsVbo);
  gl.deleteBuffer(handles.sourceColorVbo);
  gl.deleteBuffer(handles.targetColorVbo);
  gl.deleteVertexArray(handles.vao);
  if (deleteProgram) {
    gl.deleteProgram(handles.program);
  }
}

function resolveSolidColor(resolved: string | undefined, fallback: string): string {
  if (!resolved || resolved.startsWith('url(')) return fallback;
  return resolved;
}

export function packSankeyGpuBuffers(
  model: SankeyChartModel,
  ctx: ChartRenderContext<SankeyData>,
  resolveRgba: WebGLSankeyDeps['resolveRgba'],
  options: WebGLSankeyRenderOptions
): SankeyGpuBufferSet {
  const linkCount = options.renderLinks ? model.links.length : 0;
  const nodeCount = options.renderNodes ? model.nodes.length : 0;

  const linkEndpoints = new Float32Array(linkCount * 4);
  const linkParams = new Float32Array(linkCount * 3);
  const linkSourceColors = new Float32Array(linkCount * 4);
  const linkTargetColors = new Float32Array(linkCount * 4);
  const linkPaintAlphas = new Float32Array(linkCount * 2);

  const nodeRects = new Float32Array(nodeCount * 4);
  const nodeColors = new Float32Array(nodeCount * 4);
  const nodeCornerShape = new Float32Array(nodeCount * 2);

  const colorCache = new Map<string, SankeyNormalizedRgba>();

  for (let i = 0; i < linkCount; i++) {
    const link = model.links[i];
    const o4 = i * 4;
    const o3 = i * 3;
    linkEndpoints[o4] = link.sx;
    linkEndpoints[o4 + 1] = link.sy;
    linkEndpoints[o4 + 2] = link.tx;
    linkEndpoints[o4 + 3] = link.ty;

    linkParams[o3] = link.width;
    linkParams[o3 + 1] = link.curveness;
    linkParams[o3 + 2] = link.isVertical ? 1 : 0;

    const customFill = ctx.resolveFill?.({
      id: link.id,
      seriesId: link.source.id,
      category: link.target.id,
      index: link.index,
      value: link.value,
      color: link.source.color,
      chartType: 'sankey',
      target: 'link',
      datum: {
        id: link.id,
        source: link.source.id,
        target: link.target.id,
        value: link.value
      }
    });
    const hasCustomSolid =
      Boolean(customFill) &&
      customFill !== link.source.color &&
      !customFill!.startsWith('url(');
    const srcColor = hasCustomSolid ? customFill! : link.source.color;
    const dstColor = hasCustomSolid ? customFill! : link.target.color;

    const srcRgba = resolveRgba(srcColor, colorCache);
    const dstRgba = resolveRgba(dstColor, colorCache);
    const opacity = Math.max(0, Math.min(1, link.opacity));
    linkPaintAlphas[i * 2] = srcRgba[3];
    linkPaintAlphas[i * 2 + 1] = dstRgba[3];

    linkSourceColors[o4] = srcRgba[0];
    linkSourceColors[o4 + 1] = srcRgba[1];
    linkSourceColors[o4 + 2] = srcRgba[2];
    linkSourceColors[o4 + 3] = srcRgba[3] * opacity;

    linkTargetColors[o4] = dstRgba[0];
    linkTargetColors[o4 + 1] = dstRgba[1];
    linkTargetColors[o4 + 2] = dstRgba[2];
    linkTargetColors[o4 + 3] = dstRgba[3] * opacity;
  }

  for (let i = 0; i < nodeCount; i++) {
    const node = model.nodes[i];
    const o4 = i * 4;
    const o2 = i * 2;
    nodeRects[o4] = node.x0;
    nodeRects[o4 + 1] = node.y0;
    nodeRects[o4 + 2] = Math.max(4, node.x1 - node.x0);
    nodeRects[o4 + 3] = Math.max(4, node.y1 - node.y0);

    const customNodeFill = ctx.resolveFill?.({
      id: node.id,
      seriesId: node.id,
      category: node.name,
      index: node.index,
      value: node.value,
      color: node.color,
      chartType: 'sankey',
      target: 'node',
      datum: node
    });
    const col = resolveRgba(
      resolveSolidColor(customNodeFill, node.color),
      colorCache,
      1
    );
    nodeColors[o4] = col[0];
    nodeColors[o4 + 1] = col[1];
    nodeColors[o4 + 2] = col[2];
    nodeColors[o4 + 3] = col[3];

    nodeCornerShape[o2] = node.borderRadius;
    nodeCornerShape[o2 + 1] = 0;
  }

  return {
    linkEndpoints,
    linkParams,
    linkSourceColors,
    linkTargetColors,
    linkPaintAlphas,
    nodeRects,
    nodeColors,
    nodeCornerShape
  };
}

export function computeSankeyFocusColorArrays(
  model: SankeyChartModel,
  base: SankeyGpuBufferSet,
  target: SankeyHoverTarget | null
): {
  linkSourceColors: Float32Array;
  linkTargetColors: Float32Array;
  nodeColors: Float32Array;
} {
  if (!target) {
    return {
      linkSourceColors: base.linkSourceColors,
      linkTargetColors: base.linkTargetColors,
      nodeColors: base.nodeColors
    };
  }

  const focusSet = computeSankeyFocusSet(
    model,
    { kind: target.kind, id: target.id },
    model.focusMode
  );

  if (!focusSet) {
    if (target.kind !== 'link') {
      return {
        linkSourceColors: base.linkSourceColors,
        linkTargetColors: base.linkTargetColors,
        nodeColors: base.nodeColors
      };
    }
    const linkSourceColors = new Float32Array(base.linkSourceColors);
    const linkTargetColors = new Float32Array(base.linkTargetColors);
    const idx = target.link.index;
    const hoverAlpha = Math.min(0.92, target.link.opacity + 0.35);
    linkSourceColors[idx * 4 + 3] = base.linkPaintAlphas[idx * 2] * hoverAlpha;
    linkTargetColors[idx * 4 + 3] = base.linkPaintAlphas[idx * 2 + 1] * hoverAlpha;
    return {
      linkSourceColors,
      linkTargetColors,
      nodeColors: base.nodeColors
    };
  }

  const { activeNodeIds, activeLinkIds } = focusSet;
  const linkSourceColors = new Float32Array(base.linkSourceColors);
  const linkTargetColors = new Float32Array(base.linkTargetColors);
  const nodeColors = new Float32Array(base.nodeColors);

  for (let i = 0; i < linkSourceColors.length / 4; i++) {
    const link = model.links[i];
    const isActive = activeLinkIds.has(link.id);
    const alpha = isActive
      ? Math.min(0.92, link.opacity + 0.35)
      : Math.max(0.06, link.opacity * 0.18);
    linkSourceColors[i * 4 + 3] = base.linkPaintAlphas[i * 2] * alpha;
    linkTargetColors[i * 4 + 3] = base.linkPaintAlphas[i * 2 + 1] * alpha;
  }

  for (let i = 0; i < nodeColors.length / 4; i++) {
    const node = model.nodes[i];
    const isActive = activeNodeIds.has(node.id);
    nodeColors[i * 4 + 3] = isActive
      ? base.nodeColors[i * 4 + 3]
      : base.nodeColors[i * 4 + 3] * 0.22;
  }

  return { linkSourceColors, linkTargetColors, nodeColors };
}

function evalMajorBezier(t: number, curveness: number): number {
  const u = 1 - t;
  return (
    3 * u * u * t * curveness +
    3 * u * t * t * (1 - curveness) +
    t * t * t
  );
}

function solveMajorBezierT(targetNorm: number, curveness: number): number {
  if (targetNorm <= 0) return 0;
  if (targetNorm >= 1) return 1;
  let lo = 0;
  let hi = 1;
  for (let iter = 0; iter < 18; iter++) {
    const mid = (lo + hi) * 0.5;
    if (evalMajorBezier(mid, curveness) < targetNorm) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return (lo + hi) * 0.5;
}

function pointHitsSankeyLink(
  link: ComputedSankeyLinkModel,
  lx: number,
  ly: number
): boolean {
  const halfW = link.width * 0.5;
  if (link.isVertical) {
    const minY = Math.min(link.sy, link.ty);
    const maxY = Math.max(link.sy, link.ty);
    if (ly < minY || ly > maxY) return false;
    const minX = Math.min(link.sx, link.tx) - halfW;
    const maxX = Math.max(link.sx, link.tx) + halfW;
    if (lx < minX || lx > maxX) return false;
    const spanY = link.ty - link.sy;
    const norm = Math.abs(spanY) > 1e-6 ? (ly - link.sy) / spanY : 0.5;
    const t = solveMajorBezierT(norm, link.curveness);
    const sMinor = 3 * (1 - t) * t * t + t * t * t;
    const centerX = link.sx + (link.tx - link.sx) * sMinor;
    return Math.abs(lx - centerX) <= halfW;
  }

  const minX = Math.min(link.sx, link.tx);
  const maxX = Math.max(link.sx, link.tx);
  if (lx < minX || lx > maxX) return false;
  const minY = Math.min(link.sy, link.ty) - halfW;
  const maxY = Math.max(link.sy, link.ty) + halfW;
  if (ly < minY || ly > maxY) return false;
  const spanX = link.tx - link.sx;
  const norm = Math.abs(spanX) > 1e-6 ? (lx - link.sx) / spanX : 0.5;
  const t = solveMajorBezierT(norm, link.curveness);
  const sMinor = 3 * (1 - t) * t * t + t * t * t;
  const centerY = link.sy + (link.ty - link.sy) * sMinor;
  return Math.abs(ly - centerY) <= halfW;
}

function pointHitsSankeyNode(
  node: ComputedSankeyNodeModel,
  x: number,
  y: number
): boolean {
  const w = Math.max(4, node.x1 - node.x0);
  const h = Math.max(4, node.y1 - node.y0);
  const lx = x - node.x0;
  const ly = y - node.y0;
  if (lx < 0 || ly < 0 || lx > w || ly > h) return false;

  const minHalf = Math.min(w, h) / 2;
  if (minHalf < 3) return true;
  const r = Math.min(node.borderRadius, minHalf);
  const dx = Math.max(0, r - lx, lx - (w - r));
  const dy = Math.max(0, r - ly, ly - (h - r));
  return dx * dx + dy * dy <= r * r;
}

export function pickSankeyTarget(
  model: SankeyChartModel,
  lx: number,
  ly: number,
  options: WebGLSankeyRenderOptions
): SankeyHoverTarget | null {
  const nodeCount = options.renderNodes ? model.nodes.length : 0;
  for (let i = nodeCount - 1; i >= 0; i--) {
    const node = model.nodes[i];
    if (pointHitsSankeyNode(node, lx, ly)) {
      return { kind: 'node', id: node.id, node };
    }
  }

  const linkCount = options.renderLinks ? model.links.length : 0;
  for (let i = linkCount - 1; i >= 0; i--) {
    const link = model.links[i];
    if (pointHitsSankeyLink(link, lx, ly)) {
      return { kind: 'link', id: link.id, link };
    }
  }

  return null;
}

export function buildSankeyNodeEventReg(
  node: ComputedSankeyNodeModel
): ChartEventTargetRegistration {
  return {
    target: 'sankeyNode',
    category: 'item',
    id: node.id,
    data: {
      id: node.id,
      name: node.name,
      column: node.column,
      value: node.value,
      index: node.index,
      count: node.totalNodes,
      color: node.color,
      bounds: {
        x: node.x0,
        y: node.y0,
        width: Math.max(4, node.x1 - node.x0),
        height: Math.max(4, node.y1 - node.y0)
      }
    }
  };
}

export function buildSankeyLinkEventReg(
  link: ComputedSankeyLinkModel
): ChartEventTargetRegistration {
  return {
    target: 'sankeyLink',
    category: 'item',
    id: link.id,
    data: {
      id: link.id,
      source: link.source.id,
      sourceName: link.source.name,
      target: link.target.id,
      targetName: link.target.name,
      value: link.value,
      index: link.index,
      count: link.totalLinks,
      width: link.width,
      color: link.source.color
    }
  };
}

function roundedRectPath(
  x: number,
  y: number,
  w: number,
  h: number,
  rx: number
): string {
  const r = Math.max(0, Math.min(rx, w / 2, h / 2));
  if (r <= 0) {
    return `M${x},${y}H${x + w}V${y + h}H${x}Z`;
  }
  return (
    `M${x + r},${y}H${x + w - r}A${r},${r} 0 0 1 ${x + w},${y + r}` +
    `V${y + h - r}A${r},${r} 0 0 1 ${x + w - r},${y + h}` +
    `H${x + r}A${r},${r} 0 0 1 ${x},${y + h - r}` +
    `V${y + r}A${r},${r} 0 0 1 ${x + r},${y}Z`
  );
}

function updateSankeyHighlight(
  highlight: SVGPathElement,
  hitRect: SVGRectElement,
  target: SankeyHoverTarget | null,
  strokeColor: string
): void {
  if (!target) {
    highlight.setAttribute('display', 'none');
    highlight.removeAttribute('data-target-kind');
    highlight.removeAttribute('data-target-id');
    hitRect.style.cursor = 'default';
    return;
  }

  if (target.kind === 'node') {
    const n = target.node;
    const w = Math.max(4, n.x1 - n.x0);
    const h = Math.max(4, n.y1 - n.y0);
    highlight.setAttribute('d', roundedRectPath(n.x0, n.y0, w, h, n.borderRadius));
    highlight.setAttribute('stroke', strokeColor);
    highlight.setAttribute('stroke-width', '1.8');
  } else {
    highlight.setAttribute('d', target.link.pathD);
    highlight.setAttribute('stroke', strokeColor);
    highlight.setAttribute('stroke-width', '1.5');
  }
  highlight.setAttribute('data-target-kind', target.kind);
  highlight.setAttribute('data-target-id', target.id);
  highlight.removeAttribute('display');
  hitRect.style.cursor = 'pointer';
}

function formatSankeyValue(
  value: number,
  ctx: ChartRenderContext<SankeyData>
): string {
  return Number.isFinite(value)
    ? ctx.i18n.formatNumber(value, { maximumFractionDigits: 20 })
    : String(value);
}

function showSankeyTargetTooltip(
  target: SankeyHoverTarget,
  highlight: SVGPathElement,
  ctx: ChartRenderContext<SankeyData>,
  e: MouseEvent,
  resolveHighlightAnchor: WebGLSankeyDeps['resolveHighlightAnchor']
): void {
  if (target.kind === 'node') {
    const node = target.node;
    const fallbackAnchor = {
      left: ctx.margin.left + node.x0,
      top: ctx.margin.top + node.y0,
      width: Math.max(4, node.x1 - node.x0),
      height: Math.max(4, node.y1 - node.y0),
      relative: true
    };
    ctx.showTooltip(
      {
        title: node.name,
        label: ctx.i18n.messages.totalFlow,
        value: node.value,
        formattedValue: formatSankeyValue(node.value, ctx),
        color: node.color,
        anchor: resolveHighlightAnchor(highlight, fallbackAnchor),
        datum: {
          id: node.id,
          name: node.name,
          column: node.column,
          value: node.value
        }
      },
      e.clientX,
      e.clientY
    );
    return;
  }

  const link = target.link;
  const midX = (link.sx + link.tx) / 2;
  const midY = (link.sy + link.ty) / 2;
  const anchorW = link.isVertical ? Math.max(8, link.width) : 16;
  const anchorH = link.isVertical ? 16 : Math.max(8, link.width);
  ctx.showTooltip(
    {
      title: `${link.source.name} → ${link.target.name}`,
      label: ctx.i18n.messages.flow,
      value: link.value,
      formattedValue: formatSankeyValue(link.value, ctx),
      color: link.source.color,
      anchor: resolveChartPointAnchor(ctx, midX, midY, anchorW, anchorH),
      datum: {
        source: link.source.id,
        sourceName: link.source.name,
        target: link.target.id,
        targetName: link.target.name,
        value: link.value
      }
    },
    e.clientX,
    e.clientY
  );
}

export function mountSankeyInteraction(
  model: SankeyChartModel,
  ctx: ChartRenderContext<SankeyData>,
  deps: Pick<WebGLSankeyDeps, 'resolvePlotCoords' | 'resolveHighlightAnchor'>,
  options: WebGLSankeyRenderOptions,
  onFocusChange: (target: SankeyHoverTarget | null) => void
): void {
  if (
    ctx.isInteractive === false ||
    (model.nodes.length === 0 && model.links.length === 0)
  ) {
    return;
  }

  const hitRect = document.createElementNS(SVG_NS, 'rect');
  hitRect.setAttribute('class', 'mc-sankey-webgl-hit');
  hitRect.setAttribute('x', '0');
  hitRect.setAttribute('y', '0');
  hitRect.setAttribute('width', String(Math.max(0, ctx.innerWidth)));
  hitRect.setAttribute('height', String(Math.max(0, ctx.innerHeight)));
  hitRect.setAttribute('fill', 'transparent');

  const highlight = document.createElementNS(SVG_NS, 'path');
  highlight.setAttribute('class', 'mc-sankey-webgl-highlight');
  highlight.setAttribute('fill', 'none');
  highlight.setAttribute('stroke', ctx.theme.textColor);
  highlight.setAttribute('stroke-width', '1.8');
  highlight.setAttribute('pointer-events', 'none');
  highlight.setAttribute('display', 'none');

  ctx.layerGroup.appendChild(hitRect);
  ctx.layerGroup.appendChild(highlight);

  const pickFromEvent = (ev: Event): SankeyHoverTarget | null => {
    if (typeof (ev as MouseEvent).clientX !== 'number') return null;
    const { x, y } = deps.resolvePlotCoords(ev as MouseEvent, ctx);
    return pickSankeyTarget(model, x, y, options);
  };

  ctx.registerEventTargetResolver?.(hitRect, (ev) => {
    const hit = pickFromEvent(ev);
    if (!hit) return null;
    return hit.kind === 'node'
      ? buildSankeyNodeEventReg(hit.node)
      : buildSankeyLinkEventReg(hit.link);
  });

  let hovered: SankeyHoverTarget | null = null;
  hitRect.addEventListener('mousemove', (e) => {
    const next = pickFromEvent(e);
    const changed =
      next?.kind !== hovered?.kind || next?.id !== hovered?.id;
    if (changed) {
      hovered = next;
      updateSankeyHighlight(highlight, hitRect, next, ctx.theme.textColor);
      onFocusChange(next);
    }
    if (next) {
      showSankeyTargetTooltip(
        next,
        highlight,
        ctx,
        e as MouseEvent,
        deps.resolveHighlightAnchor
      );
    } else {
      ctx.hideTooltip();
    }
  });

  hitRect.addEventListener('mouseleave', () => {
    const hadHover = hovered !== null;
    hovered = null;
    updateSankeyHighlight(highlight, hitRect, null, ctx.theme.textColor);
    if (hadHover) onFocusChange(null);
    ctx.hideTooltip();
  });
}
