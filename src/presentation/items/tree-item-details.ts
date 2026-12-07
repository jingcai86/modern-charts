import { formatGroupedNumber } from '../../core/format';
import { resolveChartPointAnchor, resolveElementAnchor } from '../../core/tooltip-anchor';
import type { AriaItemDescriptor, ChartEventTargetRegistration, ChartRenderContext, TreeNode } from '../../core/types';
import type { ComputedTreeLinkModel, ComputedTreeNodeModel } from '../../models/tree.model';

export function resolveTreeLinkPaint(
  link: ComputedTreeLinkModel,
  ctx: ChartRenderContext<TreeNode>
): string {
  return ctx.resolveFill?.({
    id: link.id,
    seriesId: link.target.branchName,
    category: link.target.name,
    index: link.index,
    value: link.target.value ?? 0,
    color: link.color,
    chartType: 'tree',
    target: 'link',
    datum: {
      id: link.id,
      source: link.source.name,
      target: link.target.name,
      depth: link.target.depth
    }
  }) ?? link.color;
}

export function resolveTreeNodePaint(
  node: ComputedTreeNodeModel,
  ctx: ChartRenderContext<TreeNode>
): string {
  return ctx.resolveFill?.({
    id: node.id,
    seriesId: node.branchName,
    category: node.name,
    index: node.index,
    value: node.value ?? 0,
    color: node.color,
    chartType: 'tree',
    target: 'node',
    datum: {
      id: node.id,
      name: node.name,
      breadcrumb: node.breadcrumb,
      pathNames: node.pathNames,
      depth: node.depth,
      value: node.value,
      hasChildren: node.hasChildren,
      collapsed: node.collapsed
    }
  }) ?? node.color;
}

export function buildTreeNodeEventRegistration(node: ComputedTreeNodeModel): ChartEventTargetRegistration {
  return {
    target: 'treeNode',
    category: 'item',
    id: node.id,
    data: {
      id: node.id,
      name: node.name,
      breadcrumb: node.breadcrumb,
      pathNames: node.pathNames,
      depth: node.depth,
      value: node.value,
      hasChildren: node.hasChildren,
      collapsed: node.collapsed,
      childCount: node.childCount,
      descendantCount: node.descendantCount,
      index: node.index,
      count: node.totalNodes,
      color: node.color,
      position: { x: node.x, y: node.y }
    }
  };
}

export function buildTreeLinkEventRegistration(link: ComputedTreeLinkModel): ChartEventTargetRegistration {
  return {
    target: 'treeLink',
    category: 'item',
    id: link.id,
    data: {
      id: link.id,
      source: link.source.id,
      sourceName: link.source.name,
      target: link.target.id,
      targetName: link.target.name,
      depth: link.target.depth,
      index: link.index,
      count: link.totalLinks,
      color: link.color
    }
  };
}

export function describeTreeNode(
  node: ComputedTreeNodeModel,
  ctx: ChartRenderContext<TreeNode>
): AriaItemDescriptor {
  const fallbackAnchor = {
    left: ctx.margin.left + node.x - node.radius,
    top: ctx.margin.top + node.y - node.radius,
    width: node.radius * 2,
    height: node.radius * 2,
    relative: true
  };

  return {
    type: 'tree-node',
    index: node.index,
    total: node.totalNodes,
    id: node.id,
    label: node.breadcrumb,
    category: node.branchName,
    ...(node.hasValue && node.value !== undefined
      ? {
          value: node.value,
          formattedValue: ctx.i18n.formatNumber(node.value, { useGrouping: false })
        }
      : {}),
    color: node.color,
    anchor: fallbackAnchor,
    datum: {
      id: node.id,
      name: node.name,
      breadcrumb: node.breadcrumb,
      pathNames: node.pathNames,
      depth: node.depth,
      value: node.value,
      hasChildren: node.hasChildren,
      collapsed: node.collapsed,
      childCount: node.childCount,
      descendantCount: node.descendantCount
    }
  };
}

export function showTreeNodeTooltip(
  node: ComputedTreeNodeModel,
  ctx: ChartRenderContext<any>,
  event: MouseEvent,
  element?: SVGCircleElement
): void {
  const formattedValue =
    node.hasValue && node.value !== undefined
      ? formatGroupedNumber(node.value, ctx.i18n)
      : undefined;

  const badge = node.hasChildren
    ? node.collapsed
      ? `+${node.descendantCount}`
      : `${node.childCount}`
    : undefined;

  const items = [
    ...(formattedValue !== undefined
      ? [
          {
            label: ctx.i18n.messages.value,
            value: node.value!,
            formattedValue,
            color: node.color
          }
        ]
      : []),
    ...(node.hasChildren
      ? [
          {
            label: node.collapsed ? 'Hidden nodes' : 'Direct children',
            value: node.collapsed ? node.descendantCount : node.childCount,
            formattedValue: ctx.i18n.formatNumber(
              node.collapsed ? node.descendantCount : node.childCount
            ),
            color: node.color
          }
        ]
      : [])
  ];

  const fallbackAnchor = resolveChartPointAnchor(
    ctx,
    node.x,
    node.y,
    node.radius * 2,
    node.radius * 2
  );

  ctx.showTooltip(
    {
      title: node.breadcrumb,
      label: node.name,
      category: node.branchName,
      color: node.color,
      ...(node.hasValue && node.value !== undefined
        ? { value: node.value, formattedValue }
        : {}),
      ...(badge ? { badge } : {}),
      ...(items.length > 0 ? { items } : {}),
      anchor: element ? resolveElementAnchor(element, fallbackAnchor) : fallbackAnchor,
      datum: {
        id: node.id,
        name: node.name,
        breadcrumb: node.breadcrumb,
        pathNames: node.pathNames,
        depth: node.depth,
        value: node.value,
        hasChildren: node.hasChildren,
        collapsed: node.collapsed,
        childCount: node.childCount,
        descendantCount: node.descendantCount
      }
    },
    event.clientX,
    event.clientY
  );
}

export function showTreeLinkTooltip(
  link: ComputedTreeLinkModel,
  ctx: ChartRenderContext<TreeNode>,
  e: MouseEvent
): void {
  const midX = (link.source.x + link.target.x) / 2;
  const midY = (link.source.y + link.target.y) / 2;
  ctx.showTooltip(
    {
      title: `${link.source.name} → ${link.target.name}`,
      label: link.target.breadcrumb,
      color: link.color,
      ...(link.target.hasValue && link.target.value !== undefined
        ? {
            value: link.target.value,
            formattedValue: formatGroupedNumber(link.target.value, ctx.i18n)
          }
        : {}),
      anchor: resolveChartPointAnchor(ctx, midX, midY, 8, 8),
      datum: {
        id: link.id,
        source: link.source.id,
        sourceName: link.source.name,
        target: link.target.id,
        targetName: link.target.name,
        depth: link.target.depth
      }
    },
    e.clientX,
    e.clientY
  );
}
