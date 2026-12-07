import { createWebGLSurfaceFactory } from './webgl-surface';
import { installLinePrimitives } from './webgl-surface-lines';
import { installPointRenderer } from './webgl-surface-points';

export const createWebGL2ChartSurface = createWebGLSurfaceFactory(
  installPointRenderer,
  installLinePrimitives
);
