import type {
  BarDatum,
  ChartDimensions,
  ChartEventTargetRegistration,
  ChartRenderContext,
  ChartTheme,
  HeatmapRow,
  HierarchyNode,
  LineSeries,
  ResolvedMarker,
  SankeyData,
  ScatterSeries,
  ScatterSymbolType
} from './types';
import type {
  BarChartModel,
  ComputedBarItemModel
} from '../models/bar.model';
import type {
  ComputedHeatmapCellModel,
  HeatmapChartModel
} from '../models/heatmap.model';
import type { LineChartModel } from '../models/line.model';
import type {
  ComputedScatterNodeModel,
  ScatterChartModel
} from '../models/scatter.model';
import type { SankeyChartModel } from '../models/sankey.model';
import type { SunburstChartModel } from '../models/sunburst.model';
import {
  getSharedWebGLContextPool,
  type WebGLPoolListener
} from './webgl-context-pool';
import {
  LINE_AREA_FRAG,
  LINE_AREA_VERT,
  LINE_SEG_FRAG,
  LINE_SEG_VERT,
  buildLineWebGLGeometry,
  mountLineWebGLInteraction,
  type LineAreaProgramHandles,
  type LineSegProgramHandles
} from './webgl-line';
import type {
  ComputedTreemapLeafModel,
  ComputedTreemapParentModel,
  TreemapChartModel
} from '../models/treemap.model';
import type {
  SunburstWebGLCallbacks,
  WebGLBrushRect,
  WebGLChartSurface,
  WebGLHighlightState,
  WebGLLineRenderOptions,
  WebGLViewportTransform
} from './webgl-renderer.types';
import {
  createSunburstProgram,
  destroySunburstProgram,
  drawSunburstInstances,
  mountSunburstInteraction,
  packSunburstInstances,
  uploadSunburstBuffers,
  uploadSunburstFillColors,
  type SunburstProgramHandles
} from './webgl-sunburst';
import {
  SANKEY_RIBBON_VERTEX_COUNT,
  computeSankeyFocusColorArrays,
  createSankeyRibbonProgram,
  destroySankeyRibbonProgram,
  mountSankeyInteraction,
  packSankeyGpuBuffers,
  type SankeyGpuBufferSet,
  type SankeyHoverTarget,
  type SankeyRibbonProgramHandles
} from './webgl-sankey';

const SVG_NS = 'http://www.w3.org/2000/svg';

type NormalizedRgba = readonly [number, number, number, number];

const SCATTER_SYMBOL_CODES: Record<ScatterSymbolType, number> = {
  circle: 0,
  rect: 1,
  roundRect: 2,
  triangle: 3,
  diamond: 4,
  pin: 5,
  arrow: 6,
  cross: 7,
  star: 8
};

const SCATTER_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuadPos;
layout(location = 1) in vec4 aPosRadRot;
layout(location = 2) in vec4 aFillColor;
layout(location = 3) in vec4 aStrokeColor;
layout(location = 4) in float aSymbol;
layout(location = 5) in float aGroupId;

uniform vec2 uCanvasSize;
uniform vec2 uMargin;
uniform vec3 uZoom;
uniform float uStrokeWidth;
uniform vec4 uBrushRect;
uniform vec3 uHighlight;

out vec2 vLocal;
out vec2 vPlotPos;
out vec4 vFill;
out vec4 vStroke;
out float vRadius;
out float vSymbol;

void main() {
  float alphaScale = 1.0;
  float rScale = 1.0;
  vec2 centerScreen = (aPosRadRot.xy + uMargin) * uZoom.z + uZoom.xy;
  if (uBrushRect.z > uBrushRect.x && uBrushRect.w > uBrushRect.y) {
    bool inBrush =
      centerScreen.x >= uBrushRect.x &&
      centerScreen.x <= uBrushRect.z &&
      centerScreen.y >= uBrushRect.y &&
      centerScreen.y <= uBrushRect.w;
    if (!inBrush) alphaScale = min(alphaScale, uHighlight.z);
  }
  if (uHighlight.x >= 0.0) {
    if (abs(float(gl_InstanceID) - uHighlight.x) < 0.5) {
      rScale = 1.15;
    } else {
      alphaScale = min(alphaScale, uHighlight.z);
    }
  }
  if (uHighlight.y >= 0.0 && abs(aGroupId - uHighlight.y) > 0.5) {
    alphaScale = min(alphaScale, uHighlight.z);
  }

  float r = max(0.5, aPosRadRot.z * rScale);
  float extent = r * 1.22 + uStrokeWidth + 1.5;
  vec2 local = aQuadPos * extent;

  float c = cos(aPosRadRot.w);
  float s = sin(aPosRadRot.w);
  vec2 rotated = vec2(local.x * c - local.y * s, local.x * s + local.y * c);

  vec2 plotPos = aPosRadRot.xy + rotated;
  vec2 screenPos = (plotPos + uMargin) * uZoom.z + uZoom.xy;
  vec2 clipPos = vec2(
    (screenPos.x / max(1.0, uCanvasSize.x)) * 2.0 - 1.0,
    1.0 - (screenPos.y / max(1.0, uCanvasSize.y)) * 2.0
  );

  gl_Position = vec4(clipPos, 0.0, 1.0);
  vLocal = local;
  vPlotPos = plotPos;
  vFill = vec4(aFillColor.rgb, aFillColor.a * alphaScale);
  vStroke = vec4(aStrokeColor.rgb, aStrokeColor.a * alphaScale);
  vRadius = r;
  vSymbol = aSymbol;
}
`;

const SCATTER_FRAG = `#version 300 es
precision highp float;

in vec2 vLocal;
in vec2 vPlotPos;
in vec4 vFill;
in vec4 vStroke;
in float vRadius;
in float vSymbol;

uniform vec2 uInnerSize;
uniform float uClip;
uniform float uStrokeWidth;

out vec4 outColor;

float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

float sdTriangle(vec2 p, vec2 p0, vec2 p1, vec2 p2) {
  vec2 e0 = p1 - p0, e1 = p2 - p1, e2 = p0 - p2;
  vec2 v0 = p - p0, v1 = p - p1, v2 = p - p2;
  vec2 pq0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0.0, 1.0);
  vec2 pq1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0.0, 1.0);
  vec2 pq2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0.0, 1.0);
  float s = sign(e0.x * e2.y - e0.y * e2.x);
  vec2 d = min(
    min(
      vec2(dot(pq0, pq0), s * (v0.x * e0.y - v0.y * e0.x)),
      vec2(dot(pq1, pq1), s * (v1.x * e1.y - v1.y * e1.x))
    ),
    vec2(dot(pq2, pq2), s * (v2.x * e2.y - v2.y * e2.x))
  );
  return -sqrt(d.x) * sign(d.y);
}

float sdStar5(vec2 p, float r, float rf) {
  const vec2 k1 = vec2(0.809016994375, -0.587785252292);
  const vec2 k2 = vec2(-k1.x, k1.y);
  p = vec2(p.x, -p.y);
  p.x = abs(p.x);
  p -= 2.0 * max(dot(k1, p), 0.0) * k1;
  p -= 2.0 * max(dot(k2, p), 0.0) * k2;
  p.x = abs(p.x);
  p.y -= r;
  vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
  float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}

float symbolSdf(vec2 p, float r, int sym) {
  if (sym == 1) return sdBox(p, vec2(r * 0.88));
  if (sym == 2) {
    float s = r * 0.9;
    float cr = min(s * 0.42, 4.0);
    return sdBox(p, vec2(s - cr)) - cr;
  }
  if (sym == 3) {
    float w = r * 0.98;
    return sdTriangle(p, vec2(0.0, -r), vec2(w, r * 0.84), vec2(-w, r * 0.84));
  }
  if (sym == 4) return (abs(p.x) + abs(p.y) - r * 1.1) * 0.70710678;
  if (sym == 5) {
    float head = length(p - vec2(0.0, -r * 0.28)) - r * 0.68;
    float tip = sdTriangle(p, vec2(0.0, r), vec2(r * 0.62, -r * 0.12), vec2(-r * 0.62, -r * 0.12));
    return min(head, tip);
  }
  if (sym == 6) {
    float body = sdTriangle(p, vec2(0.0, -r), vec2(r * 0.9, r * 0.92), vec2(-r * 0.9, r * 0.92));
    float notch = sdTriangle(p, vec2(0.0, r * 0.4), vec2(r * 0.9, r * 0.98), vec2(-r * 0.9, r * 0.98));
    return max(body, -notch);
  }
  if (sym == 7) {
    float t = r * 0.34;
    return min(sdBox(p, vec2(t, r)), sdBox(p, vec2(r, t)));
  }
  if (sym == 8) return sdStar5(p, r * 1.12, 0.41);
  return length(p) - r;
}

void main() {
  if (
    uClip > 0.5 &&
    (vPlotPos.x < 0.0 || vPlotPos.x > uInnerSize.x || vPlotPos.y < 0.0 || vPlotPos.y > uInnerSize.y)
  ) {
    discard;
  }

  float d = symbolSdf(vLocal, vRadius, int(vSymbol + 0.5));
  float aa = max(fwidth(d) * 0.75, 0.35);
  float halfStroke = uStrokeWidth * 0.5;
  float outerAlpha = 1.0 - smoothstep(-aa, aa, d - halfStroke);
  if (outerAlpha <= 0.002) discard;

  float strokeFactor = smoothstep(-halfStroke - aa, -halfStroke + aa, d);
  vec4 col = mix(vFill, vStroke, strokeFactor * step(0.001, vStroke.a));
  col.a *= outerAlpha;
  outColor = col;
}
`;

const HEATMAP_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuadPos;
layout(location = 1) in vec4 aRect;
layout(location = 2) in vec4 aFillColor;
layout(location = 3) in vec2 aCornerShape;
layout(location = 4) in float aGroupId;

uniform vec2 uCanvasSize;
uniform vec2 uMargin;
uniform vec3 uZoom;
uniform vec4 uBrushRect;
uniform vec3 uHighlight;

out vec2 vLocal;
out vec2 vHalfSize;
out vec4 vFill;
out vec2 vCornerShape;

void main() {
  vec2 size = max(aRect.zw, vec2(0.5));
  vec2 localPos = aQuadPos * size;
  vec2 plotPos = aRect.xy + localPos;
  vec2 screenPos = (plotPos + uMargin) * uZoom.z + uZoom.xy;
  vec2 clipPos = vec2(
    (screenPos.x / max(1.0, uCanvasSize.x)) * 2.0 - 1.0,
    1.0 - (screenPos.y / max(1.0, uCanvasSize.y)) * 2.0
  );

  float alphaScale = 1.0;
  if (uBrushRect.z > uBrushRect.x && uBrushRect.w > uBrushRect.y) {
    vec2 centerScreen = (aRect.xy + size * 0.5 + uMargin) * uZoom.z + uZoom.xy;
    bool inBrush =
      centerScreen.x >= uBrushRect.x &&
      centerScreen.x <= uBrushRect.z &&
      centerScreen.y >= uBrushRect.y &&
      centerScreen.y <= uBrushRect.w;
    if (!inBrush) alphaScale = min(alphaScale, uHighlight.z);
  }
  if (uHighlight.x >= 0.0 && abs(float(gl_InstanceID) - uHighlight.x) >= 0.5) {
    alphaScale = min(alphaScale, uHighlight.z);
  }
  if (uHighlight.y >= 0.0 && abs(aGroupId - uHighlight.y) > 0.5) {
    alphaScale = min(alphaScale, uHighlight.z);
  }

  gl_Position = vec4(clipPos, 0.0, 1.0);
  vLocal = localPos - size * 0.5;
  vHalfSize = size * 0.5;
  vFill = vec4(aFillColor.rgb, aFillColor.a * alphaScale);
  vCornerShape = aCornerShape;
}
`;

const HEATMAP_FRAG = `#version 300 es
precision highp float;

in vec2 vLocal;
in vec2 vHalfSize;
in vec4 vFill;
in vec2 vCornerShape;

out vec4 outColor;

void main() {
  float minHalf = min(vHalfSize.x, vHalfSize.y);
  if (minHalf < 3.0 && vCornerShape.y < 0.5) {
    if (vFill.a <= 0.002) discard;
    outColor = vFill;
    return;
  }

  float d;
  if (vCornerShape.y > 0.5) {
    d = length(vLocal) - minHalf;
  } else {
    float rx = clamp(vCornerShape.x, 0.0, minHalf);
    vec2 q = abs(vLocal) - (vHalfSize - vec2(rx));
    d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rx;
  }

  float aa = max(fwidth(d), 0.5);
  float alpha = (1.0 - smoothstep(-aa, aa, d)) * vFill.a;
  if (alpha <= 0.002) discard;
  outColor = vec4(vFill.rgb, alpha);
}
`;

function parseAlpha(raw: string): number {
  const trimmed = raw.trim();
  if (trimmed.toLowerCase() === 'transparent') return 0;
  if (trimmed.startsWith('#')) {
    if (trimmed.length === 5) return Number.parseInt(trimmed[4].repeat(2), 16) / 255;
    if (trimmed.length === 9) return Number.parseInt(trimmed.slice(-2), 16) / 255;
    return 1;
  }
  const slashIdx = trimmed.indexOf('/');
  if (slashIdx >= 0) {
    const token = trimmed.slice(slashIdx + 1).replace(')', '').trim();
    const val = Number.parseFloat(token);
    if (Number.isFinite(val)) return Math.max(0, Math.min(1, token.includes('%') ? val / 100 : val));
  }
  const parts = trimmed.split(',');
  if (parts.length >= 4) {
    const token = parts[3].replace(')', '').trim();
    const val = Number.parseFloat(token);
    if (Number.isFinite(val)) return Math.max(0, Math.min(1, token.includes('%') ? val / 100 : val));
  }
  return 1;
}

