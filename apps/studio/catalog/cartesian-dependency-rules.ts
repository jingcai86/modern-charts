import type { ScatterSeries } from '../../../src/charts/mc-scatter-chart.types';
import type { ChartConfig } from '../../../src/index';
import type { AttributeDependencyContext } from './attribute-dependencies';

function usesStackedScale(config: ChartConfig): boolean {
  return (config.scales?.y?.stacked ?? config.yScale?.stacked) === true;
}

function usesOnlyCircularSymbols(config: ChartConfig): boolean {
  if ((config.symbol ?? 'circle') !== 'circle') return false;
  const series: ScatterSeries[] = Array.isArray(config.data) ? config.data : [];
  return !series.some(
    (item) =>
      (item?.symbol !== undefined && item.symbol !== 'circle') ||
      (Array.isArray(item?.data) &&
        item.data.some((point) => point?.symbol !== undefined && point.symbol !== 'circle'))
  );
}

function getBarDisabledReason(path: string, config: ChartConfig): string | undefined {
  if (path === 'innerPadding' && (config.groupMode === 'stacked' || usesStackedScale(config))) {
    return 'Only applies in grouped mode';
  }
  if (path === 'xScale.padding' && Number.isFinite(config.padding)) {
    return 'Overridden by padding';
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

function getLineDisabledReason(path: string, config: ChartConfig): string | undefined {
  if (
    path === 'areaOpacity' &&
    !config.enableArea &&
    !config.stacked &&
    !usesStackedScale(config)
  ) {
    return 'Disabled when enableArea is false';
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

function getHeatmapDisabledReason(path: string, config: ChartConfig): string | undefined {
  const legend = typeof config.legend === 'object' ? config.legend : undefined;
  const discrete = legend?.type === 'discrete';
  const customRamp = typeof (legend?.colorScheme || config.colorScheme) === 'function';
  if (path === 'legend.blockGap' && !discrete) return 'Requires a discrete legend';
  if (path === 'legend.steps' && !discrete && !customRamp) {
    return 'Requires a discrete legend or a custom color ramp';
  }
  if (path === 'colorRampAdjust' && !customRamp) return 'Requires a custom color ramp';
  if ((path === 'borderRadius' || path === 'forceSquare') && config.cellShape === 'circle') {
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

function getBumpDisabledReason(path: string, config: ChartConfig): string | undefined {
  const activePointStyle = path === 'activePointSize' || path === 'inactivePointSize';
  if (
    (path === 'pointSize' || activePointStyle || path === 'pointBorderWidth') &&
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
  return undefined;
}

export function getCartesianDisabledReason(
  path: string,
  { chartId, config }: AttributeDependencyContext
): string | undefined {
  switch (chartId) {
    case 'bar':
      return getBarDisabledReason(path, config);
    case 'line':
      return getLineDisabledReason(path, config);
    case 'heatmap':
      return getHeatmapDisabledReason(path, config);
    case 'bump':
      return getBumpDisabledReason(path, config);
    case 'boxplot':
      return path === 'outlierRadius' && config.showOutliers === false
        ? 'Disabled when showOutliers is false'
        : undefined;
    case 'radial-bar':
      return path === 'trackOpacity' && config.enableTracks === false
        ? 'Disabled when enableTracks is false'
        : undefined;
    case 'scatter':
      if (path === 'useMesh' && config.isInteractive === false) {
        return 'Disabled when isInteractive is false';
      }
      if (path === 'symbolRotate' && usesOnlyCircularSymbols(config)) {
        return 'Not visible on circular symbols';
      }
      return undefined;
    default:
      return undefined;
  }
}

const BAR_OUTER_LABEL_PATHS = [
  'outerLabels.enabled',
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
    nodes: ['symbol', 'symbolRotate', 'blendMode', 'useMesh', 'clip'],
    trendline: ['enableTrendline'],
    labels: ['enableLabels'],
    axes: ['xTitle', 'yTitle']
  },
  heatmap: {
    cells: ['cellShape', 'emptyColor', 'borderRadius', 'forceSquare', 'sizeVariation'],
    labels: ['enableLabels', 'cellShape', 'forceSquare', 'sizeVariation']
  },
  candlestick: {
    candles: ['hollowUp', 'wickWidth', 'borderRadius'],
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
    tracks: ['enableTracks', 'trackOpacity'],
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
  if (!Object.hasOwn(LAYER_ATTRIBUTES, chartId)) return undefined;
  const layers = Object.entries(LAYER_ATTRIBUTES[chartId])
    .filter(([, paths]) => paths.includes(path))
    .map(([layer]) => layer);
  return layers.length ? layers : undefined;
}
