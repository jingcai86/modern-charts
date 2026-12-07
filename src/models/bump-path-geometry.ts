import type { BumpPathCoord } from './bump.model';

/** Adds flat shoulders beside neighboring steps without joining missing ranks. */
export function expandBumpPathCoords(
  points: readonly BumpPathCoord[],
  stepWidth: number,
  xPadding: number
): BumpPathCoord[] {
  const clampedPad = Math.max(0, Math.min(0.9, Number.isFinite(xPadding) ? xPadding : 0.6));
  const halfPlateau =
    stepWidth > 0 && clampedPad > 0 ? (stepWidth * clampedPad) / 2 : 0;

  const expanded: BumpPathCoord[] = [];
  for (let i = 0; i < points.length; i += 1) {
    const pt = points[i];
    if (!pt.defined) {
      expanded.push({ px: pt.px, py: pt.py, defined: false });
      continue;
    }

    const prevDefined = i > 0 && points[i - 1].defined;
    const nextDefined = i < points.length - 1 && points[i + 1].defined;

    if (!prevDefined && !nextDefined) {
      expanded.push(pt);
      continue;
    }

    if (halfPlateau > 0) {
      if (prevDefined) {
        const prev = points[i - 1];
        const maxLeft = Math.abs(pt.px - prev.px) * 0.45;
        const leftDx =
          Math.min(halfPlateau, maxLeft) * (pt.px >= prev.px ? 1 : -1);
        expanded.push({ px: pt.px - leftDx, py: pt.py, defined: true });
      }
      expanded.push({ px: pt.px, py: pt.py, defined: true });
      if (nextDefined) {
        const next = points[i + 1];
        const maxRight = Math.abs(next.px - pt.px) * 0.45;
        const rightDx =
          Math.min(halfPlateau, maxRight) * (next.px >= pt.px ? 1 : -1);
        expanded.push({ px: pt.px + rightDx, py: pt.py, defined: true });
      }
    } else {
      expanded.push(pt);
    }
  }

  return expanded;
}
