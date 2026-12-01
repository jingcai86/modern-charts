import type { LineStrokeStyle } from '../charts/mc-line-chart.types';
import type { ScatterSymbolType } from '../charts/mc-scatter-chart.types';
import type { LabelStyleOverride } from './label-engine.types';
import type { MarkerAnnotationConfig } from './marker-annotation.types';

// Marker & Threshold System (Nivo markers + ECharts markLine / markArea + visualMap thresholds)

export type MarkerType = 'line' | 'area' | 'point';

export type MarkerStatPreset = 'min' | 'max' | 'average' | 'mean' | 'median';

export type MarkerCondition =
  | 'below'
  | 'under'
  | 'lte'
  | 'above'
  | 'over'
  | 'gte'
  | 'between'
  | 'outside'
  | ((value: number, datum?: any) => boolean);

export type MarkerMatchScope = 'partial' | 'item';

export interface MarkerMatchStyle {
  color?: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  strokeDasharray?: string;
  opacity?: number;
  radius?: number;
  className?: string;
  icon?: string;
  labelColor?: string;
}

export type MarkerLabelPosition =
  | 'start'
  | 'middle'
  | 'end'
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export type MarkerLegendSwatch = 'auto' | 'line' | 'area' | 'square';

export interface MarkerLegendConfig {
  /** Include this marker in the chart's unified legend. Default `true` when object is provided. */
  enabled?: boolean;
  /** Legend item text (defaults to `marker.label`, `annotation.text`, or `marker.id`). */
  label?: string;
  /** Swatch color override (defaults to `marker.stroke || marker.fill`). */
  color?: string;
  /** Visual swatch style (`'auto'` uses `'line'` for line markers and `'area'` for area markers). */
  swatch?: MarkerLegendSwatch;
  /** Optional custom tooltip text displayed when hovering or focusing this marker's legend item. */
  tooltip?: string;
}

export interface MarkerConfig {
  id?: string;
  type?: MarkerType;
  axis?: 'x' | 'y';
  /** Target value for a marker line (`type: 'line'`), statistical preset (`'min' | 'max' | 'average' | 'median'`), or threshold value */
  value?: number | string | MarkerStatPreset;
  /** Lower bound for a marker area (`type: 'area'`) or range threshold */
  from?: number | string | MarkerStatPreset;
  /** Upper bound for a marker area (`type: 'area'`) or range threshold */
  to?: number | string | MarkerStatPreset;
  /** X coordinate or statistical preset for a point marker (`type: 'point'`, ECharts `markPoint`) */
  x?: number | string | MarkerStatPreset;
  /** Y coordinate or statistical preset for a point marker (`type: 'point'`, ECharts `markPoint`) */
  y?: number | string | MarkerStatPreset;
  /** Point marker symbol shape (`type: 'point'`, default `'pin'`) */
  symbol?: ScatterSymbolType;
  /** Point marker diameter in px (`type: 'point'`, default `14`) */
  size?: number;
  /** Stroke line pattern shorthand (`'solid' | 'dashed' | 'dotted'`) */
  lineStyle?: LineStrokeStyle;
  label?: string;
  /**
   * Inside marker label placement relative to the marker line/area:
   * `'top-left'`, `'top-center'`, `'top-right'`,
   * `'bottom-left'`, `'bottom-center'`, `'bottom-right'`
   * (plus shorthands `'start'`, `'middle'`, `'end'`).
   * For outside callout icons/text, use `annotation`.
   */
  labelPosition?: MarkerLabelPosition;
  /** Padding (in px) away from the marker line/edge for inside label placement. */
  labelPadding?: number;
  /**
   * Inset padding (in px) away from the left/right or top/bottom plot boundary
   * for inside placements (`'top-left'`, `'bottom-right'`, etc.).
   */
  labelEdgePadding?: number;
  labelOffsetX?: number;
  labelOffsetY?: number;
  /**
   * Optional per-marker styling & formatting overrides for the inside `label`
   * (e.g. `color`, `background`, `borderColor`, `borderRadius`, `fontSize`, `fontWeight`, `formatter`, `renderer`).
   * By default, marker text renders without a background box.
   */
  labelStyle?: Partial<Omit<LabelStyleOverride, 'target'>>;
  icon?: string;
  /**
   * Optional outside annotation (icon and/or text) placed outside the plot edge
   * where the mark line/area reaches (`left`, `right`, `top`, or `bottom`),
   * with customizable `padding` and hover/focus tooltip (enabled by default).
   */
  annotation?: string | MarkerAnnotationConfig;
  /**
   * Optional legend entry for this line or area marker inside the chart's
   * unified `<mc-legend>` (with marker-styled swatch and hover/focus legend tooltip).
   */
  legend?: boolean | MarkerLegendConfig;
  stroke?: string;
  strokeWidth?: number;
  strokeDasharray?: string;
  fill?: string;
  fillOpacity?: number;
  /**
   * Threshold condition: if a bar or line item satisfies this condition
   * (e.g., `'below'` / `'under'` when value < marker.value), `matchStyle`
   * is applied to change its color/styles and recorded in `ctx.thresholds`.
   */
  condition?: MarkerCondition;
  /**
   * Controls whether threshold styling applies only to the portion of a bar,
   * line, or area that crosses the marker boundary (`'partial'`, default) or
   * restyles the entire item (`'item'`).
   */
  matchScope?: MarkerMatchScope;
  matchStyle?: MarkerMatchStyle;
}

export interface ThresholdMatchedItem {
  id: string;
  seriesId?: string;
  category?: string;
  value: number;
  px?: number;
  py?: number;
  width?: number;
  height?: number;
  originalColor: string;
  effectiveColor: string;
  isUnderThreshold: boolean;
  isAboveThreshold: boolean;
  matchedMarkerIds: string[];
  style: MarkerMatchStyle;
  datum: any;
}

export interface ThresholdEvaluationResult {
  matched: boolean;
  isUnderThreshold: boolean;
  isAboveThreshold: boolean;
  matchedMarkerIds: string[];
  matchedMarkers: MarkerConfig[];
  style: MarkerMatchStyle;
  effectiveColor?: string;
}

export interface ResolvedMarker extends MarkerConfig {
  id: string;
  type: MarkerType;
  axis: 'x' | 'y';
  /** Pixel position for line markers */
  pixelPos?: number;
  /** Start pixel position for area markers */
  pixelFrom?: number;
  /** End pixel position for area markers */
  pixelTo?: number;
  /** X pixel coordinate for point markers (`type: 'point'`) */
  pixelX?: number;
  /** Y pixel coordinate for point markers (`type: 'point'`) */
  pixelY?: number;
  /** All chart items that matched this marker's threshold condition */
  matchedItems: ThresholdMatchedItem[];
}

export interface ThresholdContextInfo {
  markers: ResolvedMarker[];
  matchedItems: ThresholdMatchedItem[];
  underThresholdItems: ThresholdMatchedItem[];
  aboveThresholdItems: ThresholdMatchedItem[];
  evaluate: (
    value: number,
    datum?: any,
    axis?: 'x' | 'y',
    defaultColor?: string
  ) => ThresholdEvaluationResult;
}
