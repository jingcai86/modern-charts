import { HTMLElementBase } from '../../core/dom';
import type { ChartRenderContext } from '../../core/types';
import type { ComputedCandlestickItemModel } from '../../models/candlestick.model';
import {
  buildCandlestickAriaItem,
  buildCandlestickEventRegistration,
  buildCandlestickTooltip,
  renderCandlestickPaint,
  resolveCandlestickFill,
  setCandlestickHovered
} from './candlestick-presentation';
import { bindItemTooltip } from './item-tooltip-interaction';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Dumb Presentation Renderer for a single OHLC Candlestick item (wick + body + hit target).
 */
export function renderCandlestickItem(
  candle: ComputedCandlestickItemModel,
  ctx: ChartRenderContext<any>,
  initial = true
): SVGGElement {
  const { group, wick, body } = renderCandlestickPaint(candle, resolveCandlestickFill(candle, ctx));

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

  group.prepend(hitRect);

  const interactive = ctx.isInteractive !== false;
  if (interactive) {
    group.style.cursor = 'pointer';
    body.style.transition = 'filter 140ms ease, stroke-width 140ms ease';
    wick.style.transition = 'stroke-width 140ms ease';
  }

  ctx.decorateAriaItem(group, buildCandlestickAriaItem(candle, ctx));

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
    const getTooltipContent = () => buildCandlestickTooltip(candle, ctx, body);
    const setHovered = (hovered: boolean) => setCandlestickHovered(candle, wick, body, hovered);
    bindItemTooltip(group, getTooltipContent, setHovered, ctx);
  }

  ctx.registerEventTarget(group, buildCandlestickEventRegistration(candle));
  return group;
}

export class MCCandlestickItem extends HTMLElementBase {}
