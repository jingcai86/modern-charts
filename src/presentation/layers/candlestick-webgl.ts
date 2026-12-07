import type { CandlestickDatum } from '../../charts/mc-candlestick-chart.types';
import type {
  CandlestickChartModel,
  ComputedCandlestickItemModel
} from '../../models/candlestick.model';
import {
  buildCandlestickAriaItem,
  buildCandlestickEventRegistration,
  buildCandlestickTooltip,
  getCandlestickBodyStroke,
  renderCandlestickPaint,
  resolveCandlestickFill,
  setCandlestickHovered
} from '../items/candlestick-presentation';
import { resolvePlotCoords, trackWebGLHover } from '../../core/webgl-pointer';
import type { WebGLRectBatch } from '../../core/webgl-renderer.types';
import type { ChartRenderContext } from '../../core/chart-layers.types';
import { registerItemTooltipContent } from '../../core/item-tooltip-content';
import { buildWebGLRectOutline, registerWebGLSelectionItems } from '../../core/webgl-selection';

const SVG_NS = 'http://www.w3.org/2000/svg';
const MAX_KEYBOARD_CANDLES = 100;

type Rgba = readonly [number, number, number, number];
type CandleContext = ChartRenderContext<CandlestickDatum[]>;
type CandlePaint = ReturnType<typeof renderCandlestickPaint>;

