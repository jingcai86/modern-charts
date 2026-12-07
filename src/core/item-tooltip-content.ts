import type { TooltipInput } from '../components/mc-tooltip.types';
import type { ChartRenderContext } from './chart-layers.types';

export type ItemTooltipContent = Exclude<TooltipInput, string>;

const tooltipContent = new WeakMap<SVGElement, () => ItemTooltipContent>();

export function bindItemTooltip(
  element: SVGElement,
  getContent: () => ItemTooltipContent,
  setHovered: (hovered: boolean) => void,
  { showTooltip, hideTooltip }: Pick<ChartRenderContext, 'showTooltip' | 'hideTooltip'>
): void {
  tooltipContent.set(element, getContent);
  element.addEventListener('mouseenter', (event) => {
    setHovered(true);
    showTooltip(getContent(), event.clientX, event.clientY);
  });
  element.addEventListener('mouseleave', () => {
    setHovered(false);
    hideTooltip();
  });
  element.addEventListener('focus', () => setHovered(true));
  element.addEventListener('blur', () => setHovered(false));
}

export function getItemTooltipContent(element: SVGElement): ItemTooltipContent | undefined {
  return tooltipContent.get(element)?.();
}
