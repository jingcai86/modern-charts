import type { MCBaseChart } from './base-chart';
import { resolveMotionConfig } from './animation-engine';
import type { ChartConfig, ScaleConfig } from './types';

type ChartSubComponents = ReturnType<MCBaseChart['getSubComponents']>;

export function getChartSubComponents(
  chart: Pick<HTMLElement, 'querySelector' | 'shadowRoot'>
): ChartSubComponents {
  const internalRoot = chart.shadowRoot?.querySelector(
    '.mc-internal-subcomponents'
  );
  const getLayer = <T extends Element>(
    selector: string,
    internalSelector = selector
  ): T | null =>
    chart.querySelector<T>(selector) ??
    internalRoot?.querySelector<T>(internalSelector) ??
    null;

  return {
    themeLayer: getLayer('mc-theme-layer'),
    scaleLayer: getLayer('mc-scale-layer'),
    viewLayer: getLayer('mc-view-layer'),
    animationLayer: getLayer('mc-animation-layer, mc-animation', 'mc-animation-layer'),
    ariaLayer: getLayer('mc-aria-layer, mc-aria', 'mc-aria-layer'),
    markerLayer: getLayer('mc-marker-layer')
  };
}

export function syncChartSubComponents(
  subs: ChartSubComponents,
  cfg: ChartConfig,
  getDefaultScaleConfig: () => ScaleConfig
): void {
  subs.themeLayer?.applyFromConfig?.({
    ...(cfg.theme ?? {}),
    ...(cfg.themeMode ? { mode: cfg.themeMode } : {}),
    ...(cfg.palette ? { palette: cfg.palette } : {}),
    ...(cfg.colors ? { colors: cfg.colors } : {})
  });

  if (subs.scaleLayer?.applyFromConfig) {
    const isInternal = subs.scaleLayer.hasAttribute('data-internal');
    const def = getDefaultScaleConfig();
    const xExplicit = { ...(cfg.scales?.x ?? {}), ...(cfg.xScale ?? {}) };
    const yExplicit = { ...(cfg.scales?.y ?? {}), ...(cfg.yScale ?? {}) };
    const colorScheme = typeof cfg.colorScheme === 'string' ? cfg.colorScheme : undefined;
    if (
      isInternal ||
      Object.keys(xExplicit).length > 0 ||
      Object.keys(yExplicit).length > 0 ||
      cfg.scales?.color !== undefined ||
      colorScheme !== undefined
    ) {
      subs.scaleLayer.applyFromConfig({
        x: (isInternal ? { ...def.x, ...xExplicit } : xExplicit) as any,
        y: (isInternal ? { ...def.y, ...yExplicit } : yExplicit) as any,
        color: {
          ...(cfg.scales?.color ?? {}),
          ...(colorScheme ? { scheme: colorScheme } : {})
        }
      });
    }
  }

  if (cfg.view) {
    subs.viewLayer?.applyFromConfig?.(cfg.view);
  }

  if (
    cfg.animate !== undefined ||
    cfg.motionConfig !== undefined ||
    cfg.animation !== undefined
  ) {
    subs.animationLayer?.applyFromConfig?.(
      resolveMotionConfig(cfg.animate, cfg.motionConfig, cfg.animation)
    );
  }

  if (
    cfg.aria !== undefined ||
    cfg.role !== undefined ||
    cfg.ariaLabel !== undefined ||
    cfg.ariaLabelledBy !== undefined ||
    cfg.ariaDescribedBy !== undefined ||
    cfg.isFocusable !== undefined
  ) {
    subs.ariaLayer?.applyFromConfig?.({
      ...(cfg.aria ?? {}),
      ...(cfg.role ? { role: cfg.role } : {}),
      ...(cfg.ariaLabel ? { label: cfg.ariaLabel } : {}),
      ...(cfg.ariaLabelledBy ? { labelledBy: cfg.ariaLabelledBy } : {}),
      ...(cfg.ariaDescribedBy ? { describedBy: cfg.ariaDescribedBy } : {}),
      ...(cfg.isFocusable !== undefined ? { isFocusable: cfg.isFocusable } : {})
    });
  }

  if (cfg.markers !== undefined) {
    subs.markerLayer?.applyFromConfig?.(cfg.markers);
  }
}
