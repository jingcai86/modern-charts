import type { ChartConfig } from '../core/base-chart.types';
import type { LegendItem } from '../core/legend-engine.types';
import type { ResolvedMarker } from '../core/marker-engine.types';
import type {
  ComputedSankeyLinkModel,
  ComputedSankeyNodeModel
} from '../models/sankey.model';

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

export interface SankeyChartLayerItems {
  links: ComputedSankeyLinkModel;
  nodes: ComputedSankeyNodeModel;
  labels: ComputedSankeyNodeModel;
  markers: ResolvedMarker;
  legends: LegendItem;
}

export type SankeyChartConfig = ChartConfig<SankeyData, SankeyChartLayerItems>;
