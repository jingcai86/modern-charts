import type { MCBaseChart } from './base-chart';
import { isChartFeatureEnabled } from './features';
import {
  getHeatmapLegendAxisClearance,
  getHeatmapLegendMetrics,
  isHeatmapColorLegend
} from './heatmap-legend-layout';
import type { LabelEngine } from './label-engine';
import { getLegendMarginSide } from './legend-layout';
import { resolveMarkerAnnotation } from './marker-engine';
import type {
  ChartConfig,
  ChartDimensions,
  ChartMargin,
  ChartTheme,
  LegendPosition,
  ResolvedLegendConfig
} from './types';

type MarginSide = keyof ChartMargin;

type LayoutChart = Pick<
  MCBaseChart,
  | 'autoSize'
  | 'chartTitle'
  | 'chartType'
  | 'clientHeight'
  | 'clientWidth'
  | 'data'
  | 'defaultLayers'
  | 'getAttribute'
  | 'getActiveLayers'
  | 'getBoundingClientRect'
  | 'parentElement'
  | 'querySelector'
  | 'resolveIsInteractive'
  | 'resolveLegendConfig'
  | 'resolveMargin'
  | 'resolveMarkersConfig'
  | 'resolveScaleConfig'
  | 'resolveTheme'
  | 'resolveViewConfig'
>;

type LayoutConfig = Pick<
  ChartConfig,
  'width' | 'height' | 'margin' | 'xTitle' | 'yTitle' | 'legend'
>;

export interface MeasuredLegendBox {
  position: LegendPosition;
  wrap: boolean;
  width: number;
  height: number;
  boxWidth: number;
  boxHeight: number;
}

export interface MeasuredAxisClearance extends ChartMargin {
  width: number;
  height: number;
}

export interface ResolvedChartLayout {
  dimensions: ChartDimensions;
  /** Inner margin space occupied closest to the plot edge (axes, markers, outer labels). */
  legendInnerClearance: ChartMargin;
}

export interface FrozenChartLayout {
  width: number;
  height: number;
  margin: ChartMargin;
  baselineMargin: ChartMargin;
  baseMargin: ChartMargin;
  legendInnerClearance: ChartMargin;
  explicitSides: ReadonlySet<MarginSide>;
}

const MARGIN_SIDES: readonly MarginSide[] = ['top', 'right', 'bottom', 'left'];
const EDGE_FILLING_VIEW_CONTROL_CHARTS = new Set(['tree', 'treemap', 'sankey', 'funnel']);
const BASE_DEFAULT_TOP_BOTTOM_PAD = 24;
const BASE_DEFAULT_SIDE_PAD = 36;
const VIEW_CONTROLS_BOTTOM_CLEARANCE = 38;

export function getLegendSideWidthBudget(
  legend: Pick<ResolvedLegendConfig, 'maxItemWidth'>
): number {
  return Math.min(180, Math.max(72, legend.maxItemWidth ?? 104));
}

export function getChartTitleBand(
  theme: Pick<ChartTheme, 'fontSize'>
): { height: number; centerFromTop: number } {
  const half = Math.ceil((theme.fontSize + 3) * 0.65);
  return { height: 16 + half * 2, centerFromTop: 8 + half };
}

export function getChartTitleY(
  marginTop: number,
  theme: Pick<ChartTheme, 'fontSize'>
): number {
  const band = getChartTitleBand(theme);
  return marginTop >= band.height
    ? -(marginTop - band.centerFromTop)
    : -Math.max(10, marginTop * 0.5);
}

function resolveOuterAxis(
  cfgVal: number | undefined,
  attrVal: string | null,
  fallback: number,
  min: number
): number {
  const raw =
    cfgVal && cfgVal > 0
      ? cfgVal
      : attrVal !== null && Number(attrVal) > 0
      ? Number(attrVal)
      : fallback;
  return Math.max(min, Math.round(raw));
}

