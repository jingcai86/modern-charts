import { HTMLElementBase } from '../../core/dom';
import type { ChartI18n } from '../../core/i18n';
import { resolveChartPointAnchor } from '../../core/tooltip-anchor';
import type { ChartRenderContext, TooltipItemEntry } from '../../core/types';
import {
  computeChordFocusSet,
  type ChordChartModel,
  type ComputedChordArcModel,
  type ComputedChordRibbonModel
} from '../../models/chord.model';

const SVG_NS = 'http://www.w3.org/2000/svg';

function formatChordValue(value: number, i18n: ChartI18n): string {
  return Number.isFinite(value)
    ? i18n.formatNumber(value, { maximumFractionDigits: 20 })
    : String(value);
}

export function applyChordFocusHighlight(
  ctx: ChartRenderContext<any>,
  target: { kind: 'arc' | 'ribbon'; id: string }
): void {
  const model = ctx.state?.model as ChordChartModel | undefined;
  if (!model) return;
  const { activeArcIds, activeRibbonIds } = computeChordFocusSet(model, target);
  const root = ctx.rootGroup;

  root.querySelectorAll<SVGPathElement>('.mc-chord-arc').forEach((arcEl) => {
    const arcId = arcEl.getAttribute('data-id') ?? '';
    const isActive = activeArcIds.has(arcId);
    arcEl.setAttribute('data-focus-state', isActive ? 'active' : 'dimmed');
    arcEl.style.opacity = isActive ? '1' : '0.28';
  });

  root.querySelectorAll<SVGPathElement>('.mc-chord-ribbon').forEach((ribbonEl) => {
    const ribbonId = ribbonEl.getAttribute('data-ribbon-id') ?? '';
    const isActive = activeRibbonIds.has(ribbonId);
    const nextOpacity = String(
      isActive ? model.activeRibbonOpacity : model.inactiveRibbonOpacity
    );
    ribbonEl.setAttribute('data-focus-state', isActive ? 'active' : 'dimmed');
    ribbonEl.setAttribute('fill-opacity', nextOpacity);
    ribbonEl.setAttribute('stroke-opacity', nextOpacity);
  });
}

export function clearChordFocusHighlight(ctx: ChartRenderContext<any>): void {
  const model = ctx.state?.model as ChordChartModel | undefined;
  const fallbackOpacity = String(model?.ribbonOpacity ?? 0.55);
  const root = ctx.rootGroup;

  root.querySelectorAll<SVGPathElement>('.mc-chord-arc').forEach((arcEl) => {
    arcEl.removeAttribute('data-focus-state');
    arcEl.style.opacity = '';
  });

  root.querySelectorAll<SVGPathElement>('.mc-chord-ribbon').forEach((ribbonEl) => {
    const baseOpacity = ribbonEl.getAttribute('data-base-opacity') ?? fallbackOpacity;
    ribbonEl.removeAttribute('data-focus-state');
    ribbonEl.setAttribute('fill-opacity', baseOpacity);
    ribbonEl.setAttribute('stroke-opacity', baseOpacity);
  });
}

function showChordArcTooltip(
  arc: ComputedChordArcModel,
  ctx: ChartRenderContext<any>,
  event: MouseEvent
): void {
  const model = ctx.state?.model as ChordChartModel | undefined;
  const cx = model?.cx ?? ctx.innerWidth / 2;
  const cy = model?.cy ?? ctx.innerHeight / 2;
  const anchor = resolveChartPointAnchor(
    ctx,
    cx + arc.centroid[0],
    cy + arc.centroid[1],
    16,
    16
  );
  const items: TooltipItemEntry[] = [
    {
      id: `${arc.id}-out`,
      label: ctx.i18n.message('chordOutgoing'),
      value: arc.outgoingTotal,
      formattedValue: formatChordValue(arc.outgoingTotal, ctx.i18n),
      color: arc.color
    },
    {
      id: `${arc.id}-in`,
      label: ctx.i18n.message('chordIncoming'),
      value: arc.incomingTotal,
      formattedValue: formatChordValue(arc.incomingTotal, ctx.i18n),
      color: arc.color
    }
  ];

  ctx.showTooltip(
    {
      title: arc.key,
      label: ctx.i18n.messages.totalFlow,
      seriesId: arc.id,
      value: arc.value,
      formattedValue: formatChordValue(arc.value, ctx.i18n),
      color: arc.color,
      percentage: arc.percentage,
      items,
      anchor,
      datum: {
        id: arc.id,
        key: arc.key,
        value: arc.value,
        outgoingTotal: arc.outgoingTotal,
        incomingTotal: arc.incomingTotal,
        percentage: arc.percentage
      }
    },
    event.clientX,
    event.clientY
  );
}

