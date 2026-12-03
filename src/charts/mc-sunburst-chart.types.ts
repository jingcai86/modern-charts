import type { ChartConfig } from '../core/base-chart.types';
import type { LegendItem } from '../core/legend-engine.types';
import type { ComputedSunburstArcModel } from '../models/sunburst.model';
import type { HierarchyNode } from './hierarchy.types';

export type SunburstSortOrder = 'desc' | 'asc' | 'none';

export type SunburstFocusMode = 'none' | 'ancestor' | 'descendant';

export type ArcLabelOrientation = 'horizontal' | 'radial' | 'tangential' | 'curved';

export type SunburstLabelOrientation = ArcLabelOrientation;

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
  legends: LegendItem;
}

export type SunburstChartConfig = ChartConfig<
  HierarchyNode,
  SunburstChartLayerItems
>;
