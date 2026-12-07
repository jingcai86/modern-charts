import { HTMLElementBase } from '../../core/dom';
import { resolveChartPointAnchor } from '../../core/tooltip-anchor';
import type { ChartRenderContext } from '../../core/types';
import type { ComputedFunnelStageModel } from '../../models/funnel.model';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Dumb Presentation Renderer for a single Funnel Stage Item.
 */
export function renderFunnelStageItem(
  stage: ComputedFunnelStageModel,
  ctx: ChartRenderContext<any>,
  initial = true
): SVGPathElement {
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('class', 'mc-funnel-stage');
  path.setAttribute('data-item-component', 'mc-funnel-item');
  path.setAttribute('data-id', stage.id);
  path.setAttribute('data-index', String(stage.index));
  path.setAttribute('data-zero-stage', stage.isZeroStage ? 'true' : 'false');
  path.setAttribute('d', stage.pathD);

  const stageFill =
    ctx.resolveFill?.({
      id: stage.id,
      seriesId: stage.id,
      category: stage.label,
      index: stage.index,
      value: stage.value,
      color: stage.color,
      chartType: 'funnel',
      target: 'item',
      datum: stage.data
    }) ?? stage.color;

  path.setAttribute('fill', stageFill);
  if (stage.isZeroStage) {
    path.setAttribute('fill-opacity', '0.72');
    path.setAttribute('stroke', stageFill);
    path.setAttribute(
      'stroke-width',
      stage.geometry.startHalf <= 0.5 ? '2' : '1'
    );
    path.setAttribute('stroke-dasharray', '4 2');
  } else {
    path.setAttribute('stroke', ctx.theme.background);
    path.setAttribute('stroke-width', '1');
  }

  const isInteractive = ctx.isInteractive !== false;
  if (isInteractive) {
    path.style.cursor = 'pointer';
    path.style.transition = 'd 160ms ease, filter 160ms ease';
  }

  const fallbackAnchor = {
    left: ctx.margin.left + stage.x,
    top: ctx.margin.top + stage.y,
    width: Math.max(16, stage.width),
    height: Math.max(16, stage.height),
    relative: true
  };

  const getStageAnchor = () =>
    resolveChartPointAnchor(
      ctx,
      stage.centroid[0],
      stage.centroid[1],
      Math.max(16, stage.width),
      Math.max(16, stage.height)
    );

  const stageDatum = {
    ...stage.data,
    id: stage.id,
    label: stage.label,
    value: stage.value,
    isZeroStage: stage.isZeroStage,
    conversionFromFirst: stage.conversionFromFirst,
    conversionFromPrevious: stage.conversionFromPrevious,
    fromFirstPct: stage.conversionFromFirst,
    fromPreviousPct: stage.conversionFromPrevious,
    overallConversion: stage.conversionFromFirst,
    stepConversion: stage.conversionFromPrevious
  };

  ctx.decorateAriaItem(path, {
    type: 'funnel-stage',
    index: stage.index,
    total: stage.totalCount,
    id: stage.id,
    label: stage.label,
    value: stage.value,
    formattedValue: stage.formattedValue,
    percentage: stage.conversionFromFirst ?? undefined,
    color: stage.color,
    anchor: fallbackAnchor,
    datum: stageDatum
  });

  if (initial) {
    ctx.animateItem(path, { type: 'area-fade', index: stage.index });
  } else {
    path.setAttribute('data-animated', 'false');
  }

  ctx.registerEventTarget(path, {
    target: 'funnelStage',
    category: 'item',
    id: stage.id,
    data: {
      id: stage.id,
      label: stage.label,
      value: stage.value,
      formattedValue: stage.formattedValue,
      isZeroStage: stage.isZeroStage,
      conversionFromFirst: stage.conversionFromFirst,
      conversionFromPrevious: stage.conversionFromPrevious,
      fromFirstPct: stage.conversionFromFirst,
      fromPreviousPct: stage.conversionFromPrevious,
      overallConversion: stage.conversionFromFirst,
      stepConversion: stage.conversionFromPrevious,
      index: stage.index,
      count: stage.totalCount,
      color: stage.color,
      datum: stage.data
    }
  });

  if (isInteractive) {
    path.addEventListener('mouseenter', (e) => {
      if (!path.hasAttribute('data-item-transition')) {
        path.setAttribute('d', stage.hoverPathD);
      }
      path.style.filter = 'brightness(1.08)';
      ctx.showTooltip(
        {
          title: stage.label,
          label: ctx.i18n.messages.value,
          seriesId: stage.id,
          value: stage.value,
          formattedValue: stage.formattedValue,
          color: stage.color,
          percentage: stage.conversionFromFirst ?? undefined,
          items: [
            {
              id: `${stage.id}-value`,
              label: ctx.i18n.messages.value,
              value: stage.value,
              formattedValue: stage.formattedValue,
              color: stage.color
            },
            {
              id: `${stage.id}-from-first`,
              label: ctx.i18n.message('funnelFromFirst'),
              value: stage.conversionFromFirst ?? '—',
              formattedValue: stage.formattedConversionFromFirst
            },
            {
              id: `${stage.id}-from-previous`,
              label: ctx.i18n.message('funnelFromPrevious'),
              value: stage.conversionFromPrevious ?? '—',
              formattedValue: stage.formattedConversionFromPrevious
            }
          ],
          anchor: getStageAnchor(),
          datum: stageDatum
        },
        (e as MouseEvent).clientX,
        (e as MouseEvent).clientY
      );
    });

    path.addEventListener('mouseleave', () => {
      if (!path.hasAttribute('data-item-transition')) {
        path.setAttribute('d', stage.pathD);
      }
      path.style.filter = 'none';
      ctx.hideTooltip();
    });
  }

  return path;
}

export class MCFunnelItem extends HTMLElementBase {}
