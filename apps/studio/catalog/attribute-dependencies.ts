import type { ChartConfig } from '../../../src/index';
import type { ChartVirtualState } from '../state/config-store';
import type { BootstrapFeatures } from '../utils/bootstrap-code';
import { getByPath, setByPath } from '../utils/object-path';
import type { ChartAttributeSpec } from './types';

export interface AttributeDependencyContext {
  readonly chartId: string;
  readonly config: ChartConfig<any>;
  readonly vState: ChartVirtualState;
  readonly features?: Partial<BootstrapFeatures>;
}

/** Heatmap color-scale keys that continue coloring cells even when legend.enabled is false. */
const HEATMAP_SCALE_LEGEND_PATHS = new Set<string>([
  'legend.type',
  'legend.min',
  'legend.max',
  'legend.steps'
]);

/** Charts whose default tooltip positioning mode is 'item' rather than 'follow'. */
const ITEM_DEFAULT_TOOLTIP_CHARTS = new Set<string>([
  'bar',
  'scatter',
  'gauge',
  'radar',
  'funnel',
  'bump',
  'candlestick',
  'boxplot',
  'tree'
]);

function isInteractive(config: ChartConfig<any>): boolean {
  return config.isInteractive !== false;
}

function isLegendEnabled(config: ChartConfig<any>): boolean {
  if (config.legend === false) return false;
  if (typeof config.legend === 'object' && config.legend?.enabled === false) {
    return false;
  }
  return true;
}

function isTooltipEnabled(config: ChartConfig<any>): boolean {
  if (config.tooltip === false) return false;
  if (typeof config.tooltip === 'object' && config.tooltip?.enabled === false) {
    return false;
  }
  return true;
}

function isSelectionEnabled(config: ChartConfig<any>): boolean {
  if (typeof config.selection === 'boolean') return config.selection;
  if (typeof config.selection === 'object' && config.selection?.enabled !== undefined) {
    return config.selection.enabled;
  }
  return Boolean(config.selectable);
}

function resolveTooltipMode(chartId: string, config: ChartConfig<any>): 'item' | 'follow' {
  const configured =
    (typeof config.tooltip === 'object' ? config.tooltip?.position : undefined) ??
    config.tooltipPosition;
  if (configured === 'item' || configured === 'follow') return configured;
  return ITEM_DEFAULT_TOOLTIP_CHARTS.has(chartId) ? 'item' : 'follow';
}

function getCommonDisabledReason(
  path: string,
  ctx: AttributeDependencyContext
): string | undefined {
  const { chartId, config, vState, features } = ctx;
  const interactive = isInteractive(config);

  // Accessibility: isInteractive is the master switch for static charts
  if (path === 'isFocusable' && !interactive) {
    return 'Disabled when isInteractive is false';
  }

  // Tooltip (<mc-tooltip>)
  if (path.startsWith('tooltip.')) {
    if (features?.tooltip === false) {
      return 'Enable "Tooltips" in Optional Features';
    }
    if (!interactive) return 'Disabled when isInteractive is false';
    if (path !== 'tooltip.enabled' && !isTooltipEnabled(config)) {
      return 'Disabled when tooltip.enabled is false';
    }
    if (path === 'tooltip.anchorGap') {
      const mode = resolveTooltipMode(chartId, config);
      if (mode === 'follow') return 'Only applies in item mode';
      if (
        typeof config.tooltip === 'object' &&
        config.tooltip !== null &&
        Number.isFinite(config.tooltip.offsetY)
      ) {
        return 'Overridden by tooltip.offsetY';
      }
    }
    return undefined;
  }

  // Universal Label (<mc-label>) overflow strategy dependencies
  if (path.startsWith('labelOverflow.') && path !== 'labelOverflow.strategy') {
    const strategy = String(getByPath(config, 'labelOverflow.strategy') ?? 'truncate');
    if (strategy === 'none') {
      return 'Disabled when strategy is none';
    }
    if (path === 'labelOverflow.maxRotation') {
      if (strategy !== 'rotate' && strategy !== 'both' && strategy !== 'rotate-wrap-truncate') {
        return 'Only applies to rotate strategies';
      }
    }
    if (path === 'labelOverflow.maxChars' && strategy === 'wrap') {
      return 'Not used in wrap mode';
    }
    if (path === 'labelOverflow.enableTooltip') {
      if (!interactive) return 'Disabled when isInteractive is false';
      if (strategy === 'wrap') return 'Wrap keeps full text';
    }
    return undefined;
  }

  // Selection
  if (path === 'selection.enabled') {
    if (features?.selection === false) return 'Enable "Item selection" in Optional Features';
    if (!interactive) return 'Disabled when isInteractive is false';
    return undefined;
  }
  if (path === 'selection.mode') {
    if (features?.selection === false) return 'Enable "Item selection" in Optional Features';
    if (!interactive) return 'Disabled when isInteractive is false';
    if (!isSelectionEnabled(config)) return 'Enable selectable items first';
    return undefined;
  }

  // Animation
  if ((path === 'motionConfig' || path === 'animation.stagger') && config.animate === false) {
    return 'Disabled when animate is false';
  }

  // Legend (<mc-legend>) — shared & heatmap color legend
  if (path.startsWith('legend.') && path !== 'legend.enabled') {
    // On heatmap, type/min/max/steps govern the cell color scale even when the legend bar is hidden.
    if (chartId === 'heatmap' && HEATMAP_SCALE_LEGEND_PATHS.has(path)) {
      return undefined;
    }
    if (!isLegendEnabled(config)) {
      return 'Disabled when legend.enabled is false';
    }
    if (chartId === 'heatmap') {
      const labelPlacement = String(getByPath(config, 'legend.labelPlacement') ?? 'ends');
      if (
        (path === 'legend.minLabel' || path === 'legend.maxLabel') &&
        labelPlacement !== 'ends'
      ) {
        return 'Only applies when labelPlacement is ends';
      }
      if (
        (path === 'legend.fontSize' || path === 'legend.enableTooltip') &&
        labelPlacement === 'none'
      ) {
        return 'Disabled when labelPlacement is none';
      }
    }
    if (path === 'legend.enableTooltip' && !interactive) {
      return 'Disabled when isInteractive is false';
    }
    return undefined;
  }

  // View & Zoom (<mc-view-layer>)
  if (path.startsWith('view.')) {
    if (features?.zoom === false) {
      return 'Enable "Zoom" in Optional Features';
    }
    if (path.startsWith('view.controls') && config.view?.showControls === false) {
      return 'Disabled when view.showControls is false';
    }
    if (path === 'view.maxZoom' && config.view?.zoomable === false) {
      return 'Disabled when view.zoomable is false';
    }
    return undefined;
  }

  // Marker & Threshold (<mc-marker-layer>)
  if (path.startsWith('__marker') && path !== '__markerEnabled') {
    if (!vState.__markerEnabled) {
      return 'Disabled when marker layer is off';
    }
    if (
      (path === '__markerAnnotationPosition' ||
        path === '__markerAnnotationPadding' ||
        path === '__markerAnnotationTooltip') &&
      !vState.__markerAnnotationEnabled
    ) {
      return 'Enable marker annotation first';
    }
    if (path === '__markerAnnotationTooltip' && !interactive) {
      return 'Disabled when isInteractive is false';
    }
    return undefined;
  }

  return undefined;
}