function showChordRibbonTooltip(
  ribbon: ComputedChordRibbonModel,
  ctx: ChartRenderContext<any>,
  event: MouseEvent
): void {
  const model = ctx.state?.model as ChordChartModel | undefined;
  const cx = model?.cx ?? ctx.innerWidth / 2;
  const cy = model?.cy ?? ctx.innerHeight / 2;
  const anchor = resolveChartPointAnchor(
    ctx,
    cx + ribbon.midPoint[0],
    cy + ribbon.midPoint[1],
    16,
    16
  );

  const srcFmt = formatChordValue(ribbon.sourceValue, ctx.i18n);
  const tgtFmt = formatChordValue(ribbon.targetValue, ctx.i18n);
  const isBilateral =
    !ribbon.directed &&
    !ribbon.isSelfLoop &&
    ribbon.sourceValue > 0 &&
    ribbon.targetValue > 0;

  if (isBilateral) {
    const items: TooltipItemEntry[] = [
      {
        id: `${ribbon.id}-fwd`,
        label: `${ribbon.source.key} → ${ribbon.target.key}`,
        value: ribbon.sourceValue,
        formattedValue: srcFmt,
        color: ribbon.source.color
      },
      {
        id: `${ribbon.id}-rev`,
        label: `${ribbon.target.key} → ${ribbon.source.key}`,
        value: ribbon.targetValue,
        formattedValue: tgtFmt,
        color: ribbon.target.color
      }
    ];
    ctx.showTooltip(
      {
        title: `${ribbon.source.key} ↔ ${ribbon.target.key}`,
        label: ctx.i18n.messages.flow,
        seriesId: ribbon.source.id,
        category: ribbon.target.id,
        value: ribbon.value,
        formattedValue: `${ribbon.source.key} → ${ribbon.target.key}: ${srcFmt}, ${ribbon.target.key} → ${ribbon.source.key}: ${tgtFmt}`,
        color: ribbon.color,
        items,
        anchor,
        datum: {
          id: ribbon.id,
          source: ribbon.source.key,
          target: ribbon.target.key,
          sourceValue: ribbon.sourceValue,
          targetValue: ribbon.targetValue,
          value: ribbon.value,
          isAsymmetric: ribbon.isAsymmetric,
          directed: ribbon.directed
        }
      },
      event.clientX,
      event.clientY
    );
    return;
  }

  ctx.showTooltip(
    {
      title: `${ribbon.source.key} → ${ribbon.target.key}`,
      label: ctx.i18n.messages.flow,
      seriesId: ribbon.source.id,
      category: ribbon.target.id,
      value: ribbon.sourceValue,
      formattedValue: srcFmt,
      color: ribbon.color,
      anchor,
      datum: {
        id: ribbon.id,
        source: ribbon.source.key,
        target: ribbon.target.key,
        sourceValue: ribbon.sourceValue,
        targetValue: ribbon.targetValue,
        value: ribbon.value,
        isAsymmetric: ribbon.isAsymmetric,
        directed: ribbon.directed
      }
    },
    event.clientX,
    event.clientY
  );
}

/**
 * Dumb Presentation Renderer for a single Chord Ribbon Flow Item.
 */
