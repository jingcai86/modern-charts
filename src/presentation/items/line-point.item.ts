import { formatDisplayValue } from '../../core/format';
import { resolveElementAnchor } from '../../core/tooltip-anchor';
import type { ChartRenderContext } from '../../core/types';
import type { ComputedLinePointModel } from '../../models/line.model';
import { buildScatterSymbolPath } from './scatter.item';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Dumb Presentation Renderer for a single Line Point item.
 */
export function renderLinePointItem(
  pt: ComputedLinePointModel,
  ctx: ChartRenderContext<any>
): SVGElement {
  const symbol = pt.symbol ?? 'circle';
  const isCircle = symbol === 'circle';
  const node: SVGElement = isCircle
    ? document.createElementNS(SVG_NS, 'circle')
    : document.createElementNS(SVG_NS, 'path');
  const radius = pt.radius;
  const customCls = pt.threshold.style.className
    ? ` ${pt.threshold.style.className}`
    : '';
  const threshCls = pt.threshold.matched
    ? ` mc-line-point--threshold-matched${
        pt.threshold.isUnderThreshold ? ' mc-line-point--under-threshold' : ''
      }`
    : '';

  node.setAttribute('class', `mc-line-point${threshCls}${customCls}`);
  node.setAttribute('data-item-component', 'mc-point-item');
  node.setAttribute('data-series-id', pt.seriesId);
  node.setAttribute('data-point-index', String(pt.pointIndex));
  node.setAttribute('data-symbol', symbol);
  if (isCircle) {
    node.setAttribute('cx', String(pt.px));
    node.setAttribute('cy', String(pt.py));
    node.setAttribute('r', String(radius));
  } else {
    node.setAttribute(
      'd',
      buildScatterSymbolPath(symbol, pt.px, pt.py, radius)
    );
  }
  node.setAttribute(
    'fill',
    pt.threshold.matched ? pt.color : ctx.theme.background
  );
  node.setAttribute('stroke', pt.threshold.style.stroke || pt.color);
  node.setAttribute(
    'stroke-width',
    String(pt.threshold.style.strokeWidth ?? pt.borderWidth ?? 2.2)
  );

  if (pt.threshold.matched) {
    node.setAttribute('data-threshold-matched', 'true');
    node.setAttribute(
      'data-under-threshold',
      String(pt.threshold.isUnderThreshold)
    );
    node.setAttribute(
      'data-threshold-ids',
      pt.threshold.matchedMarkerIds.join(',')
    );
    if (pt.threshold.style.strokeDasharray) {
      node.setAttribute(
        'stroke-dasharray',
        pt.threshold.style.strokeDasharray
      );
    }
    if (pt.threshold.style.opacity !== undefined) {
      node.setAttribute('opacity', String(pt.threshold.style.opacity));
    }
  }

  const interactive = ctx.isInteractive !== false;
  if (interactive) {
    node.style.cursor = 'pointer';
  }

  const fallbackAnchor = {
    left: ctx.margin.left + pt.px - radius,
    top: ctx.margin.top + pt.py - radius,
    width: radius * 2,
    height: radius * 2,
    relative: true
  };

  ctx.decorateAriaItem(node, {
    type: 'point',
    index: pt.globalIndex,
    total: pt.totalPoints,
    id: pt.id,
    label: `${pt.seriesId} ${pt.xValue}`,
    seriesId: pt.seriesId,
    category: formatDisplayValue(ctx.scaleConfig.x.type === 'time' ? new Date(pt.xValue) : pt.xValue, ctx.i18n),
    value: pt.yValue,
    formattedValue: ctx.i18n.formatNumber(pt.yValue, { useGrouping: false }),
    color: pt.color,
    anchor: fallbackAnchor,
    datum: {
      id: pt.seriesId,
      seriesId: pt.seriesId,
      x: pt.xValue,
      y: pt.yValue,
      value: pt.yValue,
      isUnderThreshold: pt.threshold.isUnderThreshold,
      thresholdMatched: pt.threshold.matched,
      ...pt.raw
    }
  });

  if (ctx.state?.lineTransitions?.has(pt.seriesId)) {
    node.setAttribute('data-animated', 'true');
    node.setAttribute('data-transition-mode', 'morph');
  } else {
    ctx.animateItem(node, {
      type: 'point-pop',
      index: pt.globalIndex,
      originX: pt.px,
      originY: pt.py
    });
  }

  ctx.registerEventTarget(node, {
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
  });

  if (interactive) {
    node.addEventListener('mouseenter', (e) => {
      if (isCircle) {
        node.setAttribute('r', String(radius + 2));
      } else {
        node.setAttribute(
          'd',
          buildScatterSymbolPath(symbol, pt.px, pt.py, radius + 2)
        );
      }
      node.setAttribute('fill', pt.color);
      ctx.showTooltip(
        {
          title: pt.seriesId,
          label: formatDisplayValue(ctx.scaleConfig.x.type === 'time' ? new Date(pt.xValue) : pt.xValue, ctx.i18n),
          seriesId: pt.seriesId,
          category: formatDisplayValue(ctx.scaleConfig.x.type === 'time' ? new Date(pt.xValue) : pt.xValue, ctx.i18n),
          value: pt.yValue,
          formattedValue: ctx.i18n.formatNumber(pt.yValue, { useGrouping: false }),
          color: pt.color,
          badge: pt.threshold.isUnderThreshold
            ? `⚠ ${ctx.i18n.messages.underThreshold} (${pt.threshold.matchedMarkerIds.join(', ')})`
            : undefined,
          threshold: pt.threshold,
          anchor: resolveElementAnchor(node, fallbackAnchor),
          datum: {
            seriesId: pt.seriesId,
            x: pt.xValue,
            y: pt.yValue,
            ...pt.raw
          }
        },
        (e as MouseEvent).clientX,
        (e as MouseEvent).clientY
      );
    });
    node.addEventListener('mouseleave', () => {
      if (isCircle) {
        node.setAttribute('r', String(radius));
      } else {
        node.setAttribute(
          'd',
          buildScatterSymbolPath(symbol, pt.px, pt.py, radius)
        );
      }
      node.setAttribute(
        'fill',
        pt.threshold.matched ? pt.color : ctx.theme.background
      );
      ctx.hideTooltip();
    });
  }

  return node;
}
