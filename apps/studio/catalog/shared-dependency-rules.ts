import { normalizeTooltipPosition } from '../../../src/components/mc-tooltip';
import type { ChartConfig } from '../../../src/index';
import type { AttributeDependencyContext } from './attribute-dependencies';

const STATIC_CHART = 'Disabled when isInteractive is false';
const TOOLTIPS_UNAVAILABLE = 'Enable "Tooltips" in Optional Features';
const LEGEND_DISABLED = 'Disabled when legend.enabled is false';

/** Heatmap scale settings can still affect the cells when the legend is hidden. */
const HEATMAP_SCALE_LEGEND_PATHS = new Set([
  'legend.type',
  'legend.min',
  'legend.max',
  'legend.steps'
]);

const ITEM_DEFAULT_TOOLTIP_CHARTS = new Set([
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

export function isInteractive(config: ChartConfig): boolean {
  return config.isInteractive !== false;
}

function isLegendEnabled(config: ChartConfig): boolean {
  return config.legend !== false &&
    (typeof config.legend !== 'object' || config.legend?.enabled !== false);
}

export function isSelectionEnabled(config: ChartConfig): boolean {
  if (typeof config.selection === 'boolean') return config.selection;
  return config.selection?.enabled ?? Boolean(config.selectable);
}

function getTooltipDisabledReason(path: string, ctx: AttributeDependencyContext): string | undefined {
  const { chartId, config, features } = ctx;
  if (features?.tooltip === false) return TOOLTIPS_UNAVAILABLE;
  if (!isInteractive(config)) return STATIC_CHART;

  const tooltip = typeof config.tooltip === 'object' ? config.tooltip : undefined;
  if (path !== 'tooltip.enabled' && (config.tooltip === false || tooltip?.enabled === false)) {
    return 'Disabled when tooltip.enabled is false';
  }
  if (path !== 'tooltip.anchorGap') return undefined;
  if (Number.isFinite(tooltip?.offsetY)) return 'Overridden by tooltip.offsetY';

  // Keyboard focus still uses the item anchor even when the pointer follows the cursor.
  const focusable = config.aria?.enabled !== false &&
    (config.aria?.isFocusable ?? config.isFocusable ?? true);
  if (!focusable) {
    const position = normalizeTooltipPosition(tooltip?.position) ??
      normalizeTooltipPosition(config.tooltipPosition) ??
      (ITEM_DEFAULT_TOOLTIP_CHARTS.has(chartId) ? 'item' : 'follow');
    if (position === 'follow') return 'Only applies in item mode';
  }
  return undefined;
}

function getOverflowDisabledReason(path: string, ctx: AttributeDependencyContext): string | undefined {
  const { config, features } = ctx;
  const overflow = config.labelOverflow;
  const strategy = typeof overflow === 'string' ? overflow : overflow?.strategy ?? 'truncate';
  if (strategy === 'none') return 'Disabled when strategy is none';

  if (path === 'labelOverflow.maxRotation' &&
      strategy !== 'rotate' && strategy !== 'both' && strategy !== 'rotate-wrap-truncate') {
    return 'Only applies to rotate strategies';
  }
  if (path === 'labelOverflow.maxChars' && strategy === 'wrap') {
    return 'Not used in wrap mode';
  }
  if (path === 'labelOverflow.enableTooltip') {
    if (features?.tooltip === false) return TOOLTIPS_UNAVAILABLE;
    if (!isInteractive(config)) return STATIC_CHART;
    if (strategy === 'wrap') return 'Wrap keeps full text';
  }
  return undefined;
}

function getLegendDisabledReason(path: string, ctx: AttributeDependencyContext): string | undefined {
  const { chartId, config, features, activeLayers } = ctx;
  if (chartId === 'heatmap' && HEATMAP_SCALE_LEGEND_PATHS.has(path)) return undefined;
  if (!isLegendEnabled(config)) return LEGEND_DISABLED;
  if (activeLayers && !activeLayers.includes('legends')) return 'Enable legends in Active Layers';

  const legend = typeof config.legend === 'object' ? config.legend : undefined;
  if (path === 'legend.enableTooltip') {
    if (features?.tooltip === false) return TOOLTIPS_UNAVAILABLE;
    if (!isInteractive(config)) return STATIC_CHART;
    const tooltip = legend?.tooltip;
    if (tooltip === false || (typeof tooltip === 'object' && tooltip?.enabled === false)) {
      return 'Disabled when legend.tooltip is off';
    }
  }
  if (chartId === 'heatmap' && legend?.labelPlacement === 'none' &&
      (path === 'legend.minLabel' || path === 'legend.maxLabel' || path === 'legend.fontSize')) {
    return 'Disabled when labelPlacement is none';
  }
  return undefined;
}

function getMarkerDisabledReason(path: string, ctx: AttributeDependencyContext): string | undefined {
  const { chartId, config, vState, features, activeLayers } = ctx;
  if (!vState.__markerEnabled) return 'Disabled when marker layer is off';

  if (path === '__markerMatchScope' && chartId !== 'bar' && chartId !== 'line') {
    return 'Partial matching applies to bar and line charts';
  }
  if (
    (path === '__markerLabelPosition' || path === '__markerLabelPadding' ||
      path === '__markerLabelEdgePadding' || path === '__markerAnnotationTooltip') &&
    activeLayers && !activeLayers.includes('markers')
  ) {
    return 'Enable markers in Active Layers';
  }
  if (path === '__markerLabelEdgePadding') {
    const position = vState.__markerLabelPosition;
    if (position === 'top-center' || position === 'bottom-center' || position === 'middle') {
      return 'Centered marker labels ignore edge padding';
    }
  }
  if (path === '__markerBandLegend' || path === '__markerLineLegend') {
    if (!isLegendEnabled(config)) return LEGEND_DISABLED;
    if (activeLayers && !activeLayers.includes('legends')) return 'Enable legends in Active Layers';
  }
  if (path === '__markerAnnotationPosition' ||
      path === '__markerAnnotationPadding' ||
      path === '__markerAnnotationTooltip') {
    if (!vState.__markerAnnotationEnabled) return 'Enable marker annotation first';
  }
  if (path === '__markerAnnotationTooltip') {
    if (features?.tooltip === false) return TOOLTIPS_UNAVAILABLE;
    if (!isInteractive(config)) return STATIC_CHART;
  }
  return undefined;
}

export function getSharedDisabledReason(path: string, ctx: AttributeDependencyContext): string | undefined {
  const { config, features } = ctx;
  if (path === 'isFocusable' || path === 'aria.itemRole' || path === 'aria.itemLabel') {
    if (!isInteractive(config)) return STATIC_CHART;
    if (path !== 'isFocusable' && config.aria?.enabled === false) {
      return 'Disabled when aria.enabled is false';
    }
  }
  if (path.startsWith('tooltip.')) return getTooltipDisabledReason(path, ctx);
  if (path.startsWith('labelOverflow.') && path !== 'labelOverflow.strategy') {
    return getOverflowDisabledReason(path, ctx);
  }
  if (path === 'selection.enabled' || path === 'selection.mode') {
    if (features?.selection === false) return 'Enable "Item selection" in Optional Features';
    if (!isInteractive(config)) return STATIC_CHART;
    if (path === 'selection.mode' && !isSelectionEnabled(config)) return 'Enable selectable items first';
  }
  if (path === 'motionConfig' || path === 'animation.stagger') {
    if (config.animate === false) return 'Disabled when animate is false';
    if (config.animate === undefined && config.animation?.enabled === false) {
      return 'Disabled when animation.enabled is false';
    }
  }
  if (path.startsWith('legend.') && path !== 'legend.enabled') return getLegendDisabledReason(path, ctx);
  if (path.startsWith('__marker') && path !== '__markerEnabled') return getMarkerDisabledReason(path, ctx);
  return undefined;
}
