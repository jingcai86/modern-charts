import type { ChartConfig, HeatmapRow, HierarchyNode } from '../../../../src/index';
import {
  createLargeHeatmapConfig,
  createLargeHeatmapData,
  describeLargeHeatmapData,
  readLargeHeatmapData
} from './dense-heatmap';
import {
  createLargeTreeConfig,
  createLargeTreeData,
  describeLargeTreeData,
  readLargeTreeData
} from './dense-tree';

interface DenseDataset {
  label: string;
  createConfig(defaults: ChartConfig<any>): ChartConfig<any>;
  createData(phase?: number): unknown;
  describeData(data: unknown): { beforeConfig: string; afterConfig: string } | undefined;
  readData(source: string, currentData: unknown): unknown;
  countMessage(data: unknown, numbers: Intl.NumberFormat): [string, string[]];
}

const DATASETS: Readonly<Record<string, DenseDataset | undefined>> = {
  heatmap: {
    label: 'Heatmap dataset',
    createConfig: createLargeHeatmapConfig,
    createData: createLargeHeatmapData,
    describeData: describeLargeHeatmapData,
    readData: readLargeHeatmapData,
    countMessage(data, numbers) {
      const rows = Array.isArray(data) ? data as HeatmapRow[] : [];
      const columns = rows[0]?.data?.length ?? 0;
      const cells = rows.reduce((total, row) => total + (row.data?.length ?? 0), 0);
      return ['{{0}} rows × {{1}} columns · {{2}} cells', [rows.length, columns, cells].map(n => numbers.format(n))];
    }
  },
  tree: {
    label: 'Tree dataset',
    createConfig: createLargeTreeConfig,
    createData: createLargeTreeData,
    describeData: describeLargeTreeData,
    readData: readLargeTreeData,
    countMessage(data, numbers) {
      let count = 0;
      const pending = data && typeof data === 'object' && !Array.isArray(data) ? [data as HierarchyNode] : [];
      while (pending.length) {
        const node = pending.pop();
        if (!node || typeof node !== 'object') continue;
        count++;
        if (Array.isArray(node.children)) {
          for (const child of node.children) pending.push(child);
        }
      }
      return ['{{0}} nodes', [numbers.format(count)]];
    }
  }
};

export function getDenseDataset(chartId: string): DenseDataset | undefined {
  return DATASETS[chartId];
}
