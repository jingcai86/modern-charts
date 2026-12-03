import type { AriaItemDescriptor } from './aria-engine.types';
import type { ChartRenderContext } from './chart-layers.types';
import type { ChartEventTargetRegistration } from './event-engine.types';
import type { WebGLSelectionSource } from './webgl-selection.types';

const SVG_NS = 'http://www.w3.org/2000/svg';

// Keep a model-backed record for each selectable mark. Selection materializes an
// outline only for selected items so WebGL does not need a DOM node per item.
export function registerWebGLSelectionItems<T>(
  ctx: ChartRenderContext<any>,
  items: readonly T[],
  getId: (item: T) => string,
  buildEventRegistration: (item: T) => ChartEventTargetRegistration,
  createOutline: (item: T) => SVGElement,
  describe: (item: T) => Partial<AriaItemDescriptor>
): void {
  const register = ctx.registerWebGLSelectionItem;
  if (!register) return;
  const source: WebGLSelectionSource = {
    rootGroup: ctx.rootGroup,
    buildEventRegistration: (index) => buildEventRegistration(items[index]),
    createOutline: (index) => createOutline(items[index]),
    describe: (index) => describe(items[index])
  };
  items.forEach((item, index) => register(getId(item), { source, index }));
}

export function buildWebGLSelectionOutline(
  tag: 'path' | 'rect' | 'circle',
  attributes: Record<string, string | number>
): SVGElement {
  const outline = document.createElementNS(SVG_NS, tag);
  for (const [attribute, value] of Object.entries(attributes)) {
    outline.setAttribute(attribute, String(value));
  }
  return outline;
}

export function buildWebGLRectOutline(
  x: number,
  y: number,
  width: number,
  height: number,
  rx: number
): SVGElement {
  return buildWebGLSelectionOutline('rect', { x, y, width, height, rx });
}
