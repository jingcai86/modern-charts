import type { MCBaseChart } from './base-chart';
import { isChartFeatureEnabled } from './features';
import {
  getHeatmapLegendAxisClearance,
  getHeatmapLegendMetrics
} from './heatmap-legend-layout';
import type { LabelEngine } from './label-engine';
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
  itemCount: number;
}

export interface ResolvedChartLayout {
  dimensions: ChartDimensions;
  /**
   * Space already occupied inside each margin side (between the plot edge and
   * any categorical legend): active axes, outside marker annotations, or
   * chart-specific outer labels. Shared by `expandMarginForLegend` and
   * `renderLegendItems` so all 4 legend positions align identically.
   */
  legendInnerClearance: ChartMargin;
}

export interface FrozenChartLayout {
  width: number;
  height: number;
  margin: ChartMargin;
  /** Margin snapshot before caller-added explicit overrides on subsequent updates */
  baselineMargin: ChartMargin;
  baseMargin: ChartMargin;
  legendInnerClearance: ChartMargin;
  explicitSides: ReadonlySet<MarginSide>;
}

export function getLegendSideWidthBudget(
  legend: Pick<ResolvedLegendConfig, 'maxItemWidth'>
): number {
  return Math.min(180, Math.max(72, legend.maxItemWidth ?? 104));
}

/**
 * Charts whose plot marks or labels reach the bottom-right corner and need
 * bottom clearance above floating `.mc-view-controls` when no bottom axis or
 * bottom legend already provides it.
 */
const EDGE_FILLING_VIEW_CONTROL_CHARTS = new Set([
  'tree',
  'treemap',
  'sankey',
  'funnel'
]);

const BASE_DEFAULT_TOP_BOTTOM_PAD = 24;
const BASE_DEFAULT_SIDE_PAD = 36;
const VIEW_CONTROLS_BOTTOM_CLEARANCE = 38;

/**
 * Single source of truth for chart title vertical metrics, shared by
 * `expandMarginForTitle`, `expandMarginForLegend`, `base-chart.ts`,
 * `legend-items.ts`, and `heatmap-color-legend.ts`.
 */
export function getChartTitleBand(
  theme: Pick<ChartTheme, 'fontSize'>
): { height: number; centerFromTop: number } {
  const titleFontSize = theme.fontSize + 3;
  const titleHalfHeight = Math.ceil(titleFontSize * 0.65);
  const topPad = 8;
  const bottomGap = 8;
  return {
    height: topPad + titleHalfHeight * 2 + bottomGap,
    centerFromTop: topPad + titleHalfHeight
  };
}

/**
 * Resolves the exact y-coordinate (in rootGroup plot coordinates) for the chart
 * title so it stays anchored at the top outer edge of the SVG even when top
 * legends or top axes expand `margin.top`.
 */
export function getChartTitleY(
  marginTop: number,
  theme: Pick<ChartTheme, 'fontSize'>
): number {
  const band = getChartTitleBand(theme);
  if (marginTop >= band.height) {
    return -(marginTop - band.centerFromTop);
  }
  return -Math.max(10, marginTop * 0.5);
}

const MARGIN_SIDES: readonly MarginSide[] = ['top', 'right', 'bottom', 'left'];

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

/**
 * Identifies which margin sides were explicitly supplied by the caller via
 * `config.margin` or a valid `margin` HTML attribute.
 */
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

/**
 * Symmetric 4-side clearance required by active Cartesian X/Y axes.
 */
export function getCartesianAxisClearance(
  chart: Pick<LayoutChart, 'chartType' | 'defaultLayers' | 'getAttribute' | 'resolveScaleConfig'>,
  config: Pick<LayoutConfig, 'xTitle' | 'yTitle'>,
  layers: readonly string[]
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
  const hasXTitle = Boolean(
    scaleCfg.x?.title || config.xTitle || chart.getAttribute('x-title')
  );
  const hasYTitle = Boolean(
    scaleCfg.y?.title || config.yTitle || chart.getAttribute('y-title')
  );

  return {
    top: xPos === 'top' || xPos === 'both' ? (hasXTitle ? 44 : 26) : 0,
    bottom: xPos === 'bottom' || xPos === 'both' ? (hasXTitle ? 44 : 26) : 0,
    left: yPos === 'left' || yPos === 'both' ? (hasYTitle ? 64 : 52) : 0,
    right: yPos === 'right' || yPos === 'both' ? (hasYTitle ? 68 : 52) : 0
  };
}

