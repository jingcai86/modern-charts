import type { ChartConfig } from '../core/base-chart.types';
import type { LegendItem } from '../core/legend-engine.types';
import type {
  ComputedTreeLinkModel,
  ComputedTreeNodeModel
} from '../models/tree.model';
import type { HierarchyNode } from './hierarchy.types';

export interface TreeNode extends HierarchyNode {
  children?: TreeNode[];
  /** Optional Apache ECharts-style per-node initial collapsed flag. */
  collapsed?: boolean;
}

export type TreeLayout = 'horizontal' | 'vertical' | 'radial';

export type TreeOrient = 'LR' | 'RL' | 'TB' | 'BT';

export type TreeEdgeShape = 'curve' | 'polyline';

export type TreeFocusMode = 'none' | 'ancestor' | 'descendant';

export interface TreeToggleDetail {
  readonly id: string;
  readonly name: string;
  readonly breadcrumb: string;
  readonly pathNames: string[];
  readonly depth: number;
  readonly collapsed: boolean;
  readonly childCount: number;
  readonly descendantCount: number;
}

export interface TreeChartLayerItems {
  links: ComputedTreeLinkModel;
  nodes: ComputedTreeNodeModel;
  labels: ComputedTreeNodeModel;
  legends: LegendItem;
}

export type TreeChartConfig = ChartConfig<TreeNode, TreeChartLayerItems>;
