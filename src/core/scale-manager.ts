import { renderUnifiedLegendLayer } from './legend-engine';
import type { ChartRenderContext, LegendItem, LegendPosition } from './types';

export { renderCartesianAxes, renderCartesianGrid } from './cartesian-axes';
export type { CartesianAxisOptions } from './cartesian-axes';
export { buildAxisScale, createDefaultScaleConfig, getScalePosition, getScaleTicks } from './scales/axis';
export type { LegendItem };

/**
 * Renders chart legends via the unified SVG `LegendEngine`, measuring every item
 * with `@chenglou/pretext` for exact alignment & wrapping, supporting all 12
 * named perimeter positions, four side aliases, 4-side padding, keyboard focus,
 * and dedicated customizable legend tooltips.
 */
export function renderLegendLayer(
  ctx: ChartRenderContext<any>,
  items: LegendItem[],
  position: LegendPosition = 'bottom'
): void {
  renderUnifiedLegendLayer(ctx, items, position);
}
