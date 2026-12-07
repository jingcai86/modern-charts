import type { ChartConfig } from '../core/base-chart.types';
import type {
  CartesianAxisTickItem,
  CartesianGridLineItem
} from '../core/chart-layers.types';
import type { LegendItem } from '../core/legend-engine.types';
import type { ResolvedMarker } from '../core/marker-engine.types';
import type {
  ComputedBoxplotItemModel,
  ComputedBoxplotOutlierModel
} from '../models/boxplot.model';

export interface BoxplotDatum {
  /** Category label displayed on the categorical axis. */
  category: string;
  /** Lower whisker / minimum non-outlier value. */
  min: number;
  /** First quartile (25th percentile). */
  q1: number;
  /** Median (50th percentile). */
  median: number;
  /** Third quartile (75th percentile). */
  q3: number;
  /** Upper whisker / maximum non-outlier value. */
  max: number;
  /** Optional individual outlier values rendered as circle points. */
  outliers?: number[];
  /** Optional per-category color override. */
  color?: string;
  /** Optional display label override (defaults to `category`). */
  label?: string;
  [key: string]: unknown;
}

export type BoxplotLayout = 'vertical' | 'horizontal';

export interface BoxplotChartLayerItems {
  grid: CartesianGridLineItem;
  axes: CartesianAxisTickItem;
  boxes: ComputedBoxplotItemModel;
  outliers: ComputedBoxplotOutlierModel;
  markers: ResolvedMarker;
  labels: ComputedBoxplotItemModel;
  legends: LegendItem;
}

export type BoxplotChartConfig = ChartConfig<
  BoxplotDatum[],
  BoxplotChartLayerItems
>;