function parseRgbChannels(raw: string): [number, number, number] | undefined {
  const s = raw.trim();
  if (s.startsWith('#')) {
    const hex = s.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      return [
        Number.parseInt(hex[0] + hex[0], 16),
        Number.parseInt(hex[1] + hex[1], 16),
        Number.parseInt(hex[2] + hex[2], 16)
      ];
    }
    if (hex.length === 6 || hex.length === 8) {
      return [
        Number.parseInt(hex.slice(0, 2), 16),
        Number.parseInt(hex.slice(2, 4), 16),
        Number.parseInt(hex.slice(4, 6), 16)
      ];
    }
  }
  const m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?=[\s/,)])/i.exec(s);
  if (m) return [+m[1], +m[2], +m[3]];
  const h = /^hsla?\(\s*([\d.]+)(?:deg)?[,\s]+([\d.]+)%[,\s]+([\d.]+)%/i.exec(s);
  if (h) {
    const hue = ((+h[1] % 360) + 360) % 360 / 60;
    const sat = +h[2] / 100;
    const lig = +h[3] / 100;
    const c = (1 - Math.abs(2 * lig - 1)) * sat;
    const x = c * (1 - Math.abs((hue % 2) - 1));
    const m0 = lig - c / 2;
    const [r, g, b] =
      hue < 1 ? [c, x, 0] : hue < 2 ? [x, c, 0] : hue < 3 ? [0, c, x] :
      hue < 4 ? [0, x, c] : hue < 5 ? [x, 0, c] : [c, 0, x];
    return [Math.round((r + m0) * 255), Math.round((g + m0) * 255), Math.round((b + m0) * 255)];
  }
  return undefined;
}

let colorContext: CanvasRenderingContext2D | null | undefined;

function normalizeCanvasColor(color: string): string {
  if (colorContext === undefined && typeof document !== 'undefined') {
    colorContext = document.createElement('canvas').getContext('2d');
  }
  if (!colorContext) return color;

  // Invalid CSS leaves fillStyle unchanged. Reset it so colors cannot inherit a prior input.
  colorContext.fillStyle = '#64748b';
  colorContext.fillStyle = color;
  return colorContext.fillStyle;
}

function resolveHighlightAnchor(
  el: SVGElement,
  fallback: { left: number; top: number; width: number; height: number; relative?: boolean }
) {
  const rect = el.getBoundingClientRect?.();
  return rect && (rect.width > 0 || rect.height > 0)
    ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
    : fallback;
}

function resolveNormalizedRgba(
  rawColor: string,
  cache: Map<string, NormalizedRgba>,
  opacityMultiplier = 1
): NormalizedRgba {
  const key = opacityMultiplier === 1 ? rawColor : `${rawColor}|${opacityMultiplier}`;
  const cached = cache.get(key);
  if (cached) return cached;

  let base = cache.get(rawColor);
  if (!base) {
    let color = rawColor.trim();
    const lowerColor = color.toLowerCase();
    if (lowerColor === 'transparent' || lowerColor === 'none') {
      base = [0, 0, 0, 0];
    } else {
      let rgb = parseRgbChannels(color);
      if (!rgb) {
        color = normalizeCanvasColor(color);
        rgb = parseRgbChannels(color) ?? [100, 116, 139];
      }
      base = [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, parseAlpha(color)];
    }
    cache.set(rawColor, base);
  }

  if (opacityMultiplier === 1) return base;
  const scaled: NormalizedRgba = [
    base[0],
    base[1],
    base[2],
    Math.max(0, Math.min(1, base[3] * opacityMultiplier))
  ];
  cache.set(key, scaled);
  return scaled;
}

function resolvePlotCoords(
  e: MouseEvent,
  ctx: ChartRenderContext<any>
): { x: number; y: number } {
  const svgRect = ctx.svg.getBoundingClientRect?.();
  let svgX = e.clientX;
  let svgY = e.clientY;
  if (svgRect && svgRect.width > 0 && svgRect.height > 0 && ctx.width > 0 && ctx.height > 0) {
    const scale = Math.min(svgRect.width / ctx.width, svgRect.height / ctx.height);
    const ox = svgRect.left + (svgRect.width - ctx.width * scale) / 2;
    const oy = svgRect.top + (svgRect.height - ctx.height * scale) / 2;
    svgX = (e.clientX - ox) / scale;
    svgY = (e.clientY - oy) / scale;
  }
  const t = ctx.getViewportTransform?.();
  const k = t && Number.isFinite(t.k) && t.k !== 0 ? t.k : 1;
  return {
    x: (svgX - (t?.x ?? 0)) / k - ctx.margin.left,
    y: (svgY - (t?.y ?? 0)) / k - ctx.margin.top
  };
}

function buildScatterEventReg(
  node: ComputedScatterNodeModel
): ChartEventTargetRegistration {
  const id = node.label || `${node.seriesId}-${node.index}`;
  return {
    target: 'scatterPoint',
    category: 'item',
    id,
    data: {
      id,
      seriesId: node.seriesId,
      label: node.label,
      x: node.xValue,
      y: node.yValue,
      value: node.yValue,
      size: node.sizeValue,
      radius: node.radius,
      symbol: node.symbol,
      symbolRotate: node.symbolRotate,
      index: node.index,
      count: node.totalNodes,
      color: node.color,
      threshold: node.threshold
    }
  };
}

function createScatterSpatialIndex(
  nodes: readonly ComputedScatterNodeModel[],
  clip: boolean,
  innerWidth: number,
  innerHeight: number
) {
  let maxRadius = 6;
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i].radius > maxRadius) maxRadius = nodes[i].radius;
  }
  const cellSize = Math.max(18, Math.ceil(maxRadius * 2.5));
  const grid = new Map<number, number[]>();
  const keyOf = (gx: number, gy: number) => (gx + 32768) * 65536 + (gy + 32768);

  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (!Number.isFinite(n.px) || !Number.isFinite(n.py)) continue;
    if (clip && (n.px < 0 || n.px > innerWidth || n.py < 0 || n.py > innerHeight)) continue;
    const key = keyOf(Math.floor(n.px / cellSize), Math.floor(n.py / cellSize));
    let bucket = grid.get(key);
    if (!bucket) {
      bucket = [];
      grid.set(key, bucket);
    }
    bucket.push(i);
  }

  return (lx: number, ly: number, useMesh: boolean): ComputedScatterNodeModel | null => {
    if (nodes.length === 0) return null;
    const gx = Math.floor(lx / cellSize);
    const gy = Math.floor(ly / cellSize);

    if (!useMesh) {
      let bestIdx = -1;
      let bestDistSq = Infinity;
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const bucket = grid.get(keyOf(gx + dx, gy + dy));
          if (!bucket) continue;
          for (let b = 0; b < bucket.length; b++) {
            const idx = bucket[b];
            const node = nodes[idx];
            const hitR = node.radius + 3;
            const ddx = node.px - lx;
            const ddy = node.py - ly;
            const dSq = ddx * ddx + ddy * ddy;
            if (dSq <= hitR * hitR && (dSq < bestDistSq || (dSq === bestDistSq && idx > bestIdx))) {
              bestDistSq = dSq;
              bestIdx = idx;
            }
          }
        }
      }
      return bestIdx >= 0 ? nodes[bestIdx] : null;
    }

    const maxRing = Math.min(24, Math.ceil(Math.max(innerWidth, innerHeight) / cellSize) + 1);
    let bestIdx = -1;
    let bestDistSq = Infinity;
    let foundRing = -1;
    for (let ring = 0; ring <= maxRing; ring++) {
      if (foundRing >= 0 && ring > foundRing + 1) break;
      for (let dx = -ring; dx <= ring; dx++) {
        for (let dy = -ring; dy <= ring; dy++) {
          if (ring > 0 && Math.abs(dx) !== ring && Math.abs(dy) !== ring) continue;
          const bucket = grid.get(keyOf(gx + dx, gy + dy));
          if (!bucket) continue;
          for (let b = 0; b < bucket.length; b++) {
            const idx = bucket[b];
            const node = nodes[idx];
            const ddx = node.px - lx;
            const ddy = node.py - ly;
            const dSq = ddx * ddx + ddy * ddy;
            if (dSq < bestDistSq) {
              bestDistSq = dSq;
              bestIdx = idx;
              if (foundRing < 0) foundRing = ring;
            }
          }
        }
      }
    }
    if (bestIdx >= 0) return nodes[bestIdx];
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      const ddx = node.px - lx;
      const ddy = node.py - ly;
      const dSq = ddx * ddx + ddy * ddy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }
    return bestIdx >= 0 ? nodes[bestIdx] : null;
  };
}

function buildHeatmapCellEventReg(
  cell: ComputedHeatmapCellModel
): ChartEventTargetRegistration {
  return {
    target: 'heatmapCell',
    category: 'item',
    id: `${cell.rowId}-${cell.colId}`,
    data: {
      id: `${cell.rowId}-${cell.colId}`,
      row: cell.rowId,
      column: cell.colId,
      rowId: cell.rowId,
      colId: cell.colId,
      x: cell.colId,
      y: cell.rowId,
      value: cell.value,
      index: cell.index,
      count: cell.totalCount,
      color: cell.color,
      bounds: { x: cell.x, y: cell.y, width: cell.width, height: cell.height }
    }
  };
}

function pointHitsHeatmapCell(
  cell: ComputedHeatmapCellModel,
  lx: number,
  ly: number
): boolean {
  if (cell.shape === 'circle') {
    const cx = cell.x + cell.width / 2;
    const cy = cell.y + cell.height / 2;
    const r = Math.min(cell.width, cell.height) / 2;
    const dx = lx - cx;
    const dy = ly - cy;
    return dx * dx + dy * dy <= r * r;
  }
  return (
    lx >= cell.x &&
    lx <= cell.x + cell.width &&
    ly >= cell.y &&
    ly <= cell.y + cell.height
  );
}

function createHeatmapGridPicker(
  model: HeatmapChartModel,
  ctx: ChartRenderContext<HeatmapRow[]>
): (lx: number, ly: number) => ComputedHeatmapCellModel | null {
  const rowCount = model.rowIds.length;
  const colCount = model.colIds.length;
  if (rowCount === 0 || colCount === 0 || model.cells.length === 0) {
    return () => null;
  }

  const bandW = typeof ctx.xScale?.bandwidth === 'function' ? ctx.xScale.bandwidth() : 36;
  const bandH = typeof ctx.yScale?.bandwidth === 'function' ? ctx.yScale.bandwidth() : 36;
  const firstColX = Number(ctx.xScale?.(model.colIds[0]) ?? 0);
  const lastColX = Number(ctx.xScale?.(model.colIds[colCount - 1]) ?? firstColX);
  const firstRowY = Number(ctx.yScale?.(model.rowIds[0]) ?? 0);
  const lastRowY = Number(ctx.yScale?.(model.rowIds[rowCount - 1]) ?? firstRowY);
  const colStep = colCount > 1 ? (lastColX - firstColX) / (colCount - 1) : bandW;
  const rowStep = rowCount > 1 ? (lastRowY - firstRowY) / (rowCount - 1) : bandH;

  return (lx: number, ly: number): ComputedHeatmapCellModel | null => {
    const estCol =
      colCount > 1 && Math.abs(colStep) > 1e-6
        ? Math.round((lx - firstColX - bandW / 2) / colStep)
        : 0;
    const estRow =
      rowCount > 1 && Math.abs(rowStep) > 1e-6
        ? Math.round((ly - firstRowY - bandH / 2) / rowStep)
        : 0;

    const c0 = Math.max(0, Math.min(colCount - 1, estCol));
    const r0 = Math.max(0, Math.min(rowCount - 1, estRow));

    const direct = model.cells[r0 * colCount + c0];
    if (direct && pointHitsHeatmapCell(direct, lx, ly)) return direct;

    for (let dr = -1; dr <= 1; dr++) {
      const r = r0 + dr;
      if (r < 0 || r >= rowCount) continue;
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const c = c0 + dc;
        if (c < 0 || c >= colCount) continue;
        const candidate = model.cells[r * colCount + c];
        if (candidate && pointHitsHeatmapCell(candidate, lx, ly)) return candidate;
      }
    }
    return null;
  };
}

function buildTreemapTileEventReg(
  leaf: ComputedTreemapLeafModel
): ChartEventTargetRegistration {
  return {
    target: 'treemapTile',
    category: 'item',
    id: leaf.name,
    data: {
      id: leaf.name,
      name: leaf.name,
      category: leaf.category,
      value: leaf.value,
      index: leaf.index,
      count: leaf.totalLeaves,
      color: leaf.color,
      bounds: { x: leaf.x0, y: leaf.y0, width: leaf.width, height: leaf.height }
    }
  };
}

interface BarThresholdMeta {
  coverage: 'none' | 'partial' | 'full';
  markerIds: string[];
}

interface BarCategoryStats {
  count: number;
  absTotal: number;
  stackTotal: number;
}

interface BarQuadInstance {
  x: number;
  y: number;
  width: number;
  height: number;
  rx: number;
  color: string;
  opacity: number;
  groupId: number;
}

const DEFAULT_BAR_META: BarThresholdMeta = { coverage: 'none', markerIds: [] };

function isDirectCssColor(raw: string | undefined): raw is string {
  if (!raw) return false;
  const trimmed = raw.trim().toLowerCase();
  return (
    trimmed === 'transparent' ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('rgb') ||
    trimmed.startsWith('hsl')
  );
}

function resolveBarColor(preferred: string | undefined, fallback: string): string {
  return isDirectCssColor(preferred) ? preferred : fallback;
}

interface PartialBarMarker {
  marker: ResolvedMarker;
  spans: Array<[number, number]>;
  color: string;
  opacity: number;
}

interface BarOverlaySlice {
  lo: number;
  hi: number;
  color: string;
  opacity: number;
}

function resolveRangeMarkerSpan(
  marker: ResolvedMarker,
  scale: ((v: any) => any) | undefined,
  axisMax: number
): Array<[number, number]> {
  const f =
    marker.pixelFrom ??
    (marker.from !== undefined && scale ? Number(scale(marker.from)) : Number.NaN);
  const t =
    marker.pixelTo ??
    (marker.to !== undefined && scale ? Number(scale(marker.to)) : Number.NaN);
  if (!Number.isFinite(f) || !Number.isFinite(t)) return [];
  const lo = Math.max(0, Math.min(axisMax, Math.min(f, t)));
  const hi = Math.max(0, Math.min(axisMax, Math.max(f, t)));
  if (marker.condition === 'between') return hi - lo > 0.25 ? [[lo, hi]] : [];
  const out: Array<[number, number]> = [];
  if (lo > 0.25) out.push([0, lo]);
  if (axisMax - hi > 0.25) out.push([hi, axisMax]);
  return out;
}

