import { HTMLElementBase } from '../../core/dom';
import { resolveChartPointAnchor } from '../../core/tooltip-anchor';
import type { ChartRenderContext } from '../../core/types';
import type { ComputedPieArcModel } from '../../models/pie.model';
import {
  computeSunburstFocusSet,
  type ComputedSunburstArcModel,
  type SunburstChartModel
} from '../../models/sunburst.model';

export { renderGaugeValueArcItem, renderGaugeNeedleItem } from './gauge-arc.item';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Dumb Presentation Renderer for a single Pie / Donut Slice Arc Item.
 */
export function renderPieArcItem(
  arc: ComputedPieArcModel,
  ctx: ChartRenderContext<any>,
  initial = true
): SVGPathElement {
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('class', 'mc-pie-arc');
  path.setAttribute('data-item-component', 'mc-arc-item');
  path.setAttribute('data-id', arc.data.id);
  path.setAttribute('d', arc.pathD);
  const pieFill =
    ctx.resolveFill?.({
      id: arc.data.id,
      seriesId: arc.data.id,
      category: arc.data.label || arc.data.id,
      index: arc.index,
      value: arc.value,
      color: arc.color,
      chartType: 'pie',
      target: 'arc',
      datum: arc.data
    }) ?? arc.color;
  path.setAttribute('fill', pieFill);
  path.setAttribute('stroke', ctx.theme.background);
  path.setAttribute('stroke-width', '1.5');
  const isInteractive = ctx.isInteractive !== false;
  if (isInteractive) {
    path.style.cursor = 'pointer';
    path.style.transition = 'd 160ms ease, filter 160ms ease';
  }

  const pieCx =
    (ctx.state?.model as { cx?: number } | undefined)?.cx ?? ctx.innerWidth / 2;
  const pieCy =
    (ctx.state?.model as { cy?: number } | undefined)?.cy ?? ctx.innerHeight / 2;
  const getPieAnchor = () =>
    resolveChartPointAnchor(
      ctx,
      pieCx + arc.centroid[0],
      pieCy + arc.centroid[1],
      16,
      16
    );

  ctx.decorateAriaItem(path, {
    type: 'arc',
    index: arc.index,
    total: arc.totalCount,
    id: arc.data.id,
    label: arc.data.label || arc.data.id,
    value: arc.value,
    formattedValue: ctx.i18n.formatNumber(arc.value, { useGrouping: false }),
    percentage: arc.percentage,
    color: arc.color,
    anchor: {
      left: ctx.margin.left + pieCx + arc.centroid[0] - 8,
      top: ctx.margin.top + pieCy + arc.centroid[1] - 8,
      width: 16,
      height: 16,
      relative: true
    },
    datum: {
      ...arc.data,
      percentage: arc.percentage
    }
  });

  if (initial) ctx.animateItem(path, { type: 'arc-sweep', index: arc.index });
  else path.setAttribute('data-animated', 'false');

  const pieTotal =
    (ctx.state?.model as { total?: number } | undefined)?.total ?? undefined;
  ctx.registerEventTarget(path, {
    target: 'pieSlice',
    category: 'item',
    id: arc.data.id,
    data: {
      id: arc.data.id,
      label: arc.data.label || arc.data.id,
      value: arc.value,
      percentage: arc.percentage,
      total: pieTotal,
      index: arc.index,
      count: arc.totalCount,
      color: arc.color,
      startAngle: arc.startAngle,
      endAngle: arc.endAngle,
      datum: arc.data
    }
  });

  if (isInteractive) {
    path.addEventListener('mouseenter', (e) => {
      if (!path.hasAttribute('data-item-transition')) path.setAttribute('d', arc.hoverPathD);
      path.style.filter = 'brightness(1.08)';
      ctx.showTooltip(
        {
          title: arc.data.label || arc.data.id,
          label: ctx.i18n.messages.value,
          seriesId: arc.data.id,
          value: arc.value,
          formattedValue: `${ctx.i18n.formatNumber(arc.value, { useGrouping: false })} (${ctx.i18n.formatPercent(arc.percentage / 100, { minimumFractionDigits: 1, maximumFractionDigits: 1 })})`,
          color: arc.color,
          percentage: arc.percentage,
          anchor: getPieAnchor(),
          datum: { ...arc.data, percentage: arc.percentage }
        },
        (e as MouseEvent).clientX,
        (e as MouseEvent).clientY
      );
    });
    path.addEventListener('mouseleave', () => {
      if (!path.hasAttribute('data-item-transition')) path.setAttribute('d', arc.pathD);
      path.style.filter = 'none';
      ctx.hideTooltip();
    });
  }

  return path;
}

/**
 * Dumb Presentation Renderer for a single Sunburst Hierarchy Arc Item.
 */
