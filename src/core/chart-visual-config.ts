import type { MCThemeLayer } from '../components/layers/mc-layers';
import type { MCDefElement } from '../components/mc-def';
import type { MCLabelElement } from '../components/mc-label';
import type { MCMarkerElement, MCMarkerLayer } from '../components/mc-marker';
import type { MCTruncateElement } from '../components/mc-truncate';
import type { MCBaseChart } from './base-chart';
import { readLabelTextOptions } from './label-markup';
import { normalizeOverflowInput, normalizeOverflowStrategy } from './label-truncate';
import { createDefaultTheme, generateGradientPalette, resolvePaletteColors } from './theme';
import type {
  ChartConfig,
  ChartGradientConfig,
  ChartPaletteName,
  ChartTheme,
  FillRule,
  GradientDirection,
  LabelStyleOverride,
  MarkerConfig,
  SvgFillDef
} from './types';

type ThemeHost = Pick<MCBaseChart,
  | 'getAttribute'
  | 'getSubComponents'
  | 'hasAttribute'
  | 'querySelector'
  | 'resolveGradientConfig'
>;

type PatternHost = Pick<MCBaseChart,
  | 'children'
  | 'getAttribute'
  | 'resolveGradientConfig'
  | 'resolveTheme'
>;

export function resolveChartTheme(
chart: ThemeHost,
  chartConfig: ChartConfig,
  getCustomTheme: () => Partial<ChartTheme> | null
): ChartTheme {
  const modeAttr =
    chartConfig.themeMode ||
    chartConfig.theme?.mode ||
    (chart.getAttribute('theme-mode') as 'light' | 'dark' | 'system') ||
    'light';
  const paletteAttr =
    chartConfig.palette ||
    chartConfig.theme?.palette ||
    (chart.getAttribute('palette') as ChartPaletteName) ||
    'shadcn';
  let theme = createDefaultTheme(modeAttr, paletteAttr);

  const { themeLayer } = chart.getSubComponents();
  const lightDomThemeLayer = chart.querySelector(
    'mc-theme-layer'
  ) as MCThemeLayer | null;

  if (lightDomThemeLayer && typeof lightDomThemeLayer.getTheme === 'function') {
    theme = lightDomThemeLayer.getTheme(modeAttr);
  } else if (themeLayer && typeof themeLayer.getTheme === 'function') {
    theme = themeLayer.getTheme(modeAttr);
  }

  if (
    (chartConfig.palette || chart.hasAttribute('palette')) &&
    !lightDomThemeLayer?.hasAttribute('palette')
  ) {
    const p =
      chartConfig.palette ||
      (chart.getAttribute('palette') as ChartPaletteName);
    const pTheme = createDefaultTheme(theme.mode, p);
    theme.palette = p;
    theme.colors = pTheme.colors;
  }

  if (chartConfig.colors && chartConfig.colors.length > 0) {
    theme.colors = chartConfig.colors;
  }

  const gradCfg = chart.resolveGradientConfig();
  if (gradCfg?.colors) {
    theme.colors = Array.isArray(gradCfg.colors)
      ? gradCfg.colors.length > 0
        ? [...gradCfg.colors]
        : theme.colors
      : resolvePaletteColors(gradCfg.colors, gradCfg.count);
  } else if (
    gradCfg?.count &&
    !(chartConfig.colors && chartConfig.colors.length > 0)
  ) {
    theme.colors = resolvePaletteColors(theme.palette, gradCfg.count);
  }

  if (chartConfig.labelMode) {
    theme.labelRenderMode = chartConfig.labelMode as 'svg' | 'foreignObject';
  } else if (chart.hasAttribute('label-mode')) {
    theme.labelRenderMode = chart.getAttribute('label-mode') as
      | 'svg'
      | 'foreignObject';
  }

  if (chartConfig.theme) {
    theme = { ...theme, ...chartConfig.theme };
  }
  const customTheme = getCustomTheme();
  if (customTheme) {
    theme = { ...theme, ...customTheme };
  }

  return theme;
}

