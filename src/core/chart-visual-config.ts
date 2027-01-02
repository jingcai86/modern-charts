import type { MCThemeLayer } from '../components/layers/mc-layers';
import type { MCDefElement } from '../components/mc-def';
import type { MCLabelElement } from '../components/mc-label';
import type { MCMarkerElement, MCMarkerLayer } from '../components/mc-marker';
import type { MCTruncateElement } from '../components/mc-truncate';
import type { MCBaseChart } from './base-chart';
import { normalizeLabelRenderMode, readLabelTextOptions } from './label-markup';
import { normalizeOverflowInput, normalizeOverflowStrategy } from './label-truncate';
import { createDefaultTheme, generateGradientPalette, resolvePaletteColors } from './theme';
import type {
  ChartConfig,
  ChartGradientConfig,
  ChartPaletteName,
  ChartTheme,
  FillRule,
  GradientDirection,
  LabelOverflowConfig,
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

function makeGradientConfig(
  direction: GradientDirection | number = 'auto',
  extra?: Partial<ChartGradientConfig>
): ChartGradientConfig {
  return { enabled: true, direction, reverseOnNegative: true, ...extra };
}

export function resolveChartTheme(
  chart: ThemeHost,
  chartConfig: ChartConfig,
  customTheme: Partial<ChartTheme> | null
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
  const lightDomThemeLayer = chart.querySelector('mc-theme-layer') as MCThemeLayer | null;
  theme =
    lightDomThemeLayer?.getTheme?.(modeAttr) ??
    themeLayer?.getTheme?.(modeAttr) ??
    theme;

  if (
    (chartConfig.palette || chart.hasAttribute('palette')) &&
    !lightDomThemeLayer?.hasAttribute('palette')
  ) {
    const p = chartConfig.palette || (chart.getAttribute('palette') as ChartPaletteName);
    theme.palette = p;
    theme.colors = createDefaultTheme(theme.mode, p).colors;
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
  } else if (gradCfg?.count && !(chartConfig.colors && chartConfig.colors.length > 0)) {
    theme.colors = resolvePaletteColors(theme.palette, gradCfg.count);
  }

  if (chartConfig.theme) {
    theme = { ...theme, ...chartConfig.theme };
  }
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
  if (raw === true) return makeGradientConfig();
  if (typeof raw === 'string') return makeGradientConfig(raw as GradientDirection);
  if (raw && typeof raw === 'object') {
    return raw.enabled === false ? null : makeGradientConfig('auto', raw);
  }

  const attr = chart.getAttribute('gradient');
  if (attr === null || attr === 'false' || attr === '0') return null;
  const trimmed = attr.trim();
  if (trimmed === '' || trimmed === 'true' || trimmed === '1') {
    return makeGradientConfig();
  }
  const asNum = Number(trimmed);
  return makeGradientConfig(Number.isFinite(asNum) ? asNum : (trimmed as GradientDirection));
}

export function resolveChartPatternDefsAndRules(
  chart: PatternHost,
  chartConfig: ChartConfig,
  theme?: ChartTheme
): { defs: SvgFillDef[]; fill: FillRule[] } {
  const defs: SvgFillDef[] = Array.isArray(chartConfig.defs) ? [...chartConfig.defs] : [];
  const fill: FillRule[] = Array.isArray(chartConfig.fill) ? [...chartConfig.fill] : [];

  for (const el of Array.from(chart.children)) {
    if (el.tagName.toLowerCase() !== 'mc-def') continue;
    const defEl = el as MCDefElement;
    const def = defEl.toFillDef?.();
    if (def) defs.push(def);
    const rule = defEl.toFillRule?.();
    if (rule) fill.push(rule);
  }

  const gradCfg = chart.resolveGradientConfig();
  if (gradCfg) {
    const layout: 'vertical' | 'horizontal' =
      chartConfig.layout === 'horizontal' || chart.getAttribute('layout') === 'horizontal'
        ? 'horizontal'
        : 'vertical';
    const activeColors = gradCfg.colors ?? (theme ?? chart.resolveTheme()).colors;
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
  const markers: MarkerConfig[] = [...(customMarkers ?? chartConfig.markers ?? [])];

  // Collect from <mc-marker-layer> child elements
  for (const layerEl of Array.from(chart.querySelectorAll('mc-marker-layer')) as MCMarkerLayer[]) {
    const layerMarkers = layerEl.getMarkers?.();
    if (layerMarkers) markers.push(...layerMarkers);
  }

  // Also collect any direct <mc-marker> children not nested inside an <mc-marker-layer>
  for (const el of Array.from(chart.children)) {
    if (el.tagName.toLowerCase() !== 'mc-marker') continue;
    const marker = (el as MCMarkerElement).toMarkerConfig?.();
    if (marker) markers.push(marker);
  }

  return markers;
}

const overflowOverrideKeys = [
  'maxWidth', 'maxChars', 'maxLines', 'ellipsis', 'maxRotation', 'enableTooltip', 'tooltip'
] as const;

export function resolveChartLabelOverrides(
  chart: Pick<HTMLElement, 'children' | 'getAttribute'>,
  chartConfig: ChartConfig
): LabelStyleOverride[] {
  const overrides: LabelStyleOverride[] = [];

  const rawLabelOverflow =
    chartConfig.labelOverflow ??
    normalizeOverflowStrategy(chart.getAttribute('label-overflow'));
  if (rawLabelOverflow !== undefined) {
    const overflow = normalizeOverflowInput(rawLabelOverflow);
    if (Object.keys(overflow).length > 0) {
      const override: LabelStyleOverride = { target: 'all', overflow };
      for (const key of overflowOverrideKeys) {
        if (overflow[key] !== undefined) Object.assign(override, { [key]: overflow[key] });
      }
      overrides.push(override);
    }
  }

  if (Array.isArray(chartConfig.labels)) {
    for (const item of chartConfig.labels) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      overrides.push({ ...item, target: item.target ?? 'all' });
    }
  }

  for (const el of Array.from(chart.children)) {
    const tag = el.tagName.toLowerCase();
    if (tag !== 'mc-label' && tag !== 'mc-truncate') continue;

    const labelEl = el as MCLabelElement | MCTruncateElement;
    if (typeof labelEl.toStyleOverride === 'function') {
      overrides.push(labelEl.toStyleOverride());
      continue;
    }

    const fallback: LabelStyleOverride = {
      target: (el.getAttribute('for') as LabelStyleOverride['target']) || 'all',
      maxWidth: el.hasAttribute('max-width') ? Number(el.getAttribute('max-width')) : undefined,
      maxChars: el.hasAttribute('max-chars') ? Number(el.getAttribute('max-chars')) : undefined
    };
    if (tag === 'mc-truncate') {
      const strategy = normalizeOverflowStrategy(el.getAttribute('strategy'));
      const rawSkipGap = el.hasAttribute('skip-gap') ? Number(el.getAttribute('skip-gap')) : undefined;
      const skipGap = rawSkipGap !== undefined && Number.isFinite(rawSkipGap) ? rawSkipGap : undefined;
      const overflow: LabelOverflowConfig | undefined =
        strategy || skipGap !== undefined
          ? { ...(strategy ? { strategy } : {}), ...(skipGap !== undefined ? { skipGap } : {}) }
          : undefined;
      overrides.push({
        ...fallback,
        overflow,
        maxRotation: el.hasAttribute('max-rotation') ? Number(el.getAttribute('max-rotation')) : undefined,
        enableTooltip: el.hasAttribute('enable-tooltip') ? el.getAttribute('enable-tooltip') !== 'false' : undefined
      });
    } else {
      overrides.push({
        ...fallback,
        renderMode: normalizeLabelRenderMode(el.getAttribute('mode')),
        color: el.getAttribute('color') || undefined,
        ...readLabelTextOptions(el),
        background: el.getAttribute('bg-color') || undefined
      });
    }
  }

  return overrides;
}