function parseMarginAttribute(attr: string | null): Partial<ChartMargin> | null {
  if (!attr) return null;
  try {
    if (attr.trim().startsWith('{')) {
      const parsed = JSON.parse(attr) as Partial<ChartMargin>;
      const out: Partial<ChartMargin> = {};
      for (const side of MARGIN_SIDES) {
        if (parsed[side] !== undefined && Number.isFinite(Number(parsed[side]))) {
          out[side] = Number(parsed[side]);
        }
      }
      return out;
    }
    const parts = attr.split(/[\s,]+/).map(Number);
    if (parts.length === 1 && !Number.isNaN(parts[0])) {
      return { top: parts[0], right: parts[0], bottom: parts[0], left: parts[0] };
    }
    if (parts.length === 4 && parts.every((n) => !Number.isNaN(n))) {
      return { top: parts[0], right: parts[1], bottom: parts[2], left: parts[3] };
    }
  } catch {
    // Ignore malformed attribute
  }
  return null;
}

function getExplicitMarginSides(
  margin: Partial<ChartMargin> | undefined,
  attr: string | null
): Set<MarginSide> {
  const sides = new Set<MarginSide>();
  const parsedAttr = parseMarginAttribute(attr);
  for (const side of MARGIN_SIDES) {
    if (
      (margin?.[side] !== undefined && Number.isFinite(margin[side])) ||
      parsedAttr?.[side] !== undefined
    ) {
      sides.add(side);
    }
  }
  return sides;
}

function getCartesianAxisClearance(
  chart: LayoutChart,
  config: LayoutConfig,
  layers: readonly string[],
  width: number,
  height: number,
  measuredAxis?: MeasuredAxisClearance | null
): ChartMargin {
  if (
    !chart.defaultLayers.includes('axes') ||
    !layers.includes('axes') ||
    chart.chartType === 'radar'
  ) {
    return { top: 0, right: 0, bottom: 0, left: 0 };
  }
  const scaleCfg = chart.resolveScaleConfig();
  const xPos = scaleCfg.x?.position ?? 'bottom';
  const yPos = scaleCfg.y?.position ?? 'left';
  const hasXTitle = Boolean(scaleCfg.x?.title || config.xTitle || chart.getAttribute('x-title'));
  const hasYTitle = Boolean(scaleCfg.y?.title || config.yTitle || chart.getAttribute('y-title'));

  let top = xPos === 'top' || xPos === 'both' ? (hasXTitle ? 44 : 26) : 0;
  let bottom = xPos === 'bottom' || xPos === 'both' ? (hasXTitle ? 44 : 26) : 0;
  let left = yPos === 'left' || yPos === 'both' ? (hasYTitle ? 64 : 52) : 0;
  let right = yPos === 'right' || yPos === 'both' ? (hasYTitle ? 68 : 52) : 0;

  if (
    chart.autoSize &&
    measuredAxis &&
    measuredAxis.width === width &&
    measuredAxis.height === height
  ) {
    const maxV = Math.max(44, Math.floor(height * (xPos === 'both' ? 0.32 : 0.48)));
    const maxH = Math.max(68, Math.floor(width * (yPos === 'both' ? 0.25 : 0.35)));
    if (bottom > 0 && measuredAxis.bottom > 26) {
      bottom = Math.min(maxV, Math.max(bottom, measuredAxis.bottom + (hasXTitle ? 18 : 0)));
    }
    if (top > 0 && measuredAxis.top > 26) {
      top = Math.min(maxV, Math.max(top, measuredAxis.top + (hasXTitle ? 22 : 6)));
    }
    if (measuredAxis.left > 0) {
      left = Math.min(maxH, Math.max(left, measuredAxis.left));
    }
    if (measuredAxis.right > 0) {
      right = Math.min(maxH, Math.max(right, measuredAxis.right));
    }
  }

  return { top, right, bottom, left };
}

function computeMarkerAnnotationClearance(
  chart: LayoutChart,
  labelEngine: Pick<LabelEngine, 'measure'>
): ChartMargin {
  const clearance: ChartMargin = { top: 0, right: 0, bottom: 0, left: 0 };
  const markers = chart.resolveMarkersConfig();
  if (markers.length === 0) return clearance;

  let theme: ChartTheme | null = null;
  for (const m of markers) {
    const ann = resolveMarkerAnnotation(m);
    if (!ann) continue;
    theme ??= chart.resolveTheme();
    const measured = labelEngine.measure(
      ann.text,
      {
        type: 'marker',
        fontSize: ann.fontSize ?? Math.max(10, theme.fontSize - 1),
        fontWeight: ann.fontWeight ?? 600,
        background: ann.background,
        padding: ann.labelPadding,
        icon: ann.icon
      },
      theme
    );
    const side = ann.position as MarginSide;
    if (side === 'left' || side === 'right' || side === 'top' || side === 'bottom') {
      const extent = side === 'left' || side === 'right' ? measured.boxWidth : measured.boxHeight;
      clearance[side] = Math.max(clearance[side], Math.ceil(extent + ann.padding + 14));
    }
  }
  return clearance;
}