export function renderChordRibbonItem(
  ribbon: ComputedChordRibbonModel,
  ctx: ChartRenderContext<any>,
  defs?: Element | null,
  initial = true
): SVGPathElement {
  const customFill =
    ctx.resolveFill?.({
      id: ribbon.id,
      seriesId: ribbon.source.id,
      category: ribbon.target.id,
      index: ribbon.index,
      value: ribbon.value,
      color: ribbon.color,
      chartType: 'chord',
      target: 'link',
      datum: {
        id: ribbon.id,
        source: ribbon.source.key,
        target: ribbon.target.key,
        sourceValue: ribbon.sourceValue,
        targetValue: ribbon.targetValue,
        value: ribbon.value
      }
    }) ?? ribbon.color;
  const hasCustomFill = customFill !== ribbon.color;
  const shouldUseGradient =
    !hasCustomFill &&
    ribbon.colorMode === 'gradient' &&
    !ribbon.isSelfLoop &&
    Boolean(defs);

  if (shouldUseGradient && defs) {
    const grad = document.createElementNS(SVG_NS, 'linearGradient');
    grad.setAttribute('id', ribbon.gradientId);
    grad.setAttribute('gradientUnits', 'userSpaceOnUse');
    grad.setAttribute('x1', String(ribbon.sx));
    grad.setAttribute('y1', String(ribbon.sy));
    grad.setAttribute('x2', String(ribbon.tx));
    grad.setAttribute('y2', String(ribbon.ty));

    const s1 = document.createElementNS(SVG_NS, 'stop');
    s1.setAttribute('offset', '0%');
    s1.setAttribute('stop-color', ribbon.source.color);

    const s2 = document.createElementNS(SVG_NS, 'stop');
    s2.setAttribute('offset', '100%');
    s2.setAttribute('stop-color', ribbon.target.color);

    grad.append(s1, s2);
    defs.appendChild(grad);
  }

  const paint = hasCustomFill
    ? customFill
    : shouldUseGradient
      ? `url(#${ribbon.gradientId})`
      : ribbon.color;

  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('class', 'mc-chord-ribbon');
  path.setAttribute('data-item-component', 'mc-chord-ribbon-item');
  path.setAttribute('data-ribbon-id', ribbon.id);
  path.setAttribute('data-source', ribbon.source.id);
  path.setAttribute('data-target', ribbon.target.id);
  path.setAttribute('data-directed', String(ribbon.directed));
  path.setAttribute('data-base-opacity', String(ribbon.opacity));
  path.setAttribute('d', ribbon.pathD);
  path.setAttribute('fill', paint);
  path.setAttribute('fill-opacity', String(ribbon.opacity));
  path.setAttribute('stroke', paint);
  path.setAttribute('stroke-width', '0.5');
  path.setAttribute('stroke-opacity', String(ribbon.opacity));

  const interactive = ctx.isInteractive !== false;
  if (interactive) {
    path.style.cursor = 'pointer';
    path.style.transition = 'fill-opacity 150ms ease, stroke-opacity 150ms ease';
  }

  const model = ctx.state?.model as ChordChartModel | undefined;
  const cx = model?.cx ?? ctx.innerWidth / 2;
  const cy = model?.cy ?? ctx.innerHeight / 2;
  const isBilateral =
    !ribbon.directed &&
    !ribbon.isSelfLoop &&
    ribbon.sourceValue > 0 &&
    ribbon.targetValue > 0;
  const ariaFormattedValue = isBilateral
    ? `${formatChordValue(ribbon.sourceValue, ctx.i18n)} / ${formatChordValue(ribbon.targetValue, ctx.i18n)}`
    : formatChordValue(ribbon.sourceValue, ctx.i18n);

  ctx.decorateAriaItem(path, {
    type: 'chord-ribbon',
    index: ribbon.index,
    total: ribbon.totalRibbons,
    id: ribbon.id,
    label: isBilateral
      ? `${ribbon.source.key} ↔ ${ribbon.target.key}`
      : `${ribbon.source.key} → ${ribbon.target.key}`,
    source: ribbon.source.key,
    target: ribbon.target.key,
    value: ribbon.value,
    formattedValue: ariaFormattedValue,
    color: ribbon.color,
    anchor: {
      left: ctx.margin.left + cx + ribbon.midPoint[0] - 8,
      top: ctx.margin.top + cy + ribbon.midPoint[1] - 8,
      width: 16,
      height: 16,
      relative: true
    },
    datum: {
      id: ribbon.id,
      source: ribbon.source.key,
      target: ribbon.target.key,
      sourceValue: ribbon.sourceValue,
      targetValue: ribbon.targetValue,
      value: ribbon.value,
      isAsymmetric: ribbon.isAsymmetric,
      directed: ribbon.directed
    }
  });

  if (initial) ctx.animateItem(path, { type: 'area-fade', index: ribbon.index });
  else path.setAttribute('data-animated', 'false');

  if (interactive) {
    path.addEventListener('mouseenter', (e) => {
      applyChordFocusHighlight(ctx, { kind: 'ribbon', id: ribbon.id });
      showChordRibbonTooltip(ribbon, ctx, e);
    });
    path.addEventListener('mouseleave', () => {
      clearChordFocusHighlight(ctx);
      ctx.hideTooltip();
    });
    path.addEventListener('focus', () => {
      applyChordFocusHighlight(ctx, { kind: 'ribbon', id: ribbon.id });
    });
    path.addEventListener('blur', () => {
      clearChordFocusHighlight(ctx);
    });
  }

  ctx.registerEventTarget(path, {
    target: 'chordRibbon',
    category: 'item',
    id: ribbon.id,
    data: {
      id: ribbon.id,
      source: ribbon.source.key,
      sourceId: ribbon.source.id,
      target: ribbon.target.key,
      targetId: ribbon.target.id,
      sourceValue: ribbon.sourceValue,
      targetValue: ribbon.targetValue,
      value: ribbon.value,
      isAsymmetric: ribbon.isAsymmetric,
      directed: ribbon.directed,
      index: ribbon.index,
      count: ribbon.totalRibbons,
      color: ribbon.color
    }
  });

  return path;
}

