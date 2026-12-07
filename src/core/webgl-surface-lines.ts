import type { WebGLSurfaceContext } from './webgl-surface';

import { ensureScatterProgram } from './webgl-surface-points';

import { bindInstancedFloatAttr } from './webgl-shader-program';
import { resolveNormalizedRgba } from './webgl-surface-utils';
import {
  LINE_AREA_FRAG, LINE_AREA_VERT, LINE_SEG_FRAG, LINE_SEG_VERT,
  type LineAreaProgramHandles, type LineSegProgramHandles,
  type LineWebGLGeometry, type ResolveRgbaFn
} from './webgl-line';

function drawLinePoints(this: WebGLSurfaceContext, gl: WebGL2RenderingContext): void {
  if (this.linePointCount > 0 && this.scatter) {
    const h = this.scatter;
    gl.useProgram(h.program);
    gl.uniform2f(h.uCanvasSize, this.dims.width, this.dims.height);
    gl.uniform2f(h.uMargin, this.dims.marginLeft, this.dims.marginTop);
    gl.uniform2f(h.uInnerSize, this.dims.innerWidth, this.dims.innerHeight);
    gl.uniform3f(h.uZoom, this.transform.x, this.transform.y, this.transform.k);
    gl.uniform1f(h.uClip, 0);
    gl.uniform1f(h.uStrokeWidth, this.linePointStrokeWidth);
    this.applyInteractionUniforms(gl, h);
    gl.bindVertexArray(h.vao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.linePointCount);
    gl.bindVertexArray(null);
  }
}

function drawLineSegments(this: WebGLSurfaceContext, gl: WebGL2RenderingContext): void {
  if (this.lineSegCount > 0 && this.lineSeg) {
    const h = this.lineSeg;
    gl.useProgram(h.program);
    gl.uniform2f(h.uCanvasSize, this.dims.width, this.dims.height);
    gl.uniform2f(h.uMargin, this.dims.marginLeft, this.dims.marginTop);
    gl.uniform3f(h.uZoom, this.transform.x, this.transform.y, this.transform.k);
    this.applyInteractionUniforms(gl, h);
    gl.bindVertexArray(h.vao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.lineSegCount);
    gl.bindVertexArray(null);
  }

}

export function drawLineActive(this: WebGLSurfaceContext): void {
  const gl = this.gl;
  if (!gl || !this.isAvailable) return;
  this.beginDraw(gl, 'normal');

  if (this.lineAreaCount > 0 && this.lineArea) {
    const h = this.lineArea;
    gl.useProgram(h.program);
    gl.uniform2f(h.uCanvasSize, this.dims.width, this.dims.height);
    gl.uniform2f(h.uMargin, this.dims.marginLeft, this.dims.marginTop);
    gl.uniform3f(h.uZoom, this.transform.x, this.transform.y, this.transform.k);
    this.applyInteractionUniforms(gl, h);
    gl.bindVertexArray(h.vao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.lineAreaCount);
    gl.bindVertexArray(null);
  }

  if (this.lastMode === 'tree' && this.treeLinksOnTop) {
    drawLinePoints.call(this, gl);
    drawLineSegments.call(this, gl);
  } else {
    drawLineSegments.call(this, gl);
    drawLinePoints.call(this, gl);
  }
  this.endDraw();
}

function ensureLineAreaProgram(this: WebGLSurfaceContext, gl: WebGL2RenderingContext): LineAreaProgramHandles | null {
  if (this.lineArea) return this.lineArea;
  const program = this.acquireProgram('lineArea', gl, LINE_AREA_VERT, LINE_AREA_FRAG);
  const vao = gl.createVertexArray();
  const quadVbo = gl.createBuffer();
  const topVbo = gl.createBuffer();
  const botAlphaVbo = gl.createBuffer();
  const colorVbo = gl.createBuffer();
  const groupVbo = gl.createBuffer();
  const clipBoundsVbo = gl.createBuffer();
  const gradYVbo = gl.createBuffer();
  if (
    !program ||
    !vao ||
    !quadVbo ||
    !topVbo ||
    !botAlphaVbo ||
    !colorVbo ||
    !groupVbo ||
    !clipBoundsVbo ||
    !gradYVbo
  ) {
    return null;
  }
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  bindInstancedFloatAttr(gl, 1, topVbo, 4);
  bindInstancedFloatAttr(gl, 2, botAlphaVbo, 4);
  bindInstancedFloatAttr(gl, 3, colorVbo, 4);
  bindInstancedFloatAttr(gl, 4, groupVbo, 1);
  bindInstancedFloatAttr(gl, 5, clipBoundsVbo, 4);
  bindInstancedFloatAttr(gl, 6, gradYVbo, 2);
  gl.bindVertexArray(null);

  this.lineArea = {
    program,
    vao,
    quadVbo,
    topVbo,
    botAlphaVbo,
    colorVbo,
    groupVbo,
    clipBoundsVbo,
    gradYVbo,
    uCanvasSize: gl.getUniformLocation(program, 'uCanvasSize'),
    uMargin: gl.getUniformLocation(program, 'uMargin'),
    uZoom: gl.getUniformLocation(program, 'uZoom'),
    uBrushRect: gl.getUniformLocation(program, 'uBrushRect'),
    uHighlight: gl.getUniformLocation(program, 'uHighlight')
  };
  return this.lineArea;
}

