import { HTMLElementBase } from '../../core/dom';
import {
  resolveChartPointAnchor,
  resolveElementAnchor
} from '../../core/tooltip-anchor';
import type { ChartEventTargetRegistration, ChartI18n, ChartRenderContext } from '../../core/types';
import type {
  BumpChartModel,
  ComputedBumpPointModel,
  ComputedBumpSeriesModel
} from '../../models/bump.model';

const SVG_NS = 'http://www.w3.org/2000/svg';

function formatRank(rank: number, ctx: ChartRenderContext<any>): string {
  return `#${ctx.i18n.formatNumber(rank, { useGrouping: false })}`;
}

function buildTieBadge(pt: ComputedBumpPointModel, i18n: ChartI18n): string | undefined {
  if (!pt.isTied) return undefined;
  const peers = pt.tiedSeriesIds.filter((id) => id !== pt.seriesId);
  if (peers.length === 0) return undefined;
  return i18n.message('bumpTiedWith', { series: peers.join(', ') });
}

export function showBumpPointTooltip(
  pt: ComputedBumpPointModel,
  element: SVGElement | null,
  ctx: ChartRenderContext<any>,
  clientX: number,
  clientY: number
): void {
  if (!pt.defined || pt.rank === null) return;
  const model = ctx.state?.model as BumpChartModel | undefined;
  const activeRadius = (model?.activePointSize ?? pt.radius * 2) / 2;
  const formattedRank = formatRank(pt.rank, ctx);
  const stepLabel = String(pt.xValue);

  ctx.showTooltip(
    {
      title: pt.seriesId,
      label: stepLabel,
      seriesId: pt.seriesId,
      category: stepLabel,
      value: pt.rank,
      formattedValue: formattedRank,
      color: pt.color,
      badge: buildTieBadge(pt, ctx.i18n),
      anchor:
        (element ? resolveElementAnchor(element) : null) ??
        resolveChartPointAnchor(
          ctx,
          pt.px,
          pt.py,
          Math.max(12, activeRadius * 2),
          Math.max(12, activeRadius * 2)
        ),
      datum: {
        id: pt.id,
        seriesId: pt.seriesId,
        x: pt.xValue,
        y: pt.rank,
        rank: pt.rank,
        isTied: pt.isTied,
        tiedSeriesIds: pt.tiedSeriesIds,
        ...(pt.raw ?? {})
      }
    },
    clientX,
    clientY
  );
}

function findNearestDefinedPoint(
  series: ComputedBumpSeriesModel,
  ctx: ChartRenderContext<any>,
  event: MouseEvent
): ComputedBumpPointModel | null {
  const defined = series.points.filter((p) => p.defined);
  if (defined.length === 0) return null;

  const rect = ctx.svg.getBoundingClientRect();
  const hasRect = rect.width > 0;
  const localX = hasRect
    ? event.clientX - rect.left - ctx.margin.left
    : defined[0].px;

  let best = defined[0];
  let bestDist = Math.abs(best.px - localX);
  for (let i = 1; i < defined.length; i += 1) {
    const dist = Math.abs(defined[i].px - localX);
    if (dist < bestDist) {
      bestDist = dist;
      best = defined[i];
    }
  }
  return best;
}

/**
 * Highlights a single Bump series across lines, points, and start/end labels,
 * elevating the active series to the front and smoothly dimming inactive series.
 */
export function applyBumpSeriesHighlight(
  ctx: ChartRenderContext<any>,
  activeSeriesId: string
): void {
  const model = ctx.state?.model as BumpChartModel | undefined;
  if (!model) return;
  ctx.state.bumpWebGLFocus?.(activeSeriesId);
  const root = ctx.rootGroup;
  const linesLayer = root.querySelector('.mc-layer--lines');
  const pointsLayer = root.querySelector('.mc-layer--points');

  root.querySelectorAll<SVGPathElement>('.mc-bump-line').forEach((pathEl) => {
    const seriesId = pathEl.getAttribute('data-series-id') ?? '';
    const isActive = seriesId === activeSeriesId;
    pathEl.setAttribute('data-focus-state', isActive ? 'active' : 'dimmed');
    pathEl.setAttribute(
      'stroke-width',
      String(isActive ? model.activeLineWidth : model.inactiveLineWidth)
    );
    pathEl.setAttribute(
      'stroke-opacity',
      String(isActive ? 1 : model.inactiveOpacity)
    );
    if (isActive && linesLayer) {
      const container =
        pathEl.parentElement?.parentElement === linesLayer
          ? pathEl.parentElement
          : pathEl;
      if (container.parentElement === linesLayer) {
        linesLayer.appendChild(container);
      }
    }
  });

  root.querySelectorAll<SVGCircleElement>('.mc-bump-point').forEach((ptEl) => {
    const seriesId = ptEl.getAttribute('data-series-id') ?? '';
    const isActive = seriesId === activeSeriesId;
    ptEl.setAttribute('data-focus-state', isActive ? 'active' : 'dimmed');
    ptEl.setAttribute(
      'r',
      String((isActive ? model.activePointSize : model.inactivePointSize) / 2)
    );
    ptEl.style.opacity = String(isActive ? 1 : model.inactiveOpacity);
    if (isActive && pointsLayer) {
      const container =
        ptEl.parentElement?.parentElement === pointsLayer
          ? ptEl.parentElement
          : ptEl;
      if (container.parentElement === pointsLayer) {
        pointsLayer.appendChild(container);
      }
    }
  });

  root.querySelectorAll<SVGElement>('.mc-bump-label').forEach((labelEl) => {
    const seriesId = labelEl.getAttribute('data-series-id') ?? '';
    const isActive = seriesId === activeSeriesId;
    labelEl.setAttribute('data-focus-state', isActive ? 'active' : 'dimmed');
    labelEl.style.opacity = String(
      isActive ? 1 : Math.max(0.25, model.inactiveOpacity)
    );
  });
}