/**
 * Dumb Presentation Renderer for a single Chord Category Arc Item.
 */
export function renderChordArcItem(
  arc: ComputedChordArcModel,
  ctx: ChartRenderContext<any>,
  initial = true
): SVGPathElement {
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('class', 'mc-chord-arc');
  path.setAttribute('data-item-component', 'mc-chord-arc-item');
  path.setAttribute('data-id', arc.id);
  path.setAttribute('data-key', arc.key);
  path.setAttribute('data-group-index', String(arc.groupIndex));
  path.setAttribute('d', arc.pathD);

  const arcFill =
    ctx.resolveFill?.({
      id: arc.id,
      seriesId: arc.id,
      category: arc.key,
      index: arc.index,
      value: arc.value,
      color: arc.color,
      chartType: 'chord',
      target: 'arc',
      datum: {
        id: arc.id,
        key: arc.key,
        value: arc.value,
        outgoingTotal: arc.outgoingTotal,
        incomingTotal: arc.incomingTotal
      }
    }) ?? arc.color;
  path.setAttribute('fill', arcFill);
  path.setAttribute('stroke', ctx.theme.background);
  path.setAttribute('stroke-width', String(arc.borderWidth));

  const interactive = ctx.isInteractive !== false;
  if (interactive) {
    path.style.cursor = 'pointer';
    path.style.transition = 'opacity 150ms ease, filter 150ms ease';
  }

  const model = ctx.state?.model as ChordChartModel | undefined;
  const cx = model?.cx ?? ctx.innerWidth / 2;
  const cy = model?.cy ?? ctx.innerHeight / 2;

  ctx.decorateAriaItem(path, {
    type: 'chord-arc',
    index: arc.index,
    total: arc.totalArcs,
    id: arc.id,
    label: arc.key,
    value: arc.value,
    formattedValue: formatChordValue(arc.value, ctx.i18n),
    percentage: arc.percentage,
    color: arc.color,
    anchor: {
      left: ctx.margin.left + cx + arc.centroid[0] - 8,
      top: ctx.margin.top + cy + arc.centroid[1] - 8,
      width: 16,
      height: 16,
      relative: true
    },
    datum: {
      id: arc.id,
      key: arc.key,
      value: arc.value,
      outgoingTotal: arc.outgoingTotal,
      incomingTotal: arc.incomingTotal,
      percentage: arc.percentage
    }
  });

  if (initial) ctx.animateItem(path, { type: 'arc-sweep', index: arc.index });
  else path.setAttribute('data-animated', 'false');

  if (interactive) {
    path.addEventListener('mouseenter', (e) => {
      path.style.filter = 'brightness(1.08)';
      applyChordFocusHighlight(ctx, { kind: 'arc', id: arc.id });
      showChordArcTooltip(arc, ctx, e);
    });
    path.addEventListener('mouseleave', () => {
      path.style.filter = 'none';
      clearChordFocusHighlight(ctx);
      ctx.hideTooltip();
    });
    path.addEventListener('focus', () => {
      applyChordFocusHighlight(ctx, { kind: 'arc', id: arc.id });
    });
    path.addEventListener('blur', () => {
      clearChordFocusHighlight(ctx);
    });
  }

  ctx.registerEventTarget(path, {
    target: 'chordArc',
    category: 'item',
    id: arc.id,
    data: {
      id: arc.id,
      key: arc.key,
      groupIndex: arc.groupIndex,
      value: arc.value,
      outgoingTotal: arc.outgoingTotal,
      incomingTotal: arc.incomingTotal,
      percentage: arc.percentage,
      startAngle: arc.startAngle,
      endAngle: arc.endAngle,
      index: arc.index,
      count: arc.totalArcs,
      color: arc.color
    }
  });

  return path;
}

export class MCChordArcItem extends HTMLElementBase {}
export class MCChordRibbonItem extends HTMLElementBase {}
