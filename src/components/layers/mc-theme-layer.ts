import { createDefaultTheme, resolvePaletteColors } from '../../core/theme';
import type { ChartPaletteName, ChartTheme } from '../../core/types';
import { MCConfigBaseElement } from './mc-config-base';

/**
 * `<mc-theme-layer>`
 * Nivo/ECharts-inspired theme component for palettes, light/dark mode, typography,
 * grid/axis styling, and default label render mode.
 */
export class MCThemeLayer extends MCConfigBaseElement {
  static observedAttributes = [
    'mode',
    'palette',
    'colors',
    'background',
    'text-color',
    'muted-text-color',
    'font-family',
    'font-size',
    'axis-color',
    'grid-color',
    'grid-dash',
    'label-mode'
  ];

  #customColors?: string[];

  get colors(): string[] | undefined {
    if (this.#customColors) return this.#customColors;
    const attr = this.getAttribute('colors');
    if (attr) {
      try {
        return attr.startsWith('[')
          ? JSON.parse(attr)
          : attr.split(',').map((s) => s.trim());
      } catch {
        return attr.split(',').map((s) => s.trim());
      }
    }
    return undefined;
  }

  set colors(val: string[] | undefined) {
    this.#customColors = val;
    this.notifyChange();
  }

  public applyFromConfig(
    theme: Partial<Omit<ChartTheme, 'mode'>> & { mode?: 'light' | 'dark' | 'system' }
  ): void {
    if (theme.mode) this.setAttribute('mode', theme.mode);
    if (theme.palette) this.setAttribute('palette', theme.palette);
    this.#customColors = theme.colors;
    if (theme.background) this.setAttribute('background', theme.background);
    else this.removeAttribute('background');
    if (theme.textColor) this.setAttribute('text-color', theme.textColor);
    else this.removeAttribute('text-color');
    if (theme.mutedTextColor)
      this.setAttribute('muted-text-color', theme.mutedTextColor);
    else this.removeAttribute('muted-text-color');
    if (theme.fontFamily) this.setAttribute('font-family', theme.fontFamily);
    if (theme.fontSize !== undefined)
      this.setAttribute('font-size', String(theme.fontSize));
    if (theme.axisColor) this.setAttribute('axis-color', theme.axisColor);
    else this.removeAttribute('axis-color');
    if (theme.gridColor) this.setAttribute('grid-color', theme.gridColor);
    else this.removeAttribute('grid-color');
    if (theme.gridStrokeDasharray)
      this.setAttribute('grid-dash', theme.gridStrokeDasharray);
    if (theme.labelRenderMode)
      this.setAttribute('label-mode', theme.labelRenderMode);
  }

  public getTheme(baseMode?: 'light' | 'dark' | 'system'): ChartTheme {
    const mode =
      (this.getAttribute('mode') as 'light' | 'dark' | 'system') ||
      baseMode ||
      'light';
    const palette =
      (this.getAttribute('palette') as ChartPaletteName) || 'shadcn';
    const base = createDefaultTheme(mode, palette);
    const customColors = this.colors;

    return {
      ...base,
      colors:
        customColors && customColors.length > 0
          ? customColors
          : resolvePaletteColors(palette),
      background: this.getAttribute('background') || base.background,
      textColor: this.getAttribute('text-color') || base.textColor,
      mutedTextColor:
        this.getAttribute('muted-text-color') || base.mutedTextColor,
      fontFamily: this.getAttribute('font-family') || base.fontFamily,
      fontSize: this.hasAttribute('font-size')
        ? Number(this.getAttribute('font-size'))
        : base.fontSize,
      axisColor: this.getAttribute('axis-color') || base.axisColor,
      gridColor: this.getAttribute('grid-color') || base.gridColor,
      gridStrokeDasharray:
        this.getAttribute('grid-dash') || base.gridStrokeDasharray,
      labelRenderMode:
        (this.getAttribute('label-mode') as 'svg' | 'foreignObject') ||
        base.labelRenderMode
    };
  }
}
