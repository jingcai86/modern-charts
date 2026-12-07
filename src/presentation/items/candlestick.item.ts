import { HTMLElementBase } from '../../core/dom';
import { formatGroupedNumber } from '../../core/format';
import {
  registerItemTooltipContent,
  type ItemTooltipContent
} from '../../core/item-tooltip-content';
import {
  resolveChartPointAnchor,
  resolveElementAnchor
} from '../../core/tooltip-anchor';
import type { ChartRenderContext } from '../../core/types';
import type { ComputedCandlestickItemModel } from '../../models/candlestick.model';

const SVG_NS = 'http://www.w3.org/2000/svg';

function formatSignedDelta(
  change: number,
  changePercent: number,
  ctx: ChartRenderContext<any>
): string {
  const sign = change > 0 ? '+' : '';
  const deltaStr = `${sign}${ctx.i18n.formatNumber(change, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
  const pctStr = `${changePercent > 0 ? '+' : ''}${ctx.i18n.formatPercent(
    changePercent / 100,
    {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1
    }
  )}`;
  return `${deltaStr} (${pctStr})`;
}

function buildCandlestickTooltip(
  candle: ComputedCandlestickItemModel,
  ctx: ChartRenderContext<any>,
  bodyEl: SVGRectElement
): ItemTooltipContent {
  const formatPrice = (val: number) =>
    formatGroupedNumber(val, ctx.i18n);
  const openText = formatPrice(candle.open);
  const highText = formatPrice(candle.high);
  const lowText = formatPrice(candle.low);
  const closeText = formatPrice(candle.close);

  const fallbackAnchor = resolveChartPointAnchor(
    ctx,
    candle.centerX,
    candle.wickTopY,
    candle.bodyWidth,
    Math.max(4, candle.wickBottomY - candle.wickTopY)
  );

  return {
    title: candle.label,
    label: candle.label,
    category: candle.label,
    seriesId: candle.direction,
    value: candle.close,
    formattedValue: closeText,
    color: candle.borderColor,
    badge: formatSignedDelta(candle.change, candle.changePercent, ctx),
    items: [
      {
        id: 'open',
        label: ctx.i18n.message('candlestickOpen'),
        value: candle.open,
        formattedValue: openText,
        color: candle.borderColor
      },
      {
        id: 'high',
        label: ctx.i18n.message('candlestickHigh'),
        value: candle.high,
        formattedValue: highText,
        color: candle.borderColor
      },
      {
        id: 'low',
        label: ctx.i18n.message('candlestickLow'),
        value: candle.low,
        formattedValue: lowText,
        color: candle.borderColor
      },
      {
        id: 'close',
        label: ctx.i18n.message('candlestickClose'),
        value: candle.close,
        formattedValue: closeText,
        color: candle.borderColor
      }
    ],
    threshold: candle.threshold.matched ? candle.threshold : undefined,
    anchor: resolveElementAnchor(bodyEl, fallbackAnchor),
    datum: {
      ...candle.datum,
      id: candle.id,
      date: candle.rawDate,
      label: candle.label,
      open: candle.open,
      high: candle.high,
      low: candle.low,
      close: candle.close,
      change: candle.change,
      changePercent: candle.changePercent,
      direction: candle.direction
    }
  };
}

/**
 * Dumb Presentation Renderer for a single OHLC Candlestick item (wick + body + hit target).
 */
export function renderCandlestickItem(
  candle: ComputedCandlestickItemModel,
  ctx: ChartRenderContext<any>,
  initial = true
): SVGGElement {
  const group = document.createElementNS(SVG_NS, 'g');
  group.setAttribute('class', 'mc-candlestick-item');
  group.setAttribute('data-item-component', 'mc-candlestick-item');
  group.setAttribute('data-candle-id', candle.id);
  group.setAttribute('data-index-value', candle.label);
  group.setAttribute('data-direction', candle.direction);

  // Expanded invisible hit area spanning the full high-to-low wick for comfortable hover/click
  const hitWidth = Math.max(candle.bodyWidth + 6, 16);
  const hitHeight = Math.max(12, candle.wickBottomY - candle.wickTopY + 6);
  const hitRect = document.createElementNS(SVG_NS, 'rect');
  hitRect.setAttribute('class', 'mc-candlestick-hit');
  hitRect.setAttribute('x', String(candle.centerX - hitWidth / 2));
  hitRect.setAttribute('y', String(candle.wickTopY - 3));
  hitRect.setAttribute('width', String(hitWidth));
  hitRect.setAttribute('height', String(hitHeight));
  hitRect.setAttribute('fill', 'transparent');
  hitRect.setAttribute('pointer-events', 'all');

  // High-to-Low Wick
  const wick = document.createElementNS(SVG_NS, 'line');
  wick.setAttribute('class', 'mc-candlestick-wick');
  wick.setAttribute('x1', String(candle.centerX));
  wick.setAttribute('x2', String(candle.centerX));
  wick.setAttribute('y1', String(candle.wickTopY));
  wick.setAttribute('y2', String(candle.wickBottomY));
  wick.setAttribute('stroke', candle.borderColor);
  wick.setAttribute('stroke-width', String(candle.wickWidth));
  wick.setAttribute('stroke-linecap', 'round');

  // Open-to-Close Body
  const resolvedFill = candle.hollow
    ? candle.fillColor
    : ctx.resolveFill?.({
        id: candle.id,
        seriesId: candle.direction,
        category: candle.label,
        index: candle.index,
        value: candle.close,
        color: candle.fillColor,
        chartType: 'candlestick',
        target: 'item',
        datum: candle.datum
      }) ?? candle.fillColor;

  const body = document.createElementNS(SVG_NS, 'rect');
  body.setAttribute('class', 'mc-candlestick-body');
  body.setAttribute('x', String(candle.bodyX));
  body.setAttribute('y', String(candle.bodyY));
  body.setAttribute('width', String(candle.bodyWidth));
  body.setAttribute('height', String(candle.bodyHeight));
  body.setAttribute('rx', String(candle.borderRadius));
  body.setAttribute('fill', resolvedFill);
  body.setAttribute('stroke', candle.borderColor);
  body.setAttribute('stroke-width', candle.hollow ? '1.75' : '1.25');

  if (candle.threshold.matched) {
    group.setAttribute('data-threshold-matched', 'true');
    if (candle.threshold.style.strokeDasharray) {
      body.setAttribute('stroke-dasharray', candle.threshold.style.strokeDasharray);
    }
    if (candle.threshold.style.opacity !== undefined) {
      group.setAttribute('opacity', String(candle.threshold.style.opacity));
    }
  }

  group.append(hitRect, wick, body);

  const interactive = ctx.isInteractive !== false;
  if (interactive) {
    group.style.cursor = 'pointer';
    body.style.transition = 'filter 140ms ease, stroke-width 140ms ease';
    wick.style.transition = 'stroke-width 140ms ease';
  }

  const fallbackAnchor = {
    left: ctx.margin.left + candle.bodyX,
    top: ctx.margin.top + candle.wickTopY,
    width: candle.bodyWidth,
    height: Math.max(4, candle.wickBottomY - candle.wickTopY),
    relative: true
  };

  ctx.decorateAriaItem(group, {
    type: 'candlestick',
    index: candle.index,
    total: candle.total,
    id: candle.id,
    label: candle.label,
    category: candle.label,
    seriesId: candle.direction,
    value: candle.close,
    formattedValue: formatGroupedNumber(candle.close, ctx.i18n),
    color: candle.borderColor,
    anchor: fallbackAnchor,
    datum: {
      id: candle.id,
      date: candle.rawDate,
      label: candle.label,
      open: candle.open,
      high: candle.high,
      low: candle.low,
      close: candle.close,
      change: candle.change,
      changePercent: candle.changePercent,
      direction: candle.direction
    }
  });

  if (initial) {
    ctx.animateItem(group, {
      type: 'bar-vertical',
      index: candle.index,
      originX: candle.centerX,
      originY: candle.wickBottomY
    });
  } else {
    group.setAttribute('data-animated', 'false');
  }

  if (interactive) {
    const baseBodyStroke = candle.hollow ? '1.75' : '1.25';
    const setHovered = (hovered: boolean) => {
      body.style.filter = hovered ? 'brightness(1.12)' : '';
      body.setAttribute('stroke-width', hovered ? '2.25' : baseBodyStroke);
      wick.setAttribute(
        'stroke-width',
        String(hovered ? candle.wickWidth + 0.75 : candle.wickWidth)
      );
    };

    const getTooltipContent = () => buildCandlestickTooltip(candle, ctx, body);
    registerItemTooltipContent(group, getTooltipContent);
    group.addEventListener('mouseenter', (e) => {
      setHovered(true);
      ctx.showTooltip(getTooltipContent(), e.clientX, e.clientY);
    });
    group.addEventListener('mouseleave', () => {
      setHovered(false);
      ctx.hideTooltip();
    });
    group.addEventListener('focus', () => setHovered(true));
    group.addEventListener('blur', () => setHovered(false));
  }

  ctx.registerEventTarget(group, {
    target: 'candlestickItem',
    category: 'item',
    id: candle.id,
    data: {
      id: candle.id,
      date: candle.rawDate,
      label: candle.label,
      open: candle.open,
      high: candle.high,
      low: candle.low,
      close: candle.close,
      value: candle.close,
      change: candle.change,
      changePercent: candle.changePercent,
      direction: candle.direction,
      index: candle.index,
      count: candle.total,
      color: candle.borderColor,
      datum: candle.datum
    }
  });

  return group;
}

export class MCCandlestickItem extends HTMLElementBase {}
