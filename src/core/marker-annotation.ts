import { createChartI18n, physicalTextAnchor } from './i18n';
import type {
  ChartRenderContext,
  CustomLabelRenderer,
  LabelDescriptor,
  LabelPadding,
  LabelStyleOverride,
  MarkerAnnotationPosition,
  MarkerConfig,
  ResolvedMarker,
  TooltipConfig
} from './types';

const SVG_NS = 'http://www.w3.org/2000/svg';

export interface ResolvedMarkerAnnotation {
  text: string;
  icon?: string | SVGElement | HTMLElement;
  position: MarkerAnnotationPosition;
  padding: number;
  offsetX: number;
  offsetY: number;
  color?: string;
  background?: string;
  borderColor?: string;
  borderRadius?: number;
  fontSize?: number;
  fontWeight?: string | number;
  fontFamily?: string;
  labelPadding?: LabelPadding;
  formatter?: LabelStyleOverride['formatter'];
  renderer?: CustomLabelRenderer;
  enableTooltip: boolean;
  tooltipText?: string;
  tooltipConfig?: TooltipConfig<ResolvedMarker>;
}

/**
 * Resolves a marker's optional outside `annotation` into a normalized descriptor.
 * Returns `null` when the marker has no annotation configured.
 */
export function resolveMarkerAnnotation(
  marker: MarkerConfig
): ResolvedMarkerAnnotation | null {
  const raw = marker.annotation;
  if (!raw) return null;

  const axis = marker.axis ?? 'y';
  const defaultPos: MarkerAnnotationPosition = axis === 'x' ? 'top' : 'right';

  if (typeof raw === 'string') {
    const text = raw.trim();
    if (!text) return null;
    return {
      text,
      position: defaultPos,
      padding: 8,
      offsetX: 0,
      offsetY: 0,
      enableTooltip: true
    };
  }

  const text = raw.text !== undefined ? String(raw.text) : raw.icon ? '' : (marker.label ?? '');
  if (!text && !raw.icon) return null;

  const rawTip = raw.tooltip;
  const tooltipConfig =
    typeof rawTip === 'object' && rawTip !== null ? rawTip : undefined;
  const enableTooltip =
    raw.enableTooltip === false ||
    rawTip === false ||
    tooltipConfig?.enabled === false
      ? false
      : true;

  return {
    text,
    icon: raw.icon,
    position: raw.position ?? defaultPos,
    padding:
      raw.padding !== undefined && Number.isFinite(raw.padding)
        ? Math.max(0, raw.padding)
        : 8,
    offsetX: raw.offsetX ?? 0,
    offsetY: raw.offsetY ?? 0,
    color: raw.color,
    background: raw.background,
    borderColor: raw.borderColor,
    borderRadius: raw.borderRadius,
    fontSize: raw.fontSize,
    fontWeight: raw.fontWeight,
    fontFamily: raw.fontFamily,
    labelPadding: raw.labelPadding,
    formatter: raw.formatter,
    renderer: raw.renderer,
    enableTooltip,
    tooltipText: typeof rawTip === 'string' ? rawTip : undefined,
    tooltipConfig
  };
}

/**
 * Renders an outside marker annotation (icon and/or text) placed at the plot
 * edge where the mark line/area reaches (`left`, `right`, `top`, or `bottom`),
 * with interactive hover and keyboard focus tooltip support (enabled by default).
 */
