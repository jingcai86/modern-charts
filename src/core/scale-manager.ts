import { renderUnifiedLegendLayer } from './legend-engine';
import type { ChartRenderContext, LegendItem, LegendPosition } from './types';

export { renderCartesianAxes, renderCartesianGrid } from './cartesian-axes';
export type { CartesianAxisOptions } from './cartesian-axes';
export { buildAxisScale, createDefaultScaleConfig, getScalePosition, getScaleTicks } from './scales/axis';
export type { LegendItem };

/**
 * Renders chart legends via the unified SVG `LegendEngine`, measuring every item
 * with `@chenglou/pretext` for exact centering & wrapping, supporting all 4
 * positions (`top`, `bottom`, `left`, `right`), 4-side padding, keyboard focus,
 * and dedicated customizable legend tooltips.
 */
export function renderLegendLayer(
  ctx: ChartRenderContext<any>,
  items: LegendItem[],
  position: LegendPosition | 'top-right' = 'bottom'
): void {
  const normalizedPos: LegendPosition =
    position === 'top-right' ? 'top' : position;
  renderUnifiedLegendLayer(ctx, items, normalizedPos);
}