function getChartSpecificDisabledReason(
  path: string,
  ctx: AttributeDependencyContext
): string | undefined {
  const { chartId, config } = ctx;
  const interactive = isInteractive(config);

  if ((path === 'interactiveDrilldown' || path === 'expandAndCollapse') && !interactive) {
    return 'Disabled when isInteractive is false';
  }

  switch (chartId) {
    case 'bar': {
      if (path === 'innerPadding' && config.groupMode === 'stacked') {
        return 'Only applies in grouped mode';
      }
      if (path.startsWith('outerLabels.') && path !== 'outerLabels.enabled') {
        if (getByPath(config, 'outerLabels.enabled') === false) {
          return 'Disabled when outerLabels.enabled is false';
        }
      }
      return undefined;
    }

    case 'boxplot': {
      if (path === 'outlierRadius' && config.showOutliers === false) {
        return 'Disabled when showOutliers is false';
      }
      return undefined;
    }

    case 'bump': {
      if (
        (path === 'pointSize' ||
          path === 'activePointSize' ||
          path === 'inactivePointSize' ||
          path === 'pointBorderWidth') &&
        config.enablePoints === false
      ) {
        return 'Disabled when enablePoints is false';
      }
      if ((path === 'activePointSize' || path === 'inactivePointSize') && !interactive) {
        return 'Disabled when isInteractive is false';
      }
      if ((path === 'startLabel' || path === 'endLabel') && config.enableLabels === false) {
        return 'Disabled when enableLabels is false';
      }
      return undefined;
    }

    case 'circle-packing': {
      if (path === 'minRadiusForLabel' && config.enableLabels === false) {
        return 'Disabled when enableLabels is false';
      }
      if (path === 'inheritColorFromParent' && config.colorBy === 'depth') {
        return 'Not used when colorBy is depth';
      }
      return undefined;
    }

    case 'funnel': {
      if (path === 'showConversion' && config.enableLabels === false) {
        return 'Disabled when enableLabels is false';
      }
      if (path === 'currentPartSizeExtension' && !interactive) {
        return 'Disabled when isInteractive is false';
      }
      return undefined;
    }

    case 'gauge': {
      if ((path === 'pointerLength' || path === 'pointerWidth') && config.pointerType === 'none') {
        return 'Disabled when pointerType is none';
      }
      if (path === 'minorSplitNumber' && Number(config.splitNumber ?? 5) <= 0) {
        return 'Requires splitNumber > 0';
      }
      if (path === 'data.label' && config.enableLabels === false) {
        return 'Disabled when enableLabels is false';
      }
      return undefined;
    }

    case 'heatmap': {
      if (path === 'borderRadius' && config.cellShape === 'circle') {
        return 'Only applies to rectangular cells';
      }
      return undefined;
    }

    case 'line': {
      if ((path === 'areaOpacity' || path === 'areaBaselineValue') && config.enableArea === false) {
        return 'Disabled when enableArea is false';
      }
      if (
        (path === 'pointBorderWidth' || path === 'symbol' || path === 'enablePointLabels') &&
        Number(config.pointSize ?? 7) <= 0
      ) {
        return 'Disabled when pointSize is 0';
      }
      return undefined;
    }

    case 'pie': {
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
      if (path === 'centerLabel' && Number(config.innerRadius ?? 0) <= 0) {
        return 'Requires innerRadius > 0 (donut mode)';
      }
      return undefined;
    }

    case 'radar': {
      if (
        (path === 'dotSize' || path === 'dotBorderWidth' || path === 'enableDotLabels') &&
        config.enableDots === false
      ) {
        return 'Disabled when enableDots is false';
      }
      if (path === 'splitArea' && Number(config.gridLevels ?? 4) <= 0) {
        return 'Requires gridLevels > 0';
      }
      return undefined;
    }

    case 'radial-bar': {
      if (path === 'trackOpacity' && config.enableTracks === false) {
        return 'Disabled when enableTracks is false';
      }
      return undefined;
    }

    case 'sankey': {
      if (path === 'focusMode' && !interactive) {
        return 'Disabled when isInteractive is false';
      }
      return undefined;
    }

    case 'scatter': {
      if (path === 'symbolRotate' && (config.symbol ?? 'circle') === 'circle') {
        return 'Not visible on circular symbols';
      }
      return undefined;
    }

    case 'sunburst': {
      if (
        (path === 'minArcAngleForLabel' || path === 'labelOrientation') &&
        config.enableLabels === false
      ) {
        return 'Disabled when enableLabels is false';
      }
      return undefined;
    }

    case 'tree': {
      const isRadial = config.layout === 'radial';
      const edgeShape = config.edgeShape ?? 'curve';
      if (path === 'orient' && isRadial) {
        return 'Only applies in orthogonal layout';
      }
      if (path === 'edgeShape' && isRadial) {
        return 'Radial layout uses curved links';
      }
      if (path === 'curveness' && !isRadial && edgeShape === 'polyline') {
        return 'Only applies to curve edges';
      }
      if (path === 'edgeForkPosition' && (isRadial || edgeShape !== 'polyline')) {
        return 'Only applies to orthogonal polyline edges';
      }
      return undefined;
    }

    case 'treemap': {
      if (path === 'parentLabelHeight' && config.leavesOnly === true) {
        return 'Hidden when leavesOnly is true';
      }
      if (path === 'orientLabel' && config.enableLabels === false) {
        return 'Disabled when enableLabels is false';
      }
      return undefined;
    }

    default:
      return undefined;
  }
}