export function resolveChartLayout(
  chart: LayoutChart,
  config: LayoutConfig,
  labelEngine: Pick<LabelEngine, 'measure'>,
  measuredLegend?: MeasuredLegendBox | null,
  measuredAxis?: MeasuredAxisClearance | null
): ResolvedChartLayout {
  const hostRect = chart.getBoundingClientRect?.() ?? { width: 0, height: 0 };
  const parent = chart.parentElement;
  const parentRect = parent?.getBoundingClientRect?.() ?? { width: 0, height: 0 };
  const hostW = chart.clientWidth || Math.round(hostRect.width) || 0;
  const hostH = chart.clientHeight || Math.round(hostRect.height) || 0;
  const parentW = (parent?.clientWidth || Math.round(parentRect.width)) ?? 0;
  const parentH = (parent?.clientHeight || Math.round(parentRect.height)) ?? 0;

  const width = resolveOuterAxis(
    config.width,
    chart.getAttribute('width'),
    hostW || parentW || 640,
    160
  );
  const height = resolveOuterAxis(
    config.height,
    chart.getAttribute('height'),
    hostH || parentH || (chart.autoSize ? Math.max(280, Math.round(width * 0.56)) : 380),
    140
  );

  const baseMargin = { ...chart.resolveMargin() };
  const margin = { ...baseMargin };
  // With autoSize on, user margins are ignored, so no side can count as
  // "explicit" — every auto clearance applies normally.
  const explicitSides: ReadonlySet<MarginSide> = chart.autoSize
    ? new Set<MarginSide>()
    : getExplicitMarginSides(config.margin, chart.getAttribute('margin'));
  const layers = chart.getActiveLayers();
  const axisClearance = getCartesianAxisClearance(
    chart,
    config,
    layers,
    width,
    height,
    measuredAxis
  );
  const markerClearance = computeMarkerAnnotationClearance(chart, labelEngine);

  const legendInnerClearance: ChartMargin = {
    top: Math.max(baseMargin.top > BASE_DEFAULT_TOP_BOTTOM_PAD ? baseMargin.top : 4, axisClearance.top, markerClearance.top),
    bottom: Math.max(baseMargin.bottom > BASE_DEFAULT_TOP_BOTTOM_PAD ? baseMargin.bottom : 6, axisClearance.bottom, markerClearance.bottom),
    left: Math.max(baseMargin.left > BASE_DEFAULT_SIDE_PAD ? baseMargin.left : 8, axisClearance.left, markerClearance.left),
    right: Math.max(baseMargin.right > BASE_DEFAULT_SIDE_PAD ? baseMargin.right : 8, axisClearance.right, markerClearance.right)
  };

  // 1. Active Cartesian axes + outside marker annotations
  if (axisClearance.top > 0) margin.top = Math.max(margin.top, axisClearance.top);
  if (axisClearance.right > 0) margin.right = Math.max(margin.right, axisClearance.right);
  if (axisClearance.bottom > 0 && !explicitSides.has('bottom')) {
    margin.bottom = Math.max(margin.bottom, axisClearance.bottom + 8);
  }
  if (axisClearance.left > 0 && !explicitSides.has('left')) {
    margin.left = Math.max(margin.left, axisClearance.left);
  }
  for (const side of MARGIN_SIDES) {
    margin[side] = Math.max(margin[side], markerClearance[side]);
  }

  // 2. Chart title band on top outer edge
  if (chart.chartTitle && !explicitSides.has('top')) {
    const innerTop = Math.max(
      baseMargin.top > BASE_DEFAULT_TOP_BOTTOM_PAD ? baseMargin.top : 0,
      axisClearance.top,
      markerClearance.top
    );
    margin.top = Math.max(margin.top, innerTop + getChartTitleBand(chart.resolveTheme()).height);
  }

  // 3. Legend clearance on all 4 sides
  expandMarginForLegend(
    chart,
    config,
    margin,
    legendInnerClearance,
    axisClearance,
    layers,
    width,
    height,
    explicitSides,
    measuredLegend
  );

  // 4. Floating view controls on edge-filling charts
  if (
    EDGE_FILLING_VIEW_CONTROL_CHARTS.has(chart.chartType) &&
    isChartFeatureEnabled('zoom') &&
    chart.resolveIsInteractive()
  ) {
    const view = chart.resolveViewConfig();
    const pos = view.controlsPosition ?? 'bottom-right';
    if (!explicitSides.has('bottom') && view.showControls && pos.startsWith('bottom')) {
      margin.bottom = Math.max(margin.bottom, VIEW_CONTROLS_BOTTOM_CLEARANCE);
    }
    if (!explicitSides.has('top') && view.showControls && pos.startsWith('top')) {
      margin.top = Math.max(margin.top, VIEW_CONTROLS_BOTTOM_CLEARANCE);
    }
  }

  // 5. Compact default horizontal margins on narrow mobile viewports (< 420 px)
  if (width < 420 && explicitSides.size === 0) {
    const maxHorizontal = Math.max(44, Math.floor(width * 0.44));
    const totalHorizontal = margin.left + margin.right;
    if (totalHorizontal > maxHorizontal && totalHorizontal > 0) {
      const ratio = maxHorizontal / totalHorizontal;
      margin.left = Math.max(24, Math.floor(margin.left * ratio));
      margin.right = Math.max(12, Math.floor(margin.right * ratio));
      legendInnerClearance.left = Math.min(Math.floor(legendInnerClearance.left * ratio), Math.max(4, margin.left - 44));
      legendInnerClearance.right = Math.min(Math.floor(legendInnerClearance.right * ratio), Math.max(4, margin.right - 44));
    }
  }

  return {
    dimensions: {
      width,
      height,
      innerWidth: Math.max(40, width - margin.left - margin.right),
      innerHeight: Math.max(40, height - margin.top - margin.bottom),
      margin
    },
    legendInnerClearance
  };
}

