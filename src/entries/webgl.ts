import { registerWebGLSurfaceFactory } from '../core/webgl-registry';
import { createWebGL2ChartSurface } from '../core/webgl-renderer';

export { createWebGL2ChartSurface } from '../core/webgl-renderer';
export type * from '../core/webgl-renderer.types';

/**
 * Registers the optional WebGL2 instanced renderer for high-density charts
 * (`<mc-scatter-chart>`, `<mc-heatmap-chart>`, `<mc-treemap-chart>`, and `<mc-sunburst-chart>`). Idempotent.
 */
export function registerWebGLRenderer(): void {
  registerWebGLSurfaceFactory(createWebGL2ChartSurface);
}

registerWebGLRenderer();
