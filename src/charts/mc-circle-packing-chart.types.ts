import type { ChartConfig } from '../core/base-chart.types';
import type { LegendItem } from '../core/legend-engine.types';
import type { ComputedCirclePackingNodeModel } from '../models/circle-packing.model';
import type { HierarchyNode } from './hierarchy.types';

export type CirclePackingColorBy = 'branch' | 'depth' | 'node';

export interface CirclePackingChartLayerItems {
  circles: ComputedCirclePackingNodeModel;
  labels: ComputedCirclePackingNodeModel;
  legends: LegendItem;
}

export type CirclePackingChartConfig = ChartConfig<
  HierarchyNode,
  CirclePackingChartLayerItems
>;
