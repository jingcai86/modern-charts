import { HTMLElementBase } from '../../core/dom';
import { formatGroupedNumber } from '../../core/format';
import {
  registerItemTooltipContent,
  type ItemTooltipContent
} from '../../core/item-tooltip-content';
import {
  resolveChartPointAnchor,
  resolveElementAnchor
} from '../../core/tooltip-anchor';
import type { ChartRenderContext } from '../../core/types';
import type {
  ComputedBoxplotItemModel,
  ComputedBoxplotOutlierModel
} from '../../models/boxplot.model';

const SVG_NS = 'http://www.w3.org/2000/svg';

function buildBoxplotTooltip(
  box: ComputedBoxplotItemModel,
  ctx: ChartRenderContext<any>,
  boxRectEl: SVGRectElement
): ItemTooltipContent {
  const { i18n } = ctx;
  const fmt = (val: number) => formatGroupedNumber(val, i18n);
  const maxText = fmt(box.max);
  const q3Text = fmt(box.q3);
  const medianText = fmt(box.median);
  const q1Text = fmt(box.q1);
  const minText = fmt(box.min);
  const iqrText = fmt(box.iqr);
  const outlierCountText = ctx.i18n.formatNumber(box.outlierCount, {
    maximumFractionDigits: 0
  });

  const fallbackAnchor = resolveChartPointAnchor(
    ctx,
    box.hitRect.x + box.hitRect.width / 2,
    box.hitRect.y,
    box.hitRect.width,
    box.hitRect.height
  );

  return {
    title: box.label,
    label: box.label,
    category: box.label,
    seriesId: box.label,
    value: box.median,
    formattedValue: medianText,
    color: box.borderColor,
    badge: i18n.message('boxplotIqrBadge', { value: iqrText }),
    items: [
      {
        id: 'max',
        label: i18n.message('boxplotMax'),
        value: box.max,
        formattedValue: maxText,
        color: box.borderColor
      },
      {
        id: 'q3',
        label: i18n.message('boxplotQ3', { percent: i18n.formatPercent(0.75) }),
        value: box.q3,
        formattedValue: q3Text,
        color: box.borderColor
      },
      {
        id: 'median',
        label: i18n.message('boxplotMedian', { percent: i18n.formatPercent(0.5) }),
        value: box.median,
        formattedValue: medianText,
        color: box.borderColor
      },
      {
        id: 'q1',
        label: i18n.message('boxplotQ1', { percent: i18n.formatPercent(0.25) }),
        value: box.q1,
        formattedValue: q1Text,
        color: box.borderColor
      },
      {
        id: 'min',
        label: i18n.message('boxplotMin'),
        value: box.min,
        formattedValue: minText,
        color: box.borderColor
      },
      {
        id: 'iqr',
        label: i18n.message('boxplotIqr'),
        value: box.iqr,
        formattedValue: iqrText,
        color: box.borderColor
      },
      {
        id: 'outliers',
        label: i18n.message('boxplotOutliers'),
        value: box.outlierCount,
        formattedValue: outlierCountText,
        color: box.borderColor
      }
    ],
    threshold: box.threshold.matched ? box.threshold : undefined,
    anchor: resolveElementAnchor(boxRectEl, fallbackAnchor),
    datum: {
      ...box.datum,
      id: box.id,
      category: box.category,
      label: box.label,
      min: box.min,
      q1: box.q1,
      median: box.median,
      q3: box.q3,
      max: box.max,
      iqr: box.iqr,
      outliers: box.outliers,
      outlierCount: box.outlierCount
    }
  };
}

