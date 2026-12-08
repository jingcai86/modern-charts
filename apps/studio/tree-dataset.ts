import type { HierarchyNode } from '../../src/index';

/** Create a balanced hierarchy with the requested number of nodes. */
export function generateTreeDataset(nodeCount = 10000, phase = 0) {
  const nodes = Array.from({ length: Math.max(1, Math.floor(nodeCount)) }, (_, index) => ({
    name: index === 0 ? 'Organization' : index <= 5 ? `Division ${index}` : `Node ${index}`,
    value: Math.round(50 + Math.sin(index + phase) * 40),
    children: [] as HierarchyNode[]
  }));
  for (let index = 1; index < nodes.length; index++) {
    const parent = Math.floor((index - 1) / 5);
    nodes[parent].children.push(nodes[index]);
  }
  return nodes[0];
}
