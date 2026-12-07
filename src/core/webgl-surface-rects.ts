import type { WebGLSurfaceContext } from './webgl-surface';

import { bindInstancedFloatAttr } from './webgl-shader-program';
import { resolveNormalizedRgba, type NormalizedRgba } from './webgl-surface-utils';
import type { WebGLRectBatch } from './webgl-renderer.types';

const HEATMAP_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuadPos;
layout(location = 1) in vec4 aRect;
layout(location = 2) in vec4 aFillColor;
layout(location = 3) in vec2 aCornerShape;
layout(location = 4) in float aGroupId;

uniform vec2 uCanvasSize;
uniform vec2 uMargin;
uniform vec3 uZoom;
uniform vec4 uBrushRect;
uniform vec3 uHighlight;
uniform vec2 uMarkHover;

out vec2 vLocal;
out vec2 vHalfSize;
out vec4 vFill;
out vec2 vCornerShape;

void main() {
  // Candlestick geometry follows the actual band width at subpixel density.
  vec2 size = max(aRect.zw, vec2(aCornerShape.y < 0.0 ? 0.0 : 0.5));
  vec2 localPos = aQuadPos * size;
  vec2 plotPos = aRect.xy + localPos;
  vec2 screenPos = (plotPos + uMargin) * uZoom.z + uZoom.xy;
  vec2 clipPos = vec2(
    (screenPos.x / max(1.0, uCanvasSize.x)) * 2.0 - 1.0,
    1.0 - (screenPos.y / max(1.0, uCanvasSize.y)) * 2.0
  );

  float alphaScale = 1.0;
  if (uBrushRect.z > uBrushRect.x && uBrushRect.w > uBrushRect.y) {
    vec2 centerScreen = (aRect.xy + size * 0.5 + uMargin) * uZoom.z + uZoom.xy;
    bool inBrush =
      centerScreen.x >= uBrushRect.x &&
      centerScreen.x <= uBrushRect.z &&
      centerScreen.y >= uBrushRect.y &&
      centerScreen.y <= uBrushRect.w;
    if (!inBrush) alphaScale = min(alphaScale, uHighlight.z);
  }
  if (uHighlight.x >= 0.0 && abs(float(gl_InstanceID) - uHighlight.x) >= 0.5) {
    alphaScale = min(alphaScale, uHighlight.z);
  }
  if (uHighlight.y >= 0.0 && abs(aGroupId - uHighlight.y) > 0.5) {
    alphaScale = min(alphaScale, uHighlight.z);
  }

  gl_Position = vec4(clipPos, 0.0, 1.0);
  vLocal = localPos - size * 0.5;
  vHalfSize = size * 0.5;
  float brightness = float(gl_InstanceID) == uMarkHover.x ? uMarkHover.y : 1.0;
  vFill = vec4(min(aFillColor.rgb * brightness, 1.0), aFillColor.a * alphaScale);
  vCornerShape = aCornerShape;
}
`;

const HEATMAP_FRAG = `#version 300 es
precision highp float;

in vec2 vLocal;
in vec2 vHalfSize;
in vec4 vFill;
in vec2 vCornerShape;

out vec4 outColor;

