export const LINE_AREA_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuadPos;
layout(location = 1) in vec4 aTop;
layout(location = 2) in vec4 aBotAndAlpha;
layout(location = 3) in vec4 aColor;
layout(location = 4) in float aGroupId;
layout(location = 5) in vec4 aClipBounds;
layout(location = 6) in vec2 aGradY;

uniform vec2 uCanvasSize;
uniform vec2 uMargin;
uniform vec3 uZoom;
uniform vec4 uBrushRect;
uniform vec3 uHighlight;

out vec2 vPlotPos;
out vec4 vClipBounds;
out vec2 vGradY;
out vec2 vGradAlphas;
out vec4 vColor;

void main() {
  float x = mix(aTop.x, aTop.z, aQuadPos.x);
  float yTop = mix(aTop.y, aTop.w, aQuadPos.x);
  float yBot = mix(aBotAndAlpha.x, aBotAndAlpha.y, aQuadPos.x);
  float y = mix(yTop, yBot, aQuadPos.y);

  vec2 plotPos = vec2(x, y);
  vec2 screenPos = (plotPos + uMargin) * uZoom.z + uZoom.xy;
  vec2 clipPos = vec2(
    (screenPos.x / max(1.0, uCanvasSize.x)) * 2.0 - 1.0,
    1.0 - (screenPos.y / max(1.0, uCanvasSize.y)) * 2.0
  );

  float alphaScale = 1.0;
  if (uBrushRect.z > uBrushRect.x && uBrushRect.w > uBrushRect.y) {
    vec2 midPlot = vec2(
      (aTop.x + aTop.z) * 0.5,
      (aTop.y + aTop.w) * 0.5
    );
    vec2 midScreen = (midPlot + uMargin) * uZoom.z + uZoom.xy;
    bool inBrush =
      midScreen.x >= uBrushRect.x &&
      midScreen.x <= uBrushRect.z &&
      midScreen.y >= uBrushRect.y &&
      midScreen.y <= uBrushRect.w;
    if (!inBrush) alphaScale = min(alphaScale, uHighlight.z);
  }
  if (uHighlight.y >= 0.0 && abs(aGroupId - uHighlight.y) > 0.5) {
    alphaScale = min(alphaScale, uHighlight.z);
  }

  gl_Position = vec4(clipPos, 0.0, 1.0);
  vPlotPos = plotPos;
  vClipBounds = aClipBounds;
  vGradY = aGradY;
  vGradAlphas = aBotAndAlpha.zw;
  vColor = vec4(aColor.rgb, aColor.a * alphaScale);
}
`;

export const LINE_AREA_FRAG = `#version 300 es
precision highp float;

in vec2 vPlotPos;
in vec4 vClipBounds;
in vec2 vGradY;
in vec2 vGradAlphas;
in vec4 vColor;

out vec4 outColor;

void main() {
  if (
    vPlotPos.x < vClipBounds.x ||
    vPlotPos.x > vClipBounds.z ||
    vPlotPos.y < vClipBounds.y ||
    vPlotPos.y > vClipBounds.w
  ) {
    discard;
  }
  float spanY = max(1e-5, vGradY.y - vGradY.x);
  float u = clamp((vPlotPos.y - vGradY.x) / spanY, 0.0, 1.0);
  float gradAlpha = mix(vGradAlphas.x, vGradAlphas.y, u);
  float finalAlpha = vColor.a * gradAlpha;
  if (finalAlpha <= 0.002) discard;
  outColor = vec4(vColor.rgb, finalAlpha);
}
`;

export const LINE_SEG_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuadPos;
layout(location = 1) in vec4 aPoints;
layout(location = 2) in vec4 aColor;
layout(location = 3) in vec4 aStyle;
layout(location = 4) in float aGroupId;
layout(location = 5) in vec4 aClipBounds;

uniform vec2 uCanvasSize;
uniform vec2 uMargin;
uniform vec3 uZoom;
uniform vec4 uBrushRect;
uniform vec3 uHighlight;

out vec2 vLocal;
out vec2 vPlotPos;
out vec4 vClipBounds;
out float vSegLen;
out float vHalfWidth;
out vec3 vDash;
out vec4 vColor;

void main() {
  vec2 p0 = aPoints.xy;
  vec2 p1 = aPoints.zw;
  vec2 dir = p1 - p0;
  float segLen = length(dir);
  vec2 tangent = segLen > 1e-5 ? dir / segLen : vec2(1.0, 0.0);
  vec2 normal = vec2(-tangent.y, tangent.x);

  float halfW = max(0.25, aStyle.x * 0.5);
  float aaPad = 1.5 / max(uZoom.z, 0.25);
  float capPad = halfW + aaPad;

  float along = mix(-capPad, segLen + capPad, aQuadPos.x * 0.5 + 0.5);
  float across = aQuadPos.y * capPad;

  vec2 plotPos = p0 + tangent * along + normal * across;
  vec2 screenPos = (plotPos + uMargin) * uZoom.z + uZoom.xy;
  vec2 clipPos = vec2(
    (screenPos.x / max(1.0, uCanvasSize.x)) * 2.0 - 1.0,
    1.0 - (screenPos.y / max(1.0, uCanvasSize.y)) * 2.0
  );

  float alphaScale = 1.0;
  if (uBrushRect.z > uBrushRect.x && uBrushRect.w > uBrushRect.y) {
    vec2 midScreen = ((p0 + p1) * 0.5 + uMargin) * uZoom.z + uZoom.xy;
    bool inBrush =
      midScreen.x >= uBrushRect.x &&
      midScreen.x <= uBrushRect.z &&
      midScreen.y >= uBrushRect.y &&
      midScreen.y <= uBrushRect.w;
    if (!inBrush) alphaScale = min(alphaScale, uHighlight.z);
  }
  if (uHighlight.y >= 0.0 && abs(aGroupId - uHighlight.y) > 0.5) {
    alphaScale = min(alphaScale, uHighlight.z);
  }

  gl_Position = vec4(clipPos, 0.0, 1.0);
  vLocal = vec2(along, across);
  vPlotPos = plotPos;
  vClipBounds = aClipBounds;
  vSegLen = segLen;
  vHalfWidth = halfW;
  vDash = aStyle.yzw;
  vColor = vec4(aColor.rgb, aColor.a * alphaScale);
}
`;

