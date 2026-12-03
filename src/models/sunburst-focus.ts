import type { SunburstFocusMode } from '../core/types';
import type { SunburstChartModel } from './sunburst.model';

/**
 * Computes the set of active arc `pathKey`s when hovering or focusing an arc
 * under `'ancestor'` (hovered arc + all ancestor arcs up to root) or
 * `'descendant'` (hovered arc + all descendant subtree arcs) focusMode.
 */
export function computeSunburstFocusSet(
  model: SunburstChartModel,
  hoveredPathNames: string[],
  mode: SunburstFocusMode = model.focusMode
): Set<string> | null {
  if (!mode || mode === 'none' || hoveredPathNames.length === 0) return null;

  const activePathKeys = new Set<string>();
  if (mode === 'ancestor') {
    // Every prefix of hoveredPathNames is an ancestor
    for (let len = 1; len <= hoveredPathNames.length; len++) {
      activePathKeys.add(hoveredPathNames.slice(0, len).join('/'));
    }
    return activePathKeys;
  }

  // 'descendant': every arc whose pathNames starts with hoveredPathNames
  for (const arcItem of model.arcs) {
    if (arcItem.pathNames.length >= hoveredPathNames.length) {
      let isDescendant = true;
      for (let i = 0; i < hoveredPathNames.length; i++) {
        if (arcItem.pathNames[i] !== hoveredPathNames[i]) {
          isDescendant = false;
          break;
        }
      }
      if (isDescendant) {
        activePathKeys.add(arcItem.pathKey);
      }
    }
  }
  return activePathKeys;
}
