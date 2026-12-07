import type {
  MCAnimationLayer,
  MCAriaLayer,
  MCScaleLayer,
  MCViewLayer
} from '../components/layers/mc-layers';
import type { MCLegendElement } from '../components/mc-legend';
import {
  normalizeTooltipPosition,
  type MCTooltipElement
} from '../components/mc-tooltip';
import { createDefaultAnimationConfig, resolveMotionConfig } from './animation-engine';
import { createDefaultAriaConfig } from './aria-engine';
import type { MCBaseChart } from './base-chart';
import { createDefaultLegendConfig } from './legend-engine';
import type {
  AnimationConfig,
  AriaConfig,
  ChartConfig,
  LegendConfig,
  MotionPresetName,
  ResolvedLegendConfig,
  ScaleConfig,
  TooltipConfig,
  TooltipPositionMode,
  ViewConfig,
  ViewControlsPadding,
  ViewControlsPosition
} from './types';

const VIEW_CONTROLS_POSITIONS = new Set<ViewControlsPosition>([
  'top-left',
  'top-center',
  'top-right',
  'right-center',
  'bottom-right',
  'bottom-center',
  'bottom-left',
  'left-center'
]);

export function normalizeViewControlsPosition(
  raw?: string | null
): ViewControlsPosition {
  return raw && VIEW_CONTROLS_POSITIONS.has(raw as ViewControlsPosition)
    ? (raw as ViewControlsPosition)
    : 'bottom-right';
}

