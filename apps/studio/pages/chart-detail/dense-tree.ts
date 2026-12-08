import type { ChartConfig, HierarchyNode } from '../../../../src/index';
import { generateTreeDataset } from '../../tree-dataset';
import generatorSource from '../../tree-dataset.ts?raw';

const parameters = new WeakMap<object, { count: number; phase: number }>();
const DEFAULT_NODE_COUNT = 10000;

export function createLargeTreeData(phase = 0, count = DEFAULT_NODE_COUNT): HierarchyNode {
  const data = generateTreeDataset(count, phase);
  parameters.set(data, { count, phase });
  return data;
}

export function createLargeTreeConfig(defaults: ChartConfig<any>): ChartConfig<HierarchyNode> {
  return {
    ...defaults,
    title: 'Large Organization Tree',
    renderer: 'webgl',
    layout: 'radial',
    initialTreeDepth: -1,
    nodeSize: 4,
    linkWidth: 0.6,
    enableLabels: false,
    animate: false,
    view: { zoomable: true, pannable: true, showControls: true, maxZoom: 24 },
    data: createLargeTreeData()
  };
}

export function describeLargeTreeData(data: unknown) {
  if (!data || typeof data !== 'object') return undefined;
  const args = parameters.get(data);
  if (!args) return undefined;
  const callArgs = args.count === DEFAULT_NODE_COUNT && args.phase === 0
    ? '' : `${args.count}, ${args.phase}`;
  const source = generatorSource
    .slice(generatorSource.indexOf('export function '))
    .replace('export function ', 'function ')
    .replace(' as HierarchyNode[]', '')
    .trim();
  return {
    beforeConfig: "chart.style.height = '430px';",
    afterConfig: `chart.data = generateTreeDataset(${callArgs});\n\n${source}`
  };
}

/** Read only the numeric arguments to the known generator from the markup editor. */
export function readLargeTreeData(source: string, currentData: unknown): HierarchyNode | undefined {
  const assignment = /^\s*;?\s*chart\.data\s*=\s*generateTreeDataset\s*\(/.exec(source);
  if (!assignment) return undefined;
  const argsEnd = source.indexOf(')', assignment[0].length);
  if (argsEnd < 0) return undefined;
  const args = source.slice(assignment[0].length, argsEnd).trim();
  const parts = args ? args.split(',').map(part => part.trim()) : [];
  const [countText = String(DEFAULT_NODE_COUNT), phaseText = '0'] = parts;
  const count = Number(countText);
  const phase = Number(phaseText);
  if (!/^\d+$/.test(countText) || count < 1 || count > 25000 || !phaseText || !Number.isFinite(phase) || parts.length > 2) {
    throw new SyntaxError('Use generateTreeDataset() or pass a node count from 1 to 25,000 and an optional numeric phase.');
  }
  if (currentData && typeof currentData === 'object') {
    const current = parameters.get(currentData);
    if (current?.count === count && current.phase === phase) return currentData as HierarchyNode;
  }
  return createLargeTreeData(phase, count);
}
