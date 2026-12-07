import { HTMLElementBase } from '../../core/dom';
import { resolveChartPointAnchor } from '../../core/tooltip-anchor';
import type { ChartRenderContext } from '../../core/types';
import type { ComputedRadialBarArcModel } from '../../models/radial-bar.model';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Dumb Presentation Renderer for a single Radial Bar Arc Item.
 */
export function renderRadialBarArcItem(
  arc: ComputedRadialBarArcModel,
  ctx: ChartRenderContext<any>,
  initial = true
): SVGPathElement {
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('class', 'mc-radial-bar-arc');
  path.setAttribute('data-item-component', 'mc-radial-bar-item');
  path.setAttribute('data-id', arc.id);
  path.setAttribute('data-category', arc.category);
  path.setAttribute('data-series-id', arc.seriesId);
  path.setAttribute('data-ring-index', String(arc.ringIndex));
  path.setAttribute('data-value', String(arc.value));
  path.setAttribute('d', arc.pathD);

  const fill =
    ctx.resolveFill?.({
      id: arc.id,
      seriesId: arc.seriesId,
      key: arc.seriesId,
      category: arc.category,
      index: arc.index,
      value: arc.value,
      color: arc.color,
      chartType: 'radial-bar',
      target: 'arc',
      datum: arc.datum
    }) ?? arc.color;
  path.setAttribute('fill', fill);

  const isInteractive = ctx.isInteractive !== false;
  if (isInteractive) {
    path.style.cursor = 'pointer';
    path.style.transition = 'opacity 150ms ease, filter 150ms ease';
  }

  const modelCx =
    (ctx.state?.model as { cx?: number } | undefined)?.cx ?? ctx.innerWidth / 2;
  const modelCy =
    (ctx.state?.model as { cy?: number } | undefined)?.cy ??
    ctx.innerHeight / 2;

  const getAnchor = () =>
    resolveChartPointAnchor(
      ctx,
      modelCx + arc.centroid[0],
      modelCy + arc.centroid[1],
      16,
      16
    );

  const formattedNum = ctx.i18n.formatNumber(arc.value, { useGrouping: false });
  const formattedPct = ctx.i18n.formatPercent(arc.percentage / 100, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  });
  const formattedTooltipValue = `${formattedNum} (${formattedPct})`;

  ctx.decorateAriaItem(path, {
    type: 'radial-bar-arc',
    index: arc.index,
    total: arc.totalCount,
    id: arc.id,
    label: `${arc.category} · ${arc.seriesId}`,
    category: arc.category,
    seriesId: arc.seriesId,
    value: arc.value,
    formattedValue: formattedNum,
    percentage: arc.percentage,
    color: arc.color,
    anchor: {
      left: ctx.margin.left + modelCx + arc.centroid[0] - 8,
      top: ctx.margin.top + modelCy + arc.centroid[1] - 8,
      width: 16,
      height: 16,
      relative: true
    },
    datum: {
      id: arc.id,
      category: arc.category,
      series: arc.seriesId,
      seriesId: arc.seriesId,
      x: arc.seriesId,
      y: arc.value,
      value: arc.value,
      ringTotal: arc.ringTotal,
      percentage: arc.percentage,
      groupMode: arc.groupMode
    }
  });

  if (initial) {
    ctx.animateItem(path, {
      type: 'arc-sweep',
      index: arc.index,
      originX: 0,
      originY: 0
    });
  } else {
    path.setAttribute('data-animated', 'false');
  }

  ctx.registerEventTarget(path, {
    target: 'radialBarArc',
    category: 'item',
    id: arc.id,
    data: {
      id: arc.id,
      category: arc.category,
      seriesId: arc.seriesId,
      key: arc.seriesId,
      label: `${arc.category} · ${arc.seriesId}`,
      value: arc.value,
      startValue: arc.startValue,
      endValue: arc.endValue,
      ringTotal: arc.ringTotal,
      percentage: arc.percentage,
      groupMode: arc.groupMode,
      index: arc.index,
      count: arc.totalCount,
      ringIndex: arc.ringIndex,
      seriesIndex: arc.seriesIndex,
      color: arc.color,
      startAngle: arc.startAngle,
      endAngle: arc.endAngle,
      innerRadius: arc.innerRadius,
      outerRadius: arc.outerRadius,
      datum: arc.datum
    }
  });

  if (isInteractive) {
    path.addEventListener('mouseenter', (e) => {
      path.style.filter = 'brightness(1.08)';
      ctx.showTooltip(
        {
          title: arc.category,
          label: arc.seriesId,
          seriesId: arc.seriesId,
          category: arc.category,
          value: arc.value,
          formattedValue: formattedTooltipValue,
          color: arc.color,
          percentage: arc.percentage,
          anchor: getAnchor(),
          datum: {
            id: arc.id,
            category: arc.category,
            series: arc.seriesId,
            x: arc.seriesId,
            y: arc.value,
            value: arc.value,
            ringTotal: arc.ringTotal,
            percentage: arc.percentage,
            groupMode: arc.groupMode
          }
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

  return path;
}

export class MCRadialBarItem extends HTMLElementBase {}