export function ensureLineSegProgram(this: WebGLSurfaceContext, gl: WebGL2RenderingContext): LineSegProgramHandles | null {
  if (this.lineSeg) return this.lineSeg;
  const program = this.acquireProgram('lineSeg', gl, LINE_SEG_VERT, LINE_SEG_FRAG);
  const vao = gl.createVertexArray();
  const quadVbo = gl.createBuffer();
  const pointsVbo = gl.createBuffer();
  const colorVbo = gl.createBuffer();
  const styleVbo = gl.createBuffer();
  const groupVbo = gl.createBuffer();
  const clipBoundsVbo = gl.createBuffer();
  if (
    !program ||
    !vao ||
    !quadVbo ||
    !pointsVbo ||
    !colorVbo ||
    !styleVbo ||
    !groupVbo ||
    !clipBoundsVbo
  ) {
    return null;
  }
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  bindInstancedFloatAttr(gl, 1, pointsVbo, 4);
  bindInstancedFloatAttr(gl, 2, colorVbo, 4);
  bindInstancedFloatAttr(gl, 3, styleVbo, 4);
  bindInstancedFloatAttr(gl, 4, groupVbo, 1);
  bindInstancedFloatAttr(gl, 5, clipBoundsVbo, 4);
  gl.bindVertexArray(null);

  this.lineSeg = {
    program,
    vao,
    quadVbo,
    pointsVbo,
    colorVbo,
    styleVbo,
    groupVbo,
    clipBoundsVbo,
    uCanvasSize: gl.getUniformLocation(program, 'uCanvasSize'),
    uMargin: gl.getUniformLocation(program, 'uMargin'),
    uZoom: gl.getUniformLocation(program, 'uZoom'),
    uBrushRect: gl.getUniformLocation(program, 'uBrushRect'),
    uHighlight: gl.getUniformLocation(program, 'uHighlight')
  };
  return this.lineSeg;
}

