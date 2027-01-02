import { normalizeTooltipPosition } from '../../../src/components/mc-tooltip';
import { MOTION_PRESETS } from '../../../src/core/animation-engine';
import { rotatesOnOverflow } from '../../../src/core/label-overflow';
import { normalizeOverflowInput, normalizeOverflowStrategy } from '../../../src/core/label-overflow-config';
import type { ChartConfig, LabelOverflowStrategy } from '../../../src/index';
import type { AttributeDependencyContext } from './attribute-dependencies';
import { overriddenBy, type AttributeDisabledReason } from './attribute-dependency-reason';

type DependencyReason = string | AttributeDisabledReason;

function isTooltipDisabled(tooltip: ChartConfig['tooltip']): boolean {
  return tooltip === false || (typeof tooltip === 'object' && tooltip?.enabled === false);
}

const STATIC_CHART = 'Disabled when isInteractive is false';
const TOOLTIPS_UNAVAILABLE = 'Enable "Tooltips" in Optional Features';
const LEGEND_DISABLED = 'Disabled when legend.enabled is false';
const MARGIN_AUTOSIZE = 'Auto-managed when autoSize is true';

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
  if (path !== 'tooltip.enabled' && isTooltipDisabled(config.tooltip)) {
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

function readOverflowStrategy(raw: unknown): LabelOverflowStrategy | undefined {
  return typeof raw === 'string' ? normalizeOverflowStrategy(raw) : undefined;
}

function getOverflowDisabledReason(path: string, ctx: AttributeDependencyContext): DependencyReason | undefined {
  const { chartId, config, features } = ctx;
  const overflow = normalizeOverflowInput(config.labelOverflow);
  const configuredStrategy = readOverflowStrategy(overflow.strategy);
  let commonStrategy = configuredStrategy ?? 'truncate';
  let commonStrategyOverridden = false;
  const specificStrategies = new Map<string, LabelOverflowStrategy>();
  const labels = Array.isArray(config.labels) ? config.labels : [];
  if (!configuredStrategy && chartId === 'bar' && typeof config.outerLabels === 'object') {
    const outerStrategy = readOverflowStrategy(normalizeOverflowInput(config.outerLabels?.overflow).strategy);
    if (outerStrategy) specificStrategies.set('bar-outer', outerStrategy);
  }

  // The label engine applies overrides in order. A later all-label mode replaces earlier targeted modes.
  for (const label of labels) {
    const strategy = readOverflowStrategy(normalizeOverflowInput(label?.overflow).strategy);
    if (!strategy) continue;
    if (!label?.target || label.target === 'all') {
      commonStrategy = strategy;
      commonStrategyOverridden = true;
      specificStrategies.clear();
    } else {
      specificStrategies.set(label.target, strategy);
    }
  }

  if (path === 'labelOverflow.strategy') {
    return commonStrategyOverridden ? overriddenBy('labels[].overflow') : undefined;
  }

  const strategies = [commonStrategy, ...specificStrategies.values()];
  const curvedSectorLabels = (chartId === 'pie' || chartId === 'sunburst') &&
    config.labelOrientation === 'curved';
  if (strategies.every(strategy => strategy === 'none')) {
    // Curved labels still use maxWidth to decide whether text fits on the sector path.
    return path === 'labelOverflow.maxWidth' && curvedSectorLabels
      ? undefined
      : 'Disabled when strategy is none';
  }

  if (path === 'labelOverflow.skipGap') {
    // Axis ticks skip by default, so the gap applies until another strategy
    // overrides 'all' or 'axis-tick'.
    const axisTickStrategy =
      specificStrategies.get('axis-tick') ??
      (configuredStrategy !== undefined || commonStrategyOverridden
        ? commonStrategy
        : undefined);
    if (axisTickStrategy === undefined) return undefined;
    const skipStrategies: LabelOverflowStrategy[] = [
      'skip',
      'skip-rotate',
      'skip-wrap'
    ];
    return skipStrategies.includes(axisTickStrategy)
      ? undefined
      : 'Only applies to skip strategies';
  }

  if (path === 'labelOverflow.maxRotation' && !strategies.some(rotatesOnOverflow)) {
    return 'Only applies to rotate strategies';
  }
  if (
    path === 'labelOverflow.maxChars' &&
    strategies.every(
      (strategy) => strategy === 'wrap' || strategy === 'skip-wrap' || strategy === 'none'
    )
  ) {
    return 'Not used in wrap mode';
  }
  if (path === 'labelOverflow.enableTooltip') {
    if (features?.tooltip === false) return TOOLTIPS_UNAVAILABLE;
    if (!isInteractive(config)) return STATIC_CHART;
    if (isTooltipDisabled(overflow.tooltip) && !labels.some(label => label?.tooltip !== undefined)) {
      return overriddenBy('labelOverflow.tooltip');
    }
    if (
      strategies.every(
        (strategy) => strategy === 'wrap' || strategy === 'skip-wrap' || strategy === 'none'
      )
    ) {
      return 'Wrap keeps full text';
    }
  }
  return undefined;
}

function getPaletteDisabledReason(config: ChartConfig): AttributeDisabledReason | undefined {
  // Explicit colors replace the palette in both the chart theme and derived gradients.
  const gradient = typeof config.gradient === 'object' ? config.gradient : undefined;
  if (Array.isArray(config.theme?.colors) && config.theme.colors.length > 0) {
    return overriddenBy('theme.colors');
  }
  const gradientColors = gradient?.colors;
  if (gradient?.enabled !== false &&
      (typeof gradientColors === 'string' || Array.isArray(gradientColors)) && gradientColors.length > 0) {
    return overriddenBy('gradient.colors');
  }
  if (Array.isArray(config.colors) && config.colors.length > 0) {
    return overriddenBy('colors');
  }
  return undefined;
}

function getAnimationDisabledReason(path: string, config: ChartConfig): DependencyReason | undefined {
  if (config.animate === false) return 'Disabled when animate is false';
  if (config.animate === undefined && config.animation?.enabled === false) {
    return 'Disabled when animation.enabled is false';
  }

  const customMotionDisabled = config.animate === undefined &&
    config.animation?.enabled === undefined &&
    typeof config.motionConfig === 'object' && config.motionConfig?.enabled === false;

  if (path === 'animation.stagger' && customMotionDisabled) {
    return { message: 'Disabled when {{0}} is false', values: ['motionConfig.enabled'] };
  }
  if (path === 'motionConfig' && !customMotionDisabled && config.animation?.preset &&
      Object.hasOwn(MOTION_PRESETS, config.animation.preset)) {
    return overriddenBy('animation.preset');
  }
  return undefined;
}

function getLegendDisabledReason(path: string, ctx: AttributeDependencyContext): DependencyReason | undefined {
  const { chartId, config, features, activeLayers } = ctx;
  if (chartId === 'heatmap' && HEATMAP_SCALE_LEGEND_PATHS.has(path)) return undefined;
  if (!isLegendEnabled(config)) return LEGEND_DISABLED;
  if (activeLayers && !activeLayers.includes('legends')) return 'Enable legends in Active Layers';

  const legend = typeof config.legend === 'object' ? config.legend : undefined;
  if (path.startsWith('legend.tickFormat.') && typeof legend?.tickFormat === 'function') {
    return overriddenBy('legend.tickFormat');
  }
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
    if (isTooltipDisabled(config.tooltip)) return 'Disabled when tooltip.enabled is false';
  }
  return undefined;
}