function resolveMarkerSpan(
  marker: ResolvedMarker,
  axis: 'x' | 'y',
  ctx: ChartRenderContext<BarDatum[]>
): Array<[number, number]> {
  const cond = marker.condition;
  if (!cond || typeof cond === 'function' || (marker.matchScope ?? 'partial') !== 'partial') {
    return [];
  }
  const axisMax = axis === 'y' ? ctx.innerHeight : ctx.innerWidth;
  if (axisMax <= 0) return [];
  const scale = axis === 'y' ? ctx.yScale : ctx.xScale;

  if (cond === 'between' || cond === 'outside') {
    return resolveRangeMarkerSpan(marker, scale, axisMax);
  }

  const rawPos =
    marker.pixelPos ??
    (marker.value !== undefined && scale ? Number(scale(marker.value)) : Number.NaN);
  if (!Number.isFinite(rawPos)) return [];
  const pos = Math.max(0, Math.min(axisMax, rawPos));
  let lowIsMax = axis === 'y';
  if (typeof scale === 'function') {
    const p0 = Number(scale(0));
    const p1 = Number(scale(1));
    if (Number.isFinite(p0) && Number.isFinite(p1) && p0 !== p1) lowIsMax = p0 > p1;
  }
  const isLow = cond === 'below' || cond === 'under' || cond === 'lte';
  const isHigh = cond === 'above' || cond === 'over' || cond === 'gte';
  if (!isLow && !isHigh) return [];
  const useMaxSide = isLow ? lowIsMax : !lowIsMax;
  const s = useMaxSide ? pos : 0;
  const e = useMaxSide ? axisMax : pos;
  return e - s > 0.25 ? [[s, e]] : [];
}

function collectBarOverlays(
  start: number,
  end: number,
  partialMarkers: readonly PartialBarMarker[]
): { overlays: BarOverlaySlice[]; matchedIds: string[]; matchedSpan: number } {
  const overlays: BarOverlaySlice[] = [];
  const matchedIds: string[] = [];
  let matchedSpan = 0;

  for (const pm of partialMarkers) {
    let hit = false;
    for (const [s, e] of pm.spans) {
      const lo = Math.max(start, s);
      const hi = Math.min(end, e);
      if (hi - lo > 0.5) {
        overlays.push({ lo, hi, color: pm.color, opacity: pm.opacity });
        matchedSpan += hi - lo;
        hit = true;
      }
    }
    if (hit) matchedIds.push(pm.marker.id);
  }

  return { overlays, matchedIds, matchedSpan };
}

function appendBarQuadsForItem(
  quads: BarQuadInstance[],
  b: ComputedBarItemModel,
  partialMarkers: readonly PartialBarMarker[],
  groupId: number
): BarThresholdMeta {
  const start = b.isHorizontal ? b.x : b.y;
  const end = start + (b.isHorizontal ? b.width : b.height);
  const hasArea = b.width > 0 && b.height > 0;
  const hasItemScopeMatch = b.threshold.matchedMarkers.some(
    (m) => m.matchScope === 'item' || typeof m.condition === 'function'
  );
  const { overlays, matchedIds, matchedSpan } =
    !hasItemScopeMatch && end - start > 0.5
      ? collectBarOverlays(start, end, partialMarkers)
      : { overlays: [], matchedIds: [], matchedSpan: 0 };

  const markerIds = matchedIds.length > 0 ? matchedIds : b.threshold.matchedMarkerIds;
  const isFull =
    (overlays.length > 0 && matchedSpan >= end - start - 0.5) ||
    (b.threshold.matched && hasItemScopeMatch);

  if (overlays.length > 0 && !isFull) {
    if (hasArea) {
      quads.push({ x: b.x, y: b.y, width: b.width, height: b.height, rx: b.rx, color: b.originalColor, opacity: 1, groupId });
      for (const ov of overlays) {
        quads.push({
          x: b.isHorizontal ? ov.lo : b.x,
          y: b.isHorizontal ? b.y : ov.lo,
          width: b.isHorizontal ? ov.hi - ov.lo : b.width,
          height: b.isHorizontal ? b.height : ov.hi - ov.lo,
          rx: 0,
          color: ov.color,
          opacity: ov.opacity,
          groupId
        });
      }
    }
    return { coverage: 'partial', markerIds };
  }

  if (isFull) {
    const lastOv = overlays[overlays.length - 1];
    const color =
      lastOv?.color ??
      resolveBarColor(b.threshold.style.fill, resolveBarColor(b.threshold.style.color, b.color));
    const opacity = hasArea ? (lastOv?.opacity ?? b.threshold.style.opacity ?? 1) : 0;
    quads.push({ x: b.x, y: b.y, width: b.width, height: b.height, rx: b.rx, color, opacity, groupId });
    return { coverage: 'full', markerIds };
  }

  quads.push({
    x: b.x,
    y: b.y,
    width: b.width,
    height: b.height,
    rx: b.rx,
    color: b.originalColor,
    opacity: hasArea ? 1 : 0,
    groupId
  });
  return { coverage: 'none', markerIds };
}

function getOrAssignGroupId(map: Map<string, number>, key: string): number {
  let idx = map.get(key);
  if (idx === undefined) {
    idx = map.size;
    map.set(key, idx);
  }
  return idx;
}

function collectBarQuadsWithMarkers(
  bars: readonly ComputedBarItemModel[],
  ctx: ChartRenderContext<BarDatum[]>,
  groupMap: Map<string, number>
): { quads: BarQuadInstance[]; metaByIndex: BarThresholdMeta[] } {
  const quads: BarQuadInstance[] = [];
  const metaByIndex: BarThresholdMeta[] = new Array(bars.length);
  const axis: 'x' | 'y' = bars[0]?.isHorizontal ? 'x' : 'y';
  const partialMarkers: PartialBarMarker[] = (ctx.markers ?? [])
    .filter((m) => m.axis === axis)
    .map((marker) => ({
      marker,
      spans: resolveMarkerSpan(marker, axis, ctx),
      color: resolveBarColor(
        marker.matchStyle?.fill,
        resolveBarColor(marker.matchStyle?.color, marker.stroke || '#ef4444')
      ),
      opacity: marker.matchStyle?.opacity ?? 1
    }))
    .filter((entry) => entry.spans.length > 0);

  for (let i = 0; i < bars.length; i++) {
    const groupId = getOrAssignGroupId(groupMap, bars[i].key);
    metaByIndex[i] = appendBarQuadsForItem(quads, bars[i], partialMarkers, groupId);
  }

  return { quads, metaByIndex };
}

function packBarQuads(
  quads: readonly BarQuadInstance[],
  colorCache: Map<string, NormalizedRgba>
): {
  rects: Float32Array;
  fillColors: Float32Array;
  cornerAndShape: Float32Array;
  groupIds: Float32Array;
} {
  const count = quads.length;
  const rects = new Float32Array(count * 4);
  const fillColors = new Float32Array(count * 4);
  const cornerAndShape = new Float32Array(count * 2);
  const groupIds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const q = quads[i];
    const o4 = i * 4;
    const o2 = i * 2;
    rects[o4] = q.x;
    rects[o4 + 1] = q.y;
    rects[o4 + 2] = q.width;
    rects[o4 + 3] = q.height;

    const col = resolveNormalizedRgba(q.color, colorCache, q.opacity);
    fillColors[o4] = col[0];
    fillColors[o4 + 1] = col[1];
    fillColors[o4 + 2] = col[2];
    fillColors[o4 + 3] = col[3];

    cornerAndShape[o2] = q.rx;
    cornerAndShape[o2 + 1] = 0;
    groupIds[i] = q.groupId;
  }

  return { rects, fillColors, cornerAndShape, groupIds };
}

function buildBarBuffers(
  bars: readonly ComputedBarItemModel[],
  ctx: ChartRenderContext<BarDatum[]>
): {
  rects: Float32Array;
  fillColors: Float32Array;
  cornerAndShape: Float32Array;
  groupIds: Float32Array;
  groupMap: Map<string, number>;
  instanceCount: number;
  metaByIndex: BarThresholdMeta[] | null;
} {
  const colorCache = new Map<string, NormalizedRgba>();
  const groupMap = new Map<string, number>();
  if (ctx.markers && ctx.markers.length > 0) {
    const { quads, metaByIndex } = collectBarQuadsWithMarkers(bars, ctx, groupMap);
    return {
      ...packBarQuads(quads, colorCache),
      groupMap,
      instanceCount: quads.length,
      metaByIndex
    };
  }

  const count = bars.length;
  const rects = new Float32Array(count * 4);
  const fillColors = new Float32Array(count * 4);
  const cornerAndShape = new Float32Array(count * 2);
  const groupIds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const b = bars[i];
    const o4 = i * 4;
    const o2 = i * 2;
    rects[o4] = b.x;
    rects[o4 + 1] = b.y;
    rects[o4 + 2] = b.width;
    rects[o4 + 3] = b.height;

    const opacity = b.width > 0 && b.height > 0 ? (b.threshold.style.opacity ?? 1) : 0;
    const col = resolveNormalizedRgba(b.color, colorCache, opacity);
    fillColors[o4] = col[0];
    fillColors[o4 + 1] = col[1];
    fillColors[o4 + 2] = col[2];
    fillColors[o4 + 3] = col[3];

    cornerAndShape[o2] = b.rx;
    cornerAndShape[o2 + 1] = 0;
    groupIds[i] = getOrAssignGroupId(groupMap, b.key);
  }

  return { rects, fillColors, cornerAndShape, groupIds, groupMap, instanceCount: count, metaByIndex: null };
}

function buildBarCategoryStats(
  bars: readonly ComputedBarItemModel[]
): Map<string, BarCategoryStats> {
  const stats = new Map<string, BarCategoryStats>();
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    let entry = stats.get(b.indexValue);
    if (!entry) {
      entry = { count: 0, absTotal: 0, stackTotal: 0 };
      stats.set(b.indexValue, entry);
    }
    entry.count += 1;
    entry.absTotal += Math.abs(b.value);
    entry.stackTotal += b.value;
  }
  return stats;
}

function buildBarEventReg(
  bar: ComputedBarItemModel,
  model: BarChartModel,
  meta: BarThresholdMeta,
  categoryStats: Map<string, BarCategoryStats>
): ChartEventTargetRegistration {
  const stats = categoryStats.get(bar.indexValue);
  const absTotal = stats?.absTotal ?? Math.abs(bar.value);
  const stackTotal = stats?.stackTotal ?? bar.value;
  const percentage = absTotal > 0 ? (Math.abs(bar.value) / absTotal) * 100 : 0;
  const effectiveColor = meta.coverage === 'full' ? bar.color : bar.originalColor;

  return {
    target: 'barItem',
    category: 'item',
    id: bar.id,
    data: {
      id: bar.id,
      key: bar.key,
      seriesId: bar.key,
      category: bar.indexValue,
      indexValue: bar.indexValue,
      value: bar.value,
      index: bar.index,
      count: bar.total,
      total: bar.total,
      seriesCount: model.activeKeys.length || 1,
      categoryBarCount: stats?.count ?? 1,
      stackTotal,
      percentage,
      color: effectiveColor,
      originalColor: bar.originalColor,
      layout: model.layout,
      groupMode: model.groupMode,
      isHorizontal: bar.isHorizontal,
      bounds: { x: bar.x, y: bar.y, width: bar.width, height: bar.height },
      threshold: bar.threshold,
      thresholdCoverage: meta.coverage,
      matchedMarkerIds: meta.markerIds,
      datum: bar.datum
    }
  };
}

function pointHitsBox(
  x0: number,
  y0: number,
  width: number,
  height: number,
  lx: number,
  ly: number
): boolean {
  return lx >= x0 && lx <= x0 + width && ly >= y0 && ly <= y0 + height;
}

function createTreemapTilePicker(
  leaves: readonly ComputedTreemapLeafModel[],
  innerWidth: number,
  innerHeight: number
): (lx: number, ly: number) => ComputedTreemapLeafModel | null {
  const count = leaves.length;
  if (count === 0) return () => null;

  if (count <= 64) {
    return (lx: number, ly: number): ComputedTreemapLeafModel | null => {
      for (let i = count - 1; i >= 0; i--) {
        const leaf = leaves[i];
        if (pointHitsBox(leaf.x0, leaf.y0, leaf.width, leaf.height, lx, ly)) {
          return leaf;
        }
      }
      return null;
    };
  }

  const cols = 24;
  const rows = 24;
  const cellW = Math.max(1, innerWidth / cols);
  const cellH = Math.max(1, innerHeight / rows);
  const buckets = new Array<number[] | undefined>(cols * rows);

  for (let i = 0; i < count; i++) {
    const leaf = leaves[i];
    const xStart = Math.max(0, Math.min(cols - 1, Math.floor(leaf.x0 / cellW)));
    const xEnd = Math.max(
      0,
      Math.min(cols - 1, Math.floor((leaf.x0 + leaf.width) / cellW))
    );
    const yStart = Math.max(0, Math.min(rows - 1, Math.floor(leaf.y0 / cellH)));
    const yEnd = Math.max(
      0,
      Math.min(rows - 1, Math.floor((leaf.y0 + leaf.height) / cellH))
    );
    for (let gy = yStart; gy <= yEnd; gy++) {
      const rowOffset = gy * cols;
      for (let gx = xStart; gx <= xEnd; gx++) {
        const idx = rowOffset + gx;
        let bucket = buckets[idx];
        if (!bucket) {
          bucket = [];
          buckets[idx] = bucket;
        }
        bucket.push(i);
      }
    }
  }

  return (lx: number, ly: number): ComputedTreemapLeafModel | null => {
    const gx = Math.floor(lx / cellW);
    const gy = Math.floor(ly / cellH);
    if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) return null;
    const bucket = buckets[gy * cols + gx];
    if (!bucket) return null;
    for (let b = bucket.length - 1; b >= 0; b--) {
      const leaf = leaves[bucket[b]];
      if (pointHitsBox(leaf.x0, leaf.y0, leaf.width, leaf.height, lx, ly)) {
        return leaf;
      }
    }
    return null;
  };
}

function pointHitsBar(
  bar: ComputedBarItemModel,
  lx: number,
  ly: number
): boolean {
  const halfPadX = bar.width < 1 ? (1 - bar.width) / 2 : 0;
  const halfPadY = bar.height < 1 ? (1 - bar.height) / 2 : 0;
  return (
    lx >= bar.x - halfPadX &&
    lx <= bar.x + bar.width + halfPadX &&
    ly >= bar.y - halfPadY &&
    ly <= bar.y + bar.height + halfPadY
  );
}

