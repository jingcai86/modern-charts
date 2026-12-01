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

// ============================================================================
// SVG Pattern & Gradient Definitions (<defs> & fill rules — Issue #15)
// ============================================================================

export interface GradientStop {
  offset: number | string;
  color: string;
  opacity?: number;
}

export type GradientDirection =
  | 'auto'
  | 'vertical'
  | 'horizontal'
  | 'top-to-bottom'
  | 'bottom-to-top'
  | 'left-to-right'
  | 'right-to-left'
  | 'diagonal';

export interface GradientGeneratorOptions {
  /** Custom gradient `<linearGradient id="...">`. Default `'mc-grad'`. */
  id?: string;
  /**
   * Gradient direction or angle in degrees.
   * - `'vertical'` / `'top-to-bottom'` (`0°`): bright tip at top → baseline at bottom (negative flips to `180°`).
   * - `'horizontal'` / `'right-to-left'` (`270°`): bright tip at right → baseline at left (negative flips to `90°`).
   * - `'bottom-to-top'` (`180°`), `'left-to-right'` (`90°`), `'diagonal'` (`45°`), or custom degrees.
   * - `'auto'`: resolves from `layout` (`'horizontal'` → `270°`, `'vertical'` → `0°`).
   */
  direction?: GradientDirection | number;
  /** Chart layout hint used when `direction` is `'auto'`. Default `'vertical'`. */
  layout?: 'vertical' | 'horizontal';
  /** Tonal lightness shift from the base color (`0`–`1`). Default `0.28`. */
  intensity?: number;
  /** Starting (tip) stop opacity (`0`–`1`). Default `1`. */
  startOpacity?: number;
  /** Ending (baseline) stop opacity (`0`–`1`). Default `0.78`. */
  endOpacity?: number;
}

export interface GradientPaletteOptions
  extends Omit<GradientGeneratorOptions, 'id'> {
  /** Number of shades/gradients generated when the source is a single seed color. Default `20`. */
  count?: number;
  /**
   * Automatically generate paired reversed-direction gradients (`+180°`) and
   * direction-aware `fill` rules for negative values (`value < 0`). Default `true`.
   */
  reverseOnNegative?: boolean;
  /** Prefix for generated gradient IDs. Default `'mc-grad'`. */
  idPrefix?: string;
  /** Optional series/item keys mapped 1-to-1 to generated gradients in `fill` rules. */
  keys?: string[];
}

export interface GeneratedGradientPalette {
  /** Resolved base colors (from theme palette, `colors[]`, or single-color light-to-dark ramp). */
  colors: string[];
  /** All generated `<linearGradient>` defs (positive + negative variants when `reverseOnNegative` is enabled). */
  defs: LinearGradientDef[];
  /** Direction-aware `FillRule[]` that automatically flip gradient direction for negative items (`value < 0`). */
  fill: FillRule[];
  /** Positive-direction gradient defs aligned by index with `colors`. */
  gradients: LinearGradientDef[];
  /** Reversed-direction gradient defs for negative items (`value < 0`), aligned by index with `colors`. */
  negativeGradients: LinearGradientDef[];
}

export interface ChartGradientConfig
  extends Omit<GradientPaletteOptions, 'keys'> {
  enabled?: boolean;
  /**
   * Optional color source override: a built-in palette name (`'shadcn'`, `'material'`, `'bootstrap'`, `'antd'`),
   * a single seed color (`'#2563eb'`), or a custom `string[]` array.
   * Defaults to the chart's active `colors` / `palette`.
   */
  colors?: ChartPaletteName | string[];
}

export interface DotsPatternDef {
  id: string;
  type: 'dots';
  /** Base fill behind dots. Supports `'inherit'` to adopt each item's palette color. */
  background?: string;
  /** Dot fill color. Supports `'inherit'`. Defaults to `'rgba(255,255,255,0.42)'`. */
  color?: string;
  size?: number;
  padding?: number;
  stagger?: boolean;
  opacity?: number;
}

export interface LinesPatternDef {
  id: string;
  type: 'lines';
  background?: string;
  color?: string;
  /** Line angle in degrees (`0` = horizontal, `90` = vertical, `-45` = diagonal default). */
  rotation?: number;
  lineWidth?: number;
  spacing?: number;
  opacity?: number;
}

export interface SquaresPatternDef {
  id: string;
  type: 'squares';
  background?: string;
  color?: string;
  size?: number;
  padding?: number;
  stagger?: boolean;
  opacity?: number;
}

export interface CrosshatchPatternDef {
  id: string;
  type: 'crosshatch';
  background?: string;
  color?: string;
  rotation?: number;
  lineWidth?: number;
  spacing?: number;
  opacity?: number;
}

export interface LinearGradientDef {
  id: string;
  type: 'linearGradient';
  /** Plain color strings (`['#6366f1', '#06b6d4']`) or explicit stop objects (`{ offset, color, opacity }`). Supports `'inherit'`. */
  colors?: Array<string | GradientStop>;
  /** Angle in degrees (`0` = top-to-bottom, `90` = left-to-right, `45` = diagonal). */
  angle?: number;
  x1?: number | string;
  y1?: number | string;
  x2?: number | string;
  y2?: number | string;
  gradientUnits?: 'objectBoundingBox' | 'userSpaceOnUse';
}

export interface RadialGradientDef {
  id: string;
  type: 'radialGradient';
  colors?: Array<string | GradientStop>;
  cx?: number | string;
  cy?: number | string;
  r?: number | string;
  fx?: number | string;
  fy?: number | string;
  gradientUnits?: 'objectBoundingBox' | 'userSpaceOnUse';
}

export interface CustomPatternDef {
  id: string;
  type: 'custom';
  width?: number;
  height?: number;
  patternUnits?: 'userSpaceOnUse' | 'objectBoundingBox';
  patternTransform?: string;
  /** Raw inner SVG markup (wrapped in `<pattern>`) or a full `<pattern>`/`<linearGradient>`/`<radialGradient>` string. */
  svg?: string;
  /** Programmatic SVG element builder receiving the chart-scoped unique `id` and item `baseColor`. */
  render?: (scopedId: string, baseColor: string) => SVGElement;
}

export type SvgFillDef =
  | DotsPatternDef
  | LinesPatternDef
  | SquaresPatternDef
  | CrosshatchPatternDef
  | LinearGradientDef
  | RadialGradientDef
  | CustomPatternDef;

export type FillTargetKind =
  | 'item'
  | 'area'
  | 'node'
  | 'link'
  | 'arc'
  | 'tile'
  | 'cell'
  | 'polygon'
  | 'legend';

export interface FillMatchContext {
  id: string;
  seriesId?: string;
  key?: string;
  category?: string;
  index: number;
  value?: number;
  color: string;
  chartType: string;
  target?: FillTargetKind;
  datum?: any;
}

export type FillMatcher =
  | '*'
  | string
  | {
      id?: string;
      seriesId?: string;
      key?: string;
      category?: string;
      target?: FillTargetKind;
    }
  | ((datum: any, ctx: FillMatchContext) => boolean);

export interface FillRule {
  match: FillMatcher;
  id: string;
}
