import type { ChartRenderContext } from './chart-layers.types';

export function resolvePlotCoords(
  e: MouseEvent,
  ctx: ChartRenderContext<any>
): { x: number; y: number } {
  const svgRect = ctx.svg.getBoundingClientRect?.();
  let svgX = e.clientX;
  let svgY = e.clientY;
  if (svgRect && svgRect.width > 0 && svgRect.height > 0 && ctx.width > 0 && ctx.height > 0) {
    const scale = Math.min(svgRect.width / ctx.width, svgRect.height / ctx.height);
    const ox = svgRect.left + (svgRect.width - ctx.width * scale) / 2;
    const oy = svgRect.top + (svgRect.height - ctx.height * scale) / 2;
    svgX = (e.clientX - ox) / scale;
    svgY = (e.clientY - oy) / scale;
  }
  const t = ctx.getViewportTransform?.();
  const k = t && Number.isFinite(t.k) && t.k !== 0 ? t.k : 1;
  return {
    x: (svgX - (t?.x ?? 0)) / k - ctx.margin.left,
    y: (svgY - (t?.y ?? 0)) / k - ctx.margin.top
  };
}

/** Run enter and leave effects only when the picked mark changes. */
export function trackWebGLHover<T>(
  hitRect: SVGRectElement,
  pick: (event: MouseEvent) => T | null,
  hideTooltip: () => void,
  update: (mark: T | null, event: MouseEvent) => void,
  cursor?: (mark: T | null, event: MouseEvent) => string
): void {
  let hovered: T | null = null;
  hitRect.addEventListener('mousemove', event => {
    const mark = pick(event);
    if (cursor) hitRect.style.cursor = cursor(mark, event);
    if (mark === hovered) return;
    if (!cursor) hitRect.style.cursor = mark === null ? 'default' : 'pointer';
    if (hovered !== null) hideTooltip();
    hovered = mark;
    update(mark, event);
  });
  hitRect.addEventListener('mouseleave', event => {
    hitRect.style.cursor = '';
    if (hovered === null) return;
    hovered = null;
    hideTooltip();
    update(null, event);
  });
}