export function resolveChartGradientConfig(
chart: Pick<HTMLElement, 'getAttribute'>,
  chartConfig: ChartConfig
): ChartGradientConfig | null {
  const raw = chartConfig.gradient;
  if (raw === false) return null;
  if (raw === true) {
    return { enabled: true, direction: 'auto', reverseOnNegative: true };
  }
  if (typeof raw === 'string') {
    return {
      enabled: true,
      direction: raw as GradientDirection,
      reverseOnNegative: true
    };
  }
  if (raw && typeof raw === 'object') {
    if (raw.enabled === false) return null;
    return {
      enabled: true,
      direction: 'auto',
      reverseOnNegative: true,
      ...raw
    };
  }

  const attr = chart.getAttribute('gradient');
  if (attr === null || attr === 'false' || attr === '0') return null;
  const trimmed = attr.trim();
  if (trimmed === '' || trimmed === 'true' || trimmed === '1') {
    return { enabled: true, direction: 'auto', reverseOnNegative: true };
  }
  const asNum = Number(trimmed);
  return {
    enabled: true,
    direction: Number.isFinite(asNum) ? asNum : (trimmed as GradientDirection),
    reverseOnNegative: true
  };
}

export function resolveChartPatternDefsAndRules(
chart: PatternHost,
  chartConfig: ChartConfig,
  theme?: ChartTheme
): { defs: SvgFillDef[]; fill: FillRule[] } {
  const defs: SvgFillDef[] = Array.isArray(chartConfig.defs)
    ? [...chartConfig.defs]
    : [];
  const fill: FillRule[] = Array.isArray(chartConfig.fill)
    ? [...chartConfig.fill]
    : [];

  const defEls = Array.from(chart.children).filter(
    (el) => el.tagName.toLowerCase() === 'mc-def'
  ) as MCDefElement[];

  for (const el of defEls) {
    const def = typeof el.toFillDef === 'function' ? el.toFillDef() : null;
    if (def) defs.push(def);
    const rule = typeof el.toFillRule === 'function' ? el.toFillRule() : null;
    if (rule) fill.push(rule);
  }

  const gradCfg = chart.resolveGradientConfig();
  if (gradCfg) {
    const layout: 'vertical' | 'horizontal' =
      chartConfig.layout === 'horizontal' ||
      chart.getAttribute('layout') === 'horizontal'
        ? 'horizontal'
        : 'vertical';
    const activeColors =
      gradCfg.colors ?? (theme ?? chart.resolveTheme()).colors;
    const generated = generateGradientPalette(activeColors, {
      ...gradCfg,
      direction: gradCfg.direction ?? 'auto',
      layout,
      idPrefix: gradCfg.idPrefix ?? 'mc-auto-grad'
    });
    defs.push(...generated.defs);
    fill.push(...generated.fill);
  }

  return { defs, fill };
}

export function resolveChartMarkersConfig(
chart: Pick<HTMLElement, 'children' | 'querySelectorAll'>,
  chartConfig: ChartConfig,
  customMarkers: MarkerConfig[] | null
): MarkerConfig[] {
  const markers: MarkerConfig[] = [];

  if (customMarkers) {
    markers.push(...customMarkers);
  } else if (chartConfig.markers) {
    markers.push(...chartConfig.markers);
  }

  // Collect from <mc-marker-layer> child elements
  const markerLayers = Array.from(
    chart.querySelectorAll('mc-marker-layer')
  ) as MCMarkerLayer[];
  for (const layerEl of markerLayers) {
    if (typeof layerEl.getMarkers === 'function') {
      markers.push(...layerEl.getMarkers());
    }
  }

  // Also collect any direct <mc-marker> children not nested inside an <mc-marker-layer>
  const directMarkers = Array.from(chart.children).filter(
    (el) => el.tagName.toLowerCase() === 'mc-marker'
  ) as MCMarkerElement[];
  for (const markerEl of directMarkers) {
    if (typeof markerEl.toMarkerConfig === 'function') {
      markers.push(markerEl.toMarkerConfig());
    }
  }

  return markers;
}

