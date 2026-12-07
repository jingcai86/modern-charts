import type { AttributeDependencyContext } from './attribute-dependencies';
import { overriddenBy, type AttributeDisabledReason } from './attribute-dependency-reason';

type LayerRequirement = readonly [layers: readonly string[], configPaths: readonly string[]];

const layerRequirements: Record<string, readonly LayerRequirement[]> = {
  pie: [
    [['arcs'], ['activeOuterRadiusOffset']],
    [['arcs', 'arcLabels', 'arcLinkLabels', 'center'], ['innerRadius']],
    [['arcs', 'arcLabels', 'arcLinkLabels'], [
      'padAngle', 'startAngle', 'endAngle', 'sort', 'roseType', 'minAngle'
    ]],
    [['arcLabels'], ['enableArcLabels', 'labelOrientation']],
    [['arcLinkLabels'], [
      'enableArcLinkLabels', 'arcLinkLabelsSkipAngle',
      'arcLinkLabelsDiagonalLength', 'arcLinkLabelsStraightLength'
    ]],
    [['center'], ['centerLabel']]
  ],
  radar: [
    [['grid'], ['gridShape', 'gridLevels', 'splitArea']],
    [['axes'], ['gridLabelOffset']],
    [['grid', 'axes', 'layers', 'dots', 'labels'], ['startAngle']],
    [['layers', 'dots', 'labels'], ['maxValue']],
    [['layers'], ['fillOpacity', 'blendMode']],
    [['dots'], ['enableDots', 'dotSize', 'dotBorderWidth']],
    [['labels'], ['enableDotLabels']]
  ],
  sunburst: [
    [['arcs'], ['focusMode', 'inheritColorFromParent']],
    [['arcs', 'labels'], ['startAngle', 'endAngle']],
    [['arcs', 'labels', 'center'], ['innerRadius']],
    [['arcs', 'center'], ['interactiveDrilldown']],
    [['labels'], ['enableLabels', 'minArcAngleForLabel', 'labelOrientation']]
  ],
  sankey: [
    [['links'], ['curveness', 'linkOpacity']],
    [['links', 'nodes', 'labels'], ['layout', 'align', 'nodeWidth', 'nodePadding']],
    [['nodes'], ['borderRadius']],
    [['links', 'nodes'], ['focusMode']],
    [['labels'], ['enableLabels']]
  ],
  treemap: [
    [['tiles'], ['borderRadius', 'nodeOpacity', 'interactiveDrilldown']],
    [['tiles', 'labels'], ['tile', 'tilePadding', 'parentLabelHeight', 'leavesOnly']],
    [['labels'], ['enableLabels', 'orientLabel']]
  ],
  gauge: [
    [['track', 'bands', 'valueArc', 'ticks', 'needle', 'center'], ['startAngle', 'endAngle']],
    [['track', 'valueArc', 'ticks', 'needle'], ['innerRadius']],
    [['needle'], ['pointerType', 'pointerLength', 'pointerWidth']],
    [['ticks'], ['splitNumber', 'minorSplitNumber']],
    [['track', 'valueArc'], ['cornerRadius']]
  ],
  tree: [
    [['links'], ['edgeShape', 'curveness', 'edgeForkPosition', 'linkWidth', 'linkOpacity']],
    [['nodes'], ['focusMode', 'expandAndCollapse']],
    [['nodes', 'links', 'labels'], ['layout', 'orient', 'nodeSize', 'initialTreeDepth']]
  ],
  funnel: [
    [['stages'], ['enableBeforeSeparators', 'enableAfterSeparators']],
    [['stages', 'labels'], ['layout', 'shapeBlending', 'spacing', 'zeroStageMinSize', 'currentPartSizeExtension']],
    [['labels'], ['enableLabels', 'showConversion']]
  ],
  chord: [
    [['arcs', 'ribbons', 'labels', 'legends'], ['padAngle', 'directed', 'sortGroups']],
    [['ribbons'], ['innerRadiusOffset', 'ribbonOpacity', 'ribbonColorMode']],
    [['arcs', 'ribbons'], ['innerRadiusRatio']],
    [['arcs'], ['arcBorderWidth']],
    [['labels'], ['enableLabels']]
  ],
  'circle-packing': [
    [['circles'], ['nodeOpacity', 'interactiveDrilldown']],
    [['circles', 'labels'], ['padding', 'leavesOnly']],
    [['labels'], ['enableLabels', 'minRadiusForLabel']]
  ]
};

export function getLayoutRequiredLayers(
  chartId: string,
  path: string,
  config: AttributeDependencyContext['config']
): readonly string[] | undefined {
  if (chartId === 'pie' && path === 'cornerRadius') {
    return config.labelOrientation === 'curved' && config.enableArcLabels !== false
      ? ['arcs', 'arcLabels']
      : ['arcs'];
  }
  if (chartId === 'sunburst' && (path === 'cornerRadius' || path === 'padAngle')) {
    return config.labelOrientation === 'curved' && config.enableLabels !== false
      ? ['arcs', 'labels']
      : ['arcs'];
  }
  if (!Object.hasOwn(layerRequirements, chartId)) return undefined;
  return layerRequirements[chartId].find(([, paths]) => paths.includes(path))?.[0];
}