/**
 * Clears active series highlight across lines, points, and start/end labels.
 */
export function clearBumpSeriesHighlight(ctx: ChartRenderContext<any>): void {
  ctx.state.bumpWebGLFocus?.();
  const model = ctx.state?.model as BumpChartModel | undefined;
  const baseLineWidth = String(model?.lineWidth ?? 3);
  const basePointRadius = String((model?.pointSize ?? 10) / 2);
  const root = ctx.rootGroup;

  root.querySelectorAll<SVGPathElement>('.mc-bump-line').forEach((pathEl) => {
    pathEl.removeAttribute('data-focus-state');
    pathEl.setAttribute('stroke-width', baseLineWidth);
    pathEl.setAttribute('stroke-opacity', '1');
  });

  root.querySelectorAll<SVGCircleElement>('.mc-bump-point').forEach((ptEl) => {
    ptEl.removeAttribute('data-focus-state');
    ptEl.setAttribute('r', basePointRadius);
    ptEl.style.opacity = '';
  });

  root.querySelectorAll<SVGElement>('.mc-bump-label').forEach((labelEl) => {
    labelEl.removeAttribute('data-focus-state');
    labelEl.style.opacity = '';
  });
}

/**
 * Dumb Presentation Renderer for a single Bump Series trajectory path.
 */
export function renderBumpSeriesItem(
  series: ComputedBumpSeriesModel,
  ctx: ChartRenderContext<any>,
  initial = true
): SVGPathElement | null {
  if (!series.linePathD) return null;

  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('class', 'mc-bump-line');
  path.setAttribute('data-item-component', 'mc-bump-series-item');
  path.setAttribute('data-series-id', series.id);
  path.setAttribute('d', series.linePathD);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', series.color);
  path.setAttribute('stroke-width', String(series.strokeWidth));
  path.setAttribute('stroke-opacity', '1');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');

  const interactive = ctx.isInteractive !== false;
  if (interactive) {
    path.style.cursor = 'pointer';
    path.style.transition =
      'stroke-width 150ms ease, stroke-opacity 150ms ease';
  }

  if (initial) {
    ctx.animateItem(path, { type: 'line-draw', index: series.index });
  } else {
    path.setAttribute('data-animated', 'false');
  }

  ctx.registerEventTarget(path, buildBumpSeriesEventRegistration(series));

  if (interactive) {
    path.addEventListener('mouseenter', (e) => {
      applyBumpSeriesHighlight(ctx, series.id);
      const nearest = findNearestDefinedPoint(series, ctx, e as MouseEvent);
      if (nearest) {
        showBumpPointTooltip(
          nearest,
          path,
          ctx,
          (e as MouseEvent).clientX,
          (e as MouseEvent).clientY
        );
      }
    });
    path.addEventListener('mousemove', (e) => {
      const nearest = findNearestDefinedPoint(series, ctx, e as MouseEvent);
      if (nearest) {
        showBumpPointTooltip(
          nearest,
          path,
          ctx,
          (e as MouseEvent).clientX,
          (e as MouseEvent).clientY
        );
      }
    });
    path.addEventListener('mouseleave', () => {
      clearBumpSeriesHighlight(ctx);
      ctx.hideTooltip();
    });
  }

  return path;
}

/**
 * Dumb Presentation Renderer for a single Bump Rank Point marker.
 */
