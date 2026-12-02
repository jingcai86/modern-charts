import { registerWebGLSurfaceFactory } from '../core/webgl-registry';
import { createWebGL2ChartSurface } from '../core/webgl-renderer';

export { createWebGL2ChartSurface } from '../core/webgl-renderer';
export {
  getWebGLContextPoolStats,
  type WebGLContextPoolStats
} from '../core/webgl-context-pool';
export type * from '../core/webgl-renderer.types';

/**
 * Registers the optional WebGL2 instanced renderer for high-density charts
 * that support the WebGL rendering backend. Idempotent.
 */
export function registerWebGLRenderer(): void {
  registerWebGLSurfaceFactory(createWebGL2ChartSurface);
}

registerWebGLRenderer();
