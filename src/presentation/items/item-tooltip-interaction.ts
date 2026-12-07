import {
  registerItemTooltipContent,
  type ItemTooltipContent
} from '../../core/item-tooltip-content';
import type { ChartRenderContext } from '../../core/chart-layers.types';

export function bindItemTooltip(
  element: SVGElement,
  getContent: () => ItemTooltipContent,
  setHovered: (hovered: boolean) => void,
  { showTooltip, hideTooltip }: Pick<ChartRenderContext, 'showTooltip' | 'hideTooltip'>
): void {
  registerItemTooltipContent(element, getContent);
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
