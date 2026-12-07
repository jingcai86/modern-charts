import { joinChartItems, type ItemMotion } from '../../core/chart-item-join';
import { recordLayerItem } from '../../core/chart-layers';
import { physicalTextAnchor } from '../../core/i18n';
import { renderLegendLayer } from '../../core/scale-manager';
import type { ChartRenderContext, TreeNode } from '../../core/types';
import {
  treeLinkPath,
  type ComputedTreeNodeModel,
  type TreeChartModel,
  type TreeLinkGeometry
} from '../../models/tree.model';
import { renderTreeLinkItem, renderTreeNodeItem } from '../items/tree.item';

interface NodePosition {
  x: number;
  y: number;
  ancestorIds: string[];
}

interface MovingNodeState {
  frame: { x: number; y: number };
  motion: ItemMotion;
}

const nodeFrames = new WeakMap<SVGGElement, { x: number; y: number }>();
const linkFrames = new WeakMap<SVGGElement, TreeLinkGeometry>();
const previousNodePositions = new WeakMap<SVGSVGElement, Map<string, NodePosition>>();
const movingNodes = new WeakMap<ComputedTreeNodeModel, MovingNodeState>();

const linkNumericFields = [
  'sx',
  'sy',
  'tx',
  'ty',
  'c1x',
  'c1y',
  'c2x',
  'c2y',
  'p1x',
  'p1y',
  'p2x',
  'p2y'
] as const;

function collapsedLinkGeometry(
  x: number,
  y: number,
  edgeShape: TreeLinkGeometry['edgeShape']
): TreeLinkGeometry {
  return {
    sx: x,
    sy: y,
    tx: x,
    ty: y,
    c1x: x,
    c1y: y,
    c2x: x,
    c2y: y,
    p1x: x,
    p1y: y,
    p2x: x,
    p2y: y,
    edgeShape
  };
}

function findNearestAncestorPosition(
  ancestorIds: readonly string[],
  lookup: ReadonlyMap<string, { x: number; y: number }> | undefined
): { x: number; y: number } | undefined {
  if (!lookup) return undefined;
  for (let i = ancestorIds.length - 1; i >= 0; i--) {
    const match = lookup.get(ancestorIds[i]);
    if (match) return match;
  }
  return undefined;
}

function tweenLink(
  group: SVGGElement,
  path: Element,
  from: TreeLinkGeometry,
  target: TreeLinkGeometry,
  motion: ItemMotion,
  targetOpacity: number
): void {
  const frame: TreeLinkGeometry = { ...from, edgeShape: target.edgeShape };
  const fromOpacity = Number(group.style.opacity || 1);
  linkFrames.set(group, frame);
  motion(
    (t) => {
      for (const field of linkNumericFields) {
        frame[field] = from[field] + (target[field] - from[field]) * t;
      }
      if (target.radialArcRadius !== undefined || from.radialArcRadius !== undefined) {
        const startR = from.radialArcRadius ?? 0;
        const endR = target.radialArcRadius ?? 0;
        frame.radialArcRadius = startR + (endR - startR) * t;
        frame.radialLargeArc = target.radialLargeArc;
        frame.radialSweep = target.radialSweep;
      }
      path.setAttribute('d', treeLinkPath(frame));
      group.style.opacity = String(fromOpacity + (targetOpacity - fromOpacity) * t);
    },
    () => {
      linkFrames.set(group, target);
      group.style.removeProperty('opacity');
    }
  );
}

function tweenNode(
  group: SVGGElement,
  circle: Element,
  from: { x: number; y: number },
  target: { x: number; y: number },
  motion: ItemMotion,
  targetOpacity: number
): { x: number; y: number } {
  const frame = { x: from.x, y: from.y };
  const fromOpacity = Number(group.style.opacity || 1);
  nodeFrames.set(group, frame);
  motion(
    (t) => {
      frame.x = from.x + (target.x - from.x) * t;
      frame.y = from.y + (target.y - from.y) * t;
      circle.setAttribute('cx', String(frame.x));
      circle.setAttribute('cy', String(frame.y));
      group.style.opacity = String(fromOpacity + (targetOpacity - fromOpacity) * t);
    },
    () => {
      nodeFrames.set(group, target);
      group.style.removeProperty('opacity');
    }
  );
  return frame;
}

export function renderTreeLinksLayer(
  model: TreeChartModel,
  ctx: ChartRenderContext<TreeNode>
): void {
  const priorPositions = previousNodePositions.get(ctx.svg);
  const nextPositions = new Map(
    model.nodes.map((node) => [node.id, { x: node.x, y: node.y }])
  );

  joinChartItems(
    ctx.layerGroup,
    model.links,
    (link) => link.id,
    ctx.animationConfig,
    (group, link, { initial, entered, motion }) => {
      const path = renderTreeLinkItem(link, ctx, initial);
      group.replaceChildren(path);
      recordLayerItem(ctx, link, path, group);

      const target = link.geometry;
      const prior = linkFrames.get(group);
      linkFrames.set(group, target);

      if (!motion) {
        group.style.removeProperty('opacity');
        return;
      }

      const origin =
        prior ??
        (() => {
          const anchor =
            findNearestAncestorPosition(link.source.ancestorIds, priorPositions) ??
            { x: link.source.x, y: link.source.y };
          return collapsedLinkGeometry(anchor.x, anchor.y, target.edgeShape);
        })();

      if (
        !entered &&
        origin.edgeShape === target.edgeShape &&
        linkNumericFields.every((field) => Math.abs(origin[field] - target[field]) < 0.01) &&
        !group.style.opacity
      ) {
        return;
      }

      if (entered) group.style.opacity = '0';
      path.setAttribute('data-animated', 'true');
      tweenLink(group, path, origin, target, motion, 1);
    },
    (group, motion) => {
      const from = linkFrames.get(group);
      const path = group.querySelector('.mc-tree-link');
      if (!from || !path) return;
      const sourceId = path.getAttribute('data-source') ?? '';
      const priorNode = priorPositions?.get(sourceId);
      const collapseTarget =
        nextPositions.get(sourceId) ??
        findNearestAncestorPosition(priorNode?.ancestorIds ?? [], nextPositions) ??
        { x: from.sx, y: from.sy };
      tweenLink(
        group,
        path,
        from,
        collapsedLinkGeometry(collapseTarget.x, collapseTarget.y, from.edgeShape),
        motion,
        0
      );
    }
  );
}