export const LINE_SEG_FRAG = `#version 300 es
precision highp float;

in vec2 vLocal;
in vec2 vPlotPos;
in vec4 vClipBounds;
in float vSegLen;
in float vHalfWidth;
in vec3 vDash;
in vec4 vColor;

out vec4 outColor;

void main() {
  if (
    vPlotPos.x < vClipBounds.x ||
    vPlotPos.x > vClipBounds.z ||
    vPlotPos.y < vClipBounds.y ||
    vPlotPos.y > vClipBounds.w
  ) {
    discard;
  }
  float clampedX = clamp(vLocal.x, 0.0, vSegLen);
  float d = length(vec2(vLocal.x - clampedX, vLocal.y)) - vHalfWidth;
  float aa = max(fwidth(d) * 0.75, 0.35);
  float alpha = 1.0 - smoothstep(-aa, aa, d);

  float dashLen = vDash.x;
  float gapLen = vDash.y;
  float period = dashLen + gapLen;
  if (period > 0.001 && gapLen > 0.001) {
    float distAlong = vDash.z + clampedX;
    float p = mod(distAlong + gapLen * 0.5, period) - period * 0.5;
    float sdDash = abs(p) - dashLen * 0.5;
    alpha *= 1.0 - smoothstep(-aa, aa, sdDash);
  }

  float finalAlpha = vColor.a * alpha;
  if (finalAlpha <= 0.002) discard;
  outColor = vec4(vColor.rgb, finalAlpha);
}
`;

export interface LineAreaProgramHandles {
  program: WebGLProgram;
  vao: WebGLVertexArrayObject;
  quadVbo: WebGLBuffer;
  topVbo: WebGLBuffer;
  botAlphaVbo: WebGLBuffer;
  colorVbo: WebGLBuffer;
  groupVbo: WebGLBuffer;
  clipBoundsVbo: WebGLBuffer;
  gradYVbo: WebGLBuffer;
  uCanvasSize: WebGLUniformLocation | null;
  uMargin: WebGLUniformLocation | null;
  uZoom: WebGLUniformLocation | null;
  uBrushRect: WebGLUniformLocation | null;
  uHighlight: WebGLUniformLocation | null;
}

export interface LineSegProgramHandles {
  program: WebGLProgram;
  vao: WebGLVertexArrayObject;
  quadVbo: WebGLBuffer;
  pointsVbo: WebGLBuffer;
  colorVbo: WebGLBuffer;
  styleVbo: WebGLBuffer;
  groupVbo: WebGLBuffer;
  clipBoundsVbo: WebGLBuffer;
  uCanvasSize: WebGLUniformLocation | null;
  uMargin: WebGLUniformLocation | null;
  uZoom: WebGLUniformLocation | null;
  uBrushRect: WebGLUniformLocation | null;
  uHighlight: WebGLUniformLocation | null;
}
