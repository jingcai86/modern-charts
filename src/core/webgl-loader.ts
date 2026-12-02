import {
  isWebGLSurfaceRegistered,
  registerWebGLSurfaceFactory
} from './webgl-registry';

let pendingLoad: Promise<void> | undefined;

/**
 * Lazily loads the WebGL2 renderer chunk on demand for charts that support WebGL.
 * Imported only by WebGL-capable charts (`scatter`, `heatmap`, `treemap`, `sunburst`) so other
 * standalone chart bundles never pull in WebGL code.
 */
export function loadWebGLRendererChunk(): Promise<void> | undefined {
  if (isWebGLSurfaceRegistered()) return undefined;
  pendingLoad ??= import('./webgl-renderer')
    .then(({ createWebGL2ChartSurface }) => {
      registerWebGLSurfaceFactory(createWebGL2ChartSurface);
    })
    .finally(() => {
      pendingLoad = undefined;
    });
  return pendingLoad;
}
