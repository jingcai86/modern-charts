import type { AttributeDependencyContext } from './attribute-dependencies';

type LayerRequirement = readonly [layers: readonly string[], configPaths: readonly string[]];

const layerRequirements: Record<string, readonly LayerRequirement[]> = {
  pie: [
    [['arcs'], ['activeOuterRadiusOffset']],
    [['arcLabels'], ['enableArcLabels', 'labelOrientation']],
    [['arcLinkLabels'], [
      'enableArcLinkLabels', 'arcLinkLabelsSkipAngle',
      'arcLinkLabelsDiagonalLength', 'arcLinkLabelsStraightLength'
    ]],
    [['center'], ['centerLabel']]
  ],
  radar: [
    [['grid'], ['gridShape', 'gridLevels', 'splitArea']],
    [['layers'], ['fillOpacity', 'blendMode']],
    [['dots'], ['enableDots', 'dotSize', 'dotBorderWidth']],
    [['labels'], ['enableDotLabels']]
  ],
  sunburst: [
    [['arcs'], ['focusMode']],
    [['arcs', 'center'], ['interactiveDrilldown']],
    [['labels'], ['enableLabels', 'minArcAngleForLabel', 'labelOrientation']]
  ],
  sankey: [
    [['links'], ['curveness', 'linkOpacity']],
    [['nodes'], ['borderRadius']],
    [['links', 'nodes'], ['focusMode']],
    [['labels'], ['enableLabels']]
  ],
  treemap: [
    [['tiles'], ['borderRadius', 'nodeOpacity', 'interactiveDrilldown']],
    [['labels'], ['enableLabels', 'orientLabel']]
  ],
  gauge: [
    [['needle'], ['pointerType', 'pointerLength', 'pointerWidth']],
    [['ticks'], ['splitNumber', 'minorSplitNumber']],
    [['track', 'valueArc'], ['cornerRadius']]
  ],
  tree: [
    [['links'], ['edgeShape', 'curveness', 'edgeForkPosition', 'linkWidth', 'linkOpacity']],
    [['nodes'], ['focusMode', 'expandAndCollapse']]
  ],
  funnel: [
    [['stages'], ['enableBeforeSeparators', 'enableAfterSeparators']],
    [['labels'], ['enableLabels', 'showConversion']]
  ],
  chord: [
    [['ribbons'], ['innerRadiusOffset', 'ribbonOpacity', 'ribbonColorMode']],
    [['arcs', 'ribbons'], ['innerRadiusRatio']],
    [['arcs'], ['arcBorderWidth']],
    [['labels'], ['enableLabels']]
  ],
  'circle-packing': [
    [['circles'], ['nodeOpacity', 'interactiveDrilldown']],
    [['labels'], ['enableLabels', 'minRadiusForLabel']]
  ]
};

export function getLayoutRequiredLayers(chartId: string, path: string): readonly string[] | undefined {
  if (!Object.hasOwn(layerRequirements, chartId)) return undefined;
  return layerRequirements[chartId].find(([, paths]) => paths.includes(path))?.[0];
}

export function getLayoutDisabledReason(path: string, ctx: AttributeDependencyContext): string | undefined {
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
      if (path === 'showConversion' && config.enableLabels === false) {
        return 'Disabled when enableLabels is false';
      }
      break;

    case 'gauge':
      if (path === 'pointerLength' || path === 'pointerWidth') {
        if (config.pointerType === 'none') return 'Disabled when pointerType is none';
        if (config.pointerType === 'pin') return 'Only applies to needle and triangle pointers';
      }
      if (path === 'minorSplitNumber' && Number(config.splitNumber ?? 5) <= 0) {
        return 'Requires splitNumber > 0';
      }
      break;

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
      const radial = config.layout === 'radial';
      const polyline = config.edgeShape === 'polyline';
      if (path === 'orient' && radial) return 'Only applies in orthogonal layout';
      if (path === 'edgeShape' && radial) return 'Radial layout uses curved links';
      if (path === 'curveness' && !radial && polyline) return 'Only applies to curve edges';
      if (path === 'edgeForkPosition' && (radial || !polyline)) {
        return 'Only applies to orthogonal polyline edges';
      }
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