/**
 * Resolves chart layout while `autoSize` is off using the locked snapshot so
 * non-explicit legend, title, control, layer, or container changes never move
 * or resize the plot.
 */
export function resolveFrozenChartLayout(
  chart: LayoutChart,
  config: LayoutConfig,
  frozen: FrozenChartLayout
): { layout: ResolvedChartLayout; updatedFrozen: FrozenChartLayout } {
  const width = resolveOuterAxis(config.width, chart.getAttribute('width'), frozen.width, 160);
  const height = resolveOuterAxis(config.height, chart.getAttribute('height'), frozen.height, 140);
  const nextBaseMargin = { ...chart.resolveMargin() };
  const explicitSides = getExplicitMarginSides(config.margin, chart.getAttribute('margin'));
  const margin: ChartMargin = { ...frozen.margin };
  const baselineMargin: ChartMargin = { ...frozen.baselineMargin };

  for (const side of MARGIN_SIDES) {
    const isExplicit = explicitSides.has(side);
    const wasExplicit = frozen.explicitSides.has(side);
    if (isExplicit && (!wasExplicit || nextBaseMargin[side] !== frozen.baseMargin[side])) {
      margin[side] = nextBaseMargin[side];
    } else if (!isExplicit && wasExplicit) {
      margin[side] = baselineMargin[side];
    } else if (!isExplicit && nextBaseMargin[side] !== frozen.baseMargin[side]) {
      margin[side] = Math.max(nextBaseMargin[side], frozen.margin[side] + nextBaseMargin[side] - frozen.baseMargin[side]);
      baselineMargin[side] = margin[side];
    }
  }

  const legendInnerClearance = { ...frozen.legendInnerClearance };
  return {
    layout: {
      dimensions: {
        width,
        height,
        innerWidth: Math.max(40, width - margin.left - margin.right),
        innerHeight: Math.max(40, height - margin.top - margin.bottom),
        margin
      },
      legendInnerClearance
    },
    updatedFrozen: {
      width,
      height,
      margin: { ...margin },
      baselineMargin,
      baseMargin: nextBaseMargin,
      legendInnerClearance,
      explicitSides
    }
  };
}

