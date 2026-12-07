import { createWebGLSurfaceFactory, type WebGLSurfaceContext } from './webgl-surface';
import { buildLineWebGLGeometry, registerLineWebGLSelection, mountLineWebGLInteraction } from './webgl-line';
import type { ChartRenderContext, LineSeries } from './types';
import type { LineChartModel } from '../models/line.model';
import type { WebGLLineRenderOptions } from './webgl-renderer.types';
import { resolvePlotCoords } from './webgl-pointer';
import { installLinePrimitives, renderLineGeometry } from './webgl-surface-lines';
import { installPointRenderer, SCATTER_SYMBOL_CODES } from './webgl-surface-points';
import { resolveNormalizedRgba } from './webgl-surface-utils';

function renderLineLayer(
  this: WebGLSurfaceContext,
  model: LineChartModel,
  ctx: ChartRenderContext<LineSeries[]>,
  options: WebGLLineRenderOptions = {}
): boolean {
  if (!this.isAvailable) return false;
  const geom = buildLineWebGLGeometry(
    model,
    ctx,
    options,
    resolveNormalizedRgba,
    SCATTER_SYMBOL_CODES
  );
  if (!renderLineGeometry.call(this, geom)) return false;

  ctx.layerGroup.replaceChildren();
  if (this.lastCount > 0) registerLineWebGLSelection(model, ctx, options);
  mountLineWebGLInteraction(
    model,
    ctx,
    options,
    resolvePlotCoords,
    (index) => this.setMarkHover(index, -1)
  );
  return true;
}

export function installLineRenderer(surface: WebGLSurfaceContext): void {
  surface.renderLineLayer = renderLineLayer;
}

export const createWebGL2ChartSurface = createWebGLSurfaceFactory(
  installPointRenderer,
  installLinePrimitives,
  installLineRenderer
);
