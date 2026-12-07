import type { LineSeries } from '../../../src/charts/mc-line-chart.types';
import type { ScatterSeries } from '../../../src/charts/mc-scatter-chart.types';
import { normalizeOverflowInput } from '../../../src/core/label-overflow-config';
import type { ChartConfig, ScaleAxisConfig } from '../../../src/index';
import { getLabelOverrides } from '../utils/label-config';
import type { AttributeDependencyContext } from './attribute-dependencies';
import { overriddenBy, type AttributeDisabledReason } from './attribute-dependency-reason';
import { SCATTER_CHART_ENTRY } from './charts/scatter';

type DisabledReason = string | AttributeDisabledReason | undefined;

function configuredAxis(config: ChartConfig, axis: 'x' | 'y'): Partial<ScaleAxisConfig> {
  return { ...config[`${axis}Scale`], ...config.scales?.[axis] };
}

function scalePropertyPath(config: ChartConfig, axis: 'x' | 'y', property: keyof ScaleAxisConfig): string {
  return Object.hasOwn(config.scales?.[axis] ?? {}, property)
    ? `scales.${axis}.${property}`
    : `${axis}Scale.${property}`;
}

function lineUsesFixedNumericDomain(config: ChartConfig): boolean {
  const axis = configuredAxis(config, 'y');
  return Number.isFinite(axis.min) && Number.isFinite(axis.max) &&
    axis.type !== 'band' && axis.type !== 'point' && axis.type !== 'time';
}

const scatterSymbols = new Set(
  SCATTER_CHART_ENTRY.specificAttributes.find((spec) => spec.configPath === 'symbol')?.options?.map(({ value }) => value)
);

function getScatterRotationDisabledReason(config: ChartConfig): DisabledReason {
  const series: ScatterSeries[] = Array.isArray(config.data) ? config.data : [];
  const defaultSymbol = typeof config.symbol === 'string' && scatterSymbols.has(config.symbol)
    ? config.symbol
    : 'circle';
  let hasPoints = false;
  let hasNonCircularPoints = false;

  for (const item of series) {
    if (!Array.isArray(item?.data)) continue;
    const seriesSymbol = item.symbol && scatterSymbols.has(item.symbol) ? item.symbol : defaultSymbol;
    for (const point of item.data) {
      hasPoints = true;
      const symbol = point?.symbol && scatterSymbols.has(point.symbol) ? point.symbol : seriesSymbol;
      if (symbol === 'circle') continue;
      hasNonCircularPoints = true;
      if (!Number.isFinite(point?.symbolRotate) && !Number.isFinite(item.symbolRotate)) return undefined;
    }
  }

  if (hasNonCircularPoints) return overriddenBy('data[].symbolRotate / data[].data[].symbolRotate');
  if (hasPoints || defaultSymbol === 'circle') return 'Not visible on circular symbols';
  return undefined;
}

function getBarDisabledReason(path: string, config: ChartConfig): DisabledReason {
  if (path === 'groupMode' || path === 'innerPadding') {
    const stackedScale = configuredAxis(config, 'y').stacked === true;
    if (path === 'groupMode' && stackedScale) {
      return overriddenBy(scalePropertyPath(config, 'y', 'stacked'));
    }
    if (path === 'innerPadding' && (config.groupMode === 'stacked' || stackedScale)) {
      return 'Only applies in grouped mode';
    }
  }
  if (path === 'xScale.padding') {
    if (Number.isFinite(config.padding)) return 'Overridden by padding';
    if (Object.hasOwn(config.scales?.x ?? {}, 'padding')) return overriddenBy('scales.x.padding');
    const axis = configuredAxis(config, 'x');
    if (axis.innerPadding != null && axis.outerPadding != null) {
      return overriddenBy([
        scalePropertyPath(config, 'x', 'innerPadding'),
        scalePropertyPath(config, 'x', 'outerPadding')
      ].join(' / '));
    }
  }
  if (
    path.startsWith('outerLabels.') &&
    path !== 'outerLabels.enabled' &&
    (config.outerLabels === false ||
      (typeof config.outerLabels === 'object' && config.outerLabels?.enabled === false))
  ) {
    return 'Disabled when outerLabels.enabled is false';
  }
  return undefined;
}

