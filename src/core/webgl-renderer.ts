import { installBarRenderer } from './webgl-render-bar';
import { installHeatmapRenderer } from './webgl-render-heatmap';
import { installLineRenderer } from './webgl-render-line';
import { installSankeyRenderer } from './webgl-render-sankey';
import { installScatterRenderer } from './webgl-render-scatter';
import { installSunburstRenderer } from './webgl-render-sunburst';
import { installTreeRenderer } from './webgl-render-tree';
import { installTreemapRenderer } from './webgl-render-treemap';
import { createWebGLSurfaceFactory } from './webgl-surface';
import { installLinePrimitives } from './webgl-surface-lines';
import { installPointRenderer } from './webgl-surface-points';
import { installRectRenderer } from './webgl-surface-rects';

// The explicit modern-charts/webgl entry supports every WebGL chart and custom layer.

export const createWebGL2ChartSurface = createWebGLSurfaceFactory(
  installPointRenderer,
  installRectRenderer,
  installLinePrimitives,
  installBarRenderer,
  installHeatmapRenderer,
  installLineRenderer,
  installSankeyRenderer,
  installScatterRenderer,
  installSunburstRenderer,
  installTreeRenderer,
  installTreemapRenderer
);
