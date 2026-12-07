import { formatGroupedNumber } from '../../core/format';
import type { AriaItemDescriptor } from '../../core/aria-engine.types';
import type { ChartEventTargetRegistration } from '../../core/event-engine.types';
import type { ItemTooltipContent } from '../../core/item-tooltip-content';
import {
  resolveChartPointAnchor,
  resolveElementAnchor
} from '../../core/tooltip-anchor';
import type { ChartRenderContext } from '../../core/types';
import type { ComputedCandlestickItemModel } from '../../models/candlestick.model';

const SVG_NS = 'http://www.w3.org/2000/svg';

function candleValues(candle: ComputedCandlestickItemModel) {
  return {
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
  };
}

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

export function buildCandlestickTooltip(
  candle: ComputedCandlestickItemModel,
  ctx: ChartRenderContext<any>,
  bodyEl?: Element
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
    candle.bodyY + candle.bodyHeight / 2,
    candle.bodyWidth,
    candle.bodyHeight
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
    anchor: bodyEl ? resolveElementAnchor(bodyEl, fallbackAnchor) : fallbackAnchor,
    datum: {
      ...candle.datum,
      ...candleValues(candle)
    }
  };
}

export function resolveCandlestickFill(
  candle: ComputedCandlestickItemModel,
  ctx: ChartRenderContext<any>
): string {
  return candle.hollow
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
}

export function getCandlestickBodyStroke(candle: ComputedCandlestickItemModel): number {
  return Math.min(candle.hollow ? 1.75 : 1.25, candle.bodyWidth / 2);
}

export function renderCandlestickPaint(
  candle: ComputedCandlestickItemModel,
  fill: string
): { group: SVGGElement; wick: SVGLineElement; body: SVGRectElement } {
  const group = document.createElementNS(SVG_NS, 'g');
  group.setAttribute('class', 'mc-candlestick-item');
  group.setAttribute('data-item-component', 'mc-candlestick-item');
  group.setAttribute('data-candle-id', candle.id);
  group.setAttribute('data-index-value', candle.label);
  group.setAttribute('data-direction', candle.direction);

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
  const body = document.createElementNS(SVG_NS, 'rect');
  body.setAttribute('class', 'mc-candlestick-body');
  body.setAttribute('x', String(candle.bodyX));
  body.setAttribute('y', String(candle.bodyY));
  body.setAttribute('width', String(candle.bodyWidth));
  body.setAttribute('height', String(candle.bodyHeight));
  body.setAttribute('rx', String(candle.borderRadius));
  body.setAttribute('fill', fill);
  body.setAttribute('stroke', candle.borderColor);
  body.setAttribute('stroke-width', String(getCandlestickBodyStroke(candle)));

  if (candle.threshold.matched) {
    group.setAttribute('data-threshold-matched', 'true');
    if (candle.threshold.style.strokeDasharray) {
      body.setAttribute('stroke-dasharray', candle.threshold.style.strokeDasharray);
    }
    if (candle.threshold.style.opacity !== undefined) {
      group.setAttribute('opacity', String(candle.threshold.style.opacity));
    }
  }

  group.append(wick, body);
  return { group, wick, body };
}

export function buildCandlestickAriaItem(
  candle: ComputedCandlestickItemModel,
  ctx: ChartRenderContext<any>
): AriaItemDescriptor {
  const fallbackAnchor = {
    left: ctx.margin.left + candle.bodyX,
    top: ctx.margin.top + candle.wickTopY,
    width: candle.bodyWidth,
    height: Math.max(4, candle.wickBottomY - candle.wickTopY),
    relative: true
  };

  return {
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
    datum: candleValues(candle)
  };
}

export function buildCandlestickEventRegistration(
  candle: ComputedCandlestickItemModel
): ChartEventTargetRegistration {
  return {
    target: 'candlestickItem',
    category: 'item',
    id: candle.id,
    data: {
      ...candleValues(candle),
      value: candle.close,
      index: candle.index,
      count: candle.total,
      color: candle.borderColor,
      datum: candle.datum
    }
  };
}

export function setCandlestickHovered(
  candle: ComputedCandlestickItemModel,
  wick: SVGLineElement,
  body: SVGRectElement,
  hovered: boolean
): void {
  body.style.filter = hovered ? 'brightness(1.12)' : '';
  body.setAttribute(
    'stroke-width',
    String(hovered ? Math.min(2.25, candle.bodyWidth / 2) : getCandlestickBodyStroke(candle))
  );
  wick.setAttribute(
    'stroke-width',
    String(hovered ? candle.wickWidth + 0.75 : candle.wickWidth)
  );
}