function buildBoxplotOutlierTooltip(
  outlier: ComputedBoxplotOutlierModel,
  ctx: ChartRenderContext<any>,
  circleEl: SVGCircleElement,
  outlierLabel: string
): ItemTooltipContent {
  const { i18n } = ctx;
  const fmt = (val: number) => formatGroupedNumber(val, i18n);
  const valueText = fmt(outlier.value);
  const medianText = fmt(outlier.median);
  const boundLabel = i18n.message(outlier.isBelow ? 'boxplotLowerWhisker' : 'boxplotUpperWhisker');
  const boundValue = outlier.isBelow ? outlier.min : outlier.max;
  const badge = outlier.isAbove
    ? i18n.message('boxplotAboveUpperWhisker')
    : outlier.isBelow
      ? i18n.message('boxplotBelowLowerWhisker')
      : i18n.message('boxplotOutlier');

  const fallbackAnchor = resolveChartPointAnchor(
    ctx,
    outlier.cx,
    outlier.cy,
    outlier.radius * 2,
    outlier.radius * 2
  );

  return {
    title: i18n.message('boxplotOutlierTitle', { label: outlier.label }),
    label: outlierLabel,
    category: outlier.label,
    seriesId: outlier.label,
    value: outlier.value,
    formattedValue: valueText,
    color: outlier.color,
    badge,
    items: [
      {
        id: 'value',
        label: i18n.message('boxplotOutlierValue'),
        value: outlier.value,
        formattedValue: valueText,
        color: outlier.color
      },
      {
        id: 'median',
        label: i18n.message('boxplotCategoryMedian'),
        value: outlier.median,
        formattedValue: medianText,
        color: outlier.color
      },
      {
        id: 'whisker',
        label: boundLabel,
        value: boundValue,
        formattedValue: fmt(boundValue),
        color: outlier.color
      }
    ],
    anchor: resolveElementAnchor(circleEl, fallbackAnchor),
    datum: {
      ...outlier.datum,
      id: outlier.id,
      boxId: outlier.boxId,
      category: outlier.category,
      label: outlier.label,
      value: outlier.value,
      outlierIndex: outlier.outlierIndex,
      isAbove: outlier.isAbove,
      isBelow: outlier.isBelow,
      min: outlier.min,
      q1: outlier.q1,
      median: outlier.median,
      q3: outlier.q3,
      max: outlier.max,
      iqr: outlier.iqr
    }
  };
}

/**
 * Dumb Presentation Renderer for a single Box Plot item
 * (lower/upper whisker stems & end caps, Q1–Q3 IQR box, median line, and hit area).
 */