export function resolveChartLabelOverrides(
chart: Pick<HTMLElement, 'children' | 'getAttribute'>,
  chartConfig: ChartConfig
): LabelStyleOverride[] {
  const overrides: LabelStyleOverride[] = [];

  const rawLabelOverflow =
    chartConfig.labelOverflow ??
    normalizeOverflowStrategy(chart.getAttribute('label-overflow'));
  if (rawLabelOverflow !== undefined) {
    const ov = normalizeOverflowInput(rawLabelOverflow);
    if (Object.keys(ov).length > 0) {
      overrides.push({
        target: 'all',
        overflow: ov,
        ...(ov.maxWidth !== undefined ? { maxWidth: ov.maxWidth } : {}),
        ...(ov.maxChars !== undefined ? { maxChars: ov.maxChars } : {}),
        ...(ov.maxLines !== undefined ? { maxLines: ov.maxLines } : {}),
        ...(ov.ellipsis !== undefined ? { ellipsis: ov.ellipsis } : {}),
        ...(ov.maxRotation !== undefined
          ? { maxRotation: ov.maxRotation }
          : {}),
        ...(ov.enableTooltip !== undefined
          ? { enableTooltip: ov.enableTooltip }
          : {}),
        ...(ov.tooltip !== undefined ? { tooltip: ov.tooltip } : {})
      });
    }
  }

  if (chartConfig.label) {
    const list = Array.isArray(chartConfig.label)
      ? chartConfig.label
      : [chartConfig.label];
    for (const item of list) {
      overrides.push({
        target: item.target ?? 'all',
        ...item
      });
    }
  }

  const declarativeEls = Array.from(chart.children).filter((el) => {
    const tag = el.tagName.toLowerCase();
    return tag === 'mc-label' || tag === 'mc-truncate';
  });

  for (const el of declarativeEls) {
    const tag = el.tagName.toLowerCase();
    if (tag === 'mc-truncate') {
      const truncEl = el as MCTruncateElement;
      if (typeof truncEl.toStyleOverride === 'function') {
        overrides.push(truncEl.toStyleOverride());
      } else {
        const strat = normalizeOverflowStrategy(el.getAttribute('strategy'));
        overrides.push({
          target: (el.getAttribute('for') as any) || 'all',
          overflow: strat ? { strategy: strat } : undefined,
          maxWidth: el.hasAttribute('max-width')
            ? Number(el.getAttribute('max-width'))
            : undefined,
          maxChars: el.hasAttribute('max-chars')
            ? Number(el.getAttribute('max-chars'))
            : undefined,
          maxRotation: el.hasAttribute('max-rotation')
            ? Number(el.getAttribute('max-rotation'))
            : undefined,
          enableTooltip: el.hasAttribute('enable-tooltip')
            ? el.getAttribute('enable-tooltip') !== 'false'
            : undefined
        });
      }
      continue;
    }

    const labelEl = el as MCLabelElement;
    if (typeof labelEl.toStyleOverride === 'function') {
      overrides.push(labelEl.toStyleOverride());
    } else {
      overrides.push({
        target: (el.getAttribute('for') as any) || 'all',
        renderMode: (el.getAttribute('mode') as any) || undefined,
        maxWidth: el.hasAttribute('max-width')
          ? Number(el.getAttribute('max-width'))
          : undefined,
        maxChars: el.hasAttribute('max-chars')
          ? Number(el.getAttribute('max-chars'))
          : undefined,
        color: el.getAttribute('color') || undefined,
        ...readLabelTextOptions(el),
        background: el.getAttribute('bg-color') || undefined
      });
    }
  }

  return overrides;
}
