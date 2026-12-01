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
