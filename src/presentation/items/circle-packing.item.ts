import { HTMLElementBase } from '../../core/dom';
import { resolveChartPointAnchor, resolveElementAnchor } from '../../core/tooltip-anchor';
import type { ChartRenderContext, HierarchyNode } from '../../core/types';
import type { ComputedCirclePackingNodeModel } from '../../models/circle-packing.model';

const SVG_NS = 'http://www.w3.org/2000/svg';

function showCirclePackingTooltip(
  node: ComputedCirclePackingNodeModel,
  ctx: ChartRenderContext<HierarchyNode>,
  event: MouseEvent,
  element: SVGCircleElement
): void {
  const valueStr = ctx.i18n.formatNumber(node.value, { useGrouping: false });
  const shareStr = ctx.i18n.formatPercent(node.percentage / 100, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  });
  const anchor =
    resolveElementAnchor(element) ??
    resolveChartPointAnchor(
      ctx,
      node.cx,
      node.cy,
      Math.max(12, node.r * 2),
      Math.max(12, node.r * 2)
    );

  ctx.showTooltip(
    {
      title: node.breadcrumb,
      label: node.name,
      category: node.category,
      value: node.value,
      formattedValue: `${valueStr} (${shareStr})`,
      color: node.color,
      percentage: node.percentage,
      anchor,
      datum: {
        name: node.name,
        category: node.category,
        breadcrumb: node.breadcrumb,
        pathNames: node.pathNames,
        depth: node.depth,
        value: node.value,
        percentage: node.percentage,
        rootPercentage: node.rootPercentage,
        hasChildren: node.hasChildren
      }
    },
    event.clientX,
    event.clientY
  );
}

/**
 * Dumb Presentation Renderer for a single Circle Packing Node Item (enclosing group or leaf circle).
 */
export function renderCirclePackingNodeItem(
  node: ComputedCirclePackingNodeModel,
  ctx: ChartRenderContext<HierarchyNode>,
  interactiveDrilldown: boolean,
  onFocusGroup?: (pathNames: string[], pathKey: string) => void,
  onZoomOut?: () => void
): SVGCircleElement {
  const circle = document.createElementNS(SVG_NS, 'circle');
  const roleClass = node.hasChildren
    ? 'mc-circle-packing-group'
    : 'mc-circle-packing-leaf';
  circle.setAttribute('class', `mc-circle-packing-node ${roleClass}`);
  circle.setAttribute('data-item-component', 'mc-circle-packing-item');
  circle.setAttribute('data-name', node.name);
  circle.setAttribute('data-path', node.pathKey);
  circle.setAttribute('data-depth', String(node.depth));
  circle.setAttribute('data-kind', node.hasChildren ? 'group' : 'leaf');
  if (node.isFocused) {
    circle.setAttribute('data-focused', 'true');
  }
  circle.setAttribute('cx', String(node.cx));
  circle.setAttribute('cy', String(node.cy));
  circle.setAttribute('r', String(node.r));

  const itemId = node.pathKey || node.name;
  const resolvedFill =
    ctx.resolveFill?.({
      id: itemId,
      seriesId: node.category,
      category: node.category,
      index: node.index,
      value: node.value,
      color: node.color,
      chartType: 'circle-packing',
      target: 'node',
      datum: {
        id: itemId,
        name: node.name,
        category: node.category,
        breadcrumb: node.breadcrumb,
        pathNames: node.pathNames,
        depth: node.depth,
        value: node.value,
        percentage: node.percentage,
        hasChildren: node.hasChildren
      }
    }) ?? node.color;

  circle.setAttribute('fill', resolvedFill);
  circle.setAttribute('fill-opacity', String(node.fillOpacity));
  circle.setAttribute('stroke', node.strokeColor);
  circle.setAttribute('stroke-width', String(node.strokeWidth));
  circle.setAttribute('stroke-opacity', String(node.strokeOpacity));

  const chartInteractive = ctx.isInteractive !== false;
  const canDrill =
    chartInteractive &&
    interactiveDrilldown &&
    ((node.isFocused && Boolean(onZoomOut)) ||
      (node.hasChildren && !node.isFocused && Boolean(onFocusGroup)));

  if (chartInteractive) {
    circle.style.cursor =
      canDrill || ctx.isSelectionEnabled ? 'pointer' : 'default';
    circle.style.transition =
      'fill-opacity 150ms ease, stroke-width 150ms ease, filter 150ms ease';
  }

  const fallbackAnchor = {
    left: ctx.margin.left + node.cx - node.r,
    top: ctx.margin.top + node.cy - node.r,
    width: Math.max(12, node.r * 2),
    height: Math.max(12, node.r * 2),
    relative: true
  };

  ctx.decorateAriaItem(circle, {
    type: 'circle-packing-node',
    index: node.index,
    total: node.totalCount,
    id: itemId,
    label: node.breadcrumb,
    category: node.category,
    value: node.value,
    formattedValue: ctx.i18n.formatNumber(node.value, { useGrouping: false }),
    percentage: node.percentage,
    color: node.color,
    anchor: fallbackAnchor,
    datum: {
      name: node.name,
      category: node.category,
      breadcrumb: node.breadcrumb,
      pathNames: node.pathNames,
      depth: node.depth,
      value: node.value,
      percentage: node.percentage,
      rootPercentage: node.rootPercentage,
      hasChildren: node.hasChildren
    }
  });

  ctx.animateItem(circle, {
    type: 'point-pop',
    index: node.index,
    originX: node.cx,
    originY: node.cy
  });

  if (chartInteractive) {
    circle.addEventListener('mouseenter', (e) => {
      circle.style.filter = 'brightness(1.08)';
      circle.setAttribute('stroke-width', String(node.strokeWidth + 0.8));
      showCirclePackingTooltip(node, ctx, e as MouseEvent, circle);
    });
    circle.addEventListener('mouseleave', () => {
      circle.style.filter = 'none';
      circle.setAttribute('stroke-width', String(node.strokeWidth));
      ctx.hideTooltip();
    });

    if (canDrill) {
      circle.addEventListener('click', () => {
        if (ctx.isSelectionEnabled) return;
        ctx.hideTooltip();
        if (node.isFocused) {
          onZoomOut?.();
        } else if (node.hasChildren) {
          onFocusGroup?.(node.pathNames, node.pathKey);
        }
      });
    }
  }

  ctx.registerEventTarget(circle, {
    target: 'circlePackingNode',
    category: 'item',
    id: itemId,
    data: {
      id: itemId,
      name: node.name,
      category: node.category,
      breadcrumb: node.breadcrumb,
      pathNames: node.pathNames,
      depth: node.depth,
      value: node.value,
      percentage: node.percentage,
      rootPercentage: node.rootPercentage,
      hasChildren: node.hasChildren,
      isFocused: node.isFocused,
      index: node.index,
      count: node.totalCount,
      color: node.color,
      cx: node.cx,
      cy: node.cy,
      r: node.r
    }
  });

  return circle;
}

export class MCCirclePackingItem extends HTMLElementBase {}
