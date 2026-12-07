import { getLegendMarginSide, isLegendPosition, LEGEND_POSITIONS } from '../../../src/core/legend-layout';
import type { LegendAlignment, LegendPosition } from '../../../src/index';

export const LEGEND_POSITION_OPTIONS = LEGEND_POSITIONS.map((value) => ({ label: value, value }));

/** Maps a persisted side and optional color-legend alignment to a Studio slot. */
export function getLegendPositionOption(
  position: LegendPosition | undefined,
  align?: LegendAlignment
): (typeof LEGEND_POSITIONS)[number] {
  const slot = LEGEND_POSITIONS.find((value) => value === position);
  if (slot) return slot;

  const side = getLegendMarginSide(isLegendPosition(position) ? position : 'bottom');
  if (side === 'left' || side === 'right') {
    if (align === 'start') return `${side}-top`;
    if (align === 'end') return `${side}-bottom`;
  } else {
    if (align === 'start') return `${side}-left`;
    if (align === 'end') return `${side}-right`;
  }
  return `${side}-center`;
}
