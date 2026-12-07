import { normalizeViewControlsPosition } from '../../../src/core/chart-config';
import type { ChartConfig, ViewControlsPosition } from '../../../src/index';
import type { ChartVirtualState } from '../state/config-store';
import type { BootstrapFeatures } from '../utils/bootstrap-code';
import { getByPath, setByPath } from '../utils/object-path';
import type { AttributeDisabledReason } from './attribute-dependency-reason';
import { getCartesianDisabledReason, getCartesianRequiredLayers } from './cartesian-dependency-rules';
import { getLayoutDisabledReason, getLayoutRequiredLayers } from './layout-dependency-rules';
import { getSharedDisabledReason, isInteractive, isSelectionEnabled } from './shared-dependency-rules';
import type { ChartAttributeSpec } from './types';

export interface AttributeDependencyContext {
  readonly chartId: string;
  readonly config: ChartConfig<any>;
  readonly vState: ChartVirtualState;
  readonly features?: Partial<BootstrapFeatures>;
  readonly activeLayers?: readonly string[];
}

const PADDING_PATH = 'view.controlsPadding.';
const CONTROL_INSETS: Record<ViewControlsPosition, readonly string[]> = {
  'top-left': ['top', 'left'],
  'top-center': ['top', 'left', 'right'],
  'top-right': ['top', 'right'],
  'right-center': ['top', 'right', 'bottom'],
  'bottom-right': ['bottom', 'right'],
  'bottom-center': ['bottom', 'left', 'right'],
  'bottom-left': ['bottom', 'left'],
  'left-center': ['top', 'bottom', 'left']
};

function getViewDisabledReason(
  path: string,
  { config, features }: AttributeDependencyContext
): AttributeDisabledReason | undefined {
  if (!path.startsWith('view.')) return undefined;
  if (features?.zoom === false) {
    return { message: 'Enable "Zoom" in Optional Features' };
  }
  if (config.isInteractive === false) {
    return { message: 'Disabled when isInteractive is false' };
  }

  const view = config.view;
  const showControls = view?.showControls ?? (view !== undefined && view.enabled !== false);
  if (path.startsWith('view.controls') && !showControls) {
    return { message: 'Enable view.showControls first' };
  }
  if (!showControls && view?.enabled === false &&
      (path === 'view.zoomable' || path === 'view.pannable' || path === 'view.maxZoom')) {
    return { message: 'Set view.enabled to true or show the zoom controls' };
  }
  if (path === 'view.maxZoom' && view?.zoomable === false && !view.brush && !view.slider) {
    return { message: 'Disabled when view.zoomable is false' };
  }
  if (path.startsWith(PADDING_PATH)) {
    const position = normalizeViewControlsPosition(view?.controlsPosition);
    const side = path.slice(PADDING_PATH.length);
    if (!CONTROL_INSETS[position].includes(side)) {
      return { message: 'This padding has no effect at {{0}}', values: [position] };
    }
  }
  return undefined;
}

function getLayerDisabledReason(
  path: string,
  { chartId, config, activeLayers }: AttributeDependencyContext
): AttributeDisabledReason | undefined {
  if (!activeLayers) return undefined;
  const required = getCartesianRequiredLayers(chartId, path, config) ?? getLayoutRequiredLayers(chartId, path, config);
  if (!required?.length || required.some((layer) => activeLayers.includes(layer))) return undefined;

  return {
    message: required.length === 1
      ? 'Enable the {{0}} layer in Active Layers'
      : 'Enable a layer in Active Layers ({{0}})',
    values: [required.join(' / ')]
  };
}

/**
 * Returns a reason when an attribute is currently inactive or
 * overridden by another attribute, or `undefined` when it is active.
 */
export function getAttributeDisabledReason(
  spec: ChartAttributeSpec,
  ctx: AttributeDependencyContext
): AttributeDisabledReason | undefined {
  const path = spec.configPath;
  const viewReason = getViewDisabledReason(path, ctx);
  if (viewReason) return viewReason;
  if ((path === 'interactiveDrilldown' || path === 'expandAndCollapse') && !isInteractive(ctx.config)) {
    return { message: 'Disabled when isInteractive is false' };
  }
  const message = getSharedDisabledReason(path, ctx) ??
    getCartesianDisabledReason(path, ctx) ??
    getLayoutDisabledReason(path, ctx);
  if (message) return typeof message === 'string' ? { message } : message;
  return getLayerDisabledReason(path, ctx);
}

export function getAttributeOptionDependency(
  spec: ChartAttributeSpec,
  { chartId, config }: AttributeDependencyContext
): { disabledValues: readonly string[]; fallbackValue: string; reason?: AttributeDisabledReason } | undefined {
  if (chartId === 'heatmap' && spec.configPath === 'legend.labelPlacement') {
    const hasTicks = getByPath(config, 'legend.type') === 'discrete';
    return {
      disabledValues: hasTicks ? [] : ['ticks'],
      fallbackValue: 'ends',
      reason: hasTicks ? undefined : { message: 'Ticks are available with a discrete legend' }
    };
  }
  if (chartId === 'tree' && spec.configPath === 'orient' && config.layout !== 'radial') {
    const vertical = config.layout === 'vertical';
    const disabledValues = vertical ? ['LR', 'RL'] : ['TB', 'BT'];
    return {
      disabledValues,
      fallbackValue: vertical ? 'TB' : 'LR',
      reason: {
        message: '{{0}} are available in the {{1}} layout',
        values: [disabledValues.join(' / '), vertical ? 'horizontal' : 'vertical']
      }
    };
  }
  return undefined;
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

  if (chartId === 'tree' && spec.configPath === 'layout') synced.push('orient');

  // Heatmap: switching away from discrete legend resets labelPlacement='ticks' back to default.
  if (chartId === 'heatmap' && spec.configPath === 'legend.type') {
    if (rawVal !== 'discrete' && getByPath(config, 'legend.labelPlacement') === 'ticks') {
      setByPath(config, 'legend.labelPlacement', 'ends');
    }
    synced.push('legend.labelPlacement');
  }

  return synced;
}

export function isClearSelectionDisabled(
  config: ChartConfig<any>,
  features?: Partial<BootstrapFeatures>
): boolean {
  return features?.selection === false || !isInteractive(config) || !isSelectionEnabled(config);
}
