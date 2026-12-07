import type { WebGLSurfaceContext } from './webgl-surface';

import { bindInstancedFloatAttr } from './webgl-shader-program';
import type { ScatterSymbolType } from './types';

export const SCATTER_SYMBOL_CODES: Record<ScatterSymbolType, number> = {
  circle: 0,
  rect: 1,
  roundRect: 2,
  triangle: 3,
  diamond: 4,
  pin: 5,
  arrow: 6,
  cross: 7,
  star: 8
};

const SCATTER_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuadPos;
layout(location = 1) in vec4 aPosRadRot;
layout(location = 2) in vec4 aFillColor;
layout(location = 3) in vec4 aStrokeColor;
layout(location = 4) in float aSymbol;
layout(location = 5) in float aGroupId;

uniform vec2 uCanvasSize;
uniform vec2 uMargin;
uniform vec3 uZoom;
uniform float uStrokeWidth;
uniform vec4 uBrushRect;
uniform vec3 uHighlight;
uniform vec2 uMarkHover;

out vec2 vLocal;
out vec2 vPlotPos;
out vec4 vFill;
out vec4 vStroke;
out float vRadius;
out float vSymbol;

void main() {
  float alphaScale = 1.0;
  float rScale = 1.0;
  vec2 centerScreen = (aPosRadRot.xy + uMargin) * uZoom.z + uZoom.xy;
  if (uBrushRect.z > uBrushRect.x && uBrushRect.w > uBrushRect.y) {
    bool inBrush =
      centerScreen.x >= uBrushRect.x &&
      centerScreen.x <= uBrushRect.z &&
      centerScreen.y >= uBrushRect.y &&
      centerScreen.y <= uBrushRect.w;
    if (!inBrush) alphaScale = min(alphaScale, uHighlight.z);
  }
  if (uHighlight.x >= 0.0) {
    if (abs(float(gl_InstanceID) - uHighlight.x) < 0.5) {
      rScale = 1.15;
    } else {
      alphaScale = min(alphaScale, uHighlight.z);
    }
  }
  if (uHighlight.y >= 0.0 && abs(aGroupId - uHighlight.y) > 0.5) {
    alphaScale = min(alphaScale, uHighlight.z);
  }

  float r = max(0.5, aPosRadRot.z * rScale);
  float extent = r * 1.22 + uStrokeWidth + 1.5;
  vec2 local = aQuadPos * extent;

  float c = cos(aPosRadRot.w);
  float s = sin(aPosRadRot.w);
  vec2 rotated = vec2(local.x * c - local.y * s, local.x * s + local.y * c);

  vec2 plotPos = aPosRadRot.xy + rotated;
  vec2 screenPos = (plotPos + uMargin) * uZoom.z + uZoom.xy;
  vec2 clipPos = vec2(
    (screenPos.x / max(1.0, uCanvasSize.x)) * 2.0 - 1.0,
    1.0 - (screenPos.y / max(1.0, uCanvasSize.y)) * 2.0
  );

  gl_Position = vec4(clipPos, 0.0, 1.0);
  vLocal = local;
  vPlotPos = plotPos;
  bool hovered = float(gl_InstanceID) == uMarkHover.x;
  float fillAlpha = hovered ? uMarkHover.y : aFillColor.a;
  // An SVG paint server or Line hover symbol replaces this GPU mark.
  if (hovered && fillAlpha < 0.0) alphaScale = 0.0;
  vFill = vec4(aFillColor.rgb, max(0.0, fillAlpha) * alphaScale);
  vStroke = vec4(aStrokeColor.rgb, aStrokeColor.a * alphaScale);
  vRadius = r;
  vSymbol = aSymbol;
}
`;

const SCATTER_FRAG = `#version 300 es
precision highp float;

in vec2 vLocal;
in vec2 vPlotPos;
in vec4 vFill;
in vec4 vStroke;
in float vRadius;
in float vSymbol;

