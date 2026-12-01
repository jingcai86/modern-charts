import type { ChartConfig } from '../core/base-chart.types';
import type { CartesianAxisTickItem } from '../core/chart-layers.types';
import type { LegendItem } from '../core/legend-engine.types';
import type { ResolvedMarker } from '../core/marker-engine.types';
import type {
  ComputedHeatmapCellModel,
  HeatmapColorBin
} from '../models/heatmap.model';

export interface HeatmapCell {
  x: string;
  y: number | null;
}

export interface HeatmapRow {
  id: string;
  data: HeatmapCell[];
}

/** Returns ordered colors for the requested number of bins or gradient stops. */
export type HeatmapColorRamp = (count: number) => readonly string[];

/** The ends to trim or extend when a callback returns a different color count. */
export type HeatmapColorRampAdjust = 'start' | 'end' | 'both';

export type HeatmapLegendLayerItem =
  | ({ kind: 'bin' } & HeatmapColorBin)
  | { readonly kind: 'continuous'; readonly min: number; readonly max: number; readonly color: string }
  | LegendItem;

export interface HeatmapChartLayerItems {
  axes: CartesianAxisTickItem;
  cells: ComputedHeatmapCellModel;
  labels: ComputedHeatmapCellModel;
  markers: ResolvedMarker;
  legends: HeatmapLegendLayerItem;
}

export type HeatmapChartConfig = ChartConfig<
  HeatmapRow[],
  HeatmapChartLayerItems
>;
