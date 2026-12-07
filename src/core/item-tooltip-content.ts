import type { TooltipInput } from '../components/mc-tooltip.types';

export type ItemTooltipContent = Exclude<TooltipInput, string>;

const tooltipContent = new WeakMap<SVGElement, () => ItemTooltipContent>();

export function registerItemTooltipContent(
  element: SVGElement,
  getContent: () => ItemTooltipContent
): void {
  tooltipContent.set(element, getContent);
}

export function getItemTooltipContent(element: SVGElement): ItemTooltipContent | undefined {
  return tooltipContent.get(element)?.();
}