export function renderMarkerAnnotation(
  marker: ResolvedMarker,
  ctx: ChartRenderContext<any>,
  parentG: SVGGElement,
  bounds: { posPx?: number; minP?: number; maxP?: number }
): void {
  const ann = resolveMarkerAnnotation(marker);
  if (!ann) return;
  const i18n = ctx.i18n ?? createChartI18n();

  const isArea = marker.type === 'area';
  const minP = bounds.minP ?? bounds.posPx ?? 0;
  const maxP = bounds.maxP ?? bounds.posPx ?? 0;
  const centerP = isArea ? (minP + maxP) / 2 : bounds.posPx ?? 0;

  let x = 0;
  let y = 0;
  let anchor: NonNullable<LabelDescriptor['anchor']> = 'middle';
  let baseline: NonNullable<LabelDescriptor['baseline']> = 'middle';

  if (marker.axis === 'y') {
    switch (ann.position) {
      case 'left':
        x = -ann.padding;
        y = centerP;
        anchor = 'end';
        baseline = 'middle';
        break;
      case 'right':
        x = ctx.innerWidth + ann.padding;
        y = centerP;
        anchor = 'start';
        baseline = 'middle';
        break;
      case 'top':
        x = ctx.innerWidth / 2;
        y = -ann.padding;
        anchor = 'middle';
        baseline = 'alphabetic';
        break;
      case 'bottom':
        x = ctx.innerWidth / 2;
        y = ctx.innerHeight + ann.padding;
        anchor = 'middle';
        baseline = 'hanging';
        break;
    }
  } else {
    switch (ann.position) {
      case 'top':
        x = centerP;
        y = -ann.padding;
        anchor = 'middle';
        baseline = 'alphabetic';
        break;
      case 'bottom':
        x = centerP;
        y = ctx.innerHeight + ann.padding;
        anchor = 'middle';
        baseline = 'hanging';
        break;
      case 'left':
        x = -ann.padding;
        y = ctx.innerHeight / 2;
        anchor = 'end';
        baseline = 'middle';
        break;
      case 'right':
        x = ctx.innerWidth + ann.padding;
        y = ctx.innerHeight / 2;
        anchor = 'start';
        baseline = 'middle';
        break;
    }
  }

  x += ann.offsetX;
  y += ann.offsetY;

  const accent = marker.stroke || marker.fill || '#ef4444';
  const annG = document.createElementNS(SVG_NS, 'g');
  annG.setAttribute(
    'class',
    `mc-marker-annotation mc-marker-annotation--${ann.position}`
  );
  const interactiveAnn = ctx.isInteractive !== false && ann.enableTooltip;
  const focusableAnn = interactiveAnn && ctx.ariaConfig.isFocusable;

  annG.setAttribute('data-marker-id', marker.id);
  annG.setAttribute('data-annotation-position', ann.position);
  if (ctx.isInteractive !== false) {
    annG.setAttribute('role', 'note');
    annG.setAttribute(
      'aria-label',
      ann.text || marker.label || i18n.message('markerAnnotation', { label: marker.id })
    );
  }
  if (interactiveAnn) {
    if (focusableAnn) {
      annG.setAttribute('tabindex', '0');
    }
    annG.setAttribute('pointer-events', 'auto');
    annG.style.pointerEvents = 'auto';
    annG.style.cursor = 'pointer';
  } else {
    annG.setAttribute('pointer-events', 'none');
    annG.style.pointerEvents = 'none';
    annG.style.cursor = 'default';
  }
  annG.style.outline = 'none';

  const annFontSize = ann.fontSize ?? Math.max(10, ctx.theme.fontSize - 1);
  const annFontWeight = ann.fontWeight ?? 600;
  const annDescriptor: LabelDescriptor = {
    id: `marker-annotation-${marker.id}`,
    text: ann.text,
    x,
    y,
    type: 'marker',
    anchor,
    baseline,
    fontSize: annFontSize,
    fontWeight: annFontWeight,
    fontFamily: ann.fontFamily,
    color:
      ann.color ??
      (ctx.theme.mode === 'dark' ? '#fecdd3' : accent),
    ...(ann.background ? { background: ann.background } : {}),
    ...(ann.borderColor ? { borderColor: ann.borderColor } : {}),
    ...(ann.borderRadius !== undefined ? { borderRadius: ann.borderRadius } : {}),
    ...(ann.labelPadding ? { padding: ann.labelPadding } : {}),
    ...(ann.renderer ? { renderer: ann.renderer } : {}),
    enableTooltip: ann.enableTooltip ? false : undefined,
    icon: ann.icon,
    datum: marker
  };
  if (typeof ann.formatter === 'function') {
    annDescriptor.text = ann.formatter(annDescriptor.text, annDescriptor);
  }

  // Transparent hover hit-area so boxless annotation text/icons remain easy to hover
  if (interactiveAnn) {
    const measured = ctx.measureText(annDescriptor.text, annDescriptor);
    const hitW = Math.max(18, measured.boxWidth + 8);
    const hitH = Math.max(18, measured.boxHeight + 6);
    const hitX =
      anchor === 'end'
        ? x - hitW + 4
        : anchor === 'middle'
        ? x - hitW / 2
        : x - 4;
    const hitY =
      baseline === 'hanging'
        ? y - 3
        : baseline === 'alphabetic'
        ? y - hitH + 3
        : y - hitH / 2;
    const hitRect = document.createElementNS(SVG_NS, 'rect');
    hitRect.setAttribute('class', 'mc-marker-annotation-hit');
    hitRect.setAttribute('x', String(hitX));
    hitRect.setAttribute('y', String(hitY));
    hitRect.setAttribute('width', String(hitW));
    hitRect.setAttribute('height', String(hitH));
    hitRect.setAttribute('rx', '4');
    hitRect.setAttribute('fill', 'transparent');
    annG.appendChild(hitRect);
  }

  ctx.renderLabel(annG, {
    ...annDescriptor,
    anchor: physicalTextAnchor(annDescriptor.anchor ?? 'middle', i18n.direction)
  });

  ctx.registerEventTarget(annG, {
    target: 'marker',
    category: 'marker',
    id: marker.id,
    data: {
      id: marker.id,
      type: marker.type,
      axis: marker.axis,
      part: 'annotation',
      label: ann.text || marker.label || marker.id,
      value: marker.value,
      from: marker.from,
      to: marker.to,
      condition: marker.condition,
      matchedCount: marker.matchedItems.length,
      matchedItems: marker.matchedItems,
      marker
    }
  });

  if (interactiveAnn) {
    const formatValue = (value: number | string): string => typeof value === 'number'
      ? i18n.formatNumber(value, { useGrouping: false, maximumFractionDigits: 20 })
      : value;
    const valueDisplay =
      marker.type === 'area'
        ? `${marker.from ?? 0} – ${marker.to ?? 0}`
        : marker.value ?? '';
    const formattedValue = marker.type === 'area'
      ? `${formatValue(marker.from ?? 0)} – ${formatValue(marker.to ?? 0)}`
      : formatValue(marker.value ?? '');
    const conditionBadge =
      typeof marker.condition === 'string'
        ? i18n.message('condition', { condition: `${marker.condition}${
            marker.type === 'area'
              ? ` (${formatValue(marker.from ?? 0)}–${formatValue(marker.to ?? 0)})`
              : marker.value !== undefined
              ? ` ${formatValue(marker.value)}`
              : ''
          }` })
        : undefined;

    const buildPayload = (source: 'pointer' | 'keyboard' = 'pointer') => {
      const r = annG.getBoundingClientRect();
      return {
        title: ann.text || marker.label || marker.id,
        label: marker.type === 'area' ? i18n.messages.areaMarker : i18n.messages.lineMarker,
        seriesId: marker.id,
        value: valueDisplay,
        formattedValue: ann.tooltipText ?? formattedValue,
        color: accent,
        badge: conditionBadge,
        datum: marker,
        source,
        anchor:
          r.width > 0 || r.height > 0
            ? {
                left: r.left,
                top: r.top,
                width: r.width,
                height: r.height,
                relative: false
              }
            : {
                left: ctx.margin.left + x,
                top: ctx.margin.top + y,
                width: 0,
                height: 0,
                relative: true
              }
      };
    };

    annG.addEventListener('mouseenter', (e) => {
      const me = e as MouseEvent;
      ctx.showTooltip(
        buildPayload('pointer'),
        me.clientX,
        me.clientY,
        ann.tooltipConfig
      );
    });
    annG.addEventListener('mousemove', (e) => {
      const me = e as MouseEvent;
      ctx.showTooltip(
        buildPayload('pointer'),
        me.clientX,
        me.clientY,
        ann.tooltipConfig
      );
    });
    annG.addEventListener('mouseleave', () => {
      ctx.hideTooltip();
    });
    if (focusableAnn) {
      annG.addEventListener('focus', () => {
        const rect = annG.getBoundingClientRect();
        ctx.showTooltip(
          buildPayload('keyboard'),
          rect.left + rect.width / 2,
          rect.top,
          { ...(ann.tooltipConfig ?? {}), position: 'item' }
        );
      });
      annG.addEventListener('blur', () => {
        ctx.hideTooltip();
      });
      annG.addEventListener('keydown', (e) => {
        if ((e as KeyboardEvent).key === 'Escape') {
          ctx.hideTooltip();
        }
      });
    }
  }

  parentG.appendChild(annG);
}