export function resolveViewControlsPadding(
  input?: number | Partial<ViewControlsPadding>
): Partial<ViewControlsPadding> | undefined {
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return undefined;
    const p = Math.max(0, input);
    return { top: p, right: p, bottom: p, left: p };
  }
  if (!input || typeof input !== 'object') return undefined;
  const out: Partial<ViewControlsPadding> = {};
  for (const side of ['top', 'right', 'bottom', 'left'] as const) {
    const val = input[side];
    if (val !== undefined && Number.isFinite(val)) {
      out[side] = Math.max(0, val);
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

type ConfigHost = Pick<HTMLElement, 'getAttribute' | 'hasAttribute' | 'querySelector' | 'querySelectorAll'>;
type InteractiveConfigHost = ConfigHost & Pick<MCBaseChart, 'resolveIsInteractive'>;

export function resolveChartScaleConfig(
chart: ConfigHost,
  chartConfig: ChartConfig,
  defaults: ScaleConfig,
  getCustomConfig: () => Partial<ScaleConfig> | null
): ScaleConfig {
  let config = defaults;

  if (chartConfig.xScale) {
    config.x = { ...config.x, ...chartConfig.xScale };
  }
  if (chartConfig.yScale) {
    config.y = { ...config.y, ...chartConfig.yScale };
  }
  if (chartConfig.scales) {
    config = {
      ...config,
      ...chartConfig.scales,
      x: { ...config.x, ...(chartConfig.scales.x ?? {}) },
      y: { ...config.y, ...(chartConfig.scales.y ?? {}) }
    };
  }
  if (typeof chartConfig.colorScheme === 'string' && chartConfig.colorScheme) {
    config.color = {
      ...(config.color ?? {}),
      scheme: chartConfig.colorScheme
    };
  }

  const scaleLayers = Array.from(
    chart.querySelectorAll('mc-scale-layer')
  ) as MCScaleLayer[];
  for (const layerEl of scaleLayers) {
    if (typeof layerEl.applyToConfig === 'function') {
      config = layerEl.applyToConfig(config);
    }
  }
  const customScaleConfig = getCustomConfig();
  if (customScaleConfig) {
    config = {
      ...config,
      ...customScaleConfig,
      x: { ...config.x, ...(customScaleConfig.x ?? {}) },
      y: { ...config.y, ...(customScaleConfig.y ?? {}) }
    };
  }
  return config;
}

export function resolveChartViewConfig(
chart: InteractiveConfigHost,
  chartConfig: ChartConfig,
  getCustomConfig: () => Partial<ViewConfig> | null
): ViewConfig {
  let config: ViewConfig = {
    enabled: false,
    zoomable: false,
    pannable: false,
    brush: false,
    slider: false,
    start: 0,
    end: 100,
    minZoom: 0.5,
    maxZoom: 8,
    direction: 'xy',
    showControls: false,
    controlsPosition: 'bottom-right',
    initialZoom: 1,
    initialPanX: 0,
    initialPanY: 0
  };
  if (!chart.resolveIsInteractive()) {
    return config;
  }
  if (chartConfig.view) {
    const zoomable = chartConfig.view.zoomable ?? true;
    const pannable = chartConfig.view.pannable ?? true;
    const brush = Boolean(chartConfig.view.brush);
    const slider = Boolean(chartConfig.view.slider);
    const showControls =
      chartConfig.view.showControls ??
      (chartConfig.view.enabled !== false);
    config = {
      ...config,
      enabled:
        chartConfig.view.enabled ?? (zoomable || pannable || brush || slider),
      zoomable,
      pannable,
      brush,
      slider,
      showControls,
      ...chartConfig.view
    };
  }
  const viewLayerEl = chart.querySelector(
    'mc-view-layer'
  ) as MCViewLayer | null;
  if (viewLayerEl && typeof viewLayerEl.getViewConfig === 'function') {
    config = viewLayerEl.getViewConfig();
  }
  const customViewConfig = getCustomConfig();
  if (customViewConfig) {
    config = { ...config, ...customViewConfig };
  }
  config.controlsPosition = normalizeViewControlsPosition(config.controlsPosition);
  config.controlsPadding = resolveViewControlsPadding(config.controlsPadding);
  return config;
}

export function resolveChartAnimationConfig(
chart: ConfigHost,
  chartConfig: ChartConfig,
  getCustomConfig: () => Partial<AnimationConfig> | null
): AnimationConfig {
  const attrAnimate = chart.hasAttribute('animate')
    ? chart.getAttribute('animate') !== 'false'
    : undefined;
  const attrMotion = chart.getAttribute('motion-config') as
    | MotionPresetName
    | null;

  let config = resolveMotionConfig(
    chartConfig.animate ?? attrAnimate,
    chartConfig.motionConfig ?? attrMotion ?? createDefaultAnimationConfig(),
    chartConfig.animation
  );

  const animLayerEl = chart.querySelector(
    'mc-animation-layer, mc-animation'
  ) as MCAnimationLayer | null;
  if (animLayerEl && typeof animLayerEl.getAnimationConfig === 'function') {
    config = animLayerEl.getAnimationConfig();
  }
  const customAnimationConfig = getCustomConfig();
  if (customAnimationConfig) {
    config = { ...config, ...customAnimationConfig };
  }
  return config;
}

export function resolveChartAriaConfig(
chart: InteractiveConfigHost,
  chartConfig: ChartConfig,
  getCustomConfig: () => Partial<AriaConfig> | null
): AriaConfig {
  let config = createDefaultAriaConfig();

  if (chartConfig.role) config.role = chartConfig.role;
  if (chartConfig.ariaLabel) config.label = chartConfig.ariaLabel;
  if (chartConfig.ariaLabelledBy)
    config.labelledBy = chartConfig.ariaLabelledBy;
  if (chartConfig.ariaDescribedBy)
    config.describedBy = chartConfig.ariaDescribedBy;
  if (chartConfig.isFocusable !== undefined) {
    config.isFocusable = chartConfig.isFocusable;
  } else if (chart.hasAttribute('is-focusable')) {
    config.isFocusable = chart.getAttribute('is-focusable') !== 'false';
  }
  if (chart.hasAttribute('aria-label')) {
    config.label = chart.getAttribute('aria-label') || config.label;
  }

  if (chartConfig.aria) {
    config = { ...config, ...chartConfig.aria };
  }

  const ariaLayerEl = chart.querySelector(
    'mc-aria-layer, mc-aria'
  ) as MCAriaLayer | null;
  if (ariaLayerEl && typeof ariaLayerEl.getAriaConfig === 'function') {
    const fromEl = ariaLayerEl.getAriaConfig();
    config = {
      ...config,
      ...fromEl,
      label: fromEl.label ?? config.label,
      itemLabel: fromEl.itemLabel ?? config.itemLabel,
      itemDescription: fromEl.itemDescription ?? config.itemDescription
    };
  }

  const customAriaConfig = getCustomConfig();
  if (customAriaConfig) {
    config = { ...config, ...customAriaConfig };
  }

  // Master switch: static charts (isInteractive = false) are never focusable
  if (!chart.resolveIsInteractive()) {
    config.isFocusable = false;
  }

  return config;
}

export function resolveChartLegendConfig(
chart: ConfigHost,
  chartConfig: ChartConfig
): ResolvedLegendConfig {
  const raw = chartConfig.legend;
  const declLegend = chart.querySelector(
    ':scope > mc-legend'
  ) as MCLegendElement | null;

  if (!declLegend || typeof declLegend.toLegendConfig !== 'function') {
    return createDefaultLegendConfig(raw);
  }

  const declCfg = declLegend.toLegendConfig();
  const baseObj: LegendConfig =
    typeof raw === 'boolean' ? { enabled: raw } : { ...(raw ?? {}) };

  const mergedTooltip =
    declCfg.tooltip !== undefined
      ? typeof declCfg.tooltip === 'object' &&
        typeof baseObj.tooltip === 'object'
        ? { ...baseObj.tooltip, ...declCfg.tooltip }
        : declCfg.tooltip
      : baseObj.tooltip;

  const mergedPadding =
    typeof declCfg.padding === 'object' && typeof baseObj.padding === 'object'
      ? { ...baseObj.padding, ...declCfg.padding }
      : declCfg.padding ?? baseObj.padding;

  return createDefaultLegendConfig({
    ...baseObj,
    ...declCfg,
    padding: mergedPadding,
    tooltip: mergedTooltip
  });
}

export function resolveChartTooltipConfig(
chart: ConfigHost,
  chartConfig: ChartConfig,
  getDefaultPosition: () => TooltipPositionMode
): TooltipConfig {
  const raw = chartConfig.tooltip;
  let base: TooltipConfig =
    typeof raw === 'boolean' ? { enabled: raw } : { ...(raw ?? {}) };

  const attrPosition = normalizeTooltipPosition(
    chart.getAttribute('tooltip-position')
  );
  const shorthandPosition = normalizeTooltipPosition(
    chartConfig.tooltipPosition
  );
  const configPosition = normalizeTooltipPosition(base.position);

  const declTooltip = chart.querySelector(
    ':scope > mc-tooltip'
  ) as MCTooltipElement | null;
  if (declTooltip && typeof declTooltip.toTooltipConfig === 'function') {
    base = {
      ...base,
      ...declTooltip.toTooltipConfig()
    };
  }

  const declPosition = normalizeTooltipPosition(base.position);
  base.position =
    declPosition ??
    configPosition ??
    shorthandPosition ??
    attrPosition ??
    getDefaultPosition();

  if (base.enabled === undefined) {
    base.enabled = true;
  }
  return base;
}
