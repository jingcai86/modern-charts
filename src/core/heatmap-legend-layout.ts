import { getLegendMarginSide } from './legend-layout';
import type { LegendPosition, ResolvedLegendConfig, ScaleConfig } from './types';

export const COLOR_LEGEND_LABEL_GAP = 6;
export const COLOR_LEGEND_TICK_LENGTH = 4;
export const COLOR_LEGEND_TICK_OFFSET = COLOR_LEGEND_TICK_LENGTH + 3;

export function isHeatmapColorLegend(legend: ResolvedLegendConfig): boolean {
  return legend.enabled && legend.type !== 'piecewise' && legend.type !== 'categorical';
}

export function getHeatmapLegendMetrics(legend: ResolvedLegendConfig) {
  const side = getLegendMarginSide(legend.position);
  const vertical = side === 'left' || side === 'right';
  const labelPlacement = legend.labelPlacement ?? 'ends';
  const fontSize = legend.fontSize ?? 10;
  const labelHeight = Math.ceil(fontSize * 1.3);
  const labelWidth = fontSize * 6;
  const thickness = (vertical ? legend.width : legend.height) ?? 10;
  const tickDepth = labelPlacement === 'ticks'
    ? COLOR_LEGEND_TICK_OFFSET + (vertical ? labelWidth : labelHeight)
    : 0;
  const endDepth = labelPlacement === 'ends' ? (vertical ? labelWidth : labelHeight) : 0;
  const depth = Math.max(thickness + tickDepth, endDepth);
  return { vertical, labelPlacement, fontSize, labelHeight, labelWidth, thickness, depth };
}

/** Room needed by the axis sharing a plot edge with the color legend. */
export function getHeatmapLegendAxisClearance(
  position: LegendPosition,
  scales: ScaleConfig,
  hasXTitle: boolean,
  hasYTitle: boolean
): number {
  const side = getLegendMarginSide(position);
  const xPosition = scales.x.position ?? 'bottom';
  const yPosition = scales.y.position ?? 'left';
  if (side === 'top' || side === 'bottom') {
    return xPosition === side || xPosition === 'both'
      ? (hasXTitle || scales.x.title ? 44 : 26)
      : 0;
  }
  return yPosition === side || yPosition === 'both'
    ? (hasYTitle || scales.y.title ? 68 : 52)
    : 0;
}
