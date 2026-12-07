import {
  computeTreeFocusSet,
  type ComputedTreeLinkModel,
  type TreeChartModel
} from '../models/tree.model';
import {
  resolveTreeLinkPaint,
  resolveTreeNodePaint
} from '../presentation/items/tree-item-details';
import type { ChartRenderContext, TreeNode } from './types';
import type { WebGLTreeRenderOptions } from './webgl-renderer.types';

type Rgba = readonly [number, number, number, number];
export type ResolveTreeRgba = (paint: string, cache: Map<string, Rgba>) => Rgba;
type Point = readonly [number, number];

export const TREE_NODE_STROKE = 2.2;
export const TREE_NODE_HOVER_GROWTH = 2;
export const TREE_LINK_HOVER_GROWTH = 0.8;

export interface TreeWebGLTarget {
  kind: 'node' | 'link';
  index: number;
}

export interface TreeWebGLUpdateRanges {
  nodes: Array<[number, number]>;
  links: Array<[number, number]>;
}

export interface TreeWebGLGeometry {
  segPoints: Float32Array;
  segColor: Float32Array;
  segStyle: Float32Array;
  segGroup: Float32Array;
  segClipBounds: Float32Array;
  linkEnds: Uint32Array;
  linkAlpha: Float32Array;
  pointPosRadRot: Float32Array;
  pointFill: Float32Array;
  pointStroke: Float32Array;
  pointSymbol: Float32Array;
  pointGroup: Float32Array;
  nodeAlpha: Float32Array;
}

function sampleCount(length: number): number {
  return Math.min(32, Math.max(6, Math.ceil(length / 14)));
}

function sampleLink(link: ComputedTreeLinkModel, model: TreeChartModel): Point[] {
  const g = link.geometry;
  const start: Point = [g.sx, g.sy];
  const end: Point = [g.tx, g.ty];
  if (g.edgeShape === 'polyline') {
    const points: Point[] = [start, [g.p1x, g.p1y]];
    const radius = g.radialArcRadius ?? 0;
    if (radius > 0.5) {
      const startAngle = Math.atan2(g.p1y - model.cy, g.p1x - model.cx);
      const endAngle = Math.atan2(g.p2y - model.cy, g.p2x - model.cx);
      const direction = g.radialSweep === 0 ? -1 : 1;
      const revolution = Math.PI * 2;
      const sweep = ((direction * (endAngle - startAngle)) % revolution + revolution) % revolution;
      const steps = sampleCount(radius * sweep);
      for (let i = 1; i < steps; i++) {
        const angle = startAngle + direction * sweep * i / steps;
        points.push([model.cx + radius * Math.cos(angle), model.cy + radius * Math.sin(angle)]);
      }
    }
    points.push([g.p2x, g.p2y], end);
    return points;
  }

  const length = Math.hypot(g.c1x - g.sx, g.c1y - g.sy) +
    Math.hypot(g.c2x - g.c1x, g.c2y - g.c1y) +
    Math.hypot(g.tx - g.c2x, g.ty - g.c2y);
  const steps = sampleCount(length);
  const points: Point[] = [start];
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const a = u * u * u;
    const b = 3 * u * u * t;
    const c = 3 * u * t * t;
    const d = t * t * t;
    points.push([
      a * g.sx + b * g.c1x + c * g.c2x + d * g.tx,
      a * g.sy + b * g.c1y + c * g.c2y + d * g.ty
    ]);
  }
  points.push(end);
  return points;
}

