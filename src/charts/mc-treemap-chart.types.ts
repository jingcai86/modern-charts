import type { ChartConfig } from '../core/base-chart.types';
import type { LegendItem } from '../core/legend-engine.types';
import type { ResolvedMarker } from '../core/marker-engine.types';
import type {
  ComputedTreemapLeafModel,
  ComputedTreemapParentModel
} from '../models/treemap.model';
import type { HierarchyNode } from './hierarchy.types';

export type TreemapTileMethod =
  | 'squarify'
  | 'binary'
  | 'slice'
  | 'dice'
  | 'sliceDice'
  | 'resquarify';

export type TreemapColorBy = 'parent' | 'depth' | 'name';

export type TreemapTileLayerItem =
  | ({ kind: 'leaf' } & ComputedTreemapLeafModel)
  | ({ kind: 'parent' } & ComputedTreemapParentModel);

export interface TreemapChartLayerItems {
  tiles: TreemapTileLayerItem;
  labels: TreemapTileLayerItem;
  markers: ResolvedMarker;
  legends: LegendItem;
}

export type TreemapChartConfig = ChartConfig<
  HierarchyNode,
  TreemapChartLayerItems
>;