export function getSharedDisabledReason(path: string, ctx: AttributeDependencyContext): DependencyReason | undefined {
  const { config, features } = ctx;
  if (path === 'palette') return getPaletteDisabledReason(config);
  // autoSize owns the layout while enabled: computed clearances size the chart,
  // so user margins have no effect and the sliders must not invite edits.
  if (path.startsWith('margin.') && config.autoSize === true) return MARGIN_AUTOSIZE;
  if (path === 'ariaLabel' && typeof config.aria?.label === 'string') {
    return overriddenBy('aria.label');
  }
  if (path === 'isFocusable' || path === 'aria.itemRole' || path === 'aria.itemLabel') {
    if (!isInteractive(config)) return STATIC_CHART;
    if (path === 'isFocusable' && typeof config.aria?.isFocusable === 'boolean') {
      return overriddenBy('aria.isFocusable');
    }
    if (path !== 'isFocusable' && config.aria?.enabled === false) {
      return 'Disabled when aria.enabled is false';
    }
  }
  if (path.startsWith('tooltip.')) return getTooltipDisabledReason(path, ctx);
  if (path.startsWith('labelOverflow.')) {
    return getOverflowDisabledReason(path, ctx);
  }
  if (path === 'selection.enabled' || path === 'selection.mode') {
    if (features?.selection === false) return 'Enable "Item selection" in Optional Features';
    if (!isInteractive(config)) return STATIC_CHART;
    if (path === 'selection.mode' && !isSelectionEnabled(config)) return 'Enable selectable items first';
  }
  if (path === 'motionConfig' || path === 'animation.stagger') {
    return getAnimationDisabledReason(path, config);
  }
  if (path.startsWith('legend.') && path !== 'legend.enabled') return getLegendDisabledReason(path, ctx);
  if (path.startsWith('__marker') && path !== '__markerEnabled') return getMarkerDisabledReason(path, ctx);
  return undefined;
}