export function createFrozenChartLayout(
  chart: LayoutChart,
  config: LayoutConfig,
  resolved: ResolvedChartLayout
): FrozenChartLayout {
  return {
    width: resolved.dimensions.width,
    height: resolved.dimensions.height,
    margin: { ...resolved.dimensions.margin },
    baselineMargin: { ...resolved.dimensions.margin },
    baseMargin: { ...chart.resolveMargin() },
    legendInnerClearance: { ...resolved.legendInnerClearance },
    // Mirrors resolveChartLayout: with autoSize on, user margins are ignored,
    // so no side may be recorded as explicit — otherwise toggling autoSize off
    // would treat a still-configured margin as "already explicit" (wasExplicit)
    // and fail to re-apply it when it equals the default or the computed value.
    explicitSides: chart.autoSize
      ? new Set<MarginSide>()
      : getExplicitMarginSides(config.margin, chart.getAttribute('margin'))
  };
}

function expandMarginForLegend(
  chart: LayoutChart,
  config: LayoutConfig,
  margin: ChartMargin,
  innerClearance: ChartMargin,
  cartesianAxisClearance: ChartMargin,
  layers: string[],
  width: number,
  height: number,
  explicitSides: ReadonlySet<MarginSide>,
  measuredLegend?: MeasuredLegendBox | null
): void {
  const legend = chart.resolveLegendConfig();
  if (!legend.enabled || !layers.includes('legends')) return;

  const { padding: pad, position } = legend;
  const side = getLegendMarginSide(position);
  const vertical = side === 'left' || side === 'right';
  const space = vertical ? width - margin.left - margin.right : height - margin.top - margin.bottom;
  const maxMargin = Math.max(margin[side], margin[side] + space - 40);

  if (chart.chartType === 'heatmap' && isHeatmapColorLegend(legend)) {
    const { depth } = getHeatmapLegendMetrics(legend);
    const staticClearance = layers.includes('axes')
      ? getHeatmapLegendAxisClearance(
          position,
          chart.resolveScaleConfig(),
          Boolean(config.xTitle || chart.getAttribute('x-title')),
          Boolean(config.yTitle || chart.getAttribute('y-title'))
        )
      : 0;
    const axisClearance =
      staticClearance > 0
        ? Math.max(staticClearance, cartesianAxisClearance[side])
        : staticClearance;
    innerClearance[side] = axisClearance;
    const crossPad = vertical ? pad.left + pad.right : pad.top + pad.bottom;
    const titleExtra = side === 'top' && chart.chartTitle ? getChartTitleBand(chart.resolveTheme()).height : 0;
    margin[side] = Math.max(margin[side], Math.min(Math.ceil(axisClearance + depth + crossPad + titleExtra), maxMargin));
    return;
  }

  const hasCustomLegend =
    (config.legend !== undefined && config.legend !== false) ||
    chart.querySelector(':scope > mc-legend') !== null;
  const isMultiSeriesGauge =
    chart.chartType === 'gauge' && Array.isArray(chart.data) && chart.data.length > 1;
  const usesCategoricalLegend =
    chart.defaultLayers.includes('legends') &&
    chart.chartType !== 'heatmap' &&
    (chart.chartType !== 'gauge' || isMultiSeriesGauge);

  if (!hasCustomLegend && (!usesCategoricalLegend || explicitSides.has(side))) return;

  const matchedMeasured =
    chart.autoSize &&
    measuredLegend &&
    measuredLegend.width === width &&
    measuredLegend.height === height &&
    measuredLegend.position === position &&
    measuredLegend.wrap === legend.wrap
      ? measuredLegend
      : null;

  let needed: number;
  if (vertical) {
    const sideBoxW = Math.max(
      getLegendSideWidthBudget(legend) + pad.left + pad.right,
      matchedMeasured?.boxWidth ?? 0
    );
    needed = innerClearance[side] + sideBoxW + 4;
  } else {
    const baseRowH = Math.max(16, (legend.fontSize ?? 11) + 6);
    const rowBoxH = Math.max(baseRowH + pad.top + pad.bottom, matchedMeasured?.boxHeight ?? 0);
    const outerPad =
      side === 'top'
        ? chart.chartTitle
          ? getChartTitleBand(chart.resolveTheme()).height
          : 4
        : 8;
    needed = innerClearance[side] + rowBoxH + outerPad;
  }

  margin[side] = Math.max(margin[side], Math.min(Math.ceil(needed), maxMargin));
}

export function resolveChartMargin(
  defaults: ChartMargin,
  margin: Partial<ChartMargin> | undefined,
  attr: string | null
): ChartMargin {
  const base = { ...defaults, ...margin };
  const parsed = parseMarginAttribute(attr);
  return parsed ? { ...base, ...parsed } : base;
}