function hasSvgPaint(color: string): boolean {
  return /^(?:url\(|var\(|currentcolor$|context-(?:fill|stroke)$|inherit$)/i.test(color.trim());
}

function packCandlestickBuffers(
  model: CandlestickChartModel,
  ctx: CandleContext,
  resolveColor: (color: string) => Rgba,
  overlay: SVGGElement,
  svgPaints: Map<ComputedCandlestickItemModel, CandlePaint>
): WebGLRectBatch {
  const maxInstances = model.candles.length * 3;
  const rects = new Float32Array(maxInstances * 4);
  const fills = new Float32Array(maxInstances * 4);
  const corners = new Float32Array(maxInstances * 2);
  const groups = new Float32Array(maxInstances);
  const groupMap = new Map([['up', 0], ['down', 1], ['neutral', 2]]);
  if (model.neutralColor === model.upColor) groupMap.set('neutral', 0);
  else if (model.neutralColor === model.downColor) groupMap.set('neutral', 1);
  let count = 0;

  const write = (
    x: number, y: number, width: number, height: number,
    radius: number, color: Rgba, groupId: number
  ): void => {
    const offset = count * 4;
    rects.set([x, y, width, height], offset);
    fills.set(color, offset);
    corners.set([radius, -1], count * 2);
    groups[count++] = groupId;
  };

  for (const candle of model.candles) {
    if (candle.bodyWidth <= 0 || !Number.isFinite(candle.wickBottomY - candle.wickTopY)) {
      continue;
    }
    const fill = resolveCandlestickFill(candle, ctx);
    const fillColor = resolveColor(fill);
    const borderColor = resolveColor(candle.borderColor);
    if (hasSvgPaint(fill) || hasSvgPaint(candle.borderColor) ||
        fillColor[3] < 1 || borderColor[3] < 1 ||
        candle.threshold.style.strokeDasharray || candle.threshold.style.opacity !== undefined) {
      const paint = renderCandlestickPaint(candle, fill);
      paint.group.classList.add('mc-candlestick-webgl-paint');
      overlay.appendChild(paint.group);
      svgPaints.set(candle, paint);
      continue;
    }
    const groupId = groupMap.get(candle.direction)!;
    const wickRadius = candle.wickWidth / 2;
    write(candle.centerX - wickRadius, candle.wickTopY - wickRadius,
      candle.wickWidth, candle.wickBottomY - candle.wickTopY + candle.wickWidth,
      wickRadius, borderColor, groupId);

    const halfStroke = getCandlestickBodyStroke(candle) / 2;
    const radius = Math.min(candle.borderRadius, candle.bodyWidth / 2, candle.bodyHeight / 2);
    write(candle.bodyX - halfStroke, candle.bodyY - halfStroke,
      candle.bodyWidth + 2 * halfStroke, candle.bodyHeight + 2 * halfStroke,
      radius + halfStroke, borderColor, groupId);
    write(candle.bodyX + halfStroke, candle.bodyY + halfStroke,
      candle.bodyWidth - 2 * halfStroke, candle.bodyHeight - 2 * halfStroke,
      Math.max(0, radius - halfStroke), fillColor, groupId);
  }

  return {
    rects: rects.subarray(0, count * 4),
    fills: fills.subarray(0, count * 4),
    corners: corners.subarray(0, count * 2),
    groups: groups.subarray(0, count),
    groupMap
  };
}

function createCandlestickPicker(candles: readonly ComputedCandlestickItemModel[]) {
  const first = candles[0];
  const step = candles.length > 1 ? candles[1].centerX - first.centerX : 0;
  return (x: number, y: number): ComputedCandlestickItemModel | null => {
    if (!first) return null;
    // Signed band steps also work with a reversed axis. Neighboring wick hit
    // areas never overlap at high density, so picking remains constant time.
    const index = step === 0 ? 0 : Math.round((x - first.centerX) / step);
    const candle = candles[index];
    if (!candle) return null;
    const hitWidth = Math.max(candle.bodyWidth + 6, 16);
    const halfWidth = (step === 0 ? hitWidth : Math.min(Math.abs(step), hitWidth)) / 2;
    const top = candle.wickTopY - 3;
    const bottom = top + Math.max(12, candle.wickBottomY - candle.wickTopY + 6);
    return Math.abs(x - candle.centerX) <= halfWidth && y >= top && y <= bottom ? candle : null;
  };
}

function createCandleOutline(candle: ComputedCandlestickItemModel): SVGElement {
  return buildWebGLRectOutline(candle.bodyX, candle.bodyY, candle.bodyWidth, candle.bodyHeight, candle.borderRadius);
}

function mountCandlestickFocusItems(
  model: CandlestickChartModel,
  ctx: CandleContext,
  focusGroup: SVGGElement,
  updateHighlight: (candle: ComputedCandlestickItemModel | null) => void
): void {
  if (ctx.ariaConfig.enabled) {
    // Keep keyboard navigation and the accessible table bounded independently of
    // the GPU series size. All candles still participate in pointer selection.
    for (const candle of model.candles.slice(0, MAX_KEYBOARD_CANDLES)) {
      const rect = createCandleOutline(candle);
      rect.setAttribute('class', 'mc-candlestick-webgl-focus');
      rect.setAttribute('fill', 'transparent');
      focusGroup.appendChild(rect);
      ctx.decorateAriaItem(rect, buildCandlestickAriaItem(candle, ctx));
      ctx.registerEventTarget(rect, buildCandlestickEventRegistration(candle));
      registerItemTooltipContent(rect, () => buildCandlestickTooltip(candle, ctx, rect));
      rect.addEventListener('focus', () => updateHighlight(candle));
      rect.addEventListener('blur', () => updateHighlight(null));
    }
  }

  registerWebGLSelectionItems(
    ctx, model.candles, candle => candle.id, buildCandlestickEventRegistration,
    createCandleOutline, candle => buildCandlestickAriaItem(candle, ctx)
  );
}

function createCandlestickHover(
  ctx: CandleContext,
  overlay: SVGGElement,
  svgPaints: ReadonlyMap<ComputedCandlestickItemModel, CandlePaint>
): (candle: ComputedCandlestickItemModel | null) => SVGRectElement | undefined {
  let active: { candle: ComputedCandlestickItemModel; paint: CandlePaint } | undefined;
  return (candle) => {
    if (active && active.candle !== candle) {
      if (svgPaints.has(active.candle)) {
        setCandlestickHovered(active.candle, active.paint.wick, active.paint.body, false);
      } else {
        active.paint.group.remove();
      }
      active = undefined;
    }
    if (candle && !active) {
      const paint = svgPaints.get(candle) ??
        renderCandlestickPaint(candle, resolveCandlestickFill(candle, ctx));
      if (!paint.group.parentNode) {
        paint.group.classList.add('mc-candlestick-webgl-hover');
        overlay.appendChild(paint.group);
      }
      setCandlestickHovered(candle, paint.wick, paint.body, true);
      active = { candle, paint };
    }
    return active?.paint.body;
  };
}

export function renderCandlestickWebGLLayer(
  model: CandlestickChartModel,
  ctx: CandleContext
): boolean {
  const overlay = document.createElementNS(SVG_NS, 'g');
  overlay.setAttribute('class', 'mc-candlestick-webgl-overlay');
  const paintLayer = document.createElementNS(SVG_NS, 'g');
  paintLayer.setAttribute('aria-hidden', 'true');
  paintLayer.setAttribute('pointer-events', 'none');
  overlay.appendChild(paintLayer);
  const svgPaints = new Map<ComputedCandlestickItemModel, CandlePaint>();
  const rendered = ctx.webgl?.renderRects?.((resolveColor) =>
    packCandlestickBuffers(model, ctx, resolveColor, paintLayer, svgPaints)
  );
  if (!rendered) return false;
  ctx.layerGroup.replaceChildren(overlay);
  if (ctx.isInteractive === false || model.candles.length === 0) return true;

  const hit = document.createElementNS(SVG_NS, 'rect');
  hit.setAttribute('class', 'mc-candlestick-webgl-hit');
  hit.setAttribute('width', String(ctx.innerWidth));
  hit.setAttribute('height', String(ctx.innerHeight));
  hit.setAttribute('fill', 'transparent');
  overlay.appendChild(hit);
  const pick = createCandlestickPicker(model.candles);
  const pickFromEvent = (event: Event) => {
    if (typeof (event as MouseEvent).clientX !== 'number') return null;
    const { x, y } = resolvePlotCoords(event as MouseEvent, ctx);
    return pick(x, y);
  };
  ctx.registerEventTargetResolver?.(hit, (event) => {
    const candle = pickFromEvent(event);
    return candle ? buildCandlestickEventRegistration(candle) : null;
  });
  const updateHover = createCandlestickHover(ctx, paintLayer, svgPaints);
  trackWebGLHover(hit, pickFromEvent, ctx.hideTooltip, (candle, event) => {
    const anchor = updateHover(candle);
    if (candle) {
      ctx.showTooltip(buildCandlestickTooltip(candle, ctx, anchor), event.clientX, event.clientY);
    }
  });
  const focusLayer = document.createElementNS(SVG_NS, 'g');
  focusLayer.setAttribute('pointer-events', 'none');
  overlay.appendChild(focusLayer);
  mountCandlestickFocusItems(model, ctx, focusLayer, updateHover);
  return true;
}