uniform vec2 uInnerSize;
uniform float uClip;
uniform float uStrokeWidth;

out vec4 outColor;

float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

float sdTriangle(vec2 p, vec2 p0, vec2 p1, vec2 p2) {
  vec2 e0 = p1 - p0, e1 = p2 - p1, e2 = p0 - p2;
  vec2 v0 = p - p0, v1 = p - p1, v2 = p - p2;
  vec2 pq0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0.0, 1.0);
  vec2 pq1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0.0, 1.0);
  vec2 pq2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0.0, 1.0);
  float s = sign(e0.x * e2.y - e0.y * e2.x);
  vec2 d = min(
    min(
      vec2(dot(pq0, pq0), s * (v0.x * e0.y - v0.y * e0.x)),
      vec2(dot(pq1, pq1), s * (v1.x * e1.y - v1.y * e1.x))
    ),
    vec2(dot(pq2, pq2), s * (v2.x * e2.y - v2.y * e2.x))
  );
  return -sqrt(d.x) * sign(d.y);
}

float sdStar5(vec2 p, float r, float rf) {
  const vec2 k1 = vec2(0.809016994375, -0.587785252292);
  const vec2 k2 = vec2(-k1.x, k1.y);
  p = vec2(p.x, -p.y);
  p.x = abs(p.x);
  p -= 2.0 * max(dot(k1, p), 0.0) * k1;
  p -= 2.0 * max(dot(k2, p), 0.0) * k2;
  p.x = abs(p.x);
  p.y -= r;
  vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
  float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}

float symbolSdf(vec2 p, float r, int sym) {
  if (sym == 1) return sdBox(p, vec2(r * 0.88));
  if (sym == 2) {
    float s = r * 0.9;
    float cr = min(s * 0.42, 4.0);
    return sdBox(p, vec2(s - cr)) - cr;
  }
  if (sym == 3) {
    float w = r * 0.98;
    return sdTriangle(p, vec2(0.0, -r), vec2(w, r * 0.84), vec2(-w, r * 0.84));
  }
  if (sym == 4) return (abs(p.x) + abs(p.y) - r * 1.1) * 0.70710678;
  if (sym == 5) {
    float head = length(p - vec2(0.0, -r * 0.28)) - r * 0.68;
    float tip = sdTriangle(p, vec2(0.0, r), vec2(r * 0.62, -r * 0.12), vec2(-r * 0.62, -r * 0.12));
    return min(head, tip);
  }
  if (sym == 6) {
    float body = sdTriangle(p, vec2(0.0, -r), vec2(r * 0.9, r * 0.92), vec2(-r * 0.9, r * 0.92));
    float notch = sdTriangle(p, vec2(0.0, r * 0.4), vec2(r * 0.9, r * 0.98), vec2(-r * 0.9, r * 0.98));
    return max(body, -notch);
  }
  if (sym == 7) {
    float t = r * 0.34;
    return min(sdBox(p, vec2(t, r)), sdBox(p, vec2(r, t)));
  }
  if (sym == 8) return sdStar5(p, r * 1.12, 0.41);
  return length(p) - r;
}