export function renderBumpPointItem(
  pt: ComputedBumpPointModel,
  ctx: ChartRenderContext<any>,
  initial = true,
  focusTarget = false
): SVGCircleElement {
  const circle = document.createElementNS(SVG_NS, 'circle');
  circle.setAttribute('class', 'mc-bump-point');
  circle.setAttribute('data-item-component', 'mc-bump-point-item');
  circle.setAttribute('data-series-id', pt.seriesId);
  circle.setAttribute('data-step', pt.xKey);
  circle.setAttribute('data-rank', String(pt.rank ?? ''));
  circle.setAttribute('data-point-index', String(pt.pointIndex));
  if (pt.isTied) {
    circle.setAttribute('data-tied', 'true');
    circle.setAttribute('data-tied-series', pt.tiedSeriesIds.join(','));
  }

  circle.setAttribute('cx', String(pt.px));
  circle.setAttribute('cy', String(pt.py));
  circle.setAttribute('r', String(pt.radius));
  const baseFill = focusTarget ? 'transparent' : ctx.theme.background;
  const baseStroke = focusTarget ? 'transparent' : pt.color;
  circle.setAttribute('fill', baseFill);
  circle.setAttribute('stroke', baseStroke);
  if (focusTarget) circle.setAttribute('pointer-events', 'none');
  circle.setAttribute('stroke-width', String(pt.borderWidth));

  const interactive = ctx.isInteractive !== false;
  if (interactive) {
    circle.style.cursor = 'pointer';
    circle.style.transition = 'opacity 150ms ease';
  }

  const formattedRank =
    pt.rank !== null ? formatRank(pt.rank, ctx) : '';
  const stepLabel = String(pt.xValue);
  const fallbackAnchor = {
    left: ctx.margin.left + pt.px - pt.radius,
    top: ctx.margin.top + pt.py - pt.radius,
    width: Math.max(8, pt.radius * 2),
    height: Math.max(8, pt.radius * 2),
    relative: true
  };

  ctx.decorateAriaItem(circle, {
    type: 'bump-point',
    index: pt.globalIndex,
    total: pt.totalPoints,
    id: pt.id,
    label: `${pt.seriesId} ${stepLabel}`,
    seriesId: pt.seriesId,
    category: stepLabel,
    value: pt.rank ?? undefined,
    formattedValue: formattedRank,
    color: pt.color,
    anchor: fallbackAnchor,
    datum: {
      id: pt.id,
      seriesId: pt.seriesId,
      x: pt.xValue,
      y: pt.rank,
      rank: pt.rank,
      value: pt.rank,
      isTied: pt.isTied,
      tiedSeriesIds: pt.tiedSeriesIds,
      ...(pt.raw ?? {})
    }
  });

  if (initial) {
    ctx.animateItem(circle, {
      type: 'point-pop',
      index: pt.globalIndex,
      originX: pt.px,
      originY: pt.py
    });
  } else {
    circle.setAttribute('data-animated', 'false');
  }

  ctx.registerEventTarget(circle, buildBumpPointEventRegistration(pt));

  if (interactive && !focusTarget) {
    circle.addEventListener('mouseenter', (e) => {
      applyBumpSeriesHighlight(ctx, pt.seriesId);
      circle.setAttribute('fill', pt.color);
      showBumpPointTooltip(
        pt,
        circle,
        ctx,
        (e as MouseEvent).clientX,
        (e as MouseEvent).clientY
      );
    });
    circle.addEventListener('mouseleave', () => {
      clearBumpSeriesHighlight(ctx);
      circle.setAttribute('fill', ctx.theme.background);
      ctx.hideTooltip();
    });
  }
  if (interactive) {
    circle.addEventListener('focus', () => {
      applyBumpSeriesHighlight(ctx, pt.seriesId);
      circle.setAttribute('fill', pt.color);
      circle.setAttribute('stroke', pt.color);
    });
    circle.addEventListener('blur', () => {
      clearBumpSeriesHighlight(ctx);
      circle.setAttribute('fill', baseFill);
      circle.setAttribute('stroke', baseStroke);
    });
  }

  return circle;
}

export function buildBumpSeriesEventRegistration(
  series: ComputedBumpSeriesModel
): ChartEventTargetRegistration {
  return {
    target: 'bumpSeries',
    category: 'item',
    id: series.id,
    data: {
      id: series.id,
      seriesId: series.id,
      index: series.index,
      count: series.definedCount,
      gapCount: series.gapCount,
      color: series.color,
      points: series.points.map((p) => ({
        x: p.xValue,
        y: p.rank,
        rank: p.rank,
        defined: p.defined,
        isTied: p.isTied,
        tiedSeriesIds: p.tiedSeriesIds
      }))
    }
  };
}

export function buildBumpPointEventRegistration(
  pt: ComputedBumpPointModel
): ChartEventTargetRegistration {
  return {
    target: 'bumpPoint',
    category: 'item',
    id: pt.id,
    data: {
      id: pt.id,
      seriesId: pt.seriesId,
      x: pt.xValue,
      y: pt.rank,
      rank: pt.rank,
      value: pt.rank,
      index: pt.globalIndex,
      pointIndex: pt.pointIndex,
      count: pt.totalPoints,
      total: pt.totalPoints,
      color: pt.color,
      isTied: pt.isTied,
      tiedSeriesIds: pt.tiedSeriesIds,
      position: { x: pt.px, y: pt.py },
      datum: pt.raw
    }
  };
}

export class MCBumpSeriesItem extends HTMLElementBase {}
export class MCBumpPointItem extends HTMLElementBase {}