function createBarPicker(
  model: BarChartModel
): (lx: number, ly: number) => ComputedBarItemModel | null {
  const bars = model.bars;
  if (bars.length === 0) return () => null;

  const isHorizontal = model.layout === 'horizontal';
  const bandSpan = Math.max(1, isHorizontal ? model.innerHeight : model.innerWidth);
  const bucketSize = Math.max(4, bandSpan / Math.min(bars.length, 512));
  const buckets = new Map<number, number[]>();

  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    if (!Number.isFinite(b.x) || !Number.isFinite(b.y) || b.width <= 0 || b.height <= 0) {
      continue;
    }
    const bandExtent = isHorizontal ? b.height : b.width;
    const halfPad = bandExtent < 1 ? (1 - bandExtent) / 2 : 0;
    const start = (isHorizontal ? b.y : b.x) - halfPad;
    const end = (isHorizontal ? b.y + b.height : b.x + b.width) + halfPad;
    const b0 = Math.floor(start / bucketSize);
    const b1 = Math.floor(end / bucketSize);
    for (let bi = b0; bi <= b1; bi++) {
      let list = buckets.get(bi);
      if (!list) {
        list = [];
        buckets.set(bi, list);
      }
      list.push(i);
    }
  }

  return (lx: number, ly: number): ComputedBarItemModel | null => {
    const coord = isHorizontal ? ly : lx;
    const bucket = buckets.get(Math.floor(coord / bucketSize));
    if (!bucket) return null;
    for (let k = bucket.length - 1; k >= 0; k--) {
      const candidate = bars[bucket[k]];
      if (pointHitsBar(candidate, lx, ly)) return candidate;
    }
    return null;
  };
}

function findTreemapParentAt(
  parents: readonly ComputedTreemapParentModel[],
  lx: number,
  ly: number
): ComputedTreemapParentModel | null {
  for (let i = parents.length - 1; i >= 0; i--) {
    const parent = parents[i];
    if (
      parent.width > 2 &&
      parent.height > 2 &&
      pointHitsBox(parent.x0, parent.y0, parent.width, parent.height, lx, ly)
    ) {
      return parent;
    }
  }
  return null;
}

function showTreemapTileTooltip(
  leaf: ComputedTreemapLeafModel,
  highlight: SVGElement,
  e: MouseEvent,
  ctx: ChartRenderContext<HierarchyNode>
): void {
  const fallbackAnchor = {
    left: ctx.margin.left + leaf.x0,
    top: ctx.margin.top + leaf.y0,
    width: leaf.width,
    height: leaf.height,
    relative: true
  };
  ctx.showTooltip(
    {
      title: `${leaf.category} › ${leaf.name}`,
      label: ctx.i18n.messages.value,
      category: leaf.category,
      value: leaf.value,
      formattedValue: Number.isFinite(leaf.value)
        ? ctx.i18n.formatNumber(leaf.value, { maximumFractionDigits: 20 })
        : String(leaf.value),
      color: leaf.color,
      anchor: resolveHighlightAnchor(highlight, fallbackAnchor),
      datum: {
        name: leaf.name,
        category: leaf.category,
        value: leaf.value
      }
    },
    e.clientX,
    e.clientY
  );
}

function syncBarHighlight(
  highlight: SVGRectElement,
  hitRect: SVGRectElement,
  bar: ComputedBarItemModel | null
): void {
  if (!bar) {
    highlight.setAttribute('display', 'none');
    highlight.removeAttribute('data-active-index');
    highlight.removeAttribute('data-key');
    highlight.removeAttribute('data-index');
    hitRect.style.cursor = 'default';
    return;
  }
  highlight.setAttribute('x', String(bar.x));
  highlight.setAttribute('y', String(bar.y));
  highlight.setAttribute('width', String(bar.width));
  highlight.setAttribute('height', String(bar.height));
  highlight.setAttribute('rx', String(bar.rx));
  highlight.setAttribute('data-active-index', String(bar.index));
  highlight.setAttribute('data-key', bar.key);
  highlight.setAttribute('data-index', bar.indexValue);
  highlight.removeAttribute('display');
  hitRect.style.cursor = 'pointer';
}

function showBarWebGLTooltip(
  bar: ComputedBarItemModel,
  meta: BarThresholdMeta,
  highlight: SVGRectElement,
  ctx: ChartRenderContext<BarDatum[]>,
  clientX: number,
  clientY: number
): void {
  const fallbackAnchor = {
    left: ctx.margin.left + bar.x,
    top: ctx.margin.top + bar.y,
    width: bar.width,
    height: bar.height,
    relative: true
  };
  const badge =
    meta.coverage === 'partial'
      ? `⚡ ${ctx.i18n.messages.crossesThreshold} (${meta.markerIds.join(', ')})`
      : bar.threshold.isUnderThreshold
      ? `⚠ ${ctx.i18n.messages.underThreshold} (${meta.markerIds.join(', ')})`
      : undefined;
  ctx.showTooltip(
    {
      title: bar.indexValue,
      label: bar.key,
      seriesId: bar.key,
      category: bar.indexValue,
      value: bar.value,
      formattedValue: ctx.i18n.formatNumber(bar.value, { useGrouping: false }),
      color: meta.coverage === 'full' ? bar.color : bar.originalColor,
      badge,
      threshold: bar.threshold,
      anchor: resolveHighlightAnchor(highlight, fallbackAnchor),
      datum: {
        key: bar.key,
        indexValue: bar.indexValue,
        value: bar.value,
        thresholdCoverage: meta.coverage,
        matchedMarkerIds: meta.markerIds,
        ...bar.datum
      }
    },
    clientX,
    clientY
  );
}

interface ScatterProgramHandles {
  program: WebGLProgram;
  vao: WebGLVertexArrayObject;
  quadVbo: WebGLBuffer;
  posRadRotVbo: WebGLBuffer;
  fillVbo: WebGLBuffer;
  strokeVbo: WebGLBuffer;
  symbolVbo: WebGLBuffer;
  groupVbo: WebGLBuffer;
  uCanvasSize: WebGLUniformLocation | null;
  uMargin: WebGLUniformLocation | null;
  uInnerSize: WebGLUniformLocation | null;
  uZoom: WebGLUniformLocation | null;
  uClip: WebGLUniformLocation | null;
  uStrokeWidth: WebGLUniformLocation | null;
  uBrushRect: WebGLUniformLocation | null;
  uHighlight: WebGLUniformLocation | null;
}

interface HeatmapProgramHandles {
  program: WebGLProgram;
  vao: WebGLVertexArrayObject;
  quadVbo: WebGLBuffer;
  rectVbo: WebGLBuffer;
  fillVbo: WebGLBuffer;
  cornerShapeVbo: WebGLBuffer;
  groupVbo: WebGLBuffer;
  uCanvasSize: WebGLUniformLocation | null;
  uMargin: WebGLUniformLocation | null;
  uZoom: WebGLUniformLocation | null;
  uBrushRect: WebGLUniformLocation | null;
  uHighlight: WebGLUniformLocation | null;
}

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function linkProgram(
  gl: WebGL2RenderingContext,
  vertSource: string,
  fragSource: string
): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSource);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSource);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function bindInstancedFloatAttr(
  gl: WebGL2RenderingContext,
  location: number,
  vbo: WebGLBuffer,
  size: number
): void {
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.enableVertexAttribArray(location);
  gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(location, 1);
}

class WebGL2ChartSurface implements WebGLChartSurface {
  #canvas: HTMLCanvasElement;
  #svg: SVGSVGElement;
  #container: HTMLElement;
  #gl: WebGL2RenderingContext | null = null;
  #ctx2d: CanvasRenderingContext2D | null = null;
  #pooled = false;
  #pixelW = 1;
  #pixelH = 1;
  #scatter: ScatterProgramHandles | null = null;
  #heatmap: HeatmapProgramHandles | null = null;
  #lineArea: LineAreaProgramHandles | null = null;
  #lineSeg: LineSegProgramHandles | null = null;
  #sankey: SankeyRibbonProgramHandles | null = null;
  #sunburst: SunburstProgramHandles | null = null;
  #dims = { width: 0, height: 0, marginLeft: 0, marginTop: 0, innerWidth: 0, innerHeight: 0 };
  #transform: WebGLViewportTransform = { k: 1, x: 0, y: 0 };
  #lastMode: 'scatter' | 'heatmap' | 'treemap' | 'sunburst' | 'bar' | 'line' | 'sankey' | null = null;
  #lastCount = 0;
  #lastLinkCount = 0;
  #lastNodeCount = 0;
  #lineAreaCount = 0;
  #lineSegCount = 0;
  #linePointCount = 0;
  #linePointStrokeWidth = 2.2;
  #lastClip = false;
  #lastBlendMode = 'normal';
  #brushRect: [number, number, number, number] = [0, 0, 0, 0];
  #hoveredIndex = -1;
  #focusedGroup = -1;
  #dimAlpha = 0.22;
  #groupNameToIndex = new Map<string, number>();
  #contextLost = false;
  #destroyed = false;
  #poolListener: WebGLPoolListener;
  #onContextLost: (event: Event) => void;
  #onContextRestored: () => void;

  constructor(
    container: HTMLElement,
    svg: SVGSVGElement,
    onContextRestored?: () => void
  ) {
    const existing = container.querySelector<HTMLCanvasElement>('.mc-chart-webgl');
    const canvas = existing ?? document.createElement('canvas');
    if (!existing) {
      canvas.className = 'mc-chart-webgl';
      canvas.setAttribute('part', 'webgl-canvas');
      canvas.setAttribute('aria-hidden', 'true');
      canvas.hidden = true;
      canvas.style.cssText =
        'position:absolute;inset:0;pointer-events:none;z-index:0;';
      svg.style.position = 'relative';
      svg.style.zIndex = '1';
      container.insertBefore(canvas, svg);
    }
    this.#canvas = canvas;
    this.#svg = svg;
    this.#container = container;

    const resetGpuHandles = () => {
      this.#scatter = null;
      this.#heatmap = null;
      this.#sankey = null;
      this.#sunburst = null;
      this.#lineArea = null;
      this.#lineSeg = null;
    };

    this.#poolListener = {
      onContextLost: () => {
        this.#contextLost = true;
        resetGpuHandles();
      },
      onContextRestored: (gl) => {
        if (this.#destroyed) return;
        this.#contextLost = false;
        this.#gl = gl;
        onContextRestored?.();
      }
    };

    const ctx2d = canvas.getContext('2d');
    if (
      ctx2d &&
      typeof ctx2d.drawImage === 'function' &&
      typeof ctx2d.clearRect === 'function'
    ) {
      const sharedGl = getSharedWebGLContextPool().acquire(this.#poolListener);
      if (sharedGl) {
        this.#pooled = true;
        this.#ctx2d = ctx2d;
        this.#gl = sharedGl;
      }
    } else {
      this.#gl = canvas.getContext('webgl2', {
        alpha: true,
        antialias: true,
        premultipliedAlpha: true,
        preserveDrawingBuffer: false
      });
    }

