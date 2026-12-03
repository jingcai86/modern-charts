import { HTMLElementBase } from '../../core/dom';
import { resolveElementAnchor } from '../../core/tooltip-anchor';
import type { ChartRenderContext } from '../../core/types';
import type { ComputedBarItemModel } from '../../models/bar.model';

import { renderBarPaint, resolveBarItemPaint } from './bar-paint';
/**
 * Renders a bar and connects its presentation to chart interactions.
 */
export function renderBarItem(
  b: ComputedBarItemModel,
  ctx: ChartRenderContext<any>,
  animationIndex: number | false = b.index
): SVGElement {
  const paint = resolveBarItemPaint(b, ctx);
  const { plan } = paint;
  const { element: hostEl, thresholdCoverage: ariaThresholdCoverage } = renderBarPaint(b, ctx, paint);
  const interactive = ctx.isInteractive !== false;
  if (interactive) {
    hostEl.style.cursor = 'pointer';
    hostEl.style.transition = 'filter 140ms ease, opacity 140ms ease';
  }

  const thresholdIds =
    plan.matchedMarkerIds.length > 0
      ? plan.matchedMarkerIds
      : b.threshold.matchedMarkerIds;

  const fallbackAnchor = {
    left: ctx.margin.left + b.x,
    top: ctx.margin.top + b.y,
    width: b.width,
    height: b.height,
    relative: true
  };

  ctx.decorateAriaItem(hostEl, {
    type: 'bar',
    index: b.index,
    total: b.total,
    id: b.id,
    label: `${b.key} in ${b.indexValue}`,
    seriesId: b.key,
    category: b.indexValue,
    value: b.value,
    formattedValue: ctx.i18n.formatNumber(b.value, { useGrouping: false }),
    color: ariaThresholdCoverage === 'full' ? b.color : b.originalColor,
    anchor: fallbackAnchor,
    datum: {
      id: b.key,
      key: b.key,
      indexValue: b.indexValue,
      category: b.indexValue,
      value: b.value,
      formattedValue: ctx.i18n.formatNumber(b.value, { useGrouping: false }),
      isUnderThreshold: b.threshold.isUnderThreshold,
      thresholdMatched: ariaThresholdCoverage !== 'none',
      thresholdCoverage: ariaThresholdCoverage,
      matchedMarkerIds: thresholdIds,
      ...b.datum
    }
  });

  if (
    interactive &&
    ariaThresholdCoverage === 'partial' &&
    !hostEl.hasAttribute('aria-description')
  ) {
    const markerNames = plan.overlays
      .map((ov) => ov.marker.label || ov.marker.id)
      .join(', ');
    hostEl.setAttribute(
      'aria-description',
      `Partially crosses threshold (${markerNames})`
    );
  }

  if (animationIndex === false) {
    hostEl.setAttribute('data-animated', 'false');
  } else {
    ctx.animateItem(hostEl, {
      type: b.isHorizontal ? 'bar-horizontal' : 'bar-vertical',
      index: animationIndex,
      originX: b.isHorizontal ? b.x : b.x + b.width / 2,
      originY: b.isHorizontal ? b.y + b.height / 2 : b.y + b.height
    });
  }

  const barModel = ctx.state?.model as
    | {
        bars?: ComputedBarItemModel[];
        activeKeys?: string[];
        groupMode?: 'grouped' | 'stacked';
        layout?: 'vertical' | 'horizontal';
      }
    | undefined;
  const sameCategoryBars =
    barModel?.bars?.filter((item) => item.indexValue === b.indexValue) ?? [b];
  const categoryTotal = sameCategoryBars.reduce(
    (sum, item) => sum + Math.abs(item.value),
    0
  );
  const stackTotal = sameCategoryBars.reduce((sum, item) => sum + item.value, 0);
  const percentage =
    categoryTotal > 0 ? (Math.abs(b.value) / categoryTotal) * 100 : 0;

  ctx.registerEventTarget(hostEl, {
    target: 'barItem',
    category: 'item',
    id: b.id,
    data: {
      id: b.id,
      key: b.key,
      seriesId: b.key,
      category: b.indexValue,
      indexValue: b.indexValue,
      value: b.value,
      index: b.index,
      count: b.total,
      total: b.total,
      seriesCount: barModel?.activeKeys?.length ?? 1,
      categoryBarCount: sameCategoryBars.length,
      stackTotal,
      percentage,
      color: ariaThresholdCoverage === 'full' ? b.color : b.originalColor,
      originalColor: b.originalColor,
      layout: barModel?.layout ?? (b.isHorizontal ? 'horizontal' : 'vertical'),
      groupMode: barModel?.groupMode ?? 'grouped',
      isHorizontal: b.isHorizontal,
      bounds: { x: b.x, y: b.y, width: b.width, height: b.height },
      threshold: b.threshold,
      thresholdCoverage: ariaThresholdCoverage,
      matchedMarkerIds: thresholdIds,
      datum: b.datum
    }
  });

  if (interactive) {
    hostEl.addEventListener('mouseenter', (e) => {
      hostEl.style.filter = 'brightness(1.1)';
      const badge =
        ariaThresholdCoverage === 'partial'
          ? `⚡ ${ctx.i18n.messages.crossesThreshold} (${thresholdIds.join(', ')})`
          : b.threshold.isUnderThreshold
          ? `⚠ ${ctx.i18n.messages.underThreshold} (${thresholdIds.join(', ')})`
          : undefined;
      ctx.showTooltip(
        {
          title: b.indexValue,
          label: b.key,
          seriesId: b.key,
          category: b.indexValue,
          value: b.value,
          formattedValue: ctx.i18n.formatNumber(b.value, { useGrouping: false }),
          color: ariaThresholdCoverage === 'full' ? b.color : b.originalColor,
          badge,
          threshold: b.threshold,
          anchor: resolveElementAnchor(hostEl, fallbackAnchor),
          datum: {
            key: b.key,
            indexValue: b.indexValue,
            value: b.value,
            thresholdCoverage: ariaThresholdCoverage,
            matchedMarkerIds: thresholdIds,
            ...b.datum
          }
        },
        (e as MouseEvent).clientX,
        (e as MouseEvent).clientY
      );
    });
    hostEl.addEventListener('mouseleave', () => {
      hostEl.style.filter = 'none';
      ctx.hideTooltip();
    });
  }

  return hostEl;
}

/**
 * `<mc-bar-item>` Dumb Presentation Web Component
 * Can also be used standalone or inspected as the presentation component for a bar item.
 */
export class MCBarItem extends HTMLElementBase {
  #model: ComputedBarItemModel | null = null;

  constructor() {
    super();
  }

  get model(): ComputedBarItemModel | null {
    return this.#model;
  }
  set model(val: ComputedBarItemModel | null) {
    this.#model = val;
  }

  public renderSvg(ctx: ChartRenderContext<any>): SVGElement | null {
    if (!this.#model) return null;
    return renderBarItem(this.#model, ctx);
  }
}
