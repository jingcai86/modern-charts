import type { TooltipConfig } from '../components/mc-tooltip.types';

export type LegendPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'right-top'
  | 'right-center'
  | 'right-bottom'
  | 'bottom-right'
  | 'bottom-center'
  | 'bottom-left'
  | 'left-bottom'
  | 'left-center'
  | 'left-top'
  | 'top'
  | 'bottom'
  | 'left'
  | 'right';

export type LegendAlignment = 'start' | 'middle' | 'end';

export type LegendType = 'categorical' | 'continuous' | 'piecewise' | 'discrete';

export type LegendLabelPlacement = 'ends' | 'ticks' | 'none';

export interface LegendPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface LegendItem {
  id: string;
  label: string;
  color: string;
  value?: number | string;
  index?: number;
  total?: number;
  /** Swatch shape (`'square'` default, `'line'` for line markers, `'area'` for area markers). */
  swatch?: 'square' | 'line' | 'area';
  strokeDasharray?: string;
  fillOpacity?: number;
  kind?: 'series' | 'marker';
  tooltipText?: string;
  meta?: Record<string, any>;
}

/**
 * Configuration for the unified SVG `<mc-legend>` component shared across charts.
 */
export interface LegendConfig {
  /** Enable or disable the legend layer. Default `true`. */
  enabled?: boolean;
  /** Legend mode (`'categorical'` default, `'continuous'` gradient bar, `'piecewise'` range items, or `'discrete'` heatmap blocks). */
  type?: LegendType;
  /** Legend placement in one of twelve positions around the plot area. The four side names remain supported. Defaults to `'bottom'`. */
  position?: LegendPosition;
  /** Heatmap color legend alignment when position is a bare side. Start is left or top. Defaults to `'middle'`. */
  align?: LegendAlignment;
  /** Minimum domain value for a color legend. */
  min?: number;
  /** Maximum domain value for a color legend. */
  max?: number;
  /** Sequential color legend override. `'theme'` and legacy scheme names use the active theme. */
  colorScheme?: string;
  /** Number of equal-width bins. Defaults to `5` for piecewise and `10` for discrete. */
  steps?: number;
  /** Heatmap color bar width in pixels. */
  width?: number;
  /** Heatmap color bar height in pixels. */
  height?: number;
  /** Heatmap color bar or block corner radius in pixels. */
  borderRadius?: number;
  /** Separation between discrete heatmap blocks in pixels. */
  blockGap?: number;
  /** Heatmap color legend labels. Defaults to `'ends'`. Discrete legends also support `'ticks'`. */
  labelPlacement?: LegendLabelPlacement;
  /** Custom lower endpoint label for a heatmap color legend. */
  minLabel?: string;
  /** Custom upper endpoint label for a heatmap color legend. */
  maxLabel?: string;
  /** Locale-aware number formatting options or a callback for heatmap legend values. */
  tickFormat?: Intl.NumberFormatOptions | ((value: number) => string);
  /** Show interactive min/max range handles on `'continuous'` visualMap legends (ECharts `visualMap.calculable`). */
  calculable?: boolean;
  /** Padding around the legend box (number for uniform padding or per-side object). */
  padding?: number | Partial<LegendPadding>;
  /** Wrap items onto additional rows (top/bottom) or columns (left/right) when exceeding available space. Default `true`. */
  wrap?: boolean;
  /** Show a dedicated legend tooltip on hover and keyboard Tab focus. Default `true`. */
  enableTooltip?: boolean;
  /**
   * Dedicated legend tooltip configuration (separate from chart item `config.tooltip`),
   * following the exact same `TooltipConfig` API (`enabled`, `formatter`, `renderer`, `offsetX`, `offsetY`, `className`).
   */
  tooltip?: boolean | TooltipConfig<LegendItem>;
  /** Horizontal gap between adjacent items in px. Default `14`. */
  itemGap?: number;
  /** Vertical gap between wrapped rows (or vertical items) in px. Default `8`. */
  rowGap?: number;
  /** Swatch rectangle size in px. Default `10`. */
  swatchSize?: number;
  /** Gap between a legend swatch and its label in px. Default `5`. */
  swatchGap?: number;
  /** Minimum width of line-style legend swatches in px. Default `16`. */
  lineSwatchWidth?: number;
  /** Optional max width per legend label before Pretext wraps/truncates it. */
  maxItemWidth?: number;
  /** Font size override for legend item labels. */
  fontSize?: number;
}

export interface ResolvedLegendConfig {
  enabled: boolean;
  type?: LegendType;
  position: LegendPosition;
  align?: LegendAlignment;
  min?: number;
  max?: number;
  colorScheme?: string;
  steps?: number;
  width?: number;
  height?: number;
  borderRadius?: number;
  blockGap?: number;
  labelPlacement?: LegendLabelPlacement;
  minLabel?: string;
  maxLabel?: string;
  tickFormat?: LegendConfig['tickFormat'];
  calculable?: boolean;
  padding: LegendPadding;
  wrap: boolean;
  enableTooltip: boolean;
  tooltip: TooltipConfig<LegendItem>;
  itemGap: number;
  rowGap: number;
  swatchSize: number;
  swatchGap: number;
  lineSwatchWidth: number;
  maxItemWidth?: number;
  fontSize?: number;
}