    this.#onContextLost = (event: Event) => {
      if (this.#pooled) {
        getSharedWebGLContextPool().handleContextLost(event);
        return;
      }
      event.preventDefault();
      this.#contextLost = true;
      resetGpuHandles();
    };

    this.#onContextRestored = () => {
      if (this.#destroyed) return;
      if (this.#pooled) {
        getSharedWebGLContextPool().handleContextRestored();
        return;
      }
      this.#contextLost = false;
      this.#gl = this.#canvas.getContext('webgl2', {
        alpha: true,
        antialias: true,
        premultipliedAlpha: true,
        preserveDrawingBuffer: false
      });
      onContextRestored?.();
    };

    if (this.#gl) {
      canvas.addEventListener('webglcontextlost', this.#onContextLost, false);
      canvas.addEventListener(
        'webglcontextrestored',
        this.#onContextRestored,
        false
      );
    }
  }

  get isAvailable(): boolean {
    return (
      !this.#destroyed &&
      !this.#contextLost &&
      this.#gl !== null &&
      !(typeof this.#gl.isContextLost === 'function' && this.#gl.isContextLost())
    );
  }

  get isContextLost(): boolean {
    return this.#contextLost;
  }

  activate(
    dims: ChartDimensions,
    theme: ChartTheme,
    svg: SVGSVGElement,
    container: HTMLElement | null,
    transform: WebGLViewportTransform
  ): void {
    const gl = this.#gl;
    if (!gl || !this.isAvailable) return;

    this.#dims = {
      width: dims.width,
      height: dims.height,
      marginLeft: dims.margin.left,
      marginTop: dims.margin.top,
      innerWidth: dims.innerWidth,
      innerHeight: dims.innerHeight
    };
    this.#svg = svg;
    if (container) this.#container = container;
    this.#syncCanvasBox();
    this.#canvas.hidden = false;

    svg.style.background = 'transparent';
    if (container) container.style.background = theme.background;

    this.#transform = {
      k: Number.isFinite(transform.k) ? transform.k : 1,
      x: Number.isFinite(transform.x) ? transform.x : 0,
      y: Number.isFinite(transform.y) ? transform.y : 0
    };
  }

  #syncCanvasBox(): void {
    const gl = this.#gl;
    if (!gl || !this.isAvailable) return;
    const dpr = Math.max(
      1,
      Math.min(
        3,
        typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio)
          ? window.devicePixelRatio
          : 1
      )
    );
    let cssLeft = 0;
    let cssTop = 0;
    let cssW = this.#dims.width;
    let cssH = this.#dims.height;
    const svgRect = this.#svg.getBoundingClientRect?.();
    const containerRect = this.#container.getBoundingClientRect?.();
    if (
      svgRect &&
      containerRect &&
      svgRect.width > 0 &&
      svgRect.height > 0 &&
      this.#dims.width > 0 &&
      this.#dims.height > 0
    ) {
      const scale = Math.min(
        svgRect.width / this.#dims.width,
        svgRect.height / this.#dims.height
      );
      cssW = this.#dims.width * scale;
      cssH = this.#dims.height * scale;
      cssLeft = svgRect.left - containerRect.left + (svgRect.width - cssW) / 2;
      cssTop = svgRect.top - containerRect.top + (svgRect.height - cssH) / 2;
    }

    const pixelW = Math.max(1, Math.round(cssW * dpr));
    const pixelH = Math.max(1, Math.round(cssH * dpr));
    this.#pixelW = pixelW;
    this.#pixelH = pixelH;
    if (this.#canvas.width !== pixelW) this.#canvas.width = pixelW;
    if (this.#canvas.height !== pixelH) this.#canvas.height = pixelH;
    this.#canvas.style.left = `${cssLeft}px`;
    this.#canvas.style.top = `${cssTop}px`;
    this.#canvas.style.width = `${cssW}px`;
    this.#canvas.style.height = `${cssH}px`;
    if (!this.#pooled) {
      gl.viewport(0, 0, pixelW, pixelH);
    }
  }

  deactivate(
    theme: ChartTheme,
    svg: SVGSVGElement,
    container: HTMLElement | null
  ): void {
    this.#brushRect = [0, 0, 0, 0];
    this.#hoveredIndex = -1;
    this.#focusedGroup = -1;
    this.#dimAlpha = 0.22;
    this.#clear();
    this.#canvas.hidden = true;
    svg.style.background = theme.background;
    if (container) container.style.background = '';
  }

  setTransform(transform: WebGLViewportTransform): void {
    this.#transform = {
      k: Number.isFinite(transform.k) ? transform.k : 1,
      x: Number.isFinite(transform.x) ? transform.x : 0,
      y: Number.isFinite(transform.y) ? transform.y : 0
    };
    this.#redrawActive(true);
  }

  setBrushRect(rect: WebGLBrushRect | null): void {
    const next: [number, number, number, number] =
      rect &&
      Number.isFinite(rect.x0) &&
      Number.isFinite(rect.y0) &&
      Number.isFinite(rect.x1) &&
      Number.isFinite(rect.y1) &&
      rect.x1 > rect.x0 &&
      rect.y1 > rect.y0
        ? [rect.x0, rect.y0, rect.x1, rect.y1]
        : [0, 0, 0, 0];

    if (
      next[0] === this.#brushRect[0] &&
      next[1] === this.#brushRect[1] &&
      next[2] === this.#brushRect[2] &&
      next[3] === this.#brushRect[3]
    ) {
      return;
    }
    this.#brushRect = next;
    this.#redrawActive(false);
  }

  setHighlightState(state: WebGLHighlightState | null): void {
    const nextHovered =
      state?.hoveredIndex !== undefined &&
      state.hoveredIndex !== null &&
      Number.isFinite(state.hoveredIndex) &&
      state.hoveredIndex >= 0
        ? Math.trunc(state.hoveredIndex)
        : -1;

    let nextGroup = -1;
    if (
      state?.focusedGroup !== undefined &&
      state.focusedGroup !== null &&
      Number.isFinite(state.focusedGroup) &&
      state.focusedGroup >= 0
    ) {
      nextGroup = Math.trunc(state.focusedGroup);
    } else if (state?.focusedGroupId) {
      const resolved = this.#groupNameToIndex.get(state.focusedGroupId);
      if (resolved !== undefined) nextGroup = resolved;
    }

    const nextDim =
      state?.dimAlpha !== undefined && Number.isFinite(state.dimAlpha)
        ? Math.max(0.05, Math.min(1, state.dimAlpha))
        : 0.22;

    if (
      nextHovered === this.#hoveredIndex &&
      nextGroup === this.#focusedGroup &&
      nextDim === this.#dimAlpha
    ) {
      return;
    }
    this.#hoveredIndex = nextHovered;
    this.#focusedGroup = nextGroup;
    this.#dimAlpha = nextDim;
    this.#redrawActive(false);
  }

  redraw(): void {
    this.#redrawActive(true);
  }

  #redrawActive(syncBox: boolean): void {
    if (!this.isAvailable || !this.#lastMode || this.#lastCount === 0) return;
    if (syncBox) this.#syncCanvasBox();
    if (this.#lastMode === 'scatter') {
      this.#drawScatterActive();
    } else if (
      this.#lastMode === 'heatmap' ||
      this.#lastMode === 'treemap' ||
      this.#lastMode === 'bar'
    ) {
      this.#drawHeatmapActive();
    } else if (this.#lastMode === 'sunburst') {
      this.#drawSunburstActive();
    } else if (this.#lastMode === 'line') {
      this.#drawLineActive();
    } else if (this.#lastMode === 'sankey') {
      this.#drawSankeyActive();
    }
  }

  renderScatterLayer(
    model: ScatterChartModel,
    ctx: ChartRenderContext<ScatterSeries[]>
  ): boolean {
    if (!this.isAvailable) return false;
    const gl = this.#gl!;
    const handles = this.#ensureScatterProgram(gl);
    if (!handles) return false;

    const nodes = model.nodes;
    const count = nodes.length;

    ctx.layerGroup.replaceChildren();
    ctx.layerGroup.removeAttribute('clip-path');
    ctx.layerGroup.removeAttribute('data-clipped');
    if (model.clip) ctx.layerGroup.setAttribute('data-clipped', 'true');

    this.#lastMode = 'scatter';
    this.#lastCount = count;
    this.#lastClip = model.clip;
    this.#lastBlendMode = model.blendMode || 'normal';

    if (count === 0) {
      this.#clear();
      return true;
    }

    const posRadRot = new Float32Array(count * 4);
    const fillColors = new Float32Array(count * 4);
    const strokeColors = new Float32Array(count * 4);
    const symbolTypes = new Float32Array(count);
    const groupIds = new Float32Array(count);
    const groupMap = new Map<string, number>();
    const colorCache = new Map<string, NormalizedRgba>();

    for (let i = 0; i < count; i++) {
      const node = nodes[i];
      const o4 = i * 4;
      posRadRot[o4] = node.px;
      posRadRot[o4 + 1] = node.py;
      posRadRot[o4 + 2] = node.radius;
      posRadRot[o4 + 3] = (node.symbolRotate * Math.PI) / 180;

      const fillCol = resolveNormalizedRgba(
        node.color,
        colorCache,
        node.threshold.style.opacity ?? 0.74
      );
      fillColors[o4] = fillCol[0];
      fillColors[o4 + 1] = fillCol[1];
      fillColors[o4 + 2] = fillCol[2];
      fillColors[o4 + 3] = fillCol[3];

      const strokeCol = resolveNormalizedRgba(
        node.threshold.style.stroke || node.color,
        colorCache,
        1
      );
      strokeColors[o4] = strokeCol[0];
      strokeColors[o4 + 1] = strokeCol[1];
      strokeColors[o4 + 2] = strokeCol[2];
      strokeColors[o4 + 3] = strokeCol[3];

      symbolTypes[i] = SCATTER_SYMBOL_CODES[node.symbol] ?? 0;
      groupIds[i] = getOrAssignGroupId(groupMap, node.seriesId);
    }

    this.#groupNameToIndex = groupMap;

    gl.bindVertexArray(handles.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, handles.posRadRotVbo);
    gl.bufferData(gl.ARRAY_BUFFER, posRadRot, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, handles.fillVbo);
    gl.bufferData(gl.ARRAY_BUFFER, fillColors, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, handles.strokeVbo);
    gl.bufferData(gl.ARRAY_BUFFER, strokeColors, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, handles.symbolVbo);
    gl.bufferData(gl.ARRAY_BUFFER, symbolTypes, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, handles.groupVbo);
    gl.bufferData(gl.ARRAY_BUFFER, groupIds, gl.DYNAMIC_DRAW);
    gl.bindVertexArray(null);

    this.#drawScatterActive();
    this.#mountScatterInteraction(model, ctx);
    return true;
  }

  renderHeatmapLayer(
    model: HeatmapChartModel,
    ctx: ChartRenderContext<HeatmapRow[]>
  ): boolean {
    if (!this.isAvailable) return false;
    const gl = this.#gl!;
    const handles = this.#ensureHeatmapProgram(gl);
    if (!handles) return false;

    const cells = model.cells;
    const count = cells.length;

    ctx.layerGroup.replaceChildren();

    this.#lastMode = 'heatmap';
    this.#lastCount = count;
    this.#lastClip = false;
    this.#lastBlendMode = 'normal';

    if (count === 0) {
      this.#clear();
      return true;
    }

    const rects = new Float32Array(count * 4);
    const fillColors = new Float32Array(count * 4);
    const cornerAndShape = new Float32Array(count * 2);
    const groupIds = new Float32Array(count);
    const groupMap = new Map<string, number>();
    const colorCache = new Map<string, NormalizedRgba>();

    for (let i = 0; i < count; i++) {
      const cell = cells[i];
      const o4 = i * 4;
      const o2 = i * 2;
      rects[o4] = cell.x;
      rects[o4 + 1] = cell.y;
      rects[o4 + 2] = cell.width;
      rects[o4 + 3] = cell.height;

      const col = resolveNormalizedRgba(cell.color, colorCache, 1);
      fillColors[o4] = col[0];
      fillColors[o4 + 1] = col[1];
      fillColors[o4 + 2] = col[2];
      fillColors[o4 + 3] = col[3];

      cornerAndShape[o2] = cell.rx;
      cornerAndShape[o2 + 1] = cell.shape === 'circle' ? 1 : 0;
      groupIds[i] = getOrAssignGroupId(groupMap, cell.rowId);
    }

    this.#groupNameToIndex = groupMap;
    this.#uploadQuadBuffers(gl, handles, rects, fillColors, cornerAndShape, groupIds);
    this.#drawHeatmapActive();
    this.#mountHeatmapInteraction(model, ctx);
    return true;
  }

  renderBarLayer(
    model: BarChartModel,
    ctx: ChartRenderContext<BarDatum[]>
  ): boolean {
    if (!this.isAvailable) return false;
    const gl = this.#gl!;
    const handles = this.#ensureHeatmapProgram(gl);
    if (!handles) return false;

    ctx.layerGroup.replaceChildren();

    this.#lastMode = 'bar';
    this.#lastClip = false;
    this.#lastBlendMode = 'normal';

    if (model.bars.length === 0) {
      this.#clear();
      return true;
    }

    const { rects, fillColors, cornerAndShape, groupIds, groupMap, instanceCount, metaByIndex } =
      buildBarBuffers(model.bars, ctx);
    this.#lastCount = instanceCount;

    if (instanceCount === 0) {
      this.#clear();
      return true;
    }

    this.#groupNameToIndex = groupMap;
    this.#uploadQuadBuffers(gl, handles, rects, fillColors, cornerAndShape, groupIds);
    this.#drawHeatmapActive();
    this.#mountBarInteraction(model, ctx, metaByIndex);
    return true;
  }

  #uploadQuadBuffers(
    gl: WebGL2RenderingContext,
    handles: HeatmapProgramHandles,
    rects: Float32Array,
    fillColors: Float32Array,
    cornerAndShape: Float32Array,
    groupIds: Float32Array
  ): void {
    gl.bindVertexArray(handles.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, handles.rectVbo);
    gl.bufferData(gl.ARRAY_BUFFER, rects, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, handles.fillVbo);
    gl.bufferData(gl.ARRAY_BUFFER, fillColors, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, handles.cornerShapeVbo);
    gl.bufferData(gl.ARRAY_BUFFER, cornerAndShape, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, handles.groupVbo);
    gl.bufferData(gl.ARRAY_BUFFER, groupIds, gl.DYNAMIC_DRAW);
    gl.bindVertexArray(null);
  }

  renderTreemapLayer(
    model: TreemapChartModel,
    ctx: ChartRenderContext<HierarchyNode>,
    callbacks?: { onDrilldown?: (pathNames: string[]) => void }
  ): boolean {
    if (!this.isAvailable) return false;
    const gl = this.#gl!;
    const handles = this.#ensureHeatmapProgram(gl);
    if (!handles) return false;

    const leaves = model.leaves.filter(
      (leaf) => leaf.width > 1 && leaf.height > 1
    );
    const parents = model.parents.filter(
      (parent) => parent.width > 2 && parent.height > 2
    );
    const tiles = [...parents, ...leaves];
    const count = tiles.length;

    ctx.layerGroup.replaceChildren();
    ctx.state.renderedLeaves = leaves;

    this.#lastMode = 'treemap';
    this.#lastCount = count;
    this.#lastClip = false;
    this.#lastBlendMode = 'normal';

    if (count === 0) {
      this.#clear();
      return true;
    }

    const rects = new Float32Array(count * 4);
    const fillColors = new Float32Array(count * 4);
    const cornerAndShape = new Float32Array(count * 2);
    const groupIds = new Float32Array(count);
    const groupMap = new Map<string, number>();
    const colorCache = new Map<string, NormalizedRgba>();

    for (let i = 0; i < count; i++) {
      const tile = tiles[i];
      const o4 = i * 4;
      const o2 = i * 2;
      rects[o4] = tile.x0;
      rects[o4 + 1] = tile.y0;
      rects[o4 + 2] = tile.width;
      rects[o4 + 3] = tile.height;

      const col = resolveNormalizedRgba(tile.color, colorCache, tile.opacity);
      fillColors[o4] = col[0];
      fillColors[o4 + 1] = col[1];
      fillColors[o4 + 2] = col[2];
      fillColors[o4 + 3] = col[3];

      cornerAndShape[o2] = tile.rx;
      groupIds[i] = getOrAssignGroupId(groupMap, tile.pathNames[0] || tile.name);
    }

    this.#groupNameToIndex = groupMap;
    this.#uploadQuadBuffers(gl, handles, rects, fillColors, cornerAndShape, groupIds);
    this.#drawHeatmapActive();
    this.#mountTreemapInteraction(model, leaves, ctx, callbacks?.onDrilldown);
    return true;
  }

  renderLineLayer(
    model: LineChartModel,
    ctx: ChartRenderContext<LineSeries[]>,
    options: WebGLLineRenderOptions = {}
  ): boolean {
    if (!this.isAvailable) return false;
    const gl = this.#gl!;

    const geom = buildLineWebGLGeometry(
      model,
      ctx,
      options,
      resolveNormalizedRgba,
      SCATTER_SYMBOL_CODES
    );

    const areaHandles =
      geom.areaCount > 0 ? this.#ensureLineAreaProgram(gl) : null;
    if (geom.areaCount > 0 && !areaHandles) return false;

    const segHandles =
      geom.segCount > 0 ? this.#ensureLineSegProgram(gl) : null;
    if (geom.segCount > 0 && !segHandles) return false;

    const pointHandles =
      geom.pointCount > 0 ? this.#ensureScatterProgram(gl) : null;
    if (geom.pointCount > 0 && !pointHandles) return false;

    ctx.layerGroup.replaceChildren();

    this.#lastMode = 'line';
    this.#lineAreaCount = geom.areaCount;
    this.#lineSegCount = geom.segCount;
    this.#linePointCount = geom.pointCount;
    this.#linePointStrokeWidth = geom.pointStrokeWidth;
    this.#lastCount = geom.areaCount + geom.segCount + geom.pointCount;
    this.#lastClip = false;
    this.#lastBlendMode = 'normal';

    if (this.#lastCount === 0) {
      this.#clear();
      mountLineWebGLInteraction(
        model,
        ctx,
        options,
        resolvePlotCoords,
        resolveHighlightAnchor
      );
      return true;
    }

    const groupMap = new Map<string, number>();
    for (let i = 0; i < geom.groupNames.length; i++) {
      groupMap.set(geom.groupNames[i], i);
    }
    this.#groupNameToIndex = groupMap;

    if (areaHandles && geom.areaCount > 0) {
      gl.bindVertexArray(areaHandles.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, areaHandles.topVbo);
      gl.bufferData(gl.ARRAY_BUFFER, geom.areaTop, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, areaHandles.botAlphaVbo);
      gl.bufferData(gl.ARRAY_BUFFER, geom.areaBotAlpha, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, areaHandles.colorVbo);
      gl.bufferData(gl.ARRAY_BUFFER, geom.areaColor, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, areaHandles.groupVbo);
      gl.bufferData(gl.ARRAY_BUFFER, geom.areaGroup, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, areaHandles.clipBoundsVbo);
      gl.bufferData(gl.ARRAY_BUFFER, geom.areaClipBounds, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, areaHandles.gradYVbo);
      gl.bufferData(gl.ARRAY_BUFFER, geom.areaGradY, gl.DYNAMIC_DRAW);
      gl.bindVertexArray(null);
    }

    if (segHandles && geom.segCount > 0) {
      gl.bindVertexArray(segHandles.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, segHandles.pointsVbo);
      gl.bufferData(gl.ARRAY_BUFFER, geom.segPoints, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, segHandles.colorVbo);
      gl.bufferData(gl.ARRAY_BUFFER, geom.segColor, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, segHandles.styleVbo);
      gl.bufferData(gl.ARRAY_BUFFER, geom.segStyle, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, segHandles.groupVbo);
      gl.bufferData(gl.ARRAY_BUFFER, geom.segGroup, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, segHandles.clipBoundsVbo);
      gl.bufferData(gl.ARRAY_BUFFER, geom.segClipBounds, gl.DYNAMIC_DRAW);
      gl.bindVertexArray(null);
    }

    if (pointHandles && geom.pointCount > 0) {
      gl.bindVertexArray(pointHandles.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, pointHandles.posRadRotVbo);
      gl.bufferData(gl.ARRAY_BUFFER, geom.pointPosRadRot, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, pointHandles.fillVbo);
      gl.bufferData(gl.ARRAY_BUFFER, geom.pointFill, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, pointHandles.strokeVbo);
      gl.bufferData(gl.ARRAY_BUFFER, geom.pointStroke, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, pointHandles.symbolVbo);
      gl.bufferData(gl.ARRAY_BUFFER, geom.pointSymbol, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, pointHandles.groupVbo);
      gl.bufferData(gl.ARRAY_BUFFER, geom.pointGroup, gl.DYNAMIC_DRAW);
      gl.bindVertexArray(null);
    }

    this.#drawLineActive();
    mountLineWebGLInteraction(
      model,
      ctx,
      options,
      resolvePlotCoords,
      resolveHighlightAnchor
    );
    return true;
  }

  renderSunburstLayer(
    model: SunburstChartModel,
    ctx: ChartRenderContext<HierarchyNode>,
    callbacks?: SunburstWebGLCallbacks
  ): boolean {
    if (!this.isAvailable) return false;
    const gl = this.#gl!;
    const handles = this.#ensureSunburstProgram(gl);
    if (!handles) return false;

    const count = model.arcs.length;
    ctx.layerGroup.replaceChildren();

    this.#lastMode = 'sunburst';
    this.#lastCount = count;
    this.#lastClip = false;
    this.#lastBlendMode = 'normal';

    if (count === 0) {
      this.#clear();
      return true;
    }

    const packed = packSunburstInstances(model, ctx, resolveNormalizedRgba);
    uploadSunburstBuffers(gl, handles, packed);

    this.#drawSunburstActive();
    mountSunburstInteraction(model, ctx, {
      resolvePlotCoords,
      resolveHighlightAnchor,
      baseFillColors: packed.fillColors,
      onFocusFillUpdate: (nextFillColors) => {
        if (!this.isAvailable || !this.#gl || !this.#sunburst) return;
        uploadSunburstFillColors(this.#gl, this.#sunburst, nextFillColors);
        this.#drawSunburstActive();
      },
      callbacks
    });
    return true;
  }

  renderSankeyLayer(
    model: SankeyChartModel,
    ctx: ChartRenderContext<SankeyData>
  ): boolean {
    if (!this.isAvailable) return false;
    const gl = this.#gl!;
    const sankeyHandles = this.#ensureSankeyProgram(gl);
    const nodeHandles = this.#ensureHeatmapProgram(gl);
    if (!sankeyHandles || !nodeHandles) return false;

    const linkCount = model.links.length;
    const nodeCount = model.nodes.length;

    ctx.layerGroup.replaceChildren();

    this.#lastMode = 'sankey';
    this.#lastLinkCount = linkCount;
    this.#lastNodeCount = nodeCount;
    this.#lastCount = linkCount + nodeCount;
    this.#lastClip = false;
    this.#lastBlendMode = 'normal';

    if (this.#lastCount === 0) {
      this.#clear();
      return true;
    }

    const buffers = packSankeyGpuBuffers(model, ctx, resolveNormalizedRgba);

    if (linkCount > 0) {
      gl.bindVertexArray(sankeyHandles.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, sankeyHandles.endpointsVbo);
      gl.bufferData(gl.ARRAY_BUFFER, buffers.linkEndpoints, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, sankeyHandles.paramsVbo);
      gl.bufferData(gl.ARRAY_BUFFER, buffers.linkParams, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, sankeyHandles.sourceColorVbo);
      gl.bufferData(gl.ARRAY_BUFFER, buffers.linkSourceColors, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, sankeyHandles.targetColorVbo);
      gl.bufferData(gl.ARRAY_BUFFER, buffers.linkTargetColors, gl.DYNAMIC_DRAW);
      gl.bindVertexArray(null);
    }

    if (nodeCount > 0) {
      const nodeGroupIds = new Float32Array(nodeCount).fill(-1);
      gl.bindVertexArray(nodeHandles.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, nodeHandles.rectVbo);
      gl.bufferData(gl.ARRAY_BUFFER, buffers.nodeRects, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, nodeHandles.fillVbo);
      gl.bufferData(gl.ARRAY_BUFFER, buffers.nodeColors, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, nodeHandles.cornerShapeVbo);
      gl.bufferData(gl.ARRAY_BUFFER, buffers.nodeCornerShape, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, nodeHandles.groupVbo);
      gl.bufferData(gl.ARRAY_BUFFER, nodeGroupIds, gl.DYNAMIC_DRAW);
      gl.bindVertexArray(null);
    }

    this.#drawSankeyActive();
    mountSankeyInteraction(
      model,
      ctx,
      { resolvePlotCoords, resolveHighlightAnchor },
      (target) => this.#applySankeyFocus(model, buffers, target)
    );
    return true;
  }

  destroy(): void {
    if (this.#destroyed) return;
    this.#destroyed = true;
    this.#canvas.removeEventListener('webglcontextlost', this.#onContextLost);
    this.#canvas.removeEventListener(
      'webglcontextrestored',
      this.#onContextRestored
    );

    const gl = this.#gl;
    const ownsPrograms = !this.#pooled;
    if (gl && !(typeof gl.isContextLost === 'function' && gl.isContextLost())) {
      if (this.#scatter) {
        gl.deleteBuffer(this.#scatter.quadVbo);
        gl.deleteBuffer(this.#scatter.posRadRotVbo);
        gl.deleteBuffer(this.#scatter.fillVbo);
        gl.deleteBuffer(this.#scatter.strokeVbo);
        gl.deleteBuffer(this.#scatter.symbolVbo);
        gl.deleteBuffer(this.#scatter.groupVbo);
        gl.deleteVertexArray(this.#scatter.vao);
        if (ownsPrograms) gl.deleteProgram(this.#scatter.program);
      }
      if (this.#heatmap) {
        gl.deleteBuffer(this.#heatmap.quadVbo);
        gl.deleteBuffer(this.#heatmap.rectVbo);
        gl.deleteBuffer(this.#heatmap.fillVbo);
        gl.deleteBuffer(this.#heatmap.cornerShapeVbo);
        gl.deleteBuffer(this.#heatmap.groupVbo);
        gl.deleteVertexArray(this.#heatmap.vao);
        if (ownsPrograms) gl.deleteProgram(this.#heatmap.program);
      }
      if (this.#lineArea) {
        gl.deleteBuffer(this.#lineArea.quadVbo);
        gl.deleteBuffer(this.#lineArea.topVbo);
        gl.deleteBuffer(this.#lineArea.botAlphaVbo);
        gl.deleteBuffer(this.#lineArea.colorVbo);
        gl.deleteBuffer(this.#lineArea.groupVbo);
        gl.deleteBuffer(this.#lineArea.clipBoundsVbo);
        gl.deleteBuffer(this.#lineArea.gradYVbo);
        gl.deleteVertexArray(this.#lineArea.vao);
        if (ownsPrograms) gl.deleteProgram(this.#lineArea.program);
      }
      if (this.#lineSeg) {
        gl.deleteBuffer(this.#lineSeg.quadVbo);
        gl.deleteBuffer(this.#lineSeg.pointsVbo);
        gl.deleteBuffer(this.#lineSeg.colorVbo);
        gl.deleteBuffer(this.#lineSeg.styleVbo);
        gl.deleteBuffer(this.#lineSeg.groupVbo);
        gl.deleteBuffer(this.#lineSeg.clipBoundsVbo);
        gl.deleteVertexArray(this.#lineSeg.vao);
        if (ownsPrograms) gl.deleteProgram(this.#lineSeg.program);
      }
      if (this.#sankey) {
        destroySankeyRibbonProgram(gl, this.#sankey, ownsPrograms);
      }
      if (this.#sunburst) {
        destroySunburstProgram(gl, this.#sunburst, ownsPrograms);
      }
    }

    if (this.#pooled) {
      getSharedWebGLContextPool().release(this.#poolListener);
    }

    this.#scatter = null;
    this.#heatmap = null;
    this.#sankey = null;
    this.#sunburst = null;
    this.#lineArea = null;
    this.#lineSeg = null;
    this.#gl = null;
    this.#ctx2d = null;
    this.#pooled = false;
    this.#canvas.remove();
  }

  #clear(): void {
    const gl = this.#gl;
    if (!gl || !this.isAvailable) return;
    this.#lastCount = 0;
    this.#lastLinkCount = 0;
    this.#lastNodeCount = 0;
    this.#lineAreaCount = 0;
    this.#lineSegCount = 0;
    this.#linePointCount = 0;
    if (this.#pooled && this.#ctx2d) {
      this.#ctx2d.clearRect(0, 0, this.#pixelW, this.#pixelH);
      return;
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  #beginDraw(gl: WebGL2RenderingContext, blendMode: string): void {
    if (this.#pooled) {
      getSharedWebGLContextPool().beginFrame(this.#pixelW, this.#pixelH);
    }
    gl.disable(gl.DEPTH_TEST);
    this.#applyBlendMode(gl, blendMode);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  #endDraw(): void {
    if (this.#pooled && this.#ctx2d) {
      getSharedWebGLContextPool().presentFrame(
        this.#ctx2d,
        this.#pixelW,
        this.#pixelH
      );
    }
  }

  #acquireProgram(
    key: string,
    gl: WebGL2RenderingContext,
    vertSrc: string,
    fragSrc: string
  ): WebGLProgram | null {
    if (this.#pooled) {
      return getSharedWebGLContextPool().getOrCreateProgram(
        key,
        vertSrc,
        fragSrc,
        linkProgram
      );
    }
    return linkProgram(gl, vertSrc, fragSrc);
  }

  #mountScatterInteraction(
    model: ScatterChartModel,
    ctx: ChartRenderContext<ScatterSeries[]>
  ): void {
    if (ctx.isInteractive === false || model.nodes.length === 0) return;

    const hitRect = document.createElementNS(SVG_NS, 'rect');
    hitRect.setAttribute('class', 'mc-scatter-webgl-hit');
    hitRect.setAttribute('x', '0');
    hitRect.setAttribute('y', '0');
    hitRect.setAttribute('width', String(Math.max(0, ctx.innerWidth)));
    hitRect.setAttribute('height', String(Math.max(0, ctx.innerHeight)));
    hitRect.setAttribute('fill', 'transparent');
    if (model.useMesh) hitRect.style.cursor = 'crosshair';

    const highlight = document.createElementNS(SVG_NS, 'circle');
    highlight.setAttribute('class', 'mc-scatter-webgl-highlight');
    highlight.setAttribute('pointer-events', 'none');
    highlight.setAttribute('display', 'none');

    ctx.layerGroup.appendChild(hitRect);
    ctx.layerGroup.appendChild(highlight);

    const pick = createScatterSpatialIndex(
      model.nodes,
      model.clip,
      ctx.innerWidth,
      ctx.innerHeight
    );
    const pickFromEvent = (ev: Event): ComputedScatterNodeModel | null => {
      if (typeof (ev as MouseEvent).clientX !== 'number') return null;
      const { x, y } = resolvePlotCoords(ev as MouseEvent, ctx);
      return pick(x, y, model.useMesh);
    };

    ctx.registerEventTargetResolver?.(hitRect, (ev) => {
      const node = pickFromEvent(ev);
      return node ? buildScatterEventReg(node) : null;
    });

    let hoveredNode: ComputedScatterNodeModel | null = null;
    hitRect.addEventListener('mousemove', (e) => {
      const node = pickFromEvent(e);
      if (node !== hoveredNode) {
        hoveredNode = node;
        if (!node) {
          highlight.setAttribute('display', 'none');
          highlight.removeAttribute('data-active-index');
          if (!model.useMesh) hitRect.style.cursor = 'default';
        } else {
          highlight.setAttribute('cx', String(node.px));
          highlight.setAttribute('cy', String(node.py));
          highlight.setAttribute('r', String(node.radius + 1.5));
          highlight.setAttribute('fill', node.color);
          highlight.setAttribute('fill-opacity', '0.96');
          highlight.setAttribute('stroke', ctx.theme.textColor);
          highlight.setAttribute('stroke-width', '2');
          highlight.setAttribute('data-active-index', String(node.index));
          highlight.removeAttribute('display');
          if (!model.useMesh) hitRect.style.cursor = 'pointer';
        }
      }
      if (node) {
        const fallbackAnchor = {
          left: ctx.margin.left + node.px - node.radius,
          top: ctx.margin.top + node.py - node.radius,
          width: node.radius * 2,
          height: node.radius * 2,
          relative: true
        };
        const items = [
          { label: ctx.i18n.messages.x, value: node.xValue, color: node.color },
          { label: ctx.i18n.messages.y, value: node.yValue, color: node.color }
        ];
        if (node.sizeValue !== 1) {
          items.push({ label: ctx.i18n.messages.size, value: node.sizeValue, color: node.color });
        }
        ctx.showTooltip(
          {
            title: node.label || node.seriesId,
            seriesId: node.seriesId,
            value: node.yValue,
            formattedValue: `(${ctx.i18n.formatNumber(node.xValue, { useGrouping: false })}, ${ctx.i18n.formatNumber(node.yValue, { useGrouping: false })})`,
            color: node.color,
            items,
            threshold: node.threshold,
            anchor: resolveHighlightAnchor(highlight, fallbackAnchor),
            datum: {
              seriesId: node.seriesId,
              label: node.label,
              x: node.xValue,
              y: node.yValue,
              size: node.sizeValue,
              isUnderThreshold: node.threshold.isUnderThreshold
            }
          },
          (e as MouseEvent).clientX,
          (e as MouseEvent).clientY
        );
      } else {
        ctx.hideTooltip();
      }
    });

    hitRect.addEventListener('mouseleave', () => {
      hoveredNode = null;
      highlight.setAttribute('display', 'none');
      highlight.removeAttribute('data-active-index');
      if (!model.useMesh) hitRect.style.cursor = 'default';
      ctx.hideTooltip();
    });
  }

  #mountHeatmapInteraction(
    model: HeatmapChartModel,
    ctx: ChartRenderContext<HeatmapRow[]>
  ): void {
    if (ctx.isInteractive === false || model.cells.length === 0) return;

    const hitRect = document.createElementNS(SVG_NS, 'rect');
    hitRect.setAttribute('class', 'mc-heatmap-webgl-hit');
    hitRect.setAttribute('x', '0');
    hitRect.setAttribute('y', '0');
    hitRect.setAttribute('width', String(Math.max(0, ctx.innerWidth)));
    hitRect.setAttribute('height', String(Math.max(0, ctx.innerHeight)));
    hitRect.setAttribute('fill', 'transparent');

    const isCircle = model.cells[0]?.shape === 'circle';
    const highlight: SVGElement = document.createElementNS(
      SVG_NS,
      isCircle ? 'circle' : 'rect'
    );
    highlight.setAttribute('class', 'mc-heatmap-webgl-highlight');
    highlight.setAttribute('fill', 'none');
    highlight.setAttribute('stroke', ctx.theme.textColor);
    highlight.setAttribute('stroke-width', '1.8');
    highlight.setAttribute('pointer-events', 'none');
    highlight.setAttribute('display', 'none');

    ctx.layerGroup.appendChild(hitRect);
    ctx.layerGroup.appendChild(highlight);

    const pickCell = createHeatmapGridPicker(model, ctx);
    const pickFromEvent = (ev: Event): ComputedHeatmapCellModel | null => {
      if (typeof (ev as MouseEvent).clientX !== 'number') return null;
      const { x, y } = resolvePlotCoords(ev as MouseEvent, ctx);
      return pickCell(x, y);
    };

    ctx.registerEventTargetResolver?.(hitRect, (ev) => {
      const cell = pickFromEvent(ev);
      return cell ? buildHeatmapCellEventReg(cell) : null;
    });

    let hoveredCell: ComputedHeatmapCellModel | null = null;
    hitRect.addEventListener('mousemove', (e) => {
      const cell = pickFromEvent(e);
      if (cell !== hoveredCell) {
        hoveredCell = cell;
        if (!cell) {
          highlight.setAttribute('display', 'none');
          hitRect.style.cursor = 'default';
        } else {
          if (isCircle) {
            highlight.setAttribute('cx', String(cell.x + cell.width / 2));
            highlight.setAttribute('cy', String(cell.y + cell.height / 2));
            highlight.setAttribute(
              'r',
              String(Math.max(1, Math.min(cell.width, cell.height) / 2))
            );
          } else {
            highlight.setAttribute('x', String(cell.x));
            highlight.setAttribute('y', String(cell.y));
            highlight.setAttribute('width', String(cell.width));
            highlight.setAttribute('height', String(cell.height));
            highlight.setAttribute('rx', String(cell.rx));
          }
          highlight.removeAttribute('display');
          hitRect.style.cursor = 'pointer';
        }
      }
      if (cell) {
        const fallbackAnchor = {
          left: ctx.margin.left + cell.x,
          top: ctx.margin.top + cell.y,
          width: cell.width,
          height: cell.height,
          relative: true
        };
        ctx.showTooltip(
          {
            title: `${cell.rowId} × ${cell.colId}`,
            label: ctx.i18n.messages.value,
            seriesId: cell.rowId,
            category: cell.colId,
            value: cell.value,
            formattedValue: ctx.i18n.formatNumber(cell.value, { useGrouping: false }),
            color: cell.color,
            anchor: resolveHighlightAnchor(highlight, fallbackAnchor),
            datum: {
              row: cell.rowId,
              column: cell.colId,
              rowId: cell.rowId,
              colId: cell.colId,
              x: cell.colId,
              y: cell.value,
              value: cell.value
            }
          },
          (e as MouseEvent).clientX,
          (e as MouseEvent).clientY
        );
      } else {
        ctx.hideTooltip();
      }
    });

    hitRect.addEventListener('mouseleave', () => {
      hoveredCell = null;
      highlight.setAttribute('display', 'none');
      hitRect.style.cursor = 'default';
      ctx.hideTooltip();
    });
  }

  #mountTreemapInteraction(
    model: TreemapChartModel,
    leaves: readonly ComputedTreemapLeafModel[],
    ctx: ChartRenderContext<HierarchyNode>,
    onDrilldown?: (pathNames: string[]) => void
  ): void {
    if (ctx.isInteractive === false || leaves.length === 0) return;

    const hitY =
      model.isDrilledDown && model.breadcrumbHeight > 0
        ? model.breadcrumbHeight
        : 0;
    const hitRect = document.createElementNS(SVG_NS, 'rect');
    hitRect.setAttribute('class', 'mc-treemap-webgl-hit');
    hitRect.setAttribute('x', '0');
    hitRect.setAttribute('y', String(hitY));
    hitRect.setAttribute('width', String(Math.max(0, ctx.innerWidth)));
    hitRect.setAttribute('height', String(Math.max(0, ctx.innerHeight - hitY)));
    hitRect.setAttribute('fill', 'transparent');

    const highlight = document.createElementNS(SVG_NS, 'rect');
    highlight.setAttribute('class', 'mc-treemap-webgl-highlight');
    highlight.setAttribute('fill', 'none');
    highlight.setAttribute('stroke', ctx.theme.textColor);
    highlight.setAttribute('stroke-width', '2');
    highlight.setAttribute('pointer-events', 'none');
    highlight.setAttribute('display', 'none');

    ctx.layerGroup.appendChild(hitRect);
    ctx.layerGroup.appendChild(highlight);

    const pickLeaf = createTreemapTilePicker(
      leaves,
      ctx.innerWidth,
      ctx.innerHeight
    );
    const pickFromEvent = (ev: Event): ComputedTreemapLeafModel | null => {
      if (typeof (ev as MouseEvent).clientX !== 'number') return null;
      const { x, y } = resolvePlotCoords(ev as MouseEvent, ctx);
      return pickLeaf(x, y);
    };

    ctx.registerEventTargetResolver?.(hitRect, (ev) => {
      const leaf = pickFromEvent(ev);
      return leaf ? buildTreemapTileEventReg(leaf) : null;
    });

    let hoveredLeaf: ComputedTreemapLeafModel | null = null;
    hitRect.addEventListener('mousemove', (e) => {
      const { x, y } = resolvePlotCoords(e as MouseEvent, ctx);
      const leaf = pickLeaf(x, y);
      if (leaf !== hoveredLeaf) {
        hoveredLeaf = leaf;
        if (!leaf) {
          highlight.setAttribute('display', 'none');
          highlight.removeAttribute('data-active-index');
        } else {
          highlight.setAttribute('x', String(leaf.x0));
          highlight.setAttribute('y', String(leaf.y0));
          highlight.setAttribute('width', String(leaf.width));
          highlight.setAttribute('height', String(leaf.height));
          highlight.setAttribute('rx', String(leaf.rx));
          highlight.setAttribute('data-active-index', String(leaf.index));
          highlight.removeAttribute('display');
          hitRect.style.cursor = 'pointer';
        }
      }
      if (leaf) {
        showTreemapTileTooltip(leaf, highlight, e as MouseEvent, ctx);
      } else {
        const overParent =
          model.interactiveDrilldown &&
          Boolean(onDrilldown) &&
          findTreemapParentAt(model.parents, x, y) !== null;
        hitRect.style.cursor = overParent ? 'pointer' : 'default';
        ctx.hideTooltip();
      }
    });

    hitRect.addEventListener('mouseleave', () => {
      hoveredLeaf = null;
      highlight.setAttribute('display', 'none');
      highlight.removeAttribute('data-active-index');
      hitRect.style.cursor = 'default';
      ctx.hideTooltip();
    });

    if (model.interactiveDrilldown && onDrilldown) {
      hitRect.addEventListener('click', (e) => {
        if (ctx.isSelectionEnabled) return;
        const { x, y } = resolvePlotCoords(e as MouseEvent, ctx);
        const leaf = pickLeaf(x, y);
        if (leaf) {
          if (leaf.drillPathNames && leaf.drillPathNames.length > 0) {
            ctx.hideTooltip();
            onDrilldown(leaf.drillPathNames);
          }
          return;
        }
        const parent = findTreemapParentAt(model.parents, x, y);
        if (parent) {
          ctx.hideTooltip();
          onDrilldown(parent.pathNames);
        }
      });
    }
  }

  #mountBarInteraction(
    model: BarChartModel,
    ctx: ChartRenderContext<BarDatum[]>,
    metaByIndex: BarThresholdMeta[] | null
  ): void {
    if (ctx.isInteractive === false || model.bars.length === 0) return;

    const hitRect = document.createElementNS(SVG_NS, 'rect');
    hitRect.setAttribute('class', 'mc-bar-webgl-hit');
    hitRect.setAttribute('x', '0');
    hitRect.setAttribute('y', '0');
    hitRect.setAttribute('width', String(Math.max(0, ctx.innerWidth)));
    hitRect.setAttribute('height', String(Math.max(0, ctx.innerHeight)));
    hitRect.setAttribute('fill', 'transparent');

    const highlight = document.createElementNS(SVG_NS, 'rect');
    highlight.setAttribute('class', 'mc-bar-webgl-highlight');
    highlight.setAttribute('fill', 'rgba(255, 255, 255, 0.16)');
    highlight.setAttribute('stroke', ctx.theme.textColor);
    highlight.setAttribute('stroke-width', '1.8');
    highlight.setAttribute('pointer-events', 'none');
    highlight.setAttribute('display', 'none');

    ctx.layerGroup.appendChild(hitRect);
    ctx.layerGroup.appendChild(highlight);

    const pickBar = createBarPicker(model);
    const categoryStats = buildBarCategoryStats(model.bars);
    const pickFromEvent = (ev: Event): ComputedBarItemModel | null => {
      if (typeof (ev as MouseEvent).clientX !== 'number') return null;
      const { x, y } = resolvePlotCoords(ev as MouseEvent, ctx);
      return pickBar(x, y);
    };
    const metaOf = (bar: ComputedBarItemModel): BarThresholdMeta =>
      metaByIndex?.[bar.index] ?? DEFAULT_BAR_META;

    ctx.registerEventTargetResolver?.(hitRect, (ev) => {
      const bar = pickFromEvent(ev);
      return bar ? buildBarEventReg(bar, model, metaOf(bar), categoryStats) : null;
    });

    let hoveredBar: ComputedBarItemModel | null = null;
    hitRect.addEventListener('mousemove', (e) => {
      const bar = pickFromEvent(e);
      if (bar !== hoveredBar) {
        hoveredBar = bar;
        syncBarHighlight(highlight, hitRect, bar);
      }
      if (bar) {
        showBarWebGLTooltip(bar, metaOf(bar), highlight, ctx, (e as MouseEvent).clientX, (e as MouseEvent).clientY);
      } else {
        ctx.hideTooltip();
      }
    });

    hitRect.addEventListener('mouseleave', () => {
      hoveredBar = null;
      syncBarHighlight(highlight, hitRect, null);
      ctx.hideTooltip();
    });
  }

  #applyBlendMode(gl: WebGL2RenderingContext, blendMode: string): void {
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    if (blendMode === 'multiply') {
      gl.blendFuncSeparate(gl.DST_COLOR, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    } else if (blendMode === 'screen') {
      gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_COLOR, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    } else if (blendMode === 'lighter') {
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    } else {
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
  }

  #applyInteractionUniforms(
    gl: WebGL2RenderingContext,
    handles: {
      uBrushRect: WebGLUniformLocation | null;
      uHighlight: WebGLUniformLocation | null;
    }
  ): void {
    if (typeof gl.uniform4f === 'function') {
      gl.uniform4f(
        handles.uBrushRect,
        this.#brushRect[0],
        this.#brushRect[1],
        this.#brushRect[2],
        this.#brushRect[3]
      );
    }
    gl.uniform3f(
      handles.uHighlight,
      this.#hoveredIndex,
      this.#focusedGroup,
      this.#dimAlpha
    );
  }

  #drawScatterActive(): void {
    const gl = this.#gl;
    const h = this.#scatter;
    if (!gl || !h || !this.isAvailable) return;
    this.#beginDraw(gl, this.#lastBlendMode);

    gl.useProgram(h.program);
    gl.uniform2f(h.uCanvasSize, this.#dims.width, this.#dims.height);
    gl.uniform2f(h.uMargin, this.#dims.marginLeft, this.#dims.marginTop);
    gl.uniform2f(h.uInnerSize, this.#dims.innerWidth, this.#dims.innerHeight);
    gl.uniform3f(h.uZoom, this.#transform.x, this.#transform.y, this.#transform.k);
    gl.uniform1f(h.uClip, this.#lastClip ? 1 : 0);
    gl.uniform1f(h.uStrokeWidth, 1.8);
    this.#applyInteractionUniforms(gl, h);

    gl.bindVertexArray(h.vao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.#lastCount);
    gl.bindVertexArray(null);
    this.#endDraw();
  }

  #drawHeatmapActive(): void {
    const gl = this.#gl;
    const h = this.#heatmap;
    if (!gl || !h || !this.isAvailable) return;
    this.#beginDraw(gl, 'normal');

    gl.useProgram(h.program);
    gl.uniform2f(h.uCanvasSize, this.#dims.width, this.#dims.height);
    gl.uniform2f(h.uMargin, this.#dims.marginLeft, this.#dims.marginTop);
    gl.uniform3f(h.uZoom, this.#transform.x, this.#transform.y, this.#transform.k);
    this.#applyInteractionUniforms(gl, h);

    gl.bindVertexArray(h.vao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.#lastCount);
    gl.bindVertexArray(null);
    this.#endDraw();
  }

  #drawLineActive(): void {
    const gl = this.#gl;
    if (!gl || !this.isAvailable) return;
    this.#beginDraw(gl, 'normal');

    if (this.#lineAreaCount > 0 && this.#lineArea) {
      const h = this.#lineArea;
      gl.useProgram(h.program);
      gl.uniform2f(h.uCanvasSize, this.#dims.width, this.#dims.height);
      gl.uniform2f(h.uMargin, this.#dims.marginLeft, this.#dims.marginTop);
      gl.uniform3f(h.uZoom, this.#transform.x, this.#transform.y, this.#transform.k);
      this.#applyInteractionUniforms(gl, h);
      gl.bindVertexArray(h.vao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.#lineAreaCount);
      gl.bindVertexArray(null);
    }

    if (this.#lineSegCount > 0 && this.#lineSeg) {
      const h = this.#lineSeg;
      gl.useProgram(h.program);
      gl.uniform2f(h.uCanvasSize, this.#dims.width, this.#dims.height);
      gl.uniform2f(h.uMargin, this.#dims.marginLeft, this.#dims.marginTop);
      gl.uniform3f(h.uZoom, this.#transform.x, this.#transform.y, this.#transform.k);
      this.#applyInteractionUniforms(gl, h);
      gl.bindVertexArray(h.vao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.#lineSegCount);
      gl.bindVertexArray(null);
    }

    if (this.#linePointCount > 0 && this.#scatter) {
      const h = this.#scatter;
      gl.useProgram(h.program);
      gl.uniform2f(h.uCanvasSize, this.#dims.width, this.#dims.height);
      gl.uniform2f(h.uMargin, this.#dims.marginLeft, this.#dims.marginTop);
      gl.uniform2f(h.uInnerSize, this.#dims.innerWidth, this.#dims.innerHeight);
      gl.uniform3f(h.uZoom, this.#transform.x, this.#transform.y, this.#transform.k);
      gl.uniform1f(h.uClip, 0);
      gl.uniform1f(h.uStrokeWidth, this.#linePointStrokeWidth);
      this.#applyInteractionUniforms(gl, h);
      gl.bindVertexArray(h.vao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.#linePointCount);
      gl.bindVertexArray(null);
    }
    this.#endDraw();
  }

  #drawSunburstActive(): void {
    const gl = this.#gl;
    const h = this.#sunburst;
    if (!gl || !h || !this.isAvailable) return;
    this.#beginDraw(gl, 'normal');
    drawSunburstInstances(gl, h, this.#dims, this.#transform, this.#lastCount);
    this.#endDraw();
  }

  #ensureSunburstProgram(gl: WebGL2RenderingContext): SunburstProgramHandles | null {
    this.#sunburst ??= createSunburstProgram(
      gl,
      (ctxGl, vert, frag) => this.#acquireProgram('sunburst', ctxGl, vert, frag),
      bindInstancedFloatAttr
    );
    return this.#sunburst;
  }

  #applySankeyFocus(
    model: SankeyChartModel,
    baseBuffers: SankeyGpuBufferSet,
    target: SankeyHoverTarget | null
  ): void {
    const gl = this.#gl;
    if (!gl || !this.isAvailable || this.#lastMode !== 'sankey') return;
    const { linkSourceColors, linkTargetColors, nodeColors } =
      computeSankeyFocusColorArrays(model, baseBuffers, target);

    if (this.#lastLinkCount > 0 && this.#sankey) {
      gl.bindVertexArray(this.#sankey.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.#sankey.sourceColorVbo);
      gl.bufferData(gl.ARRAY_BUFFER, linkSourceColors, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.#sankey.targetColorVbo);
      gl.bufferData(gl.ARRAY_BUFFER, linkTargetColors, gl.DYNAMIC_DRAW);
      gl.bindVertexArray(null);
    }

    if (this.#lastNodeCount > 0 && this.#heatmap) {
      gl.bindVertexArray(this.#heatmap.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.#heatmap.fillVbo);
      gl.bufferData(gl.ARRAY_BUFFER, nodeColors, gl.DYNAMIC_DRAW);
      gl.bindVertexArray(null);
    }

    this.#drawSankeyActive();
  }

  #drawSankeyActive(): void {
    const gl = this.#gl;
    if (!gl || !this.isAvailable) return;
    this.#beginDraw(gl, 'normal');

    if (this.#lastLinkCount > 0 && this.#sankey) {
      const s = this.#sankey;
      gl.useProgram(s.program);
      gl.uniform2f(s.uCanvasSize, this.#dims.width, this.#dims.height);
      gl.uniform2f(s.uMargin, this.#dims.marginLeft, this.#dims.marginTop);
      gl.uniform3f(s.uZoom, this.#transform.x, this.#transform.y, this.#transform.k);
      gl.bindVertexArray(s.vao);
      gl.drawArraysInstanced(
        gl.TRIANGLES,
        0,
        SANKEY_RIBBON_VERTEX_COUNT,
        this.#lastLinkCount
      );
      gl.bindVertexArray(null);
    }

    if (this.#lastNodeCount > 0 && this.#heatmap) {
      const h = this.#heatmap;
      gl.useProgram(h.program);
      gl.uniform2f(h.uCanvasSize, this.#dims.width, this.#dims.height);
      gl.uniform2f(h.uMargin, this.#dims.marginLeft, this.#dims.marginTop);
      gl.uniform3f(h.uZoom, this.#transform.x, this.#transform.y, this.#transform.k);
      this.#applyInteractionUniforms(gl, h);
      gl.bindVertexArray(h.vao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.#lastNodeCount);
      gl.bindVertexArray(null);
    }
    this.#endDraw();
  }

  #ensureSankeyProgram(
    gl: WebGL2RenderingContext
  ): SankeyRibbonProgramHandles | null {
    this.#sankey ??= createSankeyRibbonProgram(gl, {
      linkProgram: (ctxGl, vert, frag) =>
        this.#acquireProgram('sankey', ctxGl, vert, frag),
      bindInstancedFloatAttr
    });
    return this.#sankey;
  }

  #ensureScatterProgram(gl: WebGL2RenderingContext): ScatterProgramHandles | null {
    if (this.#scatter) return this.#scatter;
    const program = this.#acquireProgram('scatter', gl, SCATTER_VERT, SCATTER_FRAG);
    const vao = gl.createVertexArray();
    const quadVbo = gl.createBuffer();
    const posRadRotVbo = gl.createBuffer();
    const fillVbo = gl.createBuffer();
    const strokeVbo = gl.createBuffer();
    const symbolVbo = gl.createBuffer();
    const groupVbo = gl.createBuffer();
    if (!program || !vao || !quadVbo || !posRadRotVbo || !fillVbo || !strokeVbo || !symbolVbo || !groupVbo) {
      return null;
    }
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    bindInstancedFloatAttr(gl, 1, posRadRotVbo, 4);
    bindInstancedFloatAttr(gl, 2, fillVbo, 4);
    bindInstancedFloatAttr(gl, 3, strokeVbo, 4);
    bindInstancedFloatAttr(gl, 4, symbolVbo, 1);
    bindInstancedFloatAttr(gl, 5, groupVbo, 1);
    gl.bindVertexArray(null);

    this.#scatter = {
      program,
      vao,
      quadVbo,
      posRadRotVbo,
      fillVbo,
      strokeVbo,
      symbolVbo,
      groupVbo,
      uCanvasSize: gl.getUniformLocation(program, 'uCanvasSize'),
      uMargin: gl.getUniformLocation(program, 'uMargin'),
      uInnerSize: gl.getUniformLocation(program, 'uInnerSize'),
      uZoom: gl.getUniformLocation(program, 'uZoom'),
      uClip: gl.getUniformLocation(program, 'uClip'),
      uStrokeWidth: gl.getUniformLocation(program, 'uStrokeWidth'),
      uBrushRect: gl.getUniformLocation(program, 'uBrushRect'),
      uHighlight: gl.getUniformLocation(program, 'uHighlight')
    };
    return this.#scatter;
  }

  #ensureHeatmapProgram(gl: WebGL2RenderingContext): HeatmapProgramHandles | null {
    if (this.#heatmap) return this.#heatmap;
    const program = this.#acquireProgram('heatmap', gl, HEATMAP_VERT, HEATMAP_FRAG);
    const vao = gl.createVertexArray();
    const quadVbo = gl.createBuffer();
    const rectVbo = gl.createBuffer();
    const fillVbo = gl.createBuffer();
    const cornerShapeVbo = gl.createBuffer();
    const groupVbo = gl.createBuffer();
    if (!program || !vao || !quadVbo || !rectVbo || !fillVbo || !cornerShapeVbo || !groupVbo) {
      return null;
    }
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    bindInstancedFloatAttr(gl, 1, rectVbo, 4);
    bindInstancedFloatAttr(gl, 2, fillVbo, 4);
    bindInstancedFloatAttr(gl, 3, cornerShapeVbo, 2);
    bindInstancedFloatAttr(gl, 4, groupVbo, 1);
    gl.bindVertexArray(null);

    this.#heatmap = {
      program,
      vao,
      quadVbo,
      rectVbo,
      fillVbo,
      cornerShapeVbo,
      groupVbo,
      uCanvasSize: gl.getUniformLocation(program, 'uCanvasSize'),
      uMargin: gl.getUniformLocation(program, 'uMargin'),
      uZoom: gl.getUniformLocation(program, 'uZoom'),
      uBrushRect: gl.getUniformLocation(program, 'uBrushRect'),
      uHighlight: gl.getUniformLocation(program, 'uHighlight')
    };
    return this.#heatmap;
  }

  #ensureLineAreaProgram(gl: WebGL2RenderingContext): LineAreaProgramHandles | null {
    if (this.#lineArea) return this.#lineArea;
    const program = this.#acquireProgram('lineArea', gl, LINE_AREA_VERT, LINE_AREA_FRAG);
    const vao = gl.createVertexArray();
    const quadVbo = gl.createBuffer();
    const topVbo = gl.createBuffer();
    const botAlphaVbo = gl.createBuffer();
    const colorVbo = gl.createBuffer();
    const groupVbo = gl.createBuffer();
    const clipBoundsVbo = gl.createBuffer();
    const gradYVbo = gl.createBuffer();
    if (
      !program ||
      !vao ||
      !quadVbo ||
      !topVbo ||
      !botAlphaVbo ||
      !colorVbo ||
      !groupVbo ||
      !clipBoundsVbo ||
      !gradYVbo
    ) {
      return null;
    }
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    bindInstancedFloatAttr(gl, 1, topVbo, 4);
    bindInstancedFloatAttr(gl, 2, botAlphaVbo, 4);
    bindInstancedFloatAttr(gl, 3, colorVbo, 4);
    bindInstancedFloatAttr(gl, 4, groupVbo, 1);
    bindInstancedFloatAttr(gl, 5, clipBoundsVbo, 4);
    bindInstancedFloatAttr(gl, 6, gradYVbo, 2);
    gl.bindVertexArray(null);

    this.#lineArea = {
      program,
      vao,
      quadVbo,
      topVbo,
      botAlphaVbo,
      colorVbo,
      groupVbo,
      clipBoundsVbo,
      gradYVbo,
      uCanvasSize: gl.getUniformLocation(program, 'uCanvasSize'),
      uMargin: gl.getUniformLocation(program, 'uMargin'),
      uZoom: gl.getUniformLocation(program, 'uZoom'),
      uBrushRect: gl.getUniformLocation(program, 'uBrushRect'),
      uHighlight: gl.getUniformLocation(program, 'uHighlight')
    };
    return this.#lineArea;
  }

  #ensureLineSegProgram(gl: WebGL2RenderingContext): LineSegProgramHandles | null {
    if (this.#lineSeg) return this.#lineSeg;
    const program = this.#acquireProgram('lineSeg', gl, LINE_SEG_VERT, LINE_SEG_FRAG);
    const vao = gl.createVertexArray();
    const quadVbo = gl.createBuffer();
    const pointsVbo = gl.createBuffer();
    const colorVbo = gl.createBuffer();
    const styleVbo = gl.createBuffer();
    const groupVbo = gl.createBuffer();
    const clipBoundsVbo = gl.createBuffer();
    if (
      !program ||
      !vao ||
      !quadVbo ||
      !pointsVbo ||
      !colorVbo ||
      !styleVbo ||
      !groupVbo ||
      !clipBoundsVbo
    ) {
      return null;
    }
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    bindInstancedFloatAttr(gl, 1, pointsVbo, 4);
    bindInstancedFloatAttr(gl, 2, colorVbo, 4);
    bindInstancedFloatAttr(gl, 3, styleVbo, 4);
    bindInstancedFloatAttr(gl, 4, groupVbo, 1);
    bindInstancedFloatAttr(gl, 5, clipBoundsVbo, 4);
    gl.bindVertexArray(null);

    this.#lineSeg = {
      program,
      vao,
      quadVbo,
      pointsVbo,
      colorVbo,
      styleVbo,
      groupVbo,
      clipBoundsVbo,
      uCanvasSize: gl.getUniformLocation(program, 'uCanvasSize'),
      uMargin: gl.getUniformLocation(program, 'uMargin'),
      uZoom: gl.getUniformLocation(program, 'uZoom'),
      uBrushRect: gl.getUniformLocation(program, 'uBrushRect'),
      uHighlight: gl.getUniformLocation(program, 'uHighlight')
    };
    return this.#lineSeg;
  }
}

export function createWebGL2ChartSurface(
  container: HTMLElement,
  svg: SVGSVGElement,
  onContextRestored?: () => void
): WebGLChartSurface | null {
  const surface = new WebGL2ChartSurface(container, svg, onContextRestored);
  if (!surface.isAvailable) {
    surface.destroy();
    return null;
  }
  return surface;
}
