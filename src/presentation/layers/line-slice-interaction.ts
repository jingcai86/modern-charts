import { resolveChartPointAnchor } from '../../core/tooltip-anchor';
import type { ChartEventTargetRegistration, ChartRenderContext, LineSeries } from '../../core/types';
import type { LineChartModel } from '../../models/line.model';
import { formatLineX } from '../items/line-point-hover';

const SVG_NS = 'http://www.w3.org/2000/svg';

export function getLineSliceBounds(px: number, width: number, step: number) {
  const left = Math.max(0, px - step / 2);
  const right = Math.min(width, px + step / 2);
  return { left, width: Math.max(1, right - left) };
}

export function createLineCrosshairs(model: LineChartModel, ctx: ChartRenderContext<LineSeries[]>) {
  const type = model.crosshairType ?? 'x';
  const makeCrosshair = (axis: 'x' | 'y', end: number): SVGLineElement => {
    const line = document.createElementNS(SVG_NS, 'line');
    const extent = axis === 'x' ? 'y' : 'x';
    line.setAttribute('class', `mc-crosshair mc-crosshair--${axis}`);
    line.setAttribute(`${extent}1`, '0');
    line.setAttribute(`${extent}2`, String(end));
    line.setAttribute('stroke', ctx.theme.mutedTextColor);
    line.setAttribute('stroke-width', '1');
    line.setAttribute('stroke-dasharray', '3 3');
    line.style.opacity = '0';
    line.style.pointerEvents = 'none';
    ctx.layerGroup.appendChild(line);
    return line;
  };
  const x = type === 'x' || type === 'cross' ? makeCrosshair('x', ctx.innerHeight) : null;
  const y = type === 'y' || type === 'cross' ? makeCrosshair('y', ctx.innerWidth) : null;
  return {
    show(px: number, py: number) {
      if (x) {
        x.setAttribute('x1', String(px));
        x.setAttribute('x2', String(px));
        x.style.opacity = '0.75';
      }
      if (y) {
        y.setAttribute('y1', String(py));
        y.setAttribute('y2', String(py));
        y.style.opacity = '0.75';
      }
    },
    hide() {
      if (x) x.style.opacity = '0';
      if (y) y.style.opacity = '0';
    }
  };
}

export function showLineSliceTooltip(
  model: LineChartModel,
  index: number,
  ctx: ChartRenderContext<LineSeries[]>,
  event: MouseEvent,
  crosshairs: ReturnType<typeof createLineCrosshairs>
): void {
  const first = model.series[0].points[index];
  const items = [];
  let top = first.py;
  for (const series of model.series) {
    const point = series.points[index];
    if (!point || point.defined === false) continue;
    if (point.py < top) top = point.py;
    items.push({
      id: series.id,
      label: series.id,
      value: point.yValue,
      formattedValue: ctx.i18n.formatNumber(point.yValue, { useGrouping: false }),
      color: point.color,
      badge: point.threshold.isUnderThreshold ? '⚠' : undefined,
      datum: {
        seriesId: series.id,
        x: point.xValue,
        y: point.yValue,
        isUnderThreshold: point.threshold.isUnderThreshold,
        ...point.raw
      }
    });
  }
  const label = formatLineX(first.xValue, ctx);
  crosshairs.show(first.px, top);
  ctx.showTooltip(
    {
      title: label,
      category: label,
      items,
      anchor: resolveChartPointAnchor(ctx, first.px, top, 12, 12),
      datum: { x: first.xValue, points: items.map((item) => item.datum) }
    },
    event.clientX,
    event.clientY
  );
}

export function buildLineSliceEventReg(
  model: LineChartModel,
  index: number
): ChartEventTargetRegistration {
  const firstPoints = model.series[0].points;
  const { xValue } = firstPoints[index];
  return {
    target: 'lineSlice',
    category: 'item',
    id: String(xValue),
    data: {
      x: xValue,
      index,
      count: firstPoints.length,
      seriesCount: model.series.length,
      points: model.series.flatMap((series) => {
        const point = series.points[index];
        return point ? [{
          seriesId: series.id,
          x: point.xValue,
          y: point.yValue,
          value: point.yValue,
          color: point.color,
          datum: point.raw
        }] : [];
      })
    }
  };
}