export function renderTreeNodesLayer(
  model: TreeChartModel,
  ctx: ChartRenderContext<TreeNode>,
  onToggleNode?: (node: ComputedTreeNodeModel) => void
): void {
  const priorPositions = previousNodePositions.get(ctx.svg);
  const nextPositions = new Map(
    model.nodes.map((node) => [node.id, { x: node.x, y: node.y }])
  );
  const recordedPositions = new Map<string, NodePosition>();

  joinChartItems(
    ctx.layerGroup,
    model.nodes,
    (node) => node.id,
    ctx.animationConfig,
    (group, node, { initial, entered, motion }) => {
      const circle = renderTreeNodeItem(
        node,
        ctx,
        model.expandAndCollapse,
        onToggleNode,
        initial
      );
      group.replaceChildren(circle);
      recordLayerItem(ctx, node, circle, group);

      const target = { x: node.x, y: node.y };
      const prior = nodeFrames.get(group);
      nodeFrames.set(group, target);
      recordedPositions.set(node.id, {
        x: node.x,
        y: node.y,
        ancestorIds: node.ancestorIds
      });

      if (!motion) {
        group.style.removeProperty('opacity');
        return;
      }

      const from =
        prior ??
        findNearestAncestorPosition(node.ancestorIds.slice(0, -1), priorPositions) ??
        target;

      if (
        !entered &&
        Math.abs(from.x - target.x) < 0.01 &&
        Math.abs(from.y - target.y) < 0.01 &&
        !group.style.opacity
      ) {
        return;
      }

      if (entered) group.style.opacity = '0';
      circle.setAttribute('data-animated', 'true');
      const frame = tweenNode(group, circle, from, target, motion, 1);
      movingNodes.set(node, { frame, motion });
    },
    (group, motion) => {
      const from = nodeFrames.get(group);
      const circle = group.querySelector('.mc-tree-node');
      if (!from || !circle) return;
      const nodeId = circle.getAttribute('data-node-id') ?? '';
      const priorNode = priorPositions?.get(nodeId);
      const collapseTarget =
        findNearestAncestorPosition(priorNode?.ancestorIds ?? [], nextPositions) ??
        from;
      tweenNode(group, circle, from, collapseTarget, motion, 0);
    }
  );

  previousNodePositions.set(ctx.svg, recordedPositions);
}

export function renderTreeLabelsLayer(
  model: TreeChartModel,
  ctx: ChartRenderContext<TreeNode>
): void {
  if (!model.enableLabels) return;
  ctx.layerGroup.setAttribute('pointer-events', 'none');

  for (const node of model.nodes) {
    const labelText =
      node.hasChildren && node.collapsed
        ? `${node.name} (+${ctx.i18n.formatNumber(node.childCount)})`
        : node.name;

    const label = ctx.renderLabel(ctx.layerGroup, {
      id: `tree-label-${node.index}`,
      text: labelText,
      x: node.labelX,
      y: node.labelY,
      type: 'node',
      anchor: physicalTextAnchor(node.labelAnchor, ctx.i18n.direction),
      baseline: node.labelBaseline,
      rotation: node.labelRotation,
      maxWidth: node.labelMaxWidth,
      fontSize: Math.max(10, ctx.theme.fontSize - 1),
      fontWeight: node.depth === 0 || node.collapsed ? 600 : 500,
      color: ctx.theme.textColor,
      background:
        ctx.theme.mode === 'dark'
          ? 'rgba(15, 23, 42, 0.72)'
          : 'rgba(255, 255, 255, 0.78)',
      borderRadius: 4,
      datum: {
        id: node.id,
        name: node.name,
        breadcrumb: node.breadcrumb,
        depth: node.depth,
        value: node.value,
        hasChildren: node.hasChildren,
        collapsed: node.collapsed,
        childCount: node.childCount,
        descendantCount: node.descendantCount
      }
    });
    recordLayerItem(ctx, node, label, ctx.layerGroup);

    const moving = movingNodes.get(node);
    if (!label || !moving) continue;
    const baseTransform = label.getAttribute('transform') ?? '';
    moving.motion(
      () => {
        const dx = moving.frame.x - node.x;
        const dy = moving.frame.y - node.y;
        label.setAttribute(
          'transform',
          `translate(${dx}, ${dy})${baseTransform ? ` ${baseTransform}` : ''}`
        );
      },
      () => {
        if (baseTransform) label.setAttribute('transform', baseTransform);
        else label.removeAttribute('transform');
      }
    );
  }
}

export function renderTreeLegendsLayer(
  model: TreeChartModel,
  ctx: ChartRenderContext<TreeNode>
): void {
  if (model.topBranches.length === 0) return;
  renderLegendLayer(ctx, model.topBranches, 'bottom');
}