export function packTreeWebGLGeometry(
  model: TreeChartModel,
  ctx: ChartRenderContext<TreeNode>,
  options: WebGLTreeRenderOptions,
  resolveRgba: ResolveTreeRgba
): TreeWebGLGeometry | null {
  const nodes = options.renderNodes ? model.nodes : [];
  const links = options.renderLinks ? model.links : [];
  const nodePaint = nodes.map(node => resolveTreeNodePaint(node, ctx));
  const linkPaint = links.map(link => resolveTreeLinkPaint(link, ctx));
  // The tree shaders draw solid colors. Let SVG render gradient and pattern paint servers.
  if ([...nodePaint, ...linkPaint].some(paint => /^\s*url\(/i.test(paint))) return null;

  const colorCache = new Map<string, Rgba>();
  const pointPosRadRot = new Float32Array(nodes.length * 4);
  const pointFill = new Float32Array(nodes.length * 4);
  const pointStroke = new Float32Array(nodes.length * 4);
  const nodeAlpha = new Float32Array(nodes.length * 2);
  const background = resolveRgba(ctx.theme.background, colorCache);
  for (const [i, node] of nodes.entries()) {
    const base = i * 4;
    const collapsed = node.hasChildren && node.collapsed;
    const stroke = resolveRgba(nodePaint[i], colorCache);
    const fill = collapsed ? stroke : background;
    // A solid collapsed node has the 2.5 px SVG stroke's outer radius.
    pointPosRadRot.set([node.x, node.y, node.radius + (collapsed ? 0.15 : 0), 0], base);
    pointFill.set(fill, base);
    pointStroke.set(stroke, base);
    nodeAlpha.set([fill[3], stroke[3]], i * 2);
  }

  const linkPoints = links.map(link => sampleLink(link, model));
  const capacity = linkPoints.reduce((total, points) => total + points.length - 1, 0);
  const segPoints = new Float32Array(capacity * 4);
  const segColor = new Float32Array(capacity * 4);
  const segStyle = new Float32Array(capacity * 4);
  const segClipBounds = new Float32Array(capacity * 4);
  const linkEnds = new Uint32Array(links.length + 1);
  const linkAlpha = new Float32Array(links.length);
  let segments = 0;
  for (const [i, link] of links.entries()) {
    const points = linkPoints[i];
    const [r, g, b, alpha] = resolveRgba(linkPaint[i], colorCache);
    linkAlpha[i] = alpha;
    for (let p = 1; p < points.length; p++) {
      const [x0, y0] = points[p - 1];
      const [x1, y1] = points[p];
      if (x0 === x1 && y0 === y1) continue;
      const base = segments++ * 4;
      segPoints.set([x0, y0, x1, y1], base);
      segColor.set([r, g, b, alpha * link.opacity], base);
      segStyle[base] = link.strokeWidth;
      segClipBounds.set([-Infinity, -Infinity, Infinity, Infinity], base);
    }
    linkEnds[i + 1] = segments;
  }

  return {
    segPoints: segPoints.subarray(0, segments * 4),
    segColor: segColor.subarray(0, segments * 4),
    segStyle: segStyle.subarray(0, segments * 4),
    segGroup: new Float32Array(segments).fill(-1),
    segClipBounds: segClipBounds.subarray(0, segments * 4),
    linkEnds,
    linkAlpha,
    pointPosRadRot,
    pointFill,
    pointStroke,
    pointSymbol: new Float32Array(nodes.length),
    pointGroup: new Float32Array(nodes.length).fill(-1),
    nodeAlpha
  };
}

/** Updates only changed marks unless branch focus requires recoloring the whole scene. */
export function updateTreeWebGLHover(
  geom: TreeWebGLGeometry,
  model: TreeChartModel,
  previous: TreeWebGLTarget | null,
  next: TreeWebGLTarget | null
): TreeWebGLUpdateRanges {
  const pointCount = geom.pointPosRadRot.length / 4;
  const focus = model.focusMode !== 'none' && next?.kind === 'node' && pointCount
    ? computeTreeFocusSet(model, model.nodes[next.index].id, model.focusMode)
    : null;
  const updateAll = model.focusMode !== 'none' && (previous?.kind === 'node' || next?.kind === 'node');
  const updateNode = (i: number) => {
    const node = model.nodes[i];
    const active = next?.kind === 'node' && next.index === i;
    const opacity = focus && !focus.activeNodeIds.has(node.id) ? 0.24 : 1;
    geom.pointPosRadRot[i * 4 + 2] = node.radius + (node.collapsed ? 0.15 : 0) +
      (active ? TREE_NODE_HOVER_GROWTH : 0);
    geom.pointFill[i * 4 + 3] = geom.nodeAlpha[i * 2] * opacity;
    geom.pointStroke[i * 4 + 3] = geom.nodeAlpha[i * 2 + 1] * opacity;
  };
  const updateLink = (i: number) => {
    const link = model.links[i];
    const active = next?.kind === 'link' && next.index === i;
    const opacity = active || focus?.activeLinkIds.has(link.id)
      ? Math.min(1, link.opacity + 0.3)
      : focus ? Math.max(0.08, link.opacity * 0.2) : link.opacity;
    for (let s = geom.linkEnds[i]; s < geom.linkEnds[i + 1]; s++) {
      geom.segColor[s * 4 + 3] = geom.linkAlpha[i] * opacity;
      geom.segStyle[s * 4] = link.strokeWidth + (active ? TREE_LINK_HOVER_GROWTH : 0);
    }
  };
  if (updateAll) {
    for (let i = 0; i < pointCount; i++) updateNode(i);
    for (let i = 0; i < geom.linkAlpha.length; i++) updateLink(i);
    return { nodes: [[0, pointCount]], links: [[0, geom.segGroup.length]] };
  }
  const nodes: Array<[number, number]> = [];
  const links: Array<[number, number]> = [];
  for (const target of [previous, next]) {
    if (target?.kind === 'node') {
      updateNode(target.index);
      nodes.push([target.index, target.index + 1]);
    } else if (target) {
      updateLink(target.index);
      links.push([geom.linkEnds[target.index], geom.linkEnds[target.index + 1]]);
    }
  }
  return { nodes, links };
}