/**
 * Resolves full chart dimensions AND per-side legend slot inner clearances in
 * one symmetric 4-side pass.
 */
export function resolveChartLayout(
  chart: LayoutChart,
  config: LayoutConfig,
  labelEngine: Pick<LabelEngine, 'measure'>,
  measuredLegend?: MeasuredLegendBox | null
): ResolvedChartLayout {
  const cfgW = config.width;
  const cfgH = config.height;
  const attrW = chart.getAttribute('width');
  const attrH = chart.getAttribute('height');

  const hostRect = chart.getBoundingClientRect?.() ?? { width: 0, height: 0 };
  const parent = chart.parentElement;
  const parentRect = parent?.getBoundingClientRect?.() ?? {
    width: 0,
    height: 0
  };

  const parentW =
    (parent?.clientWidth || Math.round(parentRect.width)) ?? 0;
  const parentH =
    (parent?.clientHeight || Math.round(parentRect.height)) ?? 0;
  const hostW = chart.clientWidth || Math.round(hostRect.width) || 0;
  const hostH = chart.clientHeight || Math.round(hostRect.height) || 0;

  let width =
    cfgW && cfgW > 0
      ? cfgW
      : attrW !== null && Number(attrW) > 0
      ? Number(attrW)
      : hostW > 0
      ? hostW
      : parentW > 0
      ? parentW
      : 640;

  let height =
    cfgH && cfgH > 0
      ? cfgH
      : attrH !== null && Number(attrH) > 0
      ? Number(attrH)
      : hostH > 0
      ? hostH
      : parentH > 0
      ? parentH
      : chart.autoSize
      ? Math.max(280, Math.round(width * 0.56))
      : 380;

  width = Math.max(160, Math.round(width));
  height = Math.max(140, Math.round(height));

  const baseMargin = { ...chart.resolveMargin() };
  const margin = { ...baseMargin };
  const explicitSides = getExplicitMarginSides(
    config.margin,
    chart.getAttribute('margin')
  );
  const layers = chart.getActiveLayers();

  const axisClearance = getCartesianAxisClearance(chart, config, layers);
  const markerClearance = computeMarkerAnnotationClearance(chart, labelEngine);

  // Inner space occupied closest to the plot edge on each of the 4 sides
  // (chart-specific outer labels, active axes, and outside marker annotations).
  const legendInnerClearance: ChartMargin = {
    top: Math.max(
      baseMargin.top > BASE_DEFAULT_TOP_BOTTOM_PAD ? baseMargin.top : 4,
      axisClearance.top,
      markerClearance.top
    ),
    bottom: Math.max(
      baseMargin.bottom > BASE_DEFAULT_TOP_BOTTOM_PAD ? baseMargin.bottom : 6,
      axisClearance.bottom,
      markerClearance.bottom
    ),
    left: Math.max(
      baseMargin.left > BASE_DEFAULT_SIDE_PAD ? baseMargin.left : 8,
      axisClearance.left,
      markerClearance.left
    ),
    right: Math.max(
      baseMargin.right > BASE_DEFAULT_SIDE_PAD ? baseMargin.right : 8,
      axisClearance.right,
      markerClearance.right
    )
  };

  applyAxisMargins(margin, axisClearance, explicitSides);
  applyMarkerAnnotationMargins(margin, markerClearance);
  expandMarginForTitle(chart, margin, baseMargin, axisClearance, markerClearance, explicitSides);
  expandMarginForLegend(
    chart,
    config,
    margin,
    legendInnerClearance,
    layers,
    width,
    height,
    explicitSides,
    measuredLegend
  );
  expandMarginForViewControls(chart, margin, explicitSides);
  compactMarginsForNarrowContainer(margin, legendInnerClearance, width, explicitSides);

  const innerWidth = Math.max(40, width - margin.left - margin.right);
  const innerHeight = Math.max(40, height - margin.top - margin.bottom);

  return {
    dimensions: { width, height, innerWidth, innerHeight, margin },
    legendInnerClearance
  };
}

