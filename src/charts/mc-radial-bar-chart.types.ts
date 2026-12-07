import type { ChartConfig } from '../core/base-chart.types';
import type { LegendItem } from '../core/legend-engine.types';
import type {
  ComputedRadialBarArcModel,
  ComputedRadialBarLabelModel,
  ComputedRadialBarTrackModel,
  RadialBarGridModel
} from '../models/radial-bar.model';

export type RadialBarGroupMode = 'stacked' | 'grouped';

export interface RadialBarDatum {
  /** Series / segment key (e.g. `'Vegetables'`, `'Fruits'`, `'Meat'`). */
  x: string;
  /** Non-negative numeric value. */
  y: number;
  /** Optional per-segment color override. */
  color?: string;
}

export interface RadialBarGroup {
  /** Category / ring identifier (e.g. `'Supermarket'`, `'Combini'`, `'Online'`). */
  id: string;
  /** Series values rendered inside this category's ring. */
  data: RadialBarDatum[];
  /** Optional fallback color for arcs in this category ring. */
  color?: string;
}

export interface RadialBarChartLayerItems {
  grid: RadialBarGridModel;
  tracks: ComputedRadialBarTrackModel;
  bars: ComputedRadialBarArcModel;
  labels: ComputedRadialBarLabelModel;
  legends: LegendItem;
}

export type RadialBarChartConfig = ChartConfig<
  RadialBarGroup[],
  RadialBarChartLayerItems
>;