export function renderSunburstArcItem(
  arc: ComputedSunburstArcModel,
  ctx: ChartRenderContext<any>,
  interactive: boolean,
  onDrilldown?: (pathNames: string[]) => void
): SVGPathElement {
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('class', 'mc-sunburst-arc');
  path.setAttribute('data-item-component', 'mc-arc-item');
  path.setAttribute('data-name', arc.name);
  path.setAttribute('data-path', arc.pathKey || arc.pathNames.join('/'));
  path.setAttribute('data-depth', String(arc.depth));
  path.setAttribute('d', arc.pathD);
  const sunburstFill =
    ctx.resolveFill?.({
      id: arc.name,
      seriesId: arc.pathNames[0] || arc.name,
      category: arc.pathNames[0] || arc.name,
      index: arc.index,
      value: arc.value,
      color: arc.color,
      chartType: 'sunburst',
      target: 'arc',
      datum: {
        id: arc.name,
        name: arc.name,
        breadcrumb: arc.breadcrumb,
        pathNames: arc.pathNames,
        depth: arc.depth,
        value: arc.value
      }
    }) ?? arc.color;
  path.setAttribute('fill', sunburstFill);
  const chartInteractive = ctx.isInteractive !== false;
  path.style.cursor =
    chartInteractive && interactive && arc.hasChildren ? 'pointer' : 'default';
  if (chartInteractive) {
    path.style.transition = 'opacity 150ms ease, filter 150ms ease';
  }

  const sunCx =
    (ctx.state?.model as { cx?: number } | undefined)?.cx ?? ctx.innerWidth / 2;
  const sunCy =
    (ctx.state?.model as { cy?: number } | undefined)?.cy ?? ctx.innerHeight / 2;
  const getSunburstAnchor = () =>
    resolveChartPointAnchor(
      ctx,
      sunCx + arc.centroid[0],
      sunCy + arc.centroid[1],
      16,
      16
    );

  ctx.decorateAriaItem(path, {
    type: 'sunburst-arc',
    index: arc.index,
    total: arc.totalCount,
    id: arc.name,
    label: arc.breadcrumb,
    category: arc.pathNames[0] || arc.name,
    value: arc.value,
    formattedValue: ctx.i18n.formatNumber(arc.value, { useGrouping: false }),
    percentage: arc.percentage,
    color: arc.color,
    anchor: {
      left: ctx.margin.left + sunCx + arc.centroid[0] - 8,
      top: ctx.margin.top + sunCy + arc.centroid[1] - 8,
      width: 16,
      height: 16,
      relative: true
    },
    datum: {
      name: arc.name,
      breadcrumb: arc.breadcrumb,
      depth: arc.depth,
      value: arc.value,
      percentage: arc.percentage
    }
  });

  ctx.animateItem(path, {
    type: 'arc-sweep',
    index: arc.index,
    originX: 0,
    originY: 0
  });

  if (chartInteractive) {
    const applyFocusHighlight = () => {
      const model = ctx.state?.model as SunburstChartModel | undefined;
      if (!model || !model.focusMode || model.focusMode === 'none') return;
      const activeSet = computeSunburstFocusSet(
        model,
        arc.pathNames,
        model.focusMode
      );
      if (!activeSet) return;
      ctx.rootGroup
        .querySelectorAll<SVGPathElement>('.mc-sunburst-arc')
        .forEach((el) => {
          const elPath = el.getAttribute('data-path') || '';
          const isActive = activeSet.has(elPath);
          el.setAttribute('data-focus-state', isActive ? 'active' : 'dimmed');
          el.style.opacity = isActive ? '1' : '0.25';
        });
    };

    const clearFocusHighlight = () => {
      const model = ctx.state?.model as SunburstChartModel | undefined;
      if (!model || !model.focusMode || model.focusMode === 'none') return;
      ctx.rootGroup
        .querySelectorAll<SVGPathElement>('.mc-sunburst-arc')
        .forEach((el) => {
          el.removeAttribute('data-focus-state');
          el.style.opacity = '';
        });
    };

    path.addEventListener('mouseenter', (e) => {
      path.style.filter = 'brightness(1.12)';
      applyFocusHighlight();
      ctx.showTooltip(
        {
          title: arc.breadcrumb,
          label: arc.name,
          category: arc.pathNames[0] || arc.name,
          value: arc.value,
          formattedValue: `${ctx.i18n.formatNumber(arc.value, { useGrouping: false })} (${ctx.i18n.formatPercent(arc.percentage / 100, { minimumFractionDigits: 1, maximumFractionDigits: 1 })})`,
          color: arc.color,
          percentage: arc.percentage,
          anchor: getSunburstAnchor(),
          datum: {
            name: arc.name,
            breadcrumb: arc.breadcrumb,
            pathNames: arc.pathNames,
            depth: arc.depth,
            value: arc.value,
            percentage: arc.percentage
          }
        },
        (e as MouseEvent).clientX,
        (e as MouseEvent).clientY
      );
    });
    path.addEventListener('mouseleave', () => {
      path.style.filter = 'none';
      clearFocusHighlight();
      ctx.hideTooltip();
    });
    path.addEventListener('focus', () => {
      applyFocusHighlight();
    });
    path.addEventListener('blur', () => {
      clearFocusHighlight();
    });

    if (interactive && arc.hasChildren && onDrilldown) {
      path.addEventListener('click', () => {
        if (ctx.isSelectionEnabled) return;
        ctx.hideTooltip();
        onDrilldown(arc.pathNames);
      });
    }
  }

  ctx.registerEventTarget(path, {
    target: 'sunburstArc',
    category: 'item',
    id: arc.name,
    data: {
      id: arc.name,
      name: arc.name,
      breadcrumb: arc.breadcrumb,
      pathNames: arc.pathNames,
      depth: arc.depth,
      value: arc.value,
      percentage: arc.percentage,
      index: arc.index,
      count: arc.totalCount,
      hasChildren: arc.hasChildren,
      color: arc.color
    }
  });

  return path;
}

export class MCArcItem extends HTMLElementBase {}
