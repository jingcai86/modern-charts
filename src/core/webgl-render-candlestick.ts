import { createWebGLSurfaceFactory } from './webgl-surface';
import { installRectRenderer } from './webgl-surface-rects';

export const createWebGL2ChartSurface = createWebGLSurfaceFactory(
  installRectRenderer
);