export function renderBoxplotBoxItem(
  box: ComputedBoxplotItemModel,
  ctx: ChartRenderContext<any>,
  initial = true
): SVGGElement {
  const group = document.createElementNS(SVG_NS, 'g');
  group.setAttribute('class', 'mc-boxplot-item');
  group.setAttribute('data-item-component', 'mc-boxplot-item');
  group.setAttribute('data-box-id', box.id);
  group.setAttribute('data-category', box.label);
  group.setAttribute('data-layout', box.isHorizontal ? 'horizontal' : 'vertical');

  // Expanded invisible hit area spanning the full min-to-max whisker extent
  const hitRect = document.createElementNS(SVG_NS, 'rect');
  hitRect.setAttribute('class', 'mc-boxplot-hit');
  hitRect.setAttribute('x', String(box.hitRect.x));
  hitRect.setAttribute('y', String(box.hitRect.y));
  hitRect.setAttribute('width', String(box.hitRect.width));
  hitRect.setAttribute('height', String(box.hitRect.height));
  hitRect.setAttribute('fill', 'transparent');
  hitRect.setAttribute('pointer-events', 'all');

  const createLine = (
    cls: string,
    seg: { x1: number; y1: number; x2: number; y2: number },
    strokeWidth: number
  ): SVGLineElement => {
    const line = document.createElementNS(SVG_NS, 'line');
    line.setAttribute('class', cls);
    line.setAttribute('x1', String(seg.x1));
    line.setAttribute('y1', String(seg.y1));
    line.setAttribute('x2', String(seg.x2));
    line.setAttribute('y2', String(seg.y2));
    line.setAttribute('stroke', box.borderColor);
    line.setAttribute('stroke-width', String(strokeWidth));
    line.setAttribute('stroke-linecap', 'round');
    return line;
  };

  const lowerStem = createLine(
    'mc-boxplot-whisker mc-boxplot-whisker-lower',
    box.lowerStem,
    box.whiskerWidth
  );
  const upperStem = createLine(
    'mc-boxplot-whisker mc-boxplot-whisker-upper',
    box.upperStem,
    box.whiskerWidth
  );
  const lowerCap = createLine(
    'mc-boxplot-cap mc-boxplot-cap-lower',
    box.lowerCap,
    box.whiskerWidth
  );
  const upperCap = createLine(
    'mc-boxplot-cap mc-boxplot-cap-upper',
    box.upperCap,
    box.whiskerWidth
  );

  // Q1–Q3 Interquartile Range (IQR) Box
  const resolvedFill =
    ctx.resolveFill?.({
      id: box.id,
      seriesId: box.label,
      category: box.label,
      index: box.index,
      value: box.median,
      color: box.color,
      chartType: 'boxplot',
      target: 'item',
      datum: box.datum
    }) ?? box.color;

  const boxRect = document.createElementNS(SVG_NS, 'rect');
  boxRect.setAttribute('class', 'mc-boxplot-box');
  boxRect.setAttribute('x', String(box.boxX));
  boxRect.setAttribute('y', String(box.boxY));
  boxRect.setAttribute('width', String(box.boxWidth));
  boxRect.setAttribute('height', String(box.boxHeight));
  boxRect.setAttribute('rx', String(box.borderRadius));
  boxRect.setAttribute('fill', resolvedFill);
  boxRect.setAttribute('fill-opacity', String(box.fillOpacity));
  boxRect.setAttribute('stroke', box.borderColor);
  boxRect.setAttribute('stroke-width', String(box.borderWidth));

  // Prominent Median Line inside the IQR box
  const medianLine = createLine(
    'mc-boxplot-median',
    box.medianLine,
    box.medianWidth
  );

  if (box.threshold.matched) {
    group.setAttribute('data-threshold-matched', 'true');
    if (box.threshold.style.strokeDasharray) {
      boxRect.setAttribute('stroke-dasharray', box.threshold.style.strokeDasharray);
    }
    if (box.threshold.style.opacity !== undefined) {
      group.setAttribute('opacity', String(box.threshold.style.opacity));
    }
  }

  group.append(hitRect, lowerStem, upperStem, lowerCap, upperCap, boxRect, medianLine);

  const interactive = ctx.isInteractive !== false;
  if (interactive) {
    group.style.cursor = 'pointer';
    boxRect.style.transition =
      'fill-opacity 140ms ease, stroke-width 140ms ease, filter 140ms ease';
    medianLine.style.transition = 'stroke-width 140ms ease';
  }

  const fallbackAnchor = {
    left: ctx.margin.left + box.boxX,
    top: ctx.margin.top + box.boxY,
    width: box.boxWidth,
    height: box.boxHeight,
    relative: true
  };

  ctx.decorateAriaItem(group, {
    type: 'boxplot-box',
    index: box.index,
    total: box.total,
    id: box.id,
    label: box.label,
    category: box.label,
    seriesId: box.label,
    value: box.median,
    formattedValue: formatGroupedNumber(box.median, ctx.i18n),
    color: box.borderColor,
    anchor: fallbackAnchor,
    datum: {
      id: box.id,
      category: box.category,
      label: box.label,
      min: box.min,
      q1: box.q1,
      median: box.median,
      q3: box.q3,
      max: box.max,
      iqr: box.iqr,
      outliers: box.outliers,
      outlierCount: box.outlierCount
    }
  });

  if (initial) {
    ctx.animateItem(group, {
      type: box.isHorizontal ? 'bar-horizontal' : 'bar-vertical',
      index: box.index,
      originX: box.isHorizontal ? box.medianLine.x1 : box.bandCenter,
      originY: box.isHorizontal ? box.bandCenter : box.medianLine.y1
    });
  } else {
    group.setAttribute('data-animated', 'false');
  }

  if (interactive) {
    const hoverFillOpacity = Math.min(0.85, box.fillOpacity + 0.18);
    const setHovered = (hovered: boolean) => {
      boxRect.setAttribute(
        'fill-opacity',
        String(hovered ? hoverFillOpacity : box.fillOpacity)
      );
      boxRect.setAttribute(
        'stroke-width',
        String(hovered ? box.borderWidth + 0.75 : box.borderWidth)
      );
      medianLine.setAttribute(
        'stroke-width',
        String(hovered ? box.medianWidth + 0.75 : box.medianWidth)
      );
      boxRect.style.filter = hovered ? 'brightness(1.08)' : '';
    };

    const getTooltipContent = () => buildBoxplotTooltip(box, ctx, boxRect);
    registerItemTooltipContent(group, getTooltipContent);
    group.addEventListener('mouseenter', (e) => {
      setHovered(true);
      ctx.showTooltip(getTooltipContent(), e.clientX, e.clientY);
    });
    group.addEventListener('mouseleave', () => {
      setHovered(false);
      ctx.hideTooltip();
    });
    group.addEventListener('focus', () => setHovered(true));
    group.addEventListener('blur', () => setHovered(false));
  }

  ctx.registerEventTarget(group, {
    target: 'boxplotBox',
    category: 'item',
    id: box.id,
    data: {
      id: box.id,
      category: box.category,
      label: box.label,
      min: box.min,
      q1: box.q1,
      median: box.median,
      q3: box.q3,
      max: box.max,
      iqr: box.iqr,
      value: box.median,
      outliers: box.outliers,
      outlierCount: box.outlierCount,
      index: box.index,
      count: box.total,
      color: box.borderColor,
      datum: box.datum
    }
  });

  return group;
}

/**
 * Dumb Presentation Renderer for an individual Box Plot outlier point.
 */
