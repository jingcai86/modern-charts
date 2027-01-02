import { recordLayerItem } from './chart-layers';
import { formatAxisDate, formatAxisNumber, isMultiYearDateSpan } from './format';
import { physicalTextAnchor } from './i18n';
import { normalizeOverflowStrategy } from './label-overflow-config';
import { physicalLabelAnchor } from './label-markup';
import { getScalePosition, getScaleTicks } from './scales/axis';
import type {
  AxisPosition,
  ChartMargin,
  ChartRenderContext,
  LabelDescriptor,
  LabelOverflowConfig,
  LabelOverflowStrategy,
  LabelStyleOverride,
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

const DEFAULT_SKIP_GAP = 6;

/** Skip-family strategies: keep measured auto-fit thinning active. */
const SKIP_STRATEGIES = new Set<LabelOverflowStrategy>([
  'skip',
  'skip-rotate',
  'skip-wrap'
]);

/** Label targets whose overflow strategy governs axis tick density (Issue #383). */
const AXIS_TICK_TARGETS = new Set(['all', 'axis-tick']);

interface AxisLabelDensity {
  /** Whether dense axis tick labels should be thinned by measured auto-fit. */
  thin: boolean;
  /** Breathing room in pixels between kept labels. */
  gap: number;
  /** Whether overflowing labels rotate before skipping (`'skip-rotate'`). */
  rotate: boolean;
  /** Whether labels wrap before skipping (`'skip-wrap'`). */
  wrap: boolean;
}

/**
 * Resolves axis tick label density (Issue #383) from the resolved label
 * overrides (`label-overflow` attr, `config.labelOverflow`, `config.labels`,
 * `<mc-label>`, `<mc-truncate>`) matching `'all'` or `'axis-tick'`:
 * - `'skip'` → measured auto-fit thinning with `skipGap`.
 * - `'skip-rotate'` → rotates overflowing ticks and skips colliding parallel ticks.
 * - `'skip-wrap'` → wraps ticks into lines and skips colliding wrapped ticks.
 * - No explicit strategy (the default) → plain measured auto-fit thinning.
 * - Any other strategy (`'truncate'`, `'rotate'`, `'wrap'`, `'none'`, …) →
 *   that strategy owns label density; ticks are never skipped.
 * Strategy and `skipGap` stack independently in override order (last defined wins).
 */
function resolveAxisLabelDensity(ctx: ChartRenderContext<any>): AxisLabelDensity {
  let strategy: LabelOverflowStrategy | undefined;
  let gapSource: number | undefined;
  const consider = (
    input?: LabelOverflowStrategy | LabelOverflowConfig
  ): void => {
    if (input === undefined) return;
    if (typeof input === 'string') {
      const normalized = normalizeOverflowStrategy(input);
      if (normalized) strategy = normalized;
    } else {
      const normalized = normalizeOverflowStrategy(input.strategy);
      if (normalized) strategy = normalized;
      if (typeof input.skipGap === 'number' && Number.isFinite(input.skipGap)) {
        gapSource = input.skipGap;
      }
    }
  };

  const resolvedOverrides = ctx.state?.__labelOverrides as
    | readonly LabelStyleOverride[]
    | undefined;
  if (Array.isArray(resolvedOverrides)) {
    for (const item of resolvedOverrides) {
      if (!item || !AXIS_TICK_TARGETS.has(item.target ?? 'all')) continue;
      consider(item.overflow);
    }
  } else {
    consider(ctx.config?.labelOverflow);
    const labelEntries = Array.isArray(ctx.config?.labels) ? ctx.config.labels : [];
    for (const item of labelEntries) {
      if (!item || typeof item !== 'object') continue;
      if (!AXIS_TICK_TARGETS.has(item.target ?? 'all')) continue;
      consider(item.overflow);
    }
  }

  if (strategy !== undefined && !SKIP_STRATEGIES.has(strategy)) {
    return { thin: false, gap: DEFAULT_SKIP_GAP, rotate: false, wrap: false };
  }

  return {
    thin: true,
    gap: gapSource !== undefined ? Math.max(0, gapSource) : DEFAULT_SKIP_GAP,
    rotate: strategy === 'skip-rotate',
    wrap: strategy === 'skip-wrap'
  };
}

/**
 * Measures a tick label's collision extent along the axis being thinned.
 * For rotated ticks, uses the exact Separating Axis Theorem parallel-strip
 * separation (`min(projectedSpan, h / |sin θ|)` on X; `min(projectedSpan, h / |cos θ|)` on Y)
 * so parallel diagonal labels are not over-skipped while never colliding.
 */
function measureAxisExtent(
  measured: MeasuredLabel | null | undefined,
  axis: 'x' | 'y'
): number {
  const w = measured?.boxWidth ?? 0;
  const h = measured?.boxHeight ?? 0;
  const rot = measured?.appliedRotation ?? 0;
  if (rot !== 0) {
    const rad = (rot * Math.PI) / 180;
    const c = Math.abs(Math.cos(rad));
    const s = Math.abs(Math.sin(rad));
    if (axis === 'x') {
      const span = w * c + h * s;
      return s > 1e-6 ? Math.min(span, h / s) : span;
    }
    const span = w * s + h * c;
    return c > 1e-6 ? Math.min(span, h / c) : span;
  }
  return axis === 'x' ? w : h;
}

/**
 * Auto-fit stride (Issue #383): the smallest keep-every-N stride at which every
 * retained label — sized by pretext measurement — fits between its neighboring
 * tick positions once `gap` pixels of breathing room are reserved. `positions`
 * are tick coordinates along the axis; `extents` are the measured label sizes
 * along that axis (width for X labels, height for Y labels).
 */
function computeAutoFitStride(
  positions: readonly number[],
  extents: readonly number[],
  gap: number
): number {
  const n = positions.length;
  if (n <= 1) return 1;
  for (let stride = 1; stride < n; stride++) {
    let fits = true;
    for (let i = 0; i + stride < n; i += stride) {
      const p0 = positions[i];
      const p1 = positions[i + stride];
      if (!Number.isFinite(p0) || !Number.isFinite(p1)) continue;
      const need = (extents[i] + extents[i + stride]) / 2 + gap;
      if (Math.abs(p1 - p0) < need) {
        fits = false;
        break;
      }
    }
    if (fits) return stride;
  }
  return n;
}

function thinAxisTicks(
  ctx: ChartRenderContext<any>,
  scale: any,
  ticks: readonly unknown[],
  axis: 'x' | 'y',
  format: (tick: unknown) => string,
  fontSize: number,
  density: AxisLabelDensity,
  slotWidth?: number
): { ticks: unknown[]; minGap: number } {
  const positions: number[] = [];
  const extents: number[] = [];
  for (const tick of ticks) {
    positions.push(getScalePosition(scale, tick));
    const measured = ctx.measureText(format(tick), {
      type: 'axis-tick',
      fontSize,
      datum: { axis, value: tick },
      ...(slotWidth !== undefined ? { maxWidth: slotWidth } : {})
    });
    extents.push(measureAxisExtent(measured, axis));
  }
  const stride = computeAutoFitStride(positions, extents, density.gap);
  const kept: unknown[] = [];
  let minGap = Infinity;
  let prev: number | undefined;
  for (let i = 0; i < ticks.length; i += stride) {
    kept.push(ticks[i]);
    const p = positions[i];
    if (Number.isFinite(p)) {
      if (prev !== undefined) minGap = Math.min(minGap, Math.abs(p - prev));
      prev = p;
    }
  }
  return { ticks: kept, minGap };
}

export interface CartesianAxisOptions {
  xTitle?: string;
  yTitle?: string;
  xPosition?: AxisPosition;
  yPosition?: AxisPosition;
  xTickCount?: number;
  xTickValues?: readonly unknown[];
  yTickCount?: number;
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
  // Issue #383: dense axis tick labels are decluttered by the 'skip' overflow
  // strategy (on by default) — measured auto-fit with a configurable gap
  const axisDensity = resolveAxisLabelDensity(ctx);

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
    const xIncludeYear = isMultiYearDateSpan(ctx.xScale.domain?.() ?? xTicks);
    let xMinGap = Infinity;
    // Issue #383: 'skip' strategy thinning — explicit tick values are a
    // programmatic override and are never thinned
    if (!options.xTickValues && axisDensity.thin) {
      const provisionalSlot =
        axisDensity.wrap || axisDensity.rotate
          ? Math.max(40, Math.floor(ctx.innerWidth / Math.max(1, xTicks.length)) - 6)
          : undefined;
      const thinned = thinAxisTicks(
        ctx,
        ctx.xScale,
        xTicks,
        'x',
        (tick) => formatVal(tick, options.xFormat, xIncludeYear),
        tickFontSize,
        axisDensity,
        provisionalSlot
      );
      xTicks = thinned.ticks;
      xMinGap = thinned.minGap;
    }
    const minTickFloor = ctx.innerWidth < 360 ? 28 : 40;
    let maxTickWidth =
      xTicks.length > 1
        ? Math.max(minTickFloor, Math.floor(ctx.innerWidth / xTicks.length) - 6)
        : 100;
    if (axisDensity.thin && !axisDensity.wrap && !axisDensity.rotate) {
      const slotFromSpacing = Number.isFinite(xMinGap)
        ? Math.floor(xMinGap - axisDensity.gap)
        : ctx.innerWidth;
      maxTickWidth = Math.max(
        maxTickWidth,
        Math.min(ctx.innerWidth, slotFromSpacing)
      );
    }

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

    let yTicks = getScaleTicks(ctx.yScale, yTickCount);
    const yIncludeYear = isMultiYearDateSpan(ctx.yScale.domain?.() ?? yTicks);
    const yTitleReserve = yTitle ? 22 : 0;
    // Issue #383: 'skip' strategy thinning (auto-fit measures label heights)
    if (axisDensity.thin) {
      const ySlot =
        axisDensity.wrap || axisDensity.rotate
          ? Math.max(
              40,
              Math.max(ctx.margin.left, ctx.margin.right) - 14 - yTitleReserve
            )
          : undefined;
      yTicks = thinAxisTicks(
        ctx,
        ctx.yScale,
        yTicks,
        'y',
        (tick) => formatVal(tick, options.yFormat, yIncludeYear),
        tickFontSize,
        axisDensity,
        ySlot
      ).ticks;
    }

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
