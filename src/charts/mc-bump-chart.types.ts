import type { ChartConfig } from '../core/base-chart.types';
import type {
  CartesianAxisTickItem,
  CartesianGridLineItem
} from '../core/chart-layers.types';
import type { LegendItem } from '../core/legend-engine.types';
import type {
  ComputedBumpPointModel,
  ComputedBumpSeriesModel
} from '../models/bump.model';

export type BumpInterpolation = 'smooth' | 'linear';

export interface BumpPoint {
  x: string | number;
  y?: number | null;
  label?: string;
  [key: string]: unknown;
}

export interface BumpSeries {
  id: string;
  color?: string;
  data: BumpPoint[];
}

export interface BumpLabelLayerItem {
  readonly id: string;
  readonly seriesId: string;
  readonly position: 'start' | 'end';
  readonly x: number;
  readonly y: number;
  readonly rank: number;
  readonly step: string | number;
  readonly color: string;
  readonly text: string;
}

export interface BumpChartLayerItems {
  grid: CartesianGridLineItem;
  axes: CartesianAxisTickItem;
  lines: ComputedBumpSeriesModel;
  points: ComputedBumpPointModel;
  labels: BumpLabelLayerItem;
  legends: LegendItem;
}

export type BumpChartConfig = ChartConfig<BumpSeries[], BumpChartLayerItems>;
