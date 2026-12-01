// Chart Data Models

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

export interface BarDatum {
  [key: string]: string | number;
}

export interface PieDatum {
  id: string;
  label?: string;
  value: number;
  color?: string;
}

export interface HeatmapCell {
  x: string;
  y: number | null;
}

export interface HeatmapRow {
  id: string;
  data: HeatmapCell[];
}

export type RadarBlendMode =
  | 'normal'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'color-burn'
  | 'hard-light'
  | 'soft-light'
  | 'difference'
  | 'exclusion';

export interface RadarDatum {
  [key: string]: string | number;
}

export type PieRoseType = 'none' | 'radius' | 'area';

export type SunburstSortOrder = 'desc' | 'asc' | 'none';
export type SunburstFocusMode = 'none' | 'ancestor' | 'descendant';
export type SunburstLabelOrientation = 'horizontal' | 'radial' | 'tangential';

export type TreemapTileMethod =
  | 'squarify'
  | 'binary'
  | 'slice'
  | 'dice'
  | 'sliceDice'
  | 'resquarify';

export type TreemapColorBy = 'parent' | 'depth' | 'name';

export interface HierarchyNode {
  name: string;
  value?: number;
  color?: string;
  children?: HierarchyNode[];
}

export type SankeyAlign = 'justify' | 'center' | 'start' | 'end';

export type SankeyFocusMode = 'none' | 'adjacency' | 'trajectory';

export interface SankeyNode {
  id: string;
  name?: string;
  color?: string;
}

export interface SankeyLink {
  source: string;
  target: string;
  value: number;
  color?: string;
}

export interface SankeyData {
  nodes: SankeyNode[];
  links: SankeyLink[];
}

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

export type GaugePointerType = 'needle' | 'triangle' | 'pin' | 'none';

export interface GaugeBand {
  from: number;
  to: number;
  color: string;
  label?: string;
}

export interface GaugeDatum {
  value: number;
  min?: number;
  max?: number;
  label?: string;
  unit?: string;
  color?: string;
  target?: number;
  bands?: GaugeBand[];
}

export type GaugeDataInput = GaugeDatum | GaugeDatum[];
