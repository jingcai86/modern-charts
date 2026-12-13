import {
  getWebGLSurfaceFactory,
  registerWebGLSurfaceFactory
} from './webgl-registry';
import type { WebGLSurfaceFactory } from './webgl-renderer.types';

const pendingLoads = new Map<string | undefined, Promise<void>>();

/**
 * Loads the renderer for a built-in chart. Custom layers can request the
 * full surface to use drawing methods from other chart types.
 */
export function loadWebGLRendererChunk(
  chartType: string,
  importRenderer: () => Promise<{ createWebGL2ChartSurface: WebGLSurfaceFactory }>,
  full = false
): Promise<void> | undefined {
  const scope = full ? undefined : chartType;
  if (getWebGLSurfaceFactory(scope)) return undefined;
  const pending = pendingLoads.get(scope);
  if (pending) return pending;

  const load = (full ? import('./webgl-renderer') : importRenderer())
    .then(({ createWebGL2ChartSurface }) => {
      registerWebGLSurfaceFactory(createWebGL2ChartSurface, scope);
    })
    .finally(() => {
      pendingLoads.delete(scope);
    });
  pendingLoads.set(scope, load);
  return load;
}

/**
 * Clears in-flight WebGL chunk load promises (used by test teardown when Vitest
 * workers are shared with `isolate: false`).
 */
export function resetWebGLLoader(): void {
  pendingLoads.clear();
}