/**
 * Resolves chart layout while `autoSize` is off using the previously locked
 * layout snapshot so legend toggles, legend position changes, wrapping, titles,
 * view controls, or container CSS resizes never move or resize the plot.
 * Only explicit caller `width`, `height`, `margin`, or chart-specific base
 * margin overrides (such as bar `outerLabels.padding`) update the locked box.
 */
export function resolveFrozenChartLayout(
  chart: LayoutChart,
  config: LayoutConfig,
  frozen: FrozenChartLayout
): { layout: ResolvedChartLayout; updatedFrozen: FrozenChartLayout } {
  const cfgW = config.width;
  const cfgH = config.height;
  const attrW = chart.getAttribute('width');
  const attrH = chart.getAttribute('height');

  let width =
    cfgW && cfgW > 0
      ? cfgW
      : attrW !== null && Number(attrW) > 0
      ? Number(attrW)
      : frozen.width;

  let height =
    cfgH && cfgH > 0
      ? cfgH
      : attrH !== null && Number(attrH) > 0
      ? Number(attrH)
      : frozen.height;

  width = Math.max(160, Math.round(width));
  height = Math.max(140, Math.round(height));

  const nextBaseMargin = { ...chart.resolveMargin() };
  const explicitSides = getExplicitMarginSides(
    config.margin,
    chart.getAttribute('margin')
  );
  const margin: ChartMargin = { ...frozen.margin };
  const baselineMargin: ChartMargin = { ...frozen.baselineMargin };

  for (const side of MARGIN_SIDES) {
    const isExplicit = explicitSides.has(side);
    const wasExplicit = frozen.explicitSides.has(side);
    if (
      isExplicit &&
      (!wasExplicit || nextBaseMargin[side] !== frozen.baseMargin[side])
    ) {
      margin[side] = nextBaseMargin[side];
    } else if (!isExplicit && wasExplicit) {
      margin[side] = baselineMargin[side];
    } else if (!isExplicit && nextBaseMargin[side] !== frozen.baseMargin[side]) {
      const delta = nextBaseMargin[side] - frozen.baseMargin[side];
      margin[side] = Math.max(nextBaseMargin[side], frozen.margin[side] + delta);
      baselineMargin[side] = margin[side];
    }
  }

  const innerWidth = Math.max(40, width - margin.left - margin.right);
  const innerHeight = Math.max(40, height - margin.top - margin.bottom);
  const legendInnerClearance = { ...frozen.legendInnerClearance };

  return {
    layout: {
      dimensions: { width, height, innerWidth, innerHeight, margin },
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
    explicitSides: getExplicitMarginSides(
      config.margin,
      chart.getAttribute('margin')
    )
  };
}

export function resolveChartDimensions(
  chart: LayoutChart,
  config: LayoutConfig,
  labelEngine: Pick<LabelEngine, 'measure'>,
  measuredLegend?: MeasuredLegendBox | null
): ChartDimensions {
  return resolveChartLayout(chart, config, labelEngine, measuredLegend).dimensions;
}

/**
 * Prevents default desktop margins from starving the plot area inside narrow
 * mobile containers (< 420 px) unless the caller supplied explicit margins.
 */
function compactMarginsForNarrowContainer(
  margin: ChartMargin,
  legendInnerClearance: ChartMargin,
  width: number,
  explicitSides: ReadonlySet<MarginSide>
): void {
  if (width >= 420 || explicitSides.size > 0) return;
  const maxHorizontal = Math.max(44, Math.floor(width * 0.44));
  const totalHorizontal = margin.left + margin.right;
  if (totalHorizontal > maxHorizontal && totalHorizontal > 0) {
    const ratio = maxHorizontal / totalHorizontal;
    margin.left = Math.max(24, Math.floor(margin.left * ratio));
    margin.right = Math.max(12, Math.floor(margin.right * ratio));
    legendInnerClearance.left = Math.min(
      Math.floor(legendInnerClearance.left * ratio),
      Math.max(4, margin.left - 44)
    );
    legendInnerClearance.right = Math.min(
      Math.floor(legendInnerClearance.right * ratio),
      Math.max(4, margin.right - 44)
    );
  }
}

function applyAxisMargins(
  margin: ChartMargin,
  axisClearance: ChartMargin,
  explicitSides: ReadonlySet<MarginSide>
): void {
  // Always ensure non-default top/right axes have room; for default bottom/left
  // axes respect explicit caller-pinned sides.
  if (axisClearance.top > 0) {
    margin.top = Math.max(margin.top, axisClearance.top);
  }
  if (axisClearance.right > 0) {
    margin.right = Math.max(margin.right, axisClearance.right);
  }
  if (axisClearance.bottom > 0 && !explicitSides.has('bottom')) {
    margin.bottom = Math.max(margin.bottom, axisClearance.bottom + 8);
  }
  if (axisClearance.left > 0 && !explicitSides.has('left')) {
    margin.left = Math.max(margin.left, axisClearance.left);
  }
}

function expandMarginForTitle(
  chart: LayoutChart,
  margin: ChartMargin,
  baseMargin: ChartMargin,
  axisClearance: ChartMargin,
  markerClearance: ChartMargin,
  explicitSides: ReadonlySet<MarginSide>
): void {
  if (!chart.chartTitle || explicitSides.has('top')) return;
  const titleBand = getChartTitleBand(chart.resolveTheme());
  const innerTop = Math.max(
    baseMargin.top > BASE_DEFAULT_TOP_BOTTOM_PAD ? baseMargin.top : 0,
    axisClearance.top,
    markerClearance.top
  );
  margin.top = Math.max(margin.top, innerTop + titleBand.height);
}

/**
 * Computes space needed on each of the 4 sides when any active marker defines
 * an outside `annotation` (`left`, `right`, `top`, or `bottom`).
 */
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

    if (!theme) theme = chart.resolveTheme();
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

function applyMarkerAnnotationMargins(
  margin: ChartMargin,
  markerClearance: ChartMargin
): void {
  for (const side of MARGIN_SIDES) {
    margin[side] = Math.max(margin[side], markerClearance[side]);
  }
}

function expandMarginForHeatmapColorLegend(
  chart: LayoutChart,
  config: LayoutConfig,
  margin: ChartMargin,
  legend: ResolvedLegendConfig,
  layers: string[],
  width: number,
  height: number
): void {
  const { vertical, depth } = getHeatmapLegendMetrics(legend);
  const { padding, position } = legend;
  const axisClearance = layers.includes('axes')
    ? getHeatmapLegendAxisClearance(
        position,
        chart.resolveScaleConfig(),
        Boolean(config.xTitle || chart.getAttribute('x-title')),
        Boolean(config.yTitle || chart.getAttribute('y-title'))
      )
    : 0;
  const space = vertical
    ? width - margin.left - margin.right
    : height - margin.top - margin.bottom;
  const maxMargin = margin[position] + space - 40;
  const crossPadding = vertical
    ? padding.left + padding.right
    : padding.top + padding.bottom;
  let needed = axisClearance + depth + crossPadding;
  if (position === 'top' && chart.chartTitle) {
    needed += getChartTitleBand(chart.resolveTheme()).height;
  }
  margin[position] = Math.max(
    margin[position],
    Math.min(Math.ceil(needed), maxMargin)
  );
}

function expandMarginForLegend(
  chart: LayoutChart,
  config: LayoutConfig,
  margin: ChartMargin,
  innerClearance: ChartMargin,
  layers: string[],
  width: number,
  height: number,
  explicitSides: ReadonlySet<MarginSide>,
  measuredLegend?: MeasuredLegendBox | null
): void {
  const legend = chart.resolveLegendConfig();
  const legendActive = legend.enabled && layers.includes('legends');
  // Only release legend space when autoSize is enabled; when autoSize is off,
  // toggling legend visibility or removing the legends layer hides the legend
  // in place without resizing the plot area.
  if (chart.autoSize && !legendActive) return;

  const isHeatmapColor =
    chart.chartType === 'heatmap' &&
    legend.type !== 'piecewise' &&
    legend.type !== 'categorical';
  if (isHeatmapColor) {
    expandMarginForHeatmapColorLegend(
      chart,
      config,
      margin,
      legend,
      layers,
      width,
      height
    );
    return;
  }

  const hasCustomLegend =
    (config.legend !== undefined && config.legend !== false) ||
    chart.querySelector(':scope > mc-legend') !== null;
  const isMultiSeriesGauge =
    chart.chartType === 'gauge' &&
    Array.isArray(chart.data) &&
    chart.data.length > 1;
  const usesCategoricalLegend =
    chart.defaultLayers.includes('legends') &&
    chart.chartType !== 'heatmap' &&
    (chart.chartType !== 'gauge' || isMultiSeriesGauge);

  if (!hasCustomLegend && !usesCategoricalLegend) return;

  const position: LegendPosition = legend.position;
  if (!hasCustomLegend && explicitSides.has(position)) {
    return;
  }

  const pad = legend.padding;
  const baseRowH = Math.max(16, (legend.fontSize ?? 11) + 6);
  const vertical = position === 'left' || position === 'right';
  const space = vertical
    ? width - margin.left - margin.right
    : height - margin.top - margin.bottom;
  const maxMargin = Math.max(margin[position], margin[position] + space - 40);

  const matchedMeasured =
    chart.autoSize &&
    measuredLegend &&
    measuredLegend.itemCount > 0 &&
    measuredLegend.width === width &&
    measuredLegend.height === height &&
    measuredLegend.position === position &&
    measuredLegend.wrap === legend.wrap
      ? measuredLegend
      : null;

  let needed = 0;
  if (position === 'top') {
    const outerTitle = chart.chartTitle
      ? getChartTitleBand(chart.resolveTheme()).height
      : 4;
    const rowBoxH = Math.max(
      baseRowH + pad.top + pad.bottom,
      matchedMeasured?.boxHeight ?? 0
    );
    needed = innerClearance.top + rowBoxH + outerTitle;
  } else if (position === 'bottom') {
    const rowBoxH = Math.max(
      baseRowH + pad.top + pad.bottom,
      matchedMeasured?.boxHeight ?? 0
    );
    needed = innerClearance.bottom + rowBoxH + 8;
  } else {
    // 'left' or 'right': stack outside any axis or outer labels on that side
    const sideLegendWidth = getLegendSideWidthBudget(legend);
    const sideBoxW = Math.max(
      sideLegendWidth + pad.left + pad.right,
      matchedMeasured?.boxWidth ?? 0
    );
    needed = innerClearance[position] + sideBoxW + 4;
  }

  margin[position] = Math.max(
    margin[position],
    Math.min(Math.ceil(needed), maxMargin)
  );
}

/**
 * Reserves bottom clearance above floating `.mc-view-controls` / `.mc-view-slider`
 * for edge-filling rectangular plots when interactive zoom controls are active
 * and no bottom axis or bottom legend already reserves enough room.
 */
function expandMarginForViewControls(
  chart: LayoutChart,
  margin: ChartMargin,
  explicitSides: ReadonlySet<MarginSide>
): void {
  if (explicitSides.has('bottom')) return;
  if (!EDGE_FILLING_VIEW_CONTROL_CHARTS.has(chart.chartType)) return;
  if (!isChartFeatureEnabled('zoom') || !chart.resolveIsInteractive()) return;
  const view = chart.resolveViewConfig();
  const hasBottomControls = Boolean(view.slider || view.showControls);
  if (!hasBottomControls) return;
  margin.bottom = Math.max(margin.bottom, VIEW_CONTROLS_BOTTOM_CLEARANCE);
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
