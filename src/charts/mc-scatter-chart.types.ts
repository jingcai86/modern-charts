import type { ChartConfig } from '../core/base-chart.types';
import type {
  CartesianAxisTickItem,
  CartesianGridLineItem
} from '../core/chart-layers.types';
import type { LegendItem } from '../core/legend-engine.types';
import type { ResolvedMarker } from '../core/marker-engine.types';
import type { ComputedScatterNodeModel } from '../models/scatter.model';

export type ScatterSymbolType =
  | 'circle'
  | 'rect'
  | 'roundRect'
  | 'triangle'
  | 'diamond'
  | 'pin'
  | 'arrow'
  | 'cross'
  | 'star';

export interface ScatterPoint {
  x: number;
  y: number;
  size?: number;
  label?: string;
  id?: string;
  symbol?: ScatterSymbolType;
  symbolRotate?: number;
  [key: string]: unknown;
}

export interface ScatterSeries {
  id: string;
  color?: string;
  symbol?: ScatterSymbolType;
  symbolRotate?: number;
  data: ScatterPoint[];
}

export interface ScatterTrendlineLayerItem {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

export interface ScatterChartLayerItems {
  grid: CartesianGridLineItem;
  markers: ResolvedMarker;
  axes: CartesianAxisTickItem;
  trendline: ScatterTrendlineLayerItem;
  nodes: ComputedScatterNodeModel;
  labels: ComputedScatterNodeModel;
  legends: LegendItem;
}

export type ScatterChartConfig = ChartConfig<
  ScatterSeries[],
  ScatterChartLayerItems
>;
