import type { ChartConfig } from '../core/base-chart.types';
import type {
  CartesianAxisTickItem,
  CartesianGridLineItem
} from '../core/chart-layers.types';
import type { LegendItem } from '../core/legend-engine.types';
import type { ResolvedMarker } from '../core/marker-engine.types';
import type { ComputedCandlestickItemModel } from '../models/candlestick.model';

export interface CandlestickDatum {
  /** Time period label or timestamp (e.g. `'2026-01-05'`, `'Jan 5'`, or `Date`). */
  date: string | number | Date;
  /** Opening price for the period. */
  open: number;
  /** Highest price reached during the period. */
  high: number;
  /** Lowest price reached during the period. */
  low: number;
  /** Closing price for the period. */
  close: number;
  /** Optional trading volume or additional metadata. */
  volume?: number;
  [key: string]: unknown;
}

export type CandlestickDirection = 'up' | 'down' | 'neutral';

export interface CandlestickChartLayerItems {
  grid: CartesianGridLineItem;
  axes: CartesianAxisTickItem;
  candles: ComputedCandlestickItemModel;
  markers: ResolvedMarker;
  legends: LegendItem;
}

export type CandlestickChartConfig = ChartConfig<
  CandlestickDatum[],
  CandlestickChartLayerItems
>;
