import { createWebGLSurfaceFactory, type WebGLSurfaceContext } from './webgl-surface';
import type { WebGLTreeBatch } from './webgl-renderer.types';
import type { TreeWebGLGeometry } from './webgl-tree-geometry';
import { drawLineActive, ensureLineSegProgram, installLinePrimitives } from './webgl-surface-lines';
import { ensureScatterProgram, installPointRenderer } from './webgl-surface-points';
import { resolveNormalizedRgba } from './webgl-surface-utils';

function renderTreeLayer(
  this: WebGLSurfaceContext,
  buildGeometry: (resolveRgba: typeof resolveNormalizedRgba) => TreeWebGLGeometry | null,
  linksOnTop: boolean,
  pointStrokeWidth: number
): WebGLTreeBatch | null {
  if (!this.isAvailable) return null;
  const gl = this.gl!;
  const geom = buildGeometry(resolveNormalizedRgba);
  if (!geom) {
    this.clear();
    return null;
  }

  const linkCount = geom.segGroup.length;
  const nodeCount = geom.pointSymbol.length;
  const segments = linkCount ? ensureLineSegProgram.call(this, gl) : null;
  const points = nodeCount ? ensureScatterProgram.call(this, gl) : null;
  if ((linkCount && !segments) || (nodeCount && !points)) {
    this.clear();
    return null;
  }

  this.lastMode = 'tree';
  this.lastCount = linkCount + nodeCount;
  this.lineAreaCount = 0;
  this.lineSegCount = linkCount;
  this.linePointCount = nodeCount;
  this.linePointStrokeWidth = pointStrokeWidth;
  this.treeLinksOnTop = linksOnTop;

  const upload = (buffer: WebGLBuffer, values: Float32Array) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, values, gl.DYNAMIC_DRAW);
  };
  if (segments) {
    upload(segments.pointsVbo, geom.segPoints);
    upload(segments.colorVbo, geom.segColor);
    upload(segments.styleVbo, geom.segStyle);
    upload(segments.groupVbo, geom.segGroup);
    upload(segments.clipBoundsVbo, geom.segClipBounds);
  }
  if (points) {
    upload(points.posRadRotVbo, geom.pointPosRadRot);
    upload(points.fillVbo, geom.pointFill);
    upload(points.strokeVbo, geom.pointStroke);
    upload(points.symbolVbo, geom.pointSymbol);
    upload(points.groupVbo, geom.pointGroup);
  }

  drawLineActive.call(this);
  const update: WebGLTreeBatch['update'] = (ranges) => {
    if (!this.isAvailable) return;
    const updateRows = (buffer: WebGLBuffer, values: Float32Array, start: number, end: number) => {
      if (start === end) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, start * 16, values, start * 4, (end - start) * 4);
    };
    if (segments) {
      for (const [start, end] of ranges.links) {
        updateRows(segments.colorVbo, geom.segColor, start, end);
        updateRows(segments.styleVbo, geom.segStyle, start, end);
      }
    }
    if (points) {
      for (const [start, end] of ranges.nodes) {
        updateRows(points.posRadRotVbo, geom.pointPosRadRot, start, end);
        updateRows(points.fillVbo, geom.pointFill, start, end);
        updateRows(points.strokeVbo, geom.pointStroke, start, end);
      }
    }
    drawLineActive.call(this);
  };
  return { geometry: geom, update };
}

export function installTreeRenderer(surface: WebGLSurfaceContext): void {
  surface.renderTreeLayer = renderTreeLayer;
  surface.drawModes.tree = drawLineActive;
}

export const createWebGL2ChartSurface = createWebGLSurfaceFactory(
  installPointRenderer,
  installLinePrimitives,
  installTreeRenderer
);
