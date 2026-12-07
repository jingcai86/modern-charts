import type { BumpSeries, ChartRenderContext } from '../../core/types';
import {
  buildBumpWebGLGeometry,
  type BumpWebGLGeometry,
  type WebGLBumpRenderOptions
} from '../../core/webgl-bump-geometry';
import { mountBumpWebGLInteraction } from '../../core/webgl-bump-interaction';
import type { BumpChartModel } from '../../models/bump.model';

export function renderBumpWebGL(
  model: BumpChartModel,
  ctx: ChartRenderContext<BumpSeries[]>,
  options: WebGLBumpRenderOptions
): boolean {
  const surface = ctx.webgl;
  let geometry: BumpWebGLGeometry | undefined;
  const rendered = surface?.renderGroupedLineBuffers?.((resolveColor) => {
    geometry = buildBumpWebGLGeometry(model, options, ctx.theme.background, resolveColor);
    return geometry.buffers;
  });
  if (!rendered || !geometry) return false;

  ctx.layerGroup.replaceChildren();
  const activeGeometry = geometry;
  let focusedId: string | undefined;
  ctx.state.bumpWebGLFocus = (seriesId?: string) => {
    if (seriesId === focusedId) return;
    focusedId = seriesId;
    activeGeometry.focus(seriesId);
    surface?.renderGroupedLineBuffers?.(() => activeGeometry.buffers);
  };
  mountBumpWebGLInteraction(activeGeometry, model, ctx);
  return true;
}