void main() {
  if (
    uClip > 0.5 &&
    (vPlotPos.x < 0.0 || vPlotPos.x > uInnerSize.x || vPlotPos.y < 0.0 || vPlotPos.y > uInnerSize.y)
  ) {
    discard;
  }

  float d = symbolSdf(vLocal, vRadius, int(vSymbol + 0.5));
  float aa = max(fwidth(d) * 0.75, 0.35);
  float halfStroke = uStrokeWidth * 0.5;
  float outerAlpha = 1.0 - smoothstep(-aa, aa, d - halfStroke);
  if (outerAlpha <= 0.002) discard;

  float strokeFactor = smoothstep(-halfStroke - aa, -halfStroke + aa, d);
  vec4 col = mix(vFill, vStroke, strokeFactor * step(0.001, vStroke.a));
  col.a *= outerAlpha;
  outColor = col;
}
`;

export interface ScatterProgramHandles {
  program: WebGLProgram;
  vao: WebGLVertexArrayObject;
  quadVbo: WebGLBuffer;
  posRadRotVbo: WebGLBuffer;
  fillVbo: WebGLBuffer;
  strokeVbo: WebGLBuffer;
  symbolVbo: WebGLBuffer;
  groupVbo: WebGLBuffer;
  uCanvasSize: WebGLUniformLocation | null;
  uMargin: WebGLUniformLocation | null;
  uInnerSize: WebGLUniformLocation | null;
  uZoom: WebGLUniformLocation | null;
  uClip: WebGLUniformLocation | null;
  uStrokeWidth: WebGLUniformLocation | null;
  uBrushRect: WebGLUniformLocation | null;
  uHighlight: WebGLUniformLocation | null;
  uMarkHover: WebGLUniformLocation | null;
}

export function ensureScatterProgram(this: WebGLSurfaceContext, gl: WebGL2RenderingContext): ScatterProgramHandles | null {
  if (this.scatter) return this.scatter;
  const program = this.acquireProgram('scatter', gl, SCATTER_VERT, SCATTER_FRAG);
  const vao = gl.createVertexArray();
  const quadVbo = gl.createBuffer();
  const posRadRotVbo = gl.createBuffer();
  const fillVbo = gl.createBuffer();
  const strokeVbo = gl.createBuffer();
  const symbolVbo = gl.createBuffer();
  const groupVbo = gl.createBuffer();
  if (!program || !vao || !quadVbo || !posRadRotVbo || !fillVbo || !strokeVbo || !symbolVbo || !groupVbo) {
    return null;
  }
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  bindInstancedFloatAttr(gl, 1, posRadRotVbo, 4);
  bindInstancedFloatAttr(gl, 2, fillVbo, 4);
  bindInstancedFloatAttr(gl, 3, strokeVbo, 4);
  bindInstancedFloatAttr(gl, 4, symbolVbo, 1);
  bindInstancedFloatAttr(gl, 5, groupVbo, 1);
  gl.bindVertexArray(null);

  this.scatter = {
    program,
    vao,
    quadVbo,
    posRadRotVbo,
    fillVbo,
    strokeVbo,
    symbolVbo,
    groupVbo,
    uCanvasSize: gl.getUniformLocation(program, 'uCanvasSize'),
    uMargin: gl.getUniformLocation(program, 'uMargin'),
    uInnerSize: gl.getUniformLocation(program, 'uInnerSize'),
    uZoom: gl.getUniformLocation(program, 'uZoom'),
    uClip: gl.getUniformLocation(program, 'uClip'),
    uStrokeWidth: gl.getUniformLocation(program, 'uStrokeWidth'),
    uBrushRect: gl.getUniformLocation(program, 'uBrushRect'),
    uHighlight: gl.getUniformLocation(program, 'uHighlight'),
    uMarkHover: gl.getUniformLocation(program, 'uMarkHover')
  };
  return this.scatter;
}

export function installPointRenderer(surface: WebGLSurfaceContext): void {
  surface.releaseResources((gl, ownsPrograms) => {
    if (surface.scatter) {
      gl.deleteBuffer(surface.scatter.quadVbo);
      gl.deleteBuffer(surface.scatter.posRadRotVbo);
      gl.deleteBuffer(surface.scatter.fillVbo);
      gl.deleteBuffer(surface.scatter.strokeVbo);
      gl.deleteBuffer(surface.scatter.symbolVbo);
      gl.deleteBuffer(surface.scatter.groupVbo);
      gl.deleteVertexArray(surface.scatter.vao);
      if (ownsPrograms) gl.deleteProgram(surface.scatter.program);
    }
  });
}
