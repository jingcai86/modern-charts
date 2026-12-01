import type { ChartConfig } from '../core/base-chart.types';
import type { LegendItem } from '../core/legend-engine.types';
import type { ResolvedMarker } from '../core/marker-engine.types';
import type { ComputedSunburstArcModel } from '../models/sunburst.model';
import type { HierarchyNode } from './hierarchy.types';

export type SunburstSortOrder = 'desc' | 'asc' | 'none';

export type SunburstFocusMode = 'none' | 'ancestor' | 'descendant';

export type SunburstLabelOrientation = 'horizontal' | 'radial' | 'tangential';

export interface SunburstCenterLayerItem {
  readonly activeRootName: string;
  readonly total: number;
  readonly isDrilledDown: boolean;
  readonly innerHole: number;
  readonly label: SVGGElement | null;
}

export interface SunburstChartLayerItems {
  arcs: ComputedSunburstArcModel;
  labels: ComputedSunburstArcModel;
  center: SunburstCenterLayerItem;
  markers: ResolvedMarker;
  legends: LegendItem;
}

export type SunburstChartConfig = ChartConfig<
  HierarchyNode,
  SunburstChartLayerItems
>;
