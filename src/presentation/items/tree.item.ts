import { HTMLElementBase } from '../../core/dom';
import { formatGroupedNumber } from '../../core/format';
import {
  resolveChartPointAnchor,
  resolveElementAnchor
} from '../../core/tooltip-anchor';
import type { ChartRenderContext } from '../../core/types';
import {
  computeTreeFocusSet,
  type ComputedTreeLinkModel,
  type ComputedTreeNodeModel,
  type TreeChartModel
} from '../../models/tree.model';

const SVG_NS = 'http://www.w3.org/2000/svg';

function applyTreeFocusHighlight(
  ctx: ChartRenderContext<any>,
  activeNodeId: string
): void {
  const model = ctx.state?.model as TreeChartModel | undefined;
  if (!model || model.focusMode === 'none') return;
  const focusSet = computeTreeFocusSet(model, activeNodeId, model.focusMode);
  if (!focusSet) return;

  const { activeNodeIds, activeLinkIds } = focusSet;
  const root = ctx.rootGroup;

  root.querySelectorAll<SVGCircleElement>('.mc-tree-node').forEach((nodeEl) => {
    const nodeId = nodeEl.getAttribute('data-node-id') ?? '';
    const isActive = activeNodeIds.has(nodeId);
    nodeEl.setAttribute('data-focus-state', isActive ? 'active' : 'dimmed');
    nodeEl.style.opacity = isActive ? '1' : '0.24';
  });

  root.querySelectorAll<SVGPathElement>('.mc-tree-link').forEach((linkEl) => {
    const linkId = linkEl.getAttribute('data-link-id') ?? '';
    const baseOpacity = Number(
      linkEl.getAttribute('data-base-opacity') ?? model.linkOpacity
    );
    const isActive = activeLinkIds.has(linkId);
    linkEl.setAttribute('data-focus-state', isActive ? 'active' : 'dimmed');
    linkEl.setAttribute(
      'stroke-opacity',
      String(isActive ? Math.min(1, baseOpacity + 0.3) : Math.max(0.08, baseOpacity * 0.2))
    );
  });
}

function clearTreeFocusHighlight(ctx: ChartRenderContext<any>): void {
  const model = ctx.state?.model as TreeChartModel | undefined;
  if (!model || model.focusMode === 'none') return;
  const root = ctx.rootGroup;

  root.querySelectorAll<SVGCircleElement>('.mc-tree-node').forEach((nodeEl) => {
    nodeEl.removeAttribute('data-focus-state');
    nodeEl.style.opacity = '';
  });

  root.querySelectorAll<SVGPathElement>('.mc-tree-link').forEach((linkEl) => {
    const baseOpacity =
      linkEl.getAttribute('data-base-opacity') ?? String(model.linkOpacity);
    linkEl.removeAttribute('data-focus-state');
    linkEl.setAttribute('stroke-opacity', baseOpacity);
  });
}

