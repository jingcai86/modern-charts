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