function getLineDisabledReason(path: string, config: ChartConfig): DisabledReason {
  if ((path === 'stacked' || path === 'yScale.stacked') && config.scales?.y?.stacked === true) {
    return overriddenBy('scales.y.stacked');
  }
  if (path === 'enableArea' || path === 'areaOpacity' || path === 'areaBaselineValue') {
    const stacked = config.stacked === true || configuredAxis(config, 'y').stacked === true;
    const affectsOnlyArea = path === 'areaBaselineValue' && lineUsesFixedNumericDomain(config);
    if (stacked && (path === 'enableArea' || affectsOnlyArea)) {
      return overriddenBy(config.stacked === true ? 'stacked' : scalePropertyPath(config, 'y', 'stacked'));
    }
    if (!stacked && !config.enableArea && (path === 'areaOpacity' || affectsOnlyArea)) {
      return 'Disabled when enableArea is false';
    }
  }
  if (path === 'yScale.reverse' && Object.hasOwn(config.scales?.y ?? {}, 'reverse')) {
    return overriddenBy('scales.y.reverse');
  }
  if (path === 'enablePointLabels') {
    if (Object.keys(normalizeOverflowInput(config.labelOverflow)).length) {
      return overriddenBy('labelOverflow');
    }
    if (getLabelOverrides(config).some(({ target }) => !target || target === 'data' || target === 'all')) {
      return overriddenBy('labels');
    }
  }
  if (path === 'lineStyle' || path === 'symbol') {
    const series: LineSeries[] = Array.isArray(config.data) ? config.data : [];
    if (series.length && series.every((item) => item?.[path] != null)) {
      return overriddenBy(`data[].${path}`);
    }
  }
  if (
    (path === 'pointBorderWidth' || path === 'symbol') &&
    config.pointSize !== undefined &&
    config.pointSize <= 0 &&
    !(Array.isArray(config.markers) &&
      config.markers.some((marker) => Number(marker?.matchStyle?.radius) > 0))
  ) {
    return 'Disabled when pointSize is 0';
  }
  if (path === 'crosshairType' || path === 'enableSlices') {
    if (config.isInteractive === false) return 'Disabled when isInteractive is false';
    if (path === 'crosshairType' && config.enableSlices === false) {
      return 'Disabled when enableSlices is false';
    }
  }
  return undefined;
}

function getHeatmapDisabledReason(path: string, { config, activeLayers }: AttributeDependencyContext): DisabledReason {
  const legend = typeof config.legend === 'object' ? config.legend : undefined;
  const legendType = legend?.type ?? 'continuous';
  const discrete = legendType === 'discrete';
  const legendRamp = discrete || legendType === 'continuous' ? legend?.colorScheme : undefined;
  const customRamp = typeof (legendRamp || config.colorScheme) === 'function';
  if (path === 'colorScheme' && legendRamp) return overriddenBy('legend.colorScheme');
  if (path === 'legend.blockGap' && !discrete) return 'Requires a discrete legend';
  if (path === 'legend.steps' && !discrete && !customRamp) {
    return 'Requires a discrete legend or a custom color ramp';
  }
  if (path === 'colorRampAdjust' && !customRamp) return 'Requires a custom color ramp';
  const showsLabels = config.enableLabels !== false && (!activeLayers || activeLayers.includes('labels'));
  if ((path === 'borderRadius' || (path === 'forceSquare' && !showsLabels)) && config.cellShape === 'circle') {
    return 'Only applies to rectangular cells';
  }
  if (
    path === 'cellPadding' &&
    Number.isFinite(config.xInnerPadding) &&
    Number.isFinite(config.yInnerPadding)
  ) {
    return 'Overridden by xInnerPadding and yInnerPadding';
  }
  return undefined;
}

function usesBumpEndpointLabels(config: ChartConfig): boolean {
  return config.enableLabels !== false && (config.startLabel === true || config.endLabel !== false);
}

function getBumpDisabledReason(path: string, { config, activeLayers }: AttributeDependencyContext): DisabledReason {
  const activePointStyle = path === 'activePointSize' || path === 'inactivePointSize';
  const showsLabels = usesBumpEndpointLabels(config) && (!activeLayers || activeLayers.includes('labels'));
  if (
    ((path === 'pointSize' && !showsLabels) || activePointStyle || path === 'pointBorderWidth') &&
    config.enablePoints === false
  ) {
    return 'Disabled when enablePoints is false';
  }
  if (
    (activePointStyle ||
      path === 'activeLineWidth' ||
      path === 'inactiveLineWidth' ||
      path === 'inactiveOpacity') &&
    config.isInteractive === false
  ) {
    return 'Disabled when isInteractive is false';
  }
  if ((path === 'startLabel' || path === 'endLabel') && config.enableLabels === false) {
    return 'Disabled when enableLabels is false';
  }
  if (path === 'reverse' && configuredAxis(config, 'y').reverse === true) {
    return overriddenBy(scalePropertyPath(config, 'y', 'reverse'));
  }
  return undefined;
}

export function getCartesianDisabledReason(
  path: string,
  ctx: AttributeDependencyContext
): DisabledReason {
  const { chartId, config } = ctx;
  switch (chartId) {
    case 'bar':
      return getBarDisabledReason(path, config);
    case 'line':
      return getLineDisabledReason(path, config);
    case 'heatmap':
      return getHeatmapDisabledReason(path, ctx);
    case 'bump':
      return getBumpDisabledReason(path, ctx);
    case 'boxplot':
      return path === 'outlierRadius' && config.showOutliers === false
        ? 'Disabled when showOutliers is false'
        : undefined;
    case 'radial-bar':
      if (path === 'trackOpacity' && config.enableTracks === false) {
        return 'Disabled when enableTracks is false';
      }
      if (path === 'padAngle' && config.groupMode === 'grouped') {
        return 'Only applies in stacked mode';
      }
      return undefined;
    case 'scatter':
      if (path === 'useMesh' && config.isInteractive === false) {
        return 'Disabled when isInteractive is false';
      }
      if (path === 'symbolRotate') {
        return getScatterRotationDisabledReason(config);
      }
      return undefined;
    default:
      return undefined;
  }
}