void main() {
  float minHalf = min(vHalfSize.x, vHalfSize.y);
  if (minHalf < 3.0 && vCornerShape.y == 0.0) {
    if (vFill.a <= 0.002) discard;
    outColor = vFill;
    return;
  }

  float d;
  if (vCornerShape.y > 0.5) {
    d = length(vLocal) - minHalf;
  } else {
    float rx = clamp(vCornerShape.x, 0.0, minHalf);
    vec2 q = abs(vLocal) - (vHalfSize - vec2(rx));
    d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rx;
  }

  float aa = max(fwidth(d), 0.5);
  float alpha = (1.0 - smoothstep(-aa, aa, d)) * vFill.a;
  if (alpha <= 0.002) discard;
  outColor = vec4(vFill.rgb, alpha);
}
`;

export interface HeatmapProgramHandles {
  program: WebGLProgram;
  vao: WebGLVertexArrayObject;
  quadVbo: WebGLBuffer;
  rectVbo: WebGLBuffer;
  fillVbo: WebGLBuffer;
  cornerShapeVbo: WebGLBuffer;
  groupVbo: WebGLBuffer;
  uCanvasSize: WebGLUniformLocation | null;
  uMargin: WebGLUniformLocation | null;
  uZoom: WebGLUniformLocation | null;
  uBrushRect: WebGLUniformLocation | null;
  uHighlight: WebGLUniformLocation | null;
  uMarkHover: WebGLUniformLocation | null;
}

export function ensureHeatmapProgram(this: WebGLSurfaceContext, gl: WebGL2RenderingContext): HeatmapProgramHandles | null {
  if (this.heatmap) return this.heatmap;
  const program = this.acquireProgram('heatmap', gl, HEATMAP_VERT, HEATMAP_FRAG);
  const vao = gl.createVertexArray();
  const quadVbo = gl.createBuffer();
  const rectVbo = gl.createBuffer();
  const fillVbo = gl.createBuffer();
  const cornerShapeVbo = gl.createBuffer();
  const groupVbo = gl.createBuffer();
  if (!program || !vao || !quadVbo || !rectVbo || !fillVbo || !cornerShapeVbo || !groupVbo) {
    return null;
  }
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  bindInstancedFloatAttr(gl, 1, rectVbo, 4);
  bindInstancedFloatAttr(gl, 2, fillVbo, 4);
  bindInstancedFloatAttr(gl, 3, cornerShapeVbo, 2);
  bindInstancedFloatAttr(gl, 4, groupVbo, 1);
  gl.bindVertexArray(null);

  this.heatmap = {
    program,
    vao,
    quadVbo,
    rectVbo,
    fillVbo,
    cornerShapeVbo,
    groupVbo,
    uCanvasSize: gl.getUniformLocation(program, 'uCanvasSize'),
    uMargin: gl.getUniformLocation(program, 'uMargin'),
    uZoom: gl.getUniformLocation(program, 'uZoom'),
    uBrushRect: gl.getUniformLocation(program, 'uBrushRect'),
    uHighlight: gl.getUniformLocation(program, 'uHighlight'),
    uMarkHover: gl.getUniformLocation(program, 'uMarkHover')
  };
  return this.heatmap;
}

export function uploadQuadBuffers(
  this: WebGLSurfaceContext,
  gl: WebGL2RenderingContext,
  handles: HeatmapProgramHandles,
  rects: Float32Array,
  fillColors: Float32Array,
  cornerAndShape: Float32Array,
  groupIds: Float32Array
): void {
  gl.bindVertexArray(handles.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, handles.rectVbo);
  gl.bufferData(gl.ARRAY_BUFFER, rects, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, handles.fillVbo);
  gl.bufferData(gl.ARRAY_BUFFER, fillColors, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, handles.cornerShapeVbo);
  gl.bufferData(gl.ARRAY_BUFFER, cornerAndShape, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, handles.groupVbo);
  gl.bufferData(gl.ARRAY_BUFFER, groupIds, gl.DYNAMIC_DRAW);
  gl.bindVertexArray(null);
}

export function drawRectActive(this: WebGLSurfaceContext): void {
  const gl = this.gl;
  const h = this.heatmap;
  if (!gl || !h || !this.isAvailable) return;
  this.beginDraw(gl, 'normal');

  gl.useProgram(h.program);
  gl.uniform2f(h.uCanvasSize, this.dims.width, this.dims.height);
  gl.uniform2f(h.uMargin, this.dims.marginLeft, this.dims.marginTop);
  gl.uniform3f(h.uZoom, this.transform.x, this.transform.y, this.transform.k);
  this.applyInteractionUniforms(gl, h);

  gl.bindVertexArray(h.vao);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.lastCount);
  gl.bindVertexArray(null);
  this.endDraw();
}

function renderRects(this: WebGLSurfaceContext, build: (resolveColor: (color: string) => NormalizedRgba) => WebGLRectBatch): boolean {
  if (!this.isAvailable) return false;
  const gl = this.gl!;
  const handles = ensureHeatmapProgram.call(this, gl);
  if (!handles) return false;

  const colors = new Map<string, NormalizedRgba>();
  const buffers = build((color) => resolveNormalizedRgba(color, colors));
  this.lastMode = 'heatmap';
  this.lastCount = buffers.groups.length;
  this.markHover[0] = -1;
  this.groupNameToIndex = buffers.groupMap;
  if (buffers.groups.length > 0) {
    uploadQuadBuffers.call(this, gl, handles, buffers.rects, buffers.fills, buffers.corners, buffers.groups);
    drawRectActive.call(this);
  } else {
    this.clear();
  }
  return true;
}

export function installRectRenderer(surface: WebGLSurfaceContext): void {
  surface.renderRects = renderRects;
  surface.drawModes.heatmap = drawRectActive;
  surface.releaseResources((gl, ownsPrograms) => {
    if (surface.heatmap) {
      gl.deleteBuffer(surface.heatmap.quadVbo);
      gl.deleteBuffer(surface.heatmap.rectVbo);
      gl.deleteBuffer(surface.heatmap.fillVbo);
      gl.deleteBuffer(surface.heatmap.cornerShapeVbo);
      gl.deleteBuffer(surface.heatmap.groupVbo);
      gl.deleteVertexArray(surface.heatmap.vao);
      if (ownsPrograms) gl.deleteProgram(surface.heatmap.program);
    }
  });
}
