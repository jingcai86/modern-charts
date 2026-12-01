import type { ChartConfig } from '../core/base-chart.types';
import type { LegendItem } from '../core/legend-engine.types';
import type { ResolvedMarker } from '../core/marker-engine.types';
import type {
  ComputedRadarPointModel,
  ComputedRadarSeriesModel
} from '../models/radar.model';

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

export interface RadarGridLayerItem {
  readonly kind: 'ring' | 'splitArea';
  readonly level: number;
  readonly radius: number;
}

export interface RadarAxisLayerItem {
  readonly axis: string;
  readonly index: number;
  readonly angle: number;
  readonly label: SVGGElement | null;
}

export interface RadarChartLayerItems {
  grid: RadarGridLayerItem;
  axes: RadarAxisLayerItem;
  layers: ComputedRadarSeriesModel;
  dots: ComputedRadarPointModel;
  labels: ComputedRadarPointModel;
  markers: ResolvedMarker;
  legends: LegendItem;
}

export type RadarChartConfig = ChartConfig<RadarDatum[], RadarChartLayerItems>;