/**
 * Returns a concise reason string when an attribute is currently inactive or
 * overridden by another attribute, or `undefined` when it is active.
 */
export function getAttributeDisabledReason(
  spec: ChartAttributeSpec,
  ctx: AttributeDependencyContext
): string | undefined {
  return (
    getCommonDisabledReason(spec.configPath, ctx) ??
    getChartSpecificDisabledReason(spec.configPath, ctx)
  );
}

/**
 * Applies coupled config updates when changing one attribute logically modifies
 * another attribute, returning the list of affected partner configPaths to re-sync.
 */
export function syncRelatedAttributes(
  spec: ChartAttributeSpec,
  rawVal: unknown,
  ctx: AttributeDependencyContext
): string[] {
  const { chartId, config } = ctx;
  const synced: string[] = [];

  // Line chart exposes both `stacked` and `yScale.stacked`; keep them synchronized.
  if (chartId === 'line') {
    if (spec.configPath === 'stacked') {
      setByPath(config, 'yScale.stacked', Boolean(rawVal));
      synced.push('yScale.stacked');
    } else if (spec.configPath === 'yScale.stacked') {
      config.stacked = Boolean(rawVal);
      synced.push('stacked');
    }
  }

  // Heatmap: switching away from discrete legend resets labelPlacement='ticks' back to default.
  if (chartId === 'heatmap' && spec.configPath === 'legend.type') {
    if (rawVal !== 'discrete' && getByPath(config, 'legend.labelPlacement') === 'ticks') {
      setByPath(config, 'legend.labelPlacement', 'ends');
    }
    synced.push('legend.labelPlacement');
  }

  // Tooltip: switching to follow mode preserves offsetX/offsetY; disabling tooltip or interactivity
  // keeps dependent controls synced automatically via disabled state.
  return synced;
}

export function isClearSelectionDisabled(
  config: ChartConfig<any>,
  features?: Partial<BootstrapFeatures>
): boolean {
  return features?.selection === false || !isInteractive(config) || !isSelectionEnabled(config);
}