const BAR_OUTER_LABEL_PATHS = [
  'outerLabels.scope',
  'outerLabels.position',
  'outerLabels.negativePosition'
];

/** Controls whose effect is limited to the listed rendering layers. */
const LAYER_ATTRIBUTES: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>> = {
  bar: {
    bars: ['borderRadius'],
    axes: ['xTitle', 'yTitle'],
    labels: ['enableLabels', ...BAR_OUTER_LABEL_PATHS],
    outerLabels: BAR_OUTER_LABEL_PATHS
  },
  line: {
    areas: ['enableArea', 'areaOpacity'],
    lines: ['lineWidth', 'lineStyle'],
    points: ['pointSize', 'pointBorderWidth', 'symbol'],
    pointLabels: ['enablePointLabels'],
    slices: ['enableSlices', 'crosshairType'],
    axes: ['xTitle', 'yTitle']
  },
  scatter: {
    nodes: ['symbol', 'symbolRotate', 'blendMode', 'useMesh', 'clip', 'minNodeSize', 'maxNodeSize', 'jitter'],
    trendline: ['enableTrendline'],
    labels: ['enableLabels'],
    axes: ['xTitle', 'yTitle']
  },
  heatmap: {
    cells: ['cellShape', 'emptyColor', 'borderRadius', 'forceSquare', 'sizeVariation'],
    labels: ['enableLabels', 'cellShape', 'forceSquare', 'sizeVariation']
  },
  candlestick: {
    candles: ['hollowUp', 'wickWidth', 'borderRadius', 'upColor', 'downColor'],
    legends: ['upColor', 'downColor'],
    axes: ['xTitle', 'yTitle']
  },
  bump: {
    lines: ['interpolation', 'xPadding', 'lineWidth', 'activeLineWidth', 'inactiveLineWidth'],
    points: ['enablePoints', 'pointSize', 'activePointSize', 'inactivePointSize', 'pointBorderWidth'],
    axes: ['xTitle', 'yTitle']
  },
  boxplot: {
    boxes: ['boxFillOpacity', 'boxBorderWidth', 'whiskerWidth', 'whiskerCapRatio', 'medianWidth', 'borderRadius'],
    outliers: ['outlierRadius'],
    labels: ['enableLabels'],
    axes: ['xTitle', 'yTitle']
  },
  'radial-bar': {
    bars: ['padAngle', 'cornerRadius'],
    tracks: ['enableTracks', 'trackOpacity', 'cornerRadius'],
    grid: ['enableRadialGrid', 'enableCircularGrid'],
    labels: ['enableLabels']
  }
};

export function getCartesianRequiredLayers(
  chartId: string,
  path: string,
  config?: ChartConfig
): readonly string[] | undefined {
  // The default Bar labels layer includes outer labels. Explicit lists split them.
  if (chartId === 'bar' && BAR_OUTER_LABEL_PATHS.includes(path) && Array.isArray(config?.layers)) {
    return ['outerLabels'];
  }
  if (chartId === 'line' && config) {
    if (path === 'curve' || path === 'connectNulls') {
      return config.enableArea || config.stacked || configuredAxis(config, 'y').stacked
        ? ['lines', 'areas']
        : ['lines'];
    }
    if (path === 'areaBaselineValue' && lineUsesFixedNumericDomain(config)) return ['areas'];
  }
  if (chartId === 'scatter' && config) {
    if (path === 'minNodeSize' || path === 'maxNodeSize') {
      return config.enableLabels !== false ? ['nodes', 'labels'] : ['nodes'];
    }
    if (path === 'jitter') {
      return [
        'nodes',
        ...(config.enableLabels !== false ? ['labels'] : []),
        ...(config.enableTrendline ? ['trendline'] : [])
      ];
    }
  }
  if (chartId === 'bump' && path === 'pointSize' && config && usesBumpEndpointLabels(config)) {
    return config.enablePoints !== false ? ['points', 'labels'] : ['labels'];
  }
  if (chartId === 'radial-bar' && path === 'cornerRadius' && config?.enableTracks === false) {
    return ['bars'];
  }
  if (!Object.hasOwn(LAYER_ATTRIBUTES, chartId)) return undefined;
  const layers = Object.entries(LAYER_ATTRIBUTES[chartId])
    .filter(([, paths]) => paths.includes(path))
    .map(([layer]) => layer);
  return layers.length ? layers : undefined;
}
