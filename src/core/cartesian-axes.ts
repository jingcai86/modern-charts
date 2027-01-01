import { recordLayerItem } from './chart-layers';
import { formatAxisDate, formatAxisNumber, isMultiYearDateSpan } from './format';
import { physicalTextAnchor } from './i18n';
import { physicalLabelAnchor } from './label-markup';
import { getScalePosition, getScaleTicks } from './scales/axis';
import type {
  AxisPosition,
  ChartMargin,
  ChartRenderContext,
  LabelDescriptor,
  MeasuredLabel
} from './types';

const SVG_NS = 'http://www.w3.org/2000/svg';

function computeXTickLabelBounds(
  x: number,
  measured: MeasuredLabel,
  baseline: 'hanging' | 'alphabetic',
  direction: 'ltr' | 'rtl',
  innerWidth: number,
  anchor: LabelDescriptor['anchor'] = 'middle'
): ChartMargin {
  const rot = measured.appliedRotation;
  const effectiveAnchor: LabelDescriptor['anchor'] =
    baseline === 'hanging' && rot && measured.overflowTriggered && anchor === 'middle'
      ? (rot > 0) === (direction === 'ltr')
        ? 'start'
        : 'end'
      : anchor;
  const phys = physicalLabelAnchor(direction, effectiveAnchor);
  const w = measured.boxWidth;
  const h = measured.boxHeight;
  const x0 = phys === 'left' ? 0 : phys === 'right' ? -w : -w / 2;
  const x1 = x0 + w;
  const y0 = baseline === 'hanging' ? 0 : -h;
  const y1 = y0 + h;
  const rad = (rot * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const minRx = Math.min(x0 * c, x1 * c) - Math.max(y0 * s, y1 * s);
  const maxRx = Math.max(x0 * c, x1 * c) - Math.min(y0 * s, y1 * s);
  const minRy = Math.min(x0 * s, x1 * s) + Math.min(y0 * c, y1 * c);
  const maxRy = Math.max(x0 * s, x1 * s) + Math.max(y0 * c, y1 * c);

  return {
    top: baseline === 'alphabetic' ? Math.ceil(10 + Math.max(0, -minRy)) : 0,
    bottom: baseline === 'hanging' ? Math.ceil(10 + Math.max(0, maxRy)) : 0,
    left: rot ? Math.max(0, Math.ceil(-(x + minRx)) + 4) : 0,
    right: rot ? Math.max(0, Math.ceil(x + maxRx - innerWidth) + 4) : 0
  };
}

function resolveResponsiveTickCount(
  availableSpan: number,
  desktopDefault: number,
  axis: 'x' | 'y'
): number {
  if (axis === 'x') {
    if (availableSpan < 240) return Math.min(desktopDefault, 3);
    if (availableSpan < 340) return Math.min(desktopDefault, 4);
    return desktopDefault;
  }
  if (availableSpan < 140) return Math.min(desktopDefault, 3);
  if (availableSpan < 200) return Math.min(desktopDefault, 4);
  return desktopDefault;
}

/**
 * Resolves the `labelSkip` axis option (Issue #383) into a keep-every-N stride.
 * `true` → 2 (every other label), a finite number `N` → `max(1, floor(N))`,
 * anything else → 1 (no skipping).
 */
function resolveLabelStride(skip?: number | boolean): number {
  if (skip === true) return 2;
  if (typeof skip === 'number' && Number.isFinite(skip)) {
    return Math.max(1, Math.floor(skip));
  }
  return 1;
}

/**
 * Keeps only every `labelSkip`-th tick (indices 0, N, 2N, …) so dense axis
 * labels — e.g. `05/11/2020` dates on a narrow axis — no longer collide.
 * The first tick is always kept so the axis still anchors at its origin.
 */
function applyLabelSkip(
  ticks: readonly unknown[],
  skip?: number | boolean
): unknown[] {
  const stride = resolveLabelStride(skip);
  if (stride <= 1) return Array.from(ticks);
  return ticks.filter((_, i) => i % stride === 0);
}

export interface CartesianAxisOptions {
  xTitle?: string;
  yTitle?: string;
  xPosition?: AxisPosition;
  yPosition?: AxisPosition;
  xTickCount?: number;
  xTickValues?: readonly unknown[];
  yTickCount?: number;
  /** Programmatic override for `scaleConfig.x.labelSkip` (Issue #383). */
  xLabelSkip?: number | boolean;
  /** Programmatic override for `scaleConfig.y.labelSkip` (Issue #383). */
  yLabelSkip?: number | boolean;
  xFormat?: (v: any) => string;
  yFormat?: (v: any) => string;
  enableXAxis?: boolean;
  enableYAxis?: boolean;
}

export function renderCartesianGrid(
  ctx: ChartRenderContext<any>,
  options: { enableX?: boolean; enableY?: boolean; tickCount?: number } = {}
): void {
  const enableX = options.enableX ?? true;
  const enableY = options.enableY ?? true;
  const yCount =
    options.tickCount ?? resolveResponsiveTickCount(ctx.innerHeight, 5, 'y');
  const xCount =
    options.tickCount ?? resolveResponsiveTickCount(ctx.innerWidth, 5, 'x');

  if (enableY && ctx.yScale) {
    const yTicks = getScaleTicks(ctx.yScale, yCount);
    for (const tick of yTicks) {
      const y = getScalePosition(ctx.yScale, tick);
      if (!Number.isFinite(y)) continue;
      const line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('class', 'mc-grid-line mc-grid-line--y');
      line.setAttribute('x1', '0');
      line.setAttribute('x2', String(ctx.innerWidth));
      line.setAttribute('y1', String(y));
      line.setAttribute('y2', String(y));
      line.setAttribute('stroke', ctx.theme.gridColor);
      line.setAttribute('stroke-dasharray', ctx.theme.gridStrokeDasharray);
      ctx.layerGroup.appendChild(line);
      recordLayerItem(
        ctx,
        { axis: 'y' as const, value: tick, position: y },
        line,
        ctx.layerGroup
      );
    }
  }

  if (enableX && ctx.xScale) {
    const xTicks = getScaleTicks(ctx.xScale, xCount);
    for (const tick of xTicks) {
      const x = getScalePosition(ctx.xScale, tick);
      if (!Number.isFinite(x)) continue;
      const line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('class', 'mc-grid-line mc-grid-line--x');
      line.setAttribute('x1', String(x));
      line.setAttribute('x2', String(x));
      line.setAttribute('y1', '0');
      line.setAttribute('y2', String(ctx.innerHeight));
      line.setAttribute('stroke', ctx.theme.gridColor);
      line.setAttribute('stroke-dasharray', ctx.theme.gridStrokeDasharray);
      ctx.layerGroup.appendChild(line);
      recordLayerItem(
        ctx,
        { axis: 'x' as const, value: tick, position: x },
        line,
        ctx.layerGroup
      );
    }
  }
}

/**
 * Renders X and Y axes across all 4 positions (`top`, `right`, `bottom`, `left`, plus `both` and `none`)
 * using `<mc-label>` / `LabelEngine` (powered by `@chenglou/pretext`) for every tick label and axis title.
 */
export function renderCartesianAxes(
  ctx: ChartRenderContext<any>,
  options: CartesianAxisOptions = {},
  onTick?: (axis: 'x' | 'y', value: unknown, coordinate: number, line: SVGLineElement, label: SVGElement | null) => void
): void {
  const rawXPos =
    options.xPosition ?? ctx.scaleConfig?.x?.position ?? 'bottom';
  const rawYPos =
    options.yPosition ?? ctx.scaleConfig?.y?.position ?? 'left';

  const enableX = (options.enableXAxis ?? true) && rawXPos !== 'none';
  const enableY = (options.enableYAxis ?? true) && rawYPos !== 'none';

  const xTitle =
    options.xTitle ?? ctx.scaleConfig?.x?.title ?? ctx.config?.xTitle;
  const yTitle =
    options.yTitle ?? ctx.scaleConfig?.y?.title ?? ctx.config?.yTitle;
  const xTickCount =
    options.xTickCount ??
    ctx.scaleConfig?.x?.tickCount ??
    resolveResponsiveTickCount(ctx.innerWidth, 6, 'x');
  const yTickCount =
    options.yTickCount ??
    ctx.scaleConfig?.y?.tickCount ??
    resolveResponsiveTickCount(ctx.innerHeight, 5, 'y');
  // Issue #383: thin dense axis labels via xScale/yScale `labelSkip`
  const xLabelSkip = options.xLabelSkip ?? ctx.scaleConfig?.x?.labelSkip;
  const yLabelSkip = options.yLabelSkip ?? ctx.scaleConfig?.y?.labelSkip;

  const formatVal = (v: any, fmt?: (val: any) => string, includeYear = false): string => {
    if (fmt) return fmt(v);
    if (v instanceof Date) return formatAxisDate(v, ctx.i18n, includeYear);
    if (typeof v === 'number') {
      return formatAxisNumber(v, ctx.i18n);
    }
    return String(v);
  };

  const measureOnly = Boolean(ctx.state?.__measureAxesOnly);
  const direction = ctx.i18n?.direction ?? 'ltr';
  const tickFontSize = Math.max(10, ctx.theme.fontSize - 1);
  const measuredClearance: ChartMargin | null = measureOnly
    ? { top: 0, right: 0, bottom: 0, left: 0 }
    : null;

  if (enableX && ctx.xScale) {
    const xSides: ('bottom' | 'top')[] =
      rawXPos === 'both'
        ? ['bottom', 'top']
        : rawXPos === 'top'
        ? ['top']
        : ['bottom'];

    let xTicks = options.xTickValues ?? getScaleTicks(ctx.xScale, xTickCount);
    // Explicit tick values are a programmatic override — never thin them
    if (!options.xTickValues) {
      xTicks = applyLabelSkip(xTicks, xLabelSkip);
    }
    const xIncludeYear = isMultiYearDateSpan(ctx.xScale.domain?.() ?? xTicks);
    if (
      xIncludeYear &&
      !options.xTickValues &&
      xTicks.length > 2 &&
      ctx.innerWidth / xTicks.length < 70
    ) {
      const stride = Math.ceil(xTicks.length / Math.max(2, Math.floor(ctx.innerWidth / 76)));
      xTicks = xTicks.filter((_, i) => i % stride === 0);
    }
    const minTickFloor = ctx.innerWidth < 360 ? 28 : 40;
    const maxTickWidth =
      xTicks.length > 1
        ? Math.max(minTickFloor, Math.floor(ctx.innerWidth / xTicks.length) - 6)
        : 100;

    xSides.forEach((side) => {
      const isSecondary = xSides.length > 1 && side === 'top';
      const idPrefix = isSecondary ? 'x-top' : 'x';
      const isTop = side === 'top';
      const domainY = isTop ? 0 : ctx.innerHeight;
      const tickEndY = isTop ? -5 : ctx.innerHeight + 5;
      const labelY = isTop ? -10 : ctx.innerHeight + 10;
      const labelBaseline = isTop ? 'alphabetic' : 'hanging';

      let xAxisG: SVGGElement | null = null;
      if (!measureOnly) {
        xAxisG = document.createElementNS(SVG_NS, 'g');
        xAxisG.setAttribute('class', `mc-axis mc-axis--x mc-axis--${side}`);
        xAxisG.setAttribute('data-axis', 'x');
        xAxisG.setAttribute('data-axis-position', side);

        const domainLine = document.createElementNS(SVG_NS, 'line');
        domainLine.setAttribute('x1', '0');
        domainLine.setAttribute('x2', String(ctx.innerWidth));
        domainLine.setAttribute('y1', String(domainY));
        domainLine.setAttribute('y2', String(domainY));
        domainLine.setAttribute('stroke', ctx.theme.axisColor);
        domainLine.setAttribute('stroke-width', '1');
        ctx.registerEventTarget(domainLine, {
          target: 'axis',
          category: 'axis',
          id: `${idPrefix}-axis-line`,
          data: { axis: 'x', position: side, part: 'line', count: xTicks.length }
        });
        xAxisG.appendChild(domainLine);
      }

      let maxTickDrop = 16;

      xTicks.forEach((tick, idx) => {
        const x = getScalePosition(ctx.xScale, tick);
        if (!Number.isFinite(x)) return;

        const formatted = formatVal(tick, options.xFormat, xIncludeYear);
        const tickDescriptor: LabelDescriptor = {
          id: `${idPrefix}-tick-${idx}`,
          text: formatted,
          x,
          y: labelY,
          type: 'axis-tick',
          anchor: 'middle',
          baseline: labelBaseline,
          maxWidth: maxTickWidth,
          fontSize: tickFontSize,
          color: ctx.theme.mutedTextColor,
          datum: { axis: 'x', position: side, value: tick }
        };

        if (measuredClearance) {
          const measured = ctx.measureText(formatted, tickDescriptor);
          if (measured?.lineCount) {
            const b = computeXTickLabelBounds(x, measured, labelBaseline, direction, ctx.innerWidth);
            if (b.top > measuredClearance.top) measuredClearance.top = b.top;
            if (b.bottom > measuredClearance.bottom) measuredClearance.bottom = b.bottom;
            if (b.left > measuredClearance.left) measuredClearance.left = b.left;
            if (b.right > measuredClearance.right) measuredClearance.right = b.right;
          }
          return;
        }

        const tickData = {
          axis: 'x' as const,
          position: side,
          part: 'tick' as const,
          value: tick,
          label: formatted,
          index: idx,
          count: xTicks.length
        };

        const tickLine = document.createElementNS(SVG_NS, 'line');
        tickLine.setAttribute('x1', String(x));
        tickLine.setAttribute('x2', String(x));
        tickLine.setAttribute('y1', String(domainY));
        tickLine.setAttribute('y2', String(tickEndY));
        tickLine.setAttribute('stroke', ctx.theme.axisColor);
        ctx.registerEventTarget(tickLine, {
          target: 'axis',
          category: 'axis',
          id: `${idPrefix}-tick-line-${idx}`,
          data: tickData
        });
        xAxisG!.appendChild(tickLine);

        const xTickLabel = ctx.renderLabel(xAxisG!, tickDescriptor);
        if (xTickLabel) {
          const suppressTruncatedFocus =
            xTickLabel.getAttribute('data-truncated') === 'true' &&
            !xTickLabel.classList.contains('mc-label--interactive');
          if (
            ctx.isInteractive !== false &&
            ctx.ariaConfig.isFocusable &&
            !suppressTruncatedFocus
          ) {
            xTickLabel.setAttribute('tabindex', '0');
          }
          ctx.registerEventTarget(xTickLabel, {
            target: 'axis',
            category: 'axis',
            id: `${idPrefix}-tick-${idx}`,
            data: tickData
          });
        }
        onTick?.('x', tick, x, tickLine, xTickLabel);
        recordLayerItem(
          ctx,
          { axis: 'x' as const, value: tick, coordinate: x, label: xTickLabel },
          tickLine,
          xAxisG!
        );

        if (xTitle && xTickLabel) {
          const rotDeg = Number(
            xTickLabel.getAttribute('data-applied-rotation') || 0
          );
          if (rotDeg !== 0 || xTickLabel.querySelectorAll('tspan').length > 1) {
            const measured = ctx.measureText(formatted, tickDescriptor);
            const renderedAnchor =
              (xTickLabel
                .querySelector('text')
                ?.getAttribute('text-anchor') as LabelDescriptor['anchor'] | null) ??
              'middle';
            const b = computeXTickLabelBounds(
              x,
              measured,
              labelBaseline,
              direction,
              ctx.innerWidth,
              renderedAnchor
            );
            const estDrop = Math.max(0, (isTop ? b.top : b.bottom) - 10);
            if (estDrop > maxTickDrop) maxTickDrop = estDrop;
          }
        }
      });

      if (measureOnly) return;

      if (xTitle) {
        const topPad = maxTickDrop <= 16 ? 14 : 18;
        const xTitleOffset = isTop
          ? Math.max(26, Math.min(ctx.margin.top - 10, maxTickDrop + topPad))
          : Math.max(34, Math.min(ctx.margin.bottom - 10, maxTickDrop + 18));
        const titleY = isTop ? -xTitleOffset : ctx.innerHeight + xTitleOffset;
        const xTitleLabel = ctx.renderLabel(xAxisG!, {
          id: `${idPrefix}-axis-title`,
          text: xTitle,
          x: ctx.innerWidth / 2,
          y: titleY,
          type: 'axis-title',
          anchor: 'middle',
          baseline: 'middle',
          maxWidth: Math.max(80, ctx.innerWidth),
          fontSize: ctx.theme.fontSize,
          fontWeight: 600,
          color: ctx.theme.textColor
        });
        if (xTitleLabel) {
          if (ctx.isInteractive !== false && ctx.ariaConfig.isFocusable) {
            xTitleLabel.setAttribute('tabindex', '0');
          }
          ctx.registerEventTarget(xTitleLabel, {
            target: 'axis',
            category: 'axis',
            id: `${idPrefix}-axis-title`,
            data: {
              axis: 'x',
              position: side,
              part: 'title',
              value: xTitle,
              label: xTitle
            }
          });
        }
      }

      ctx.layerGroup.appendChild(xAxisG!);
    });
  }

  if (enableY && ctx.yScale) {
    const ySides: ('left' | 'right')[] =
      rawYPos === 'both'
        ? ['left', 'right']
        : rawYPos === 'right'
        ? ['right']
        : ['left'];

    const yTicks = applyLabelSkip(
      getScaleTicks(ctx.yScale, yTickCount),
      yLabelSkip
    );
    const yIncludeYear = isMultiYearDateSpan(ctx.yScale.domain?.() ?? yTicks);
    const yTitleReserve = yTitle ? 22 : 0;

    ySides.forEach((side) => {
      const isSecondary = ySides.length > 1 && side === 'right';
      const idPrefix = isSecondary ? 'y-right' : 'y';
      const isRight = side === 'right';
      const domainX = isRight ? ctx.innerWidth : 0;
      const tickX1 = isRight ? ctx.innerWidth : -5;
      const tickX2 = isRight ? ctx.innerWidth + 5 : 0;
      const labelX = isRight ? ctx.innerWidth + 10 : -10;
      const labelAnchor = isRight ? 'start' : 'end';
      const innerClearance = ctx.state?.__legendInnerClearance?.[side] as number | undefined;
      const axisSpace =
        ctx.legendConfig?.enabled &&
        ctx.legendConfig.position.startsWith(side) &&
        innerClearance
          ? Math.min(ctx.margin[side], innerClearance)
          : ctx.margin[side];
      const maxTickW = Math.max(40, axisSpace - 14 - yTitleReserve);

      let yAxisG: SVGGElement | null = null;
      if (!measureOnly) {
        yAxisG = document.createElementNS(SVG_NS, 'g');
        yAxisG.setAttribute('class', `mc-axis mc-axis--y mc-axis--${side}`);
        yAxisG.setAttribute('data-axis', 'y');
        yAxisG.setAttribute('data-axis-position', side);

        const domainLine = document.createElementNS(SVG_NS, 'line');
        domainLine.setAttribute('x1', String(domainX));
        domainLine.setAttribute('x2', String(domainX));
        domainLine.setAttribute('y1', '0');
        domainLine.setAttribute('y2', String(ctx.innerHeight));
        domainLine.setAttribute('stroke', ctx.theme.axisColor);
        domainLine.setAttribute('stroke-width', '1');
        ctx.registerEventTarget(domainLine, {
          target: 'axis',
          category: 'axis',
          id: `${idPrefix}-axis-line`,
          data: { axis: 'y', position: side, part: 'line', count: yTicks.length }
        });
        yAxisG.appendChild(domainLine);
      }

      yTicks.forEach((tick, idx) => {
        const y = getScalePosition(ctx.yScale, tick);
        if (!Number.isFinite(y)) return;

        const formatted = formatVal(tick, options.yFormat, yIncludeYear);
        const tickDescriptor: LabelDescriptor = {
          id: `${idPrefix}-tick-${idx}`,
          text: formatted,
          x: labelX,
          y,
          type: 'axis-tick',
          anchor: physicalTextAnchor(labelAnchor, direction),
          baseline: 'middle',
          maxWidth: measureOnly ? undefined : maxTickW,
          fontSize: tickFontSize,
          color: ctx.theme.mutedTextColor,
          datum: { axis: 'y', position: side, value: tick }
        };

        if (measuredClearance) {
          const measured = ctx.measureText(formatted, tickDescriptor);
          if (measured?.lineCount) {
            const rad = (measured.appliedRotation * Math.PI) / 180;
            const extent = rad
              ? measured.boxWidth * Math.abs(Math.cos(rad)) +
                measured.boxHeight * Math.abs(Math.sin(rad))
              : measured.boxWidth;
            measuredClearance[side] = Math.max(
              measuredClearance[side],
              Math.ceil(extent) + 14 + yTitleReserve
            );
          }
          return;
        }

        const tickData = {
          axis: 'y' as const,
          position: side,
          part: 'tick' as const,
          value: tick,
          label: formatted,
          index: idx,
          count: yTicks.length
        };

        const tickLine = document.createElementNS(SVG_NS, 'line');
        tickLine.setAttribute('x1', String(tickX1));
        tickLine.setAttribute('x2', String(tickX2));
        tickLine.setAttribute('y1', String(y));
        tickLine.setAttribute('y2', String(y));
        tickLine.setAttribute('stroke', ctx.theme.axisColor);
        ctx.registerEventTarget(tickLine, {
          target: 'axis',
          category: 'axis',
          id: `${idPrefix}-tick-line-${idx}`,
          data: tickData
        });
        yAxisG!.appendChild(tickLine);

        const yTickLabel = ctx.renderLabel(yAxisG!, tickDescriptor);
        if (yTickLabel) {
          const suppressTruncatedFocus =
            yTickLabel.getAttribute('data-truncated') === 'true' &&
            !yTickLabel.classList.contains('mc-label--interactive');
          if (
            ctx.isInteractive !== false &&
            ctx.ariaConfig.isFocusable &&
            !suppressTruncatedFocus
          ) {
            yTickLabel.setAttribute('tabindex', '0');
          }
          ctx.registerEventTarget(yTickLabel, {
            target: 'axis',
            category: 'axis',
            id: `${idPrefix}-tick-${idx}`,
            data: tickData
          });
        }
        onTick?.('y', tick, y, tickLine, yTickLabel);
        recordLayerItem(
          ctx,
          { axis: 'y' as const, value: tick, coordinate: y, label: yTickLabel },
          tickLine,
          yAxisG!
        );
      });

      if (measureOnly) return;

      if (yTitle) {
        const titleX = isRight
          ? ctx.innerWidth + Math.max(36, axisSpace - 14)
          : -Math.max(36, axisSpace - 14);
        const yTitleLabel = ctx.renderLabel(yAxisG!, {
          id: `${idPrefix}-axis-title`,
          text: yTitle,
          x: titleX,
          y: ctx.innerHeight / 2,
          type: 'axis-title',
          anchor: 'middle',
          baseline: 'middle',
          rotation: isRight ? 90 : -90,
          maxWidth: Math.max(80, ctx.innerHeight),
          fontSize: ctx.theme.fontSize,
          fontWeight: 600,
          color: ctx.theme.textColor
        });
        if (yTitleLabel) {
          if (ctx.isInteractive !== false && ctx.ariaConfig.isFocusable) {
            yTitleLabel.setAttribute('tabindex', '0');
          }
          ctx.registerEventTarget(yTitleLabel, {
            target: 'axis',
            category: 'axis',
            id: `${idPrefix}-axis-title`,
            data: {
              axis: 'y',
              position: side,
              part: 'title',
              value: yTitle,
              label: yTitle
            }
          });
        }
      }

      ctx.layerGroup.appendChild(yAxisG!);
    });
  }

  if (measuredClearance) {
    ctx.state.__measuredAxisClearance = measuredClearance;
    return;
  }
}