export function renderBoxplotOutlierItem(
  outlier: ComputedBoxplotOutlierModel,
  ctx: ChartRenderContext<any>,
  initial = true
): SVGCircleElement {
  const circle = document.createElementNS(SVG_NS, 'circle');
  circle.setAttribute('class', 'mc-boxplot-outlier');
  circle.setAttribute('data-item-component', 'mc-boxplot-outlier');
  circle.setAttribute('data-outlier-id', outlier.id);
  circle.setAttribute('data-box-id', outlier.boxId);
  circle.setAttribute('data-category', outlier.label);
  circle.setAttribute('data-value', String(outlier.value));
  circle.setAttribute('cx', String(outlier.cx));
  circle.setAttribute('cy', String(outlier.cy));
  circle.setAttribute('r', String(outlier.radius));
  circle.setAttribute('fill', ctx.theme.background);
  circle.setAttribute('stroke', outlier.color);
  circle.setAttribute('stroke-width', '1.75');

  const interactive = ctx.isInteractive !== false;
  if (interactive) {
    circle.style.cursor = 'pointer';
    circle.style.transition = 'r 120ms ease, stroke-width 120ms ease, fill 120ms ease';
  }

  const fallbackAnchor = {
    left: ctx.margin.left + outlier.cx - outlier.radius,
    top: ctx.margin.top + outlier.cy - outlier.radius,
    width: outlier.radius * 2,
    height: outlier.radius * 2,
    relative: true
  };

  const outlierLabel = ctx.i18n.message('boxplotOutlierLabel', { label: outlier.label });
  ctx.decorateAriaItem(circle, {
    type: 'boxplot-outlier',
    index: outlier.index,
    total: outlier.total,
    id: outlier.id,
    label: outlierLabel,
    category: outlier.label,
    seriesId: outlier.label,
    value: outlier.value,
    formattedValue: formatGroupedNumber(outlier.value, ctx.i18n),
    color: outlier.color,
    anchor: fallbackAnchor,
    datum: {
      id: outlier.id,
      boxId: outlier.boxId,
      category: outlier.category,
      label: outlier.label,
      value: outlier.value,
      outlierIndex: outlier.outlierIndex,
      isAbove: outlier.isAbove,
      isBelow: outlier.isBelow,
      min: outlier.min,
      q1: outlier.q1,
      median: outlier.median,
      q3: outlier.q3,
      max: outlier.max,
      iqr: outlier.iqr
    }
  });

  if (initial) {
    ctx.animateItem(circle, {
      type: 'point-pop',
      index: outlier.index,
      originX: outlier.cx,
      originY: outlier.cy,
      targetRadius: outlier.radius
    });
  } else {
    circle.setAttribute('data-animated', 'false');
  }

  if (interactive) {
    const setHovered = (hovered: boolean) => {
      circle.setAttribute(
        'r',
        String(hovered ? outlier.radius + 1.5 : outlier.radius)
      );
      circle.setAttribute('stroke-width', hovered ? '2.5' : '1.75');
      circle.setAttribute('fill', hovered ? outlier.color : ctx.theme.background);
    };

    const getTooltipContent = () => buildBoxplotOutlierTooltip(outlier, ctx, circle, outlierLabel);
    registerItemTooltipContent(circle, getTooltipContent);
    circle.addEventListener('mouseenter', (e) => {
      setHovered(true);
      ctx.showTooltip(getTooltipContent(), e.clientX, e.clientY);
    });
    circle.addEventListener('mouseleave', () => {
      setHovered(false);
      ctx.hideTooltip();
    });
    circle.addEventListener('focus', () => setHovered(true));
    circle.addEventListener('blur', () => setHovered(false));
  }

  ctx.registerEventTarget(circle, {
    target: 'boxplotOutlier',
    category: 'item',
    id: outlier.id,
    data: {
      id: outlier.id,
      boxId: outlier.boxId,
      category: outlier.category,
      label: outlierLabel,
      value: outlier.value,
      outlierIndex: outlier.outlierIndex,
      isAbove: outlier.isAbove,
      isBelow: outlier.isBelow,
      min: outlier.min,
      q1: outlier.q1,
      median: outlier.median,
      q3: outlier.q3,
      max: outlier.max,
      iqr: outlier.iqr,
      index: outlier.index,
      count: outlier.total,
      color: outlier.color,
      datum: outlier.datum
    }
  });

  return circle;
}

export class MCBoxplotItem extends HTMLElementBase {}
export class MCBoxplotOutlierItem extends HTMLElementBase {}
