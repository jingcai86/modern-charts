import { recordLayerItem } from './chart-layers';
import { getChartTitleBand, getLegendSideWidthBudget } from './chart-layout';
import { createChartI18n } from './i18n';
import { computeLegendLayout } from './legend-layout';
import type {
  ChartMargin,
  ChartRenderContext,
  LegendItem,
  LegendType,
  ResolvedLegendConfig
} from './types';

const SVG_NS = 'http://www.w3.org/2000/svg';

export function renderLegendItems(
  ctx: ChartRenderContext<any>,
  combinedItems: LegendItem[],
  cfg: ResolvedLegendConfig,
  effectiveType: LegendType
): void {
  const i18n = ctx.i18n ?? createChartI18n();
  const isVertical = cfg.position === 'left' || cfg.position === 'right';
  const direction = i18n.direction;
  const innerClearance: ChartMargin =
    (ctx.state?.__legendInnerClearance as ChartMargin | undefined) ?? {
      top: 4,
      right: 8,
      bottom: 6,
      left: 8
    };

  const sideSlotWidth = isVertical
    ? Math.max(40, ctx.margin[cfg.position] - innerClearance[cfg.position] - 4)
    : ctx.innerWidth;
  const maxSwatchWidth = Math.max(
    cfg.swatchSize,
    combinedItems.some((item) => item.swatch === 'line') ? 16 : cfg.swatchSize
  );
  const sideColBudget = Math.min(
    sideSlotWidth,
    getLegendSideWidthBudget(cfg) + cfg.padding.left + cfg.padding.right
  );
  const maxVerticalTextWidth = Math.max(
    24,
    sideColBudget - cfg.padding.left - cfg.padding.right - maxSwatchWidth - 5
  );
  const effectiveMaxItemWidth = isVertical
    ? cfg.maxItemWidth !== undefined
      ? Math.min(cfg.maxItemWidth, maxVerticalTextWidth)
      : maxVerticalTextWidth
    : cfg.maxItemWidth;
  const layoutCfg =
    effectiveMaxItemWidth === cfg.maxItemWidth
      ? cfg
      : { ...cfg, maxItemWidth: effectiveMaxItemWidth };
  const availableWidth = sideSlotWidth;
  const availableHeight = ctx.innerHeight;

  const layout = computeLegendLayout(
    combinedItems,
    layoutCfg,
    availableWidth,
    availableHeight,
    (text, opts) => ctx.measureText(text, opts),
    ctx.theme,
    direction
  );

  if (ctx.state?.__measureLegendOnly) {
    ctx.state.__measuredLegendLayout = layout;
    return;
  }

  // Position the legend group symmetrically inside its reserved margin track
  // relative to rootGroup (which is translated by margin.left, margin.top).
  let originX = 0;
  let originY = 0;
  if (cfg.position === 'bottom') {
    originX = 0;
    const slotTop = innerClearance.bottom;
    const bottomOuterGap = 8;
    const slotBottom = ctx.margin.bottom - bottomOuterGap;
    const slotHeight = Math.max(0, slotBottom - slotTop);
    const offsetInSlot = Math.max(0, (slotHeight - layout.boxHeight) / 2);
    originY = ctx.innerHeight + slotTop + offsetInSlot;
  } else if (cfg.position === 'top') {
    originX = 0;
    const hasTitle = Boolean(ctx.config.title || ctx.rootGroup?.querySelector?.('.mc-layer--title'));
    const slotOuterTop = hasTitle ? getChartTitleBand(ctx.theme).height : 4;
    const slotInnerBottom = innerClearance.top;
    const slotHeight = Math.max(0, ctx.margin.top - slotOuterTop - slotInnerBottom);
    const offsetInSlot = Math.max(0, (slotHeight - layout.boxHeight) / 2);
    originY = -ctx.margin.top + slotOuterTop + offsetInSlot;
  } else if (cfg.position === 'right') {
    const slotInnerLeft = innerClearance.right;
    const slotWidth = Math.max(0, ctx.margin.right - slotInnerLeft - 4);
    const offsetInSlot = Math.max(0, (slotWidth - layout.boxWidth) / 2);
    originX = ctx.innerWidth + slotInnerLeft + offsetInSlot;
    originY = 0;
  } else {
    // 'left'
    const slotInnerRight = innerClearance.left;
    const slotWidth = Math.max(0, ctx.margin.left - slotInnerRight - 4);
    const offsetInSlot = Math.max(0, (slotWidth - layout.boxWidth) / 2);
    originX = -ctx.margin.left + 4 + offsetInSlot;
    originY = 0;
  }

  const interactive = ctx.isInteractive !== false;
  const focusable = interactive && ctx.ariaConfig.isFocusable;

  const legendG = document.createElementNS(SVG_NS, 'g');
  legendG.setAttribute('class', `mc-legend mc-legend--${cfg.position}`);
  legendG.setAttribute('direction', direction);
  if (interactive) {
    legendG.setAttribute('role', 'list');
    legendG.setAttribute('aria-label', i18n.messages.legend);
  }
  legendG.setAttribute('data-legend-type', effectiveType);
  legendG.setAttribute('data-legend-position', cfg.position);
  legendG.setAttribute('data-legend-wrap', String(cfg.wrap));
  legendG.setAttribute('data-legend-rows', String(layout.rowCount));
  legendG.setAttribute('data-legend-columns', String(layout.columnCount));
  legendG.setAttribute(
    'transform',
    `translate(${Math.round(originX)}, ${Math.round(originY)})`
  );

  const halfSwatch = layout.swatchSize / 2;

  layout.items.forEach((posItem) => {
    const { item, index, x, y, width, height, rowIndex, colIndex } = posItem;

    const itemG = document.createElementNS(SVG_NS, 'g');
    itemG.setAttribute(
      'class',
      `mc-legend-item${item.kind === 'marker' ? ' mc-legend-item--marker' : ''}`
    );
    if (interactive) {
      itemG.setAttribute('role', 'listitem');
      if (focusable) {
        itemG.setAttribute('tabindex', '0');
      }
      itemG.setAttribute('aria-label', i18n.message('legendItem', { label: item.label }));
    }
    itemG.setAttribute('data-legend-id', item.id);
    itemG.setAttribute('data-legend-kind', item.kind ?? 'series');
    itemG.setAttribute('data-legend-index', String(index));
    itemG.setAttribute('data-legend-row', String(rowIndex));
    itemG.setAttribute('data-legend-col', String(colIndex));
    itemG.setAttribute('transform', `translate(${x}, ${y})`);
    itemG.style.cursor = interactive ? 'pointer' : 'default';
    itemG.style.outline = 'none';

    ctx.registerEventTarget(itemG, {
      target: 'legend',
      category: 'legend',
      id: item.id,
      data: {
        id: item.id,
        label: item.label,
        color: item.color,
        value: item.value,
        index,
        count: combinedItems.length,
        total: combinedItems.length,
        kind: item.kind ?? 'series',
        swatch: item.swatch ?? 'square',
        position: cfg.position,
        datum: item
      }
    });

    // Transparent hit area covering swatch + label for smooth hover & focus
    let hitRect: SVGRectElement | null = null;
    if (interactive) {
      hitRect = document.createElementNS(SVG_NS, 'rect');
      hitRect.setAttribute('class', 'mc-legend-hit');
      hitRect.setAttribute('x', '-3');
      hitRect.setAttribute('y', String(-height / 2 - 2));
      hitRect.setAttribute('width', String(width + 6));
      hitRect.setAttribute('height', String(height + 4));
      hitRect.setAttribute('rx', '4');
      hitRect.setAttribute('fill', 'transparent');
      itemG.appendChild(hitRect);
    }

    const itemSwatchWidth =
      item.swatch === 'line' ? Math.max(layout.swatchSize, 16) : layout.swatchSize;
    const swatchX = direction === 'rtl' ? width - itemSwatchWidth : 0;

    const swatchFill =
      item.kind === 'marker'
        ? item.color
        : (ctx.resolveFill?.({
            id: item.id,
            seriesId: item.id,
            key: item.id,
            category: item.label,
            index,
            color: item.color,
            chartType: ctx.chartType,
            target: 'legend',
            datum: item
          }) ?? item.color);

    if (item.swatch === 'line') {
      const lineSwatch = document.createElementNS(SVG_NS, 'line');
      lineSwatch.setAttribute('class', 'mc-legend-swatch mc-legend-swatch--line');
      lineSwatch.setAttribute('x1', String(swatchX));
      lineSwatch.setAttribute('x2', String(swatchX + itemSwatchWidth));
      lineSwatch.setAttribute('y1', '0');
      lineSwatch.setAttribute('y2', '0');
      lineSwatch.setAttribute('stroke', item.color);
      lineSwatch.setAttribute('stroke-width', '2.5');
      lineSwatch.setAttribute('stroke-linecap', 'round');
      if (item.strokeDasharray) {
        lineSwatch.setAttribute('stroke-dasharray', item.strokeDasharray);
      }
      itemG.appendChild(lineSwatch);
    } else if (item.swatch === 'area') {
      const areaSwatch = document.createElementNS(SVG_NS, 'rect');
      areaSwatch.setAttribute('class', 'mc-legend-swatch mc-legend-swatch--area');
      areaSwatch.setAttribute('x', String(swatchX));
      areaSwatch.setAttribute('y', String(-halfSwatch));
      areaSwatch.setAttribute('width', String(itemSwatchWidth));
      areaSwatch.setAttribute('height', String(layout.swatchSize));
      areaSwatch.setAttribute('rx', '2');
      areaSwatch.setAttribute('fill', swatchFill);
      areaSwatch.setAttribute(
        'fill-opacity',
        String(Math.max(0.22, item.fillOpacity ?? 0.25))
      );
      areaSwatch.setAttribute('stroke', item.color);
      areaSwatch.setAttribute('stroke-width', '1.2');
      itemG.appendChild(areaSwatch);
    } else {
      const swatch = document.createElementNS(SVG_NS, 'rect');
      swatch.setAttribute('class', 'mc-legend-swatch');
      swatch.setAttribute('x', String(swatchX));
      swatch.setAttribute('y', String(-halfSwatch));
      swatch.setAttribute('width', String(itemSwatchWidth));
      swatch.setAttribute('height', String(layout.swatchSize));
      swatch.setAttribute('rx', '2');
      swatch.setAttribute('fill', swatchFill);
      itemG.appendChild(swatch);
    }

    ctx.renderLabel(itemG, {
      id: `legend-${index}`,
      text: item.label,
      x: direction === 'rtl'
        ? swatchX - layout.swatchGap
        : itemSwatchWidth + layout.swatchGap,
      y: 0,
      type: 'legend',
      anchor: 'start',
      baseline: 'middle',
      maxWidth: effectiveMaxItemWidth,
      enableTooltip: cfg.enableTooltip ? false : undefined,
      fontSize: layout.fontSize,
      color: ctx.theme.textColor,
      datum: item
    });

    const isMarker = item.kind === 'marker';
    const markerTypeLabel =
      item.meta?.markerType === 'area' ? i18n.messages.areaMarker : i18n.messages.lineMarker;
    const markerConditionBadge =
      isMarker && item.meta?.condition
        ? i18n.message('condition', { condition: item.meta.condition })
        : undefined;
    const formatValue = (value: unknown): string => typeof value === 'number'
      ? i18n.formatNumber(value, { useGrouping: false, maximumFractionDigits: 20 })
      : String(value ?? '');
    const formattedValue = item.tooltipText ?? (isMarker && item.meta?.markerType === 'area'
      ? `${formatValue(item.meta.from ?? 0)} – ${formatValue(item.meta.to ?? 0)}`
      : item.value !== undefined ? formatValue(item.value) : item.label);

    const buildLegendTooltipPayload = () => ({
      title: item.label,
      label: isMarker
        ? markerTypeLabel
        : item.value !== undefined
        ? i18n.messages.value
        : i18n.messages.series,
      seriesId: item.id,
      value: item.value !== undefined ? item.value : item.label,
      formattedValue,
      color: item.color,
      badge: markerConditionBadge,
      datum: {
        id: item.id,
        label: item.label,
        color: item.color,
        value: item.value,
        kind: item.kind ?? 'series',
        swatch: item.swatch ?? 'square',
        index,
        total: combinedItems.length,
        ...(item.meta ?? {})
      }
    });

    if (interactive && cfg.enableTooltip) {
      itemG.addEventListener('mouseenter', (e) => {
        hitRect?.setAttribute(
          'fill',
          ctx.theme.mode === 'dark'
            ? 'rgba(148, 163, 184, 0.14)'
            : 'rgba(15, 23, 42, 0.06)'
        );
        const me = e as MouseEvent;
        ctx.showLegendTooltip(
          buildLegendTooltipPayload(),
          me.clientX,
          me.clientY
        );
      });
      itemG.addEventListener('mouseleave', () => {
        hitRect?.setAttribute('fill', 'transparent');
        ctx.hideLegendTooltip();
      });
      if (focusable) {
        itemG.addEventListener('focus', () => {
          hitRect?.setAttribute(
            'fill',
            ctx.theme.mode === 'dark'
              ? 'rgba(56, 189, 248, 0.18)'
              : 'rgba(2, 132, 199, 0.1)'
          );
          const rect = itemG.getBoundingClientRect();
          const anchorX = rect.left + rect.width / 2;
          const anchorY = rect.top;
          ctx.showLegendTooltip(buildLegendTooltipPayload(), anchorX, anchorY);
        });
        itemG.addEventListener('blur', () => {
          hitRect?.setAttribute('fill', 'transparent');
          ctx.hideLegendTooltip();
        });
        itemG.addEventListener('keydown', (e) => {
          if ((e as KeyboardEvent).key === 'Escape') {
            ctx.hideLegendTooltip();
          }
        });
      }
    }

    legendG.appendChild(itemG);
    recordLayerItem(ctx, item, itemG, legendG);
  });

  ctx.layerGroup.appendChild(legendG);
}
