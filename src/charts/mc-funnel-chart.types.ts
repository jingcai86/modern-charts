import type { ChartConfig } from '../core/base-chart.types';
import type { LegendItem } from '../core/legend-engine.types';
import type { ComputedFunnelStageModel } from '../models/funnel.model';

export interface FunnelDatum {
  id: string;
  label?: string;
  value: number;
  color?: string;
}

export type FunnelValueFormatter = (
  value: number,
  stage: ComputedFunnelStageModel
) => string;

export type FunnelLabelFormatter = (stage: ComputedFunnelStageModel) => string;

export interface FunnelChartLayerItems {
  stages: ComputedFunnelStageModel;
  labels: ComputedFunnelStageModel;
  legends: LegendItem;
}

export type FunnelChartConfig = ChartConfig<FunnelDatum[], FunnelChartLayerItems>;
