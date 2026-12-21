import { resolveChartPointAnchor, resolveElementAnchor } from '../../core/tooltip-anchor';
import type { ChartRenderContext, LineSeries } from '../../core/types';
import type { ComputedLinePointModel } from '../../models/line.model';
import { buildScatterSymbolPath } from './scatter-presentation';

export const LINE_POINT_HOVER_GROWTH = 2;

export function formatLineX(value: unknown, ctx: ChartRenderContext<LineSeries[]>): string {
  const x = ctx.scaleConfig.x.type === 'time' ? new Date(value as string | number | Date) : value;
  if (x instanceof Date) {
    if (Number.isNaN(x.getTime())) return '';
    const domain = ctx.xScale?.domain?.();
    const first = domain?.[0];
    const last = domain?.[domain.length - 1];
    const multiYear =
      first instanceof Date &&
      last instanceof Date &&
      Math.abs(last.getTime() - first.getTime()) > 365 * 86_400_000;
    return ctx.i18n.formatDate(
      x,
      multiYear
        ? { year: 'numeric', month: 'short', day: '2-digit' }
        : { month: 'short', day: '2-digit' }
    );
  }
  if (typeof x === 'number') return ctx.i18n.formatNumber(x, { useGrouping: false });
  return x == null ? '' : String(x);
}

export function setLinePointRadius(
  element: SVGElement,
  point: ComputedLinePointModel,
  radius: number
): void {
  if (element.localName === 'circle') {
    element.setAttribute('r', String(radius));
  } else {
    element.setAttribute('d', buildScatterSymbolPath(point.symbol, point.px, point.py, radius));
  }
}

export function showLinePointTooltip(
  point: ComputedLinePointModel,
  element: SVGElement,
  ctx: ChartRenderContext<LineSeries[]>,
  event: MouseEvent
): void {
  const formattedX = formatLineX(point.xValue, ctx);
  const radius = point.radius + LINE_POINT_HOVER_GROWTH;
  ctx.showTooltip(
    {
      title: point.seriesId,
      label: formattedX,
      seriesId: point.seriesId,
      category: formattedX,
      value: point.yValue,
      formattedValue: ctx.i18n.formatNumber(point.yValue, { useGrouping: false }),
      color: point.color,
      badge: point.threshold.isUnderThreshold
        ? `⚠ ${ctx.i18n.messages.underThreshold} (${point.threshold.matchedMarkerIds.join(', ')})`
        : undefined,
      threshold: point.threshold,
      anchor: resolveElementAnchor(element) ??
        resolveChartPointAnchor(ctx, point.px, point.py, radius * 2, radius * 2),
      datum: {
        seriesId: point.seriesId,
        x: point.xValue,
        y: point.yValue,
        ...point.raw
      }
    },
    event.clientX,
    event.clientY
  );
}
