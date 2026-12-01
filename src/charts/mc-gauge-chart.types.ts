import type { ChartConfig } from '../core/base-chart.types';
import type { LegendItem } from '../core/legend-engine.types';
import type { ResolvedMarker } from '../core/marker-engine.types';
import type {
  ComputedGaugeBandModel,
  ComputedGaugeSeriesModel,
  ComputedGaugeTickLineModel,
  ComputedGaugeTickModel
} from '../models/gauge.model';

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

export type GaugeTickLayerItem =
  | ({ kind: 'major'; readonly label: SVGGElement | null } & ComputedGaugeTickModel)
  | ({ kind: 'minor' } & ComputedGaugeTickLineModel);

export interface GaugeCenterLayerItem {
  readonly kind: 'value' | 'subtitle';
  readonly text: string;
  readonly value: number;
  readonly unit: string;
  readonly label?: string;
}

export interface GaugeChartLayerItems {
  track: ComputedGaugeSeriesModel;
  bands: ComputedGaugeBandModel;
  valueArc: ComputedGaugeSeriesModel;
  ticks: GaugeTickLayerItem;
  needle: ComputedGaugeSeriesModel;
  center: GaugeCenterLayerItem;
  markers: ResolvedMarker;
  legends: LegendItem;
}

export type GaugeChartConfig = ChartConfig<
  GaugeDataInput,
  GaugeChartLayerItems
>;
