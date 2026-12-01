import { resolveChartPointAnchor } from '../../core/tooltip-anchor';
import type { ChartRenderContext } from '../../core/types';
import type {
  ComputedGaugeSeriesModel,
  GaugeChartModel
} from '../../models/gauge.model';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Dumb Presentation Renderer for the Gauge Value Arc Item.
 */
function gaugeSeries(model: GaugeChartModel, color: string): ComputedGaugeSeriesModel[] {
  if (model.series?.length) return model.series;
  return [{
    ...model,
    index: 0,
    totalCount: 1,
    color,
    ringInnerRadius: model.innerRadius,
    ringOuterRadius: model.outerRadius,
    angleRad: 0,
    trianglePoints: `${model.needleX2},${model.needleY2} -3,0 0,6 3,0`,
    pinCx: model.needleX2,
    pinCy: model.needleY2,
    pinRadius: 5
  }];
}

export function renderGaugeValueArcItem(
  model: GaugeChartModel,
  ctx: ChartRenderContext<any>,
  seriesItem?: ComputedGaugeSeriesModel
): SVGPathElement {
  const item = seriesItem ?? gaugeSeries(model, ctx.theme.colors[0])[0];
  const { index, totalCount, value, min, max, unit, color, datum } = item;
  const itemLabel = item.label ?? model.label;
  const label = itemLabel || ctx.i18n.messages.gaugeMetric;
  const itemId = itemLabel || (totalCount > 1 ? `gauge-metric-${index}` : 'gauge-metric');
  const reading = { value, min, max, unit };
  const readingDatum = { ...reading, label: itemLabel };
  const formattedValue = `${ctx.i18n.formatNumber(value, { useGrouping: false })}${unit}`;
  const top = model.cy - item.ringOuterRadius;

  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('class', 'mc-gauge-value-arc');
  path.setAttribute('data-item-component', 'mc-arc-item');
  path.setAttribute('data-series-index', String(index));
  path.setAttribute('d', item.valueArcPathD);
  const gaugeFill =
    ctx.resolveFill?.({
      id: itemLabel || 'gauge',
      seriesId: itemLabel || 'gauge',
      index,
      value,
      color,
      chartType: 'gauge',
      target: 'arc',
      datum
    }) ?? color;
  path.setAttribute('fill', gaugeFill);

  ctx.decorateAriaItem(path, {
    type: 'gauge-arc',
    index,
    total: totalCount,
    id: itemId,
    label,
    value,
    formattedValue,
    color,
    anchor: {
      left: ctx.margin.left + model.cx - 10,
      top: ctx.margin.top + top - 6,
      width: 20,
      height: 12,
      relative: true
    },
    datum: readingDatum
  });

  ctx.animateItem(path, {
    type: 'arc-sweep',
    index,
    originX: 0,
    originY: 0
  });

  if (ctx.isInteractive !== false) {
    path.style.cursor = 'pointer';
    path.addEventListener('mouseenter', (e) => {
      path.style.filter = 'brightness(1.08)';
      ctx.showTooltip(
        {
          title: label,
          label: ctx.i18n.messages.value,
          value,
          formattedValue,
          color,
          anchor: resolveChartPointAnchor(ctx, model.cx, top, 20, 12),
          datum: { ...datum, ...readingDatum }
        },
        (e as MouseEvent).clientX,
        (e as MouseEvent).clientY
      );
    });
    path.addEventListener('mouseleave', () => {
      path.style.filter = 'none';
      ctx.hideTooltip();
    });
  }

  const gaugeRange = max - min;
  const gaugePct =
    gaugeRange !== 0 ? ((value - min) / gaugeRange) * 100 : 0;
  ctx.registerEventTarget(path, {
    target: 'gaugeArc',
    category: 'item',
    id: itemId,
    data: {
      label,
      ...reading,
      percentage: gaugePct,
      index,
      count: totalCount,
      datum
    }
  });

  return path;
}

/**
 * Dumb Presentation Renderer for the Gauge Needle / Pointer & Pivot Item.
 */
export function renderGaugeNeedleItem(
  model: GaugeChartModel,
  ctx: ChartRenderContext<any>,
  seriesItem?: ComputedGaugeSeriesModel
): SVGGElement {
  const g = document.createElementNS(SVG_NS, 'g');
  g.setAttribute('transform', `translate(${model.cx}, ${model.cy})`);

  const pointerType = model.pointerType ?? 'needle';
  if (pointerType === 'none') {
    return g;
  }

  const items = seriesItem ? [seriesItem] : gaugeSeries(model, ctx.theme.colors[0]);
  const pin = pointerType === 'pin';
  const triangle = pointerType === 'triangle';
  const renderedType = pin || triangle ? pointerType : 'needle';

  items.forEach((item, idx) => {
    const pointerColor = items.length > 1 ? item.color : ctx.theme.textColor;
    const mark = document.createElementNS(SVG_NS, triangle ? 'polygon' : pin ? 'circle' : 'line');
    const className = renderedType === 'needle' ? '' : ` mc-gauge-needle--${renderedType}`;
    mark.setAttribute('class', `mc-gauge-needle${className}`);
    mark.setAttribute('data-item-component', 'mc-gauge-needle-item');
    mark.setAttribute('data-pointer-type', renderedType);
    if (triangle) {
      mark.setAttribute('points', item.trianglePoints);
      mark.setAttribute('fill', pointerColor);
    } else if (pin) {
      mark.setAttribute('cx', String(item.pinCx));
      mark.setAttribute('cy', String(item.pinCy));
      mark.setAttribute('r', String(item.pinRadius));
      mark.setAttribute('fill', item.color);
      mark.setAttribute('stroke', ctx.theme.background);
      mark.setAttribute('stroke-width', '2');
    } else {
      mark.setAttribute('x1', '0');
      mark.setAttribute('y1', '0');
      mark.setAttribute('x2', String(item.needleX2));
      mark.setAttribute('y2', String(item.needleY2));
      mark.setAttribute('stroke', pointerColor);
      mark.setAttribute('stroke-width', String(model.pointerWidth ?? 2.5));
      mark.setAttribute('stroke-linecap', 'round');
    }
    ctx.animateItem(mark, {
      type: pin ? 'point-pop' : 'needle-sweep',
      index: idx,
      originX: pin ? item.pinCx : 0,
      originY: pin ? item.pinCy : 0
    });
    g.appendChild(mark);
  });

  if (!pin) {
    const pivot = document.createElementNS(SVG_NS, 'circle');
    pivot.setAttribute('class', 'mc-gauge-pivot');
    pivot.setAttribute('r', String(Math.max(4, (model.pointerWidth ?? 2.5) + 2)));
    pivot.setAttribute('fill', ctx.theme.colors[0]);
    pivot.setAttribute('stroke', ctx.theme.background);
    pivot.setAttribute('stroke-width', '2');
    g.appendChild(pivot);
  }

  ctx.registerEventTarget(g, {
    target: 'gaugeNeedle',
    category: 'item',
    id: 'gauge-needle',
    data: {
      label: model.label || ctx.i18n.messages.gaugeMetric,
      value: model.value,
      min: model.min,
      max: model.max,
      unit: model.unit,
      pointerType,
      datum: model.datum
    }
  });

  return g;
}
