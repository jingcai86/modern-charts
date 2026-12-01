import { scaleOrdinal } from './scales';
import { DEFAULT_PALETTE, resolvePaletteColors } from './theme-palette';
import type { ChartPaletteName, ChartTheme, ThemeModePreference } from './types';

export { createSequentialColorScale } from './color-schemes';
export { generateColorGradient, generateGradientPalette, resolveGradientAngles } from './theme-gradients';
export {
  DEFAULT_PALETTE,
  PALETTES,
  generateColorPalette,
  parseColorToRgb,
  resolvePaletteColors,
  resolveSequentialColorRamp
} from './theme-palette';

export function resolveEffectiveThemeMode(
  mode: ThemeModePreference = 'system'
): 'light' | 'dark' {
  if (mode === 'light' || mode === 'dark') return mode;
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function'
  ) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }
  return 'dark';
}

export function createDefaultTheme(
  mode: ThemeModePreference = 'light',
  palette: ChartPaletteName = DEFAULT_PALETTE
): ChartTheme {
  const effectiveMode = resolveEffectiveThemeMode(mode);
  const isDark = effectiveMode === 'dark';
  return {
    mode: effectiveMode,
    palette,
    colors: resolvePaletteColors(palette),
    background: isDark ? '#0f172a' : '#ffffff',
    textColor: isDark ? '#e2e8f0' : '#1e293b',
    mutedTextColor: isDark ? '#94a3b8' : '#64748b',
    fontFamily:
      'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    fontSize: 12,
    axisColor: isDark ? '#334155' : '#cbd5e1',
    gridColor: isDark
      ? 'rgba(148, 163, 184, 0.14)'
      : 'rgba(148, 163, 184, 0.24)',
    gridStrokeDasharray: '4 4',
    tooltipBackground: isDark
      ? 'rgba(15, 23, 42, 0.95)'
      : 'rgba(255, 255, 255, 0.97)',
    tooltipTextColor: isDark ? '#f8fafc' : '#0f172a',
    tooltipBorderColor: isDark ? '#334155' : '#e2e8f0',
    labelRenderMode: 'svg'
  };
}

export function createOrdinalColorScale(
  theme: ChartTheme,
  domain?: (string | number)[]
): (key: string | number) => string {
  const scale = scaleOrdinal<string | number, string>(theme.colors);
  if (domain && domain.length > 0) {
    scale.domain(domain);
  }
  return (key: string | number) => scale(key);
}