export function renderLineGeometry(this: WebGLSurfaceContext, geom: LineWebGLGeometry): boolean {
  const gl = this.gl!;
  const areaHandles =
    geom.areaCount > 0 ? ensureLineAreaProgram.call(this, gl) : null;
  if (geom.areaCount > 0 && !areaHandles) return false;

  const segHandles =
    geom.segCount > 0 ? ensureLineSegProgram.call(this, gl) : null;
  if (geom.segCount > 0 && !segHandles) return false;

  const pointHandles =
    geom.pointCount > 0 ? ensureScatterProgram.call(this, gl) : null;
  if (geom.pointCount > 0 && !pointHandles) return false;

  this.lastMode = 'line';
  this.markHover[0] = -1;
  this.lineAreaCount = geom.areaCount;
  this.lineSegCount = geom.segCount;
  this.linePointCount = geom.pointCount;
  this.linePointStrokeWidth = geom.pointStrokeWidth;
  this.lastCount = geom.areaCount + geom.segCount + geom.pointCount;
  this.lastClip = false;
  this.lastBlendMode = 'normal';

  if (this.lastCount === 0) {
    this.clear();
    return true;
  }

  const groupMap = new Map<string, number>();
  for (let i = 0; i < geom.groupNames.length; i++) {
    groupMap.set(geom.groupNames[i], i);
  }
  this.groupNameToIndex = groupMap;

  if (areaHandles && geom.areaCount > 0) {
    gl.bindVertexArray(areaHandles.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, areaHandles.topVbo);
    gl.bufferData(gl.ARRAY_BUFFER, geom.areaTop, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, areaHandles.botAlphaVbo);
    gl.bufferData(gl.ARRAY_BUFFER, geom.areaBotAlpha, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, areaHandles.colorVbo);
    gl.bufferData(gl.ARRAY_BUFFER, geom.areaColor, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, areaHandles.groupVbo);
    gl.bufferData(gl.ARRAY_BUFFER, geom.areaGroup, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, areaHandles.clipBoundsVbo);
    gl.bufferData(gl.ARRAY_BUFFER, geom.areaClipBounds, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, areaHandles.gradYVbo);
    gl.bufferData(gl.ARRAY_BUFFER, geom.areaGradY, gl.DYNAMIC_DRAW);
    gl.bindVertexArray(null);
  }

  if (segHandles && geom.segCount > 0) {
    gl.bindVertexArray(segHandles.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, segHandles.pointsVbo);
    gl.bufferData(gl.ARRAY_BUFFER, geom.segPoints, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, segHandles.colorVbo);
    gl.bufferData(gl.ARRAY_BUFFER, geom.segColor, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, segHandles.styleVbo);
    gl.bufferData(gl.ARRAY_BUFFER, geom.segStyle, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, segHandles.groupVbo);
    gl.bufferData(gl.ARRAY_BUFFER, geom.segGroup, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, segHandles.clipBoundsVbo);
    gl.bufferData(gl.ARRAY_BUFFER, geom.segClipBounds, gl.DYNAMIC_DRAW);
    gl.bindVertexArray(null);
  }

  if (pointHandles && geom.pointCount > 0) {
    gl.bindVertexArray(pointHandles.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, pointHandles.posRadRotVbo);
    gl.bufferData(gl.ARRAY_BUFFER, geom.pointPosRadRot, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, pointHandles.fillVbo);
    gl.bufferData(gl.ARRAY_BUFFER, geom.pointFill, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, pointHandles.strokeVbo);
    gl.bufferData(gl.ARRAY_BUFFER, geom.pointStroke, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, pointHandles.symbolVbo);
    gl.bufferData(gl.ARRAY_BUFFER, geom.pointSymbol, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, pointHandles.groupVbo);
    gl.bufferData(gl.ARRAY_BUFFER, geom.pointGroup, gl.DYNAMIC_DRAW);
    gl.bindVertexArray(null);
  }

  drawLineActive.call(this);
  return true;
}

function renderGroupedLineBuffers(
  this: WebGLSurfaceContext,
  build: (resolveColor: ResolveRgbaFn) => LineWebGLGeometry
): boolean {
  return this.isAvailable && renderLineGeometry.call(this, build(resolveNormalizedRgba));
}

export function installLinePrimitives(surface: WebGLSurfaceContext): void {
  surface.renderGroupedLineBuffers = renderGroupedLineBuffers;
  surface.drawModes.line = drawLineActive;
  surface.releaseResources((gl, ownsPrograms) => {
    if (surface.lineArea) {
      gl.deleteBuffer(surface.lineArea.quadVbo);
      gl.deleteBuffer(surface.lineArea.topVbo);
      gl.deleteBuffer(surface.lineArea.botAlphaVbo);
      gl.deleteBuffer(surface.lineArea.colorVbo);
      gl.deleteBuffer(surface.lineArea.groupVbo);
      gl.deleteBuffer(surface.lineArea.clipBoundsVbo);
      gl.deleteBuffer(surface.lineArea.gradYVbo);
      gl.deleteVertexArray(surface.lineArea.vao);
      if (ownsPrograms) gl.deleteProgram(surface.lineArea.program);
    }
    if (surface.lineSeg) {
      gl.deleteBuffer(surface.lineSeg.quadVbo);
      gl.deleteBuffer(surface.lineSeg.pointsVbo);
      gl.deleteBuffer(surface.lineSeg.colorVbo);
      gl.deleteBuffer(surface.lineSeg.styleVbo);
      gl.deleteBuffer(surface.lineSeg.groupVbo);
      gl.deleteBuffer(surface.lineSeg.clipBoundsVbo);
      gl.deleteVertexArray(surface.lineSeg.vao);
      if (ownsPrograms) gl.deleteProgram(surface.lineSeg.program);
    }
  });
}
