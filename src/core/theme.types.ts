export type BuiltInPaletteName =
  | 'material'
  | 'bootstrap'
  | 'antd'
  | 'shadcn';

/**
 * Built-in palette (`'material'`, `'bootstrap'`, `'antd'`, or `'shadcn'`)
 * or a seed color string (e.g. `'#2563eb'`, `'rgb(37, 99, 235)'`, `'hsl(221, 83%, 53%)'`)
 * treated as the midpoint of a generated ≥20-color light-to-dark palette.
 */
export type ChartPaletteName = BuiltInPaletteName | (string & {});

export type ThemeModePreference = 'light' | 'dark' | 'system';

export interface ChartTheme {
  mode: 'light' | 'dark';
  palette: ChartPaletteName;
  colors: string[];
  background: string;
  textColor: string;
  mutedTextColor: string;
  fontFamily: string;
  fontSize: number;
  axisColor: string;
  gridColor: string;
  gridStrokeDasharray: string;
  tooltipBackground: string;
  tooltipTextColor: string;
  tooltipBorderColor: string;
  labelRenderMode: 'svg' | 'foreignObject';
}
