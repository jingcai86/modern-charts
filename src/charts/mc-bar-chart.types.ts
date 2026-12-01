import type { ChartConfig } from '../core/base-chart.types';
import type {
  CartesianAxisTickItem,
  CartesianGridLineItem
} from '../core/chart-layers.types';
import type { LegendItem } from '../core/legend-engine.types';
import type { ResolvedMarker } from '../core/marker-engine.types';
import type {
  ComputedBarItemModel,
  ComputedBarOuterLabelModel
} from '../models/bar.model';

export interface BarDatum {
  [key: string]: string | number;
}

export type BarLabelLayerItem =
  | ({ kind: 'bar' } & ComputedBarItemModel)
  | ({ kind: 'outer' } & ComputedBarOuterLabelModel);

export interface BarChartLayerItems {
  grid: CartesianGridLineItem;
  axes: CartesianAxisTickItem;
  bars: ComputedBarItemModel;
  markers: ResolvedMarker;
  labels: BarLabelLayerItem;
  outerLabels: ComputedBarOuterLabelModel;
  legends: LegendItem;
}

export type BarChartConfig = ChartConfig<BarDatum[], BarChartLayerItems>;
