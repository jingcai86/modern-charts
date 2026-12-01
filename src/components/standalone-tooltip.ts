import type { MCTooltipElement } from './mc-tooltip';

export function getStandaloneTooltipViewport(): DOMRect {
  const width = typeof window !== 'undefined' && window.innerWidth > 0 ? window.innerWidth : 800;
  const height = typeof window !== 'undefined' && window.innerHeight > 0 ? window.innerHeight : 600;
  return {
    left: 0,
    top: 0,
    right: width,
    bottom: height,
    width,
    height,
    x: 0,
    y: 0,
    toJSON: () => ({})
  };
}

export function hideStandaloneTooltip(tooltip: MCTooltipElement | null): void {
  if (!tooltip) return;
  if (typeof tooltip.hide === 'function') tooltip.hide();
  else tooltip.hidden = true;
}
