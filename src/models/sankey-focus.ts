import type { SankeyFocusMode } from '../core/types';
import type { SankeyChartModel } from './sankey.model';

/**
 * Computes the set of active (non-dimmed) node IDs and link IDs when hovering or
 * focusing a Sankey node or link under `'adjacency'` (1-hop) or `'trajectory'`
 * (full upstream ancestor + downstream descendant chain) focus mode.
 */
export function computeSankeyFocusSet(
  model: SankeyChartModel,
  target: { kind: 'node' | 'link'; id: string },
  mode: SankeyFocusMode = model.focusMode
): { activeNodeIds: Set<string>; activeLinkIds: Set<string> } | null {
  if (mode === 'none') return null;

  const activeNodeIds = new Set<string>();
  const activeLinkIds = new Set<string>();

  if (mode === 'adjacency') {
    if (target.kind === 'node') {
      activeNodeIds.add(target.id);
      for (const l of model.links) {
        if (l.source.id === target.id || l.target.id === target.id) {
          activeLinkIds.add(l.id);
          activeNodeIds.add(l.source.id);
          activeNodeIds.add(l.target.id);
        }
      }
    } else {
      const link = model.links.find((l) => l.id === target.id);
      if (link) {
        activeLinkIds.add(link.id);
        activeNodeIds.add(link.source.id);
        activeNodeIds.add(link.target.id);
      }
    }
    return { activeNodeIds, activeLinkIds };
  }

  // 'trajectory' — full upstream + downstream DAG traversal
  const upQueue: string[] = [];
  const downQueue: string[] = [];
  const visitedUp = new Set<string>();
  const visitedDown = new Set<string>();

  if (target.kind === 'node') {
    activeNodeIds.add(target.id);
    upQueue.push(target.id);
    downQueue.push(target.id);
    visitedUp.add(target.id);
    visitedDown.add(target.id);
  } else {
    const link = model.links.find((l) => l.id === target.id);
    if (link) {
      activeLinkIds.add(link.id);
      activeNodeIds.add(link.source.id);
      activeNodeIds.add(link.target.id);
      upQueue.push(link.source.id);
      downQueue.push(link.target.id);
      visitedUp.add(link.source.id);
      visitedDown.add(link.target.id);
    }
  }

  while (upQueue.length > 0) {
    const curr = upQueue.shift()!;
    for (const l of model.links) {
      if (l.target.id === curr) {
        activeLinkIds.add(l.id);
        activeNodeIds.add(l.source.id);
        if (!visitedUp.has(l.source.id)) {
          visitedUp.add(l.source.id);
          upQueue.push(l.source.id);
        }
      }
    }
  }

  while (downQueue.length > 0) {
    const curr = downQueue.shift()!;
    for (const l of model.links) {
      if (l.source.id === curr) {
        activeLinkIds.add(l.id);
        activeNodeIds.add(l.target.id);
        if (!visitedDown.has(l.target.id)) {
          visitedDown.add(l.target.id);
          downQueue.push(l.target.id);
        }
      }
    }
  }

  return { activeNodeIds, activeLinkIds };
}
