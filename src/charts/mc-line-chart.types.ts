import type { ChartConfig } from '../core/base-chart.types';
import type {
  CartesianAxisTickItem,
  CartesianGridLineItem
} from '../core/chart-layers.types';
import type { LegendItem } from '../core/legend-engine.types';
import type { ResolvedMarker } from '../core/marker-engine.types';
import type {
  ComputedLinePointModel,
  ComputedLineSeriesModel
} from '../models/line.model';
import type { ScatterSymbolType } from './mc-scatter-chart.types';

export type LineStrokeStyle = 'solid' | 'dashed' | 'dotted';

export type LineCrosshairType = 'x' | 'y' | 'cross';

export interface LineDataPoint {
  x: string | number | Date;
  y: number | null;
  label?: string;
  [key: string]: unknown;
}

export interface LineSeries {
  id: string;
  color?: string;
  dashed?: boolean;
  lineStyle?: LineStrokeStyle;
  symbol?: ScatterSymbolType;
  data: LineDataPoint[];
}

export interface LineSliceLayerItem {
  readonly index: number;
  readonly xValue: string | number | Date;
  readonly px: number;
  readonly left: number;
  readonly width: number;
  readonly points: readonly ComputedLinePointModel[];
}

export interface LineChartLayerItems {
  grid: CartesianGridLineItem;
  markers: ResolvedMarker;
  axes: CartesianAxisTickItem;
  areas: ComputedLineSeriesModel;
  lines: ComputedLineSeriesModel;
  points: ComputedLinePointModel;
  pointLabels: ComputedLinePointModel;
  slices: LineSliceLayerItem;
  legends: LegendItem;
}

export type LineChartConfig = ChartConfig<LineSeries[], LineChartLayerItems>;