function getGaugeDisabledReason(
  path: string,
  { config, activeLayers }: AttributeDependencyContext
): string | AttributeDisabledReason | undefined {
  if ((path === 'data.value' || path === 'data.label') && Array.isArray(config.data)) {
    return 'Edit each series in Web Component HTML Markup';
  }
  if (path === 'pointerLength' || path === 'pointerWidth') {
    if (config.pointerType === 'none') return 'Disabled when pointerType is none';
    if (config.pointerType === 'pin') return 'Only applies to needle and triangle pointers';
  }
  if (path === 'minorSplitNumber' && Number(config.splitNumber ?? 5) <= 0) {
    return 'Requires splitNumber > 0';
  }
  if (!activeLayers || (path !== 'min' && path !== 'max' && path !== 'unit')) return undefined;

  const series = Array.isArray(config.data) ? config.data : [config.data];
  if (series.length === 0) return undefined;

  if (path === 'unit') {
    // The center layer still uses the chart unit for a single value and its label metadata.
    if (
      !(activeLayers.includes('center') && config.enableLabels !== false) &&
      series.every((datum) => typeof datum?.unit === 'string')
    ) {
      return overriddenBy('data.unit');
    }
    return undefined;
  }

  // The chart-wide scale still positions ticks and bands even with explicit per-series bounds.
  const hasTicks = activeLayers.includes('ticks') && Math.round(Number(config.splitNumber ?? 5)) > 0;
  const hasBands = activeLayers.includes('bands') && (series[0]?.bands?.length ?? 0) > 0;
  if (
    !hasTicks && !hasBands &&
    series.every((datum) => Number.isFinite(datum?.min) && Number.isFinite(datum?.max))
  ) {
    return overriddenBy('data.min / data.max');
  }
  return undefined;
}

export function getLayoutDisabledReason(
  path: string,
  ctx: AttributeDependencyContext
): string | AttributeDisabledReason | undefined {
  const { chartId, config } = ctx;

  if (config.isInteractive === false && (
    (path === 'focusMode' && ['sankey', 'sunburst', 'tree'].includes(chartId)) ||
    (path === 'activeOuterRadiusOffset' && chartId === 'pie')
  )) {
    return 'Disabled when isInteractive is false';
  }

  switch (chartId) {
    case 'circle-packing':
      if (path === 'minRadiusForLabel' && config.enableLabels === false) {
        return 'Disabled when enableLabels is false';
      }
      if (path === 'inheritColorFromParent' && ['branch', 'parent', 'node', 'name', 'depth'].includes(config.colorBy ?? '')) {
        return 'Overridden by colorBy';
      }
      break;

    case 'funnel':
      if (path === 'showConversion') {
        if (config.enableLabels === false) return 'Disabled when enableLabels is false';
        if (typeof config.labelFormat === 'function') {
          return overriddenBy('labelFormat');
        }
      }
      break;

    case 'gauge':
      return getGaugeDisabledReason(path, ctx);

    case 'pie':
      if (
        (path === 'arcLinkLabelsSkipAngle' ||
          path === 'arcLinkLabelsDiagonalLength' ||
          path === 'arcLinkLabelsStraightLength') &&
        config.enableArcLinkLabels === false
      ) {
        return 'Disabled when enableArcLinkLabels is false';
      }
      if (path === 'labelOrientation' && config.enableArcLabels === false) {
        return 'Disabled when enableArcLabels is false';
      }
      if (path === 'centerLabel' && Number(config.innerRadius ?? 0.52) <= 0) {
        return 'Requires innerRadius > 0 (donut mode)';
      }
      break;

    case 'radar':
      if ((path === 'dotSize' || path === 'dotBorderWidth') && config.enableDots === false) {
        return 'Disabled when enableDots is false';
      }
      if (path === 'dotBorderWidth' && Number(config.dotSize ?? 8.4) <= 0) {
        return 'Disabled when dotSize is 0';
      }
      if ((path === 'gridShape' || path === 'splitArea') && Number(config.gridLevels ?? 5) <= 0) {
        return 'Requires gridLevels > 0';
      }
      break;

    case 'sunburst':
      if (
        (path === 'minArcAngleForLabel' || path === 'labelOrientation') &&
        config.enableLabels === false
      ) {
        return 'Disabled when enableLabels is false';
      }
      break;

    case 'tree': {
      const polyline = config.edgeShape === 'polyline';
      if (path === 'orient' && config.layout === 'radial') return 'Only applies in orthogonal layout';
      if (path === 'curveness' && polyline) return 'Only applies to curve edges';
      if (path === 'edgeForkPosition' && !polyline) return 'Only applies to polyline edges';
      break;
    }

    case 'treemap':
      if (path === 'parentLabelHeight' && config.leavesOnly === true) {
        return 'Hidden when leavesOnly is true';
      }
      if (path === 'orientLabel' && config.enableLabels === false) {
        return 'Disabled when enableLabels is false';
      }
      break;
  }
}