function showTreeNodeTooltip(
  node: ComputedTreeNodeModel,
  ctx: ChartRenderContext<any>,
  event: MouseEvent,
  element: SVGCircleElement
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
      anchor: resolveElementAnchor(element, fallbackAnchor),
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

/**
 * Dumb Presentation Renderer for a single Tree Link Item.
 */
export function renderTreeLinkItem(
  link: ComputedTreeLinkModel,
  ctx: ChartRenderContext<any>,
  initial = true
): SVGPathElement {
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('class', 'mc-tree-link');
  path.setAttribute('data-item-component', 'mc-tree-link-item');
  path.setAttribute('data-link-id', link.id);
  path.setAttribute('data-source', link.source.id);
  path.setAttribute('data-target', link.target.id);
  path.setAttribute('data-base-opacity', String(link.opacity));
  path.setAttribute('d', link.pathD);
  path.setAttribute('fill', 'none');

  const resolvedStroke =
    ctx.resolveFill?.({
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

  path.setAttribute('stroke', resolvedStroke);
  path.setAttribute('stroke-width', String(link.strokeWidth));
  path.setAttribute('stroke-opacity', String(link.opacity));
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');

  const interactive = ctx.isInteractive !== false;
  if (interactive) {
    path.style.transition = 'stroke-opacity 150ms ease, stroke-width 150ms ease';
    path.addEventListener('mouseenter', (e) => {
      path.setAttribute(
        'stroke-opacity',
        String(Math.min(1, link.opacity + 0.3))
      );
      path.setAttribute('stroke-width', String(link.strokeWidth + 0.8));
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
    });
    path.addEventListener('mouseleave', () => {
      path.setAttribute('stroke-opacity', String(link.opacity));
      path.setAttribute('stroke-width', String(link.strokeWidth));
      ctx.hideTooltip();
    });
  }

  if (initial) {
    ctx.animateItem(path, { type: 'area-fade', index: link.index });
  } else {
    path.setAttribute('data-animated', 'false');
  }

  ctx.registerEventTarget(path, {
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
  });

  return path;
}

/**
 * Dumb Presentation Renderer for a single Tree Node Item.
 */
export function renderTreeNodeItem(
  node: ComputedTreeNodeModel,
  ctx: ChartRenderContext<any>,
  expandAndCollapse: boolean,
  onToggleNode?: (node: ComputedTreeNodeModel) => void,
  initial = true
): SVGCircleElement {
  const circle = document.createElementNS(SVG_NS, 'circle');
  circle.setAttribute('class', 'mc-tree-node');
  circle.setAttribute('data-item-component', 'mc-tree-node-item');
  circle.setAttribute('data-node-id', node.id);
  circle.setAttribute('data-path', node.pathKey);
  circle.setAttribute('data-name', node.name);
  circle.setAttribute('data-depth', String(node.depth));
  circle.setAttribute('data-has-children', String(node.hasChildren));
  circle.setAttribute('data-collapsed', String(node.collapsed));
  circle.setAttribute('cx', String(node.x));
  circle.setAttribute('cy', String(node.y));
  circle.setAttribute('r', String(node.radius));

  const resolvedPaint =
    ctx.resolveFill?.({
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

  // Apache ECharts signature node visual:
  // Collapsed parent nodes are filled solid with their branch color so hidden subtrees are obvious;
  // expanded parents and leaves use a background fill with a crisp colored stroke.
  const isCollapsedBranch = node.hasChildren && node.collapsed;
  circle.setAttribute('fill', isCollapsedBranch ? resolvedPaint : ctx.theme.background);
  circle.setAttribute('stroke', resolvedPaint);
  circle.setAttribute('stroke-width', isCollapsedBranch ? '2.5' : '2.2');

  const interactive = ctx.isInteractive !== false;
  const canToggle = interactive && expandAndCollapse && node.hasChildren;
  if (interactive) {
    circle.style.cursor = canToggle ? 'pointer' : 'default';
    circle.style.transition = 'opacity 150ms ease, r 150ms ease, stroke-width 150ms ease';
  }

  const fallbackAnchor = {
    left: ctx.margin.left + node.x - node.radius,
    top: ctx.margin.top + node.y - node.radius,
    width: node.radius * 2,
    height: node.radius * 2,
    relative: true
  };

  ctx.decorateAriaItem(circle, {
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
  });

  if (canToggle && circle.hasAttribute('role')) {
    circle.setAttribute('aria-expanded', String(!node.collapsed));
  }

  if (initial) {
    ctx.animateItem(circle, {
      type: 'point-pop',
      index: node.index,
      originX: node.x,
      originY: node.y
    });
  } else {
    circle.setAttribute('data-animated', 'false');
  }

  if (interactive) {
    const hoverRadius = String(node.radius + 2);
    const baseRadius = String(node.radius);

    circle.addEventListener('mouseenter', (e) => {
      circle.setAttribute('r', hoverRadius);
      applyTreeFocusHighlight(ctx, node.id);
      showTreeNodeTooltip(node, ctx, e, circle);
    });
    circle.addEventListener('mouseleave', () => {
      circle.setAttribute('r', baseRadius);
      clearTreeFocusHighlight(ctx);
      ctx.hideTooltip();
    });
    circle.addEventListener('focus', () => {
      circle.setAttribute('r', hoverRadius);
      applyTreeFocusHighlight(ctx, node.id);
    });
    circle.addEventListener('blur', () => {
      circle.setAttribute('r', baseRadius);
      clearTreeFocusHighlight(ctx);
    });

    if (canToggle && onToggleNode) {
      circle.addEventListener('click', () => {
        if (ctx.isSelectionEnabled) return;
        const root = circle.getRootNode() as Document | ShadowRoot;
        const focusedGroup = root.activeElement === circle ? circle.parentElement : null;
        ctx.hideTooltip();
        onToggleNode(node);
        focusedGroup?.querySelector<SVGCircleElement>('.mc-tree-node[tabindex="0"]')?.focus();
      });
    }
  }

  ctx.registerEventTarget(circle, {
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
  });

  return circle;
}

export class MCTreeNodeItem extends HTMLElementBase {}
export class MCTreeLinkItem extends HTMLElementBase {}
