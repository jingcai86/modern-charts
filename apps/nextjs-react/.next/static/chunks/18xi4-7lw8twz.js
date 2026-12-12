(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,18882,a=>{var b=a.i(44581),c=a.i(73662),d=`#version 300 es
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
`,e=`#version 300 es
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
`,f=`#version 300 es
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
`,g=`#version 300 es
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
`;function h(a){if(this.linePointCount>0&&this.scatter){let b=this.scatter;a.useProgram(b.program),a.uniform2f(b.uCanvasSize,this.dims.width,this.dims.height),a.uniform2f(b.uMargin,this.dims.marginLeft,this.dims.marginTop),a.uniform2f(b.uInnerSize,this.dims.innerWidth,this.dims.innerHeight),a.uniform3f(b.uZoom,this.transform.x,this.transform.y,this.transform.k),a.uniform1f(b.uClip,0),a.uniform1f(b.uStrokeWidth,this.linePointStrokeWidth),this.applyInteractionUniforms(a,b),a.bindVertexArray(b.vao),a.drawArraysInstanced(a.TRIANGLES,0,6,this.linePointCount),a.bindVertexArray(null)}}function i(a){if(this.lineSegCount>0&&this.lineSeg){let b=this.lineSeg;a.useProgram(b.program),a.uniform2f(b.uCanvasSize,this.dims.width,this.dims.height),a.uniform2f(b.uMargin,this.dims.marginLeft,this.dims.marginTop),a.uniform3f(b.uZoom,this.transform.x,this.transform.y,this.transform.k),this.applyInteractionUniforms(a,b),a.bindVertexArray(b.vao),a.drawArraysInstanced(a.TRIANGLES,0,6,this.lineSegCount),a.bindVertexArray(null)}}function j(){let a=this.gl;if(a&&this.isAvailable){if(this.beginDraw(a,"normal"),this.lineAreaCount>0&&this.lineArea){let b=this.lineArea;a.useProgram(b.program),a.uniform2f(b.uCanvasSize,this.dims.width,this.dims.height),a.uniform2f(b.uMargin,this.dims.marginLeft,this.dims.marginTop),a.uniform3f(b.uZoom,this.transform.x,this.transform.y,this.transform.k),this.applyInteractionUniforms(a,b),a.bindVertexArray(b.vao),a.drawArraysInstanced(a.TRIANGLES,0,6,this.lineAreaCount),a.bindVertexArray(null)}"tree"===this.lastMode&&this.treeLinksOnTop?(h.call(this,a),i.call(this,a)):(i.call(this,a),h.call(this,a)),this.endDraw()}}function k(a){if(this.lineArea)return this.lineArea;let b=this.acquireProgram("lineArea",a,d,e),f=a.createVertexArray(),g=a.createBuffer(),h=a.createBuffer(),i=a.createBuffer(),j=a.createBuffer(),k=a.createBuffer(),l=a.createBuffer(),m=a.createBuffer();return b&&f&&g&&h&&i&&j&&k&&l&&m?(a.bindVertexArray(f),a.bindBuffer(a.ARRAY_BUFFER,g),a.bufferData(a.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,0,1,1,0,1,1]),a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0),(0,c.a)(a,1,h,4),(0,c.a)(a,2,i,4),(0,c.a)(a,3,j,4),(0,c.a)(a,4,k,1),(0,c.a)(a,5,l,4),(0,c.a)(a,6,m,2),a.bindVertexArray(null),this.lineArea={program:b,vao:f,quadVbo:g,topVbo:h,botAlphaVbo:i,colorVbo:j,groupVbo:k,clipBoundsVbo:l,gradYVbo:m,uCanvasSize:a.getUniformLocation(b,"uCanvasSize"),uMargin:a.getUniformLocation(b,"uMargin"),uZoom:a.getUniformLocation(b,"uZoom"),uBrushRect:a.getUniformLocation(b,"uBrushRect"),uHighlight:a.getUniformLocation(b,"uHighlight")},this.lineArea):null}function l(a){if(this.lineSeg)return this.lineSeg;let b=this.acquireProgram("lineSeg",a,f,g),d=a.createVertexArray(),e=a.createBuffer(),h=a.createBuffer(),i=a.createBuffer(),j=a.createBuffer(),k=a.createBuffer(),l=a.createBuffer();return b&&d&&e&&h&&i&&j&&k&&l?(a.bindVertexArray(d),a.bindBuffer(a.ARRAY_BUFFER,e),a.bufferData(a.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0),(0,c.a)(a,1,h,4),(0,c.a)(a,2,i,4),(0,c.a)(a,3,j,4),(0,c.a)(a,4,k,1),(0,c.a)(a,5,l,4),a.bindVertexArray(null),this.lineSeg={program:b,vao:d,quadVbo:e,pointsVbo:h,colorVbo:i,styleVbo:j,groupVbo:k,clipBoundsVbo:l,uCanvasSize:a.getUniformLocation(b,"uCanvasSize"),uMargin:a.getUniformLocation(b,"uMargin"),uZoom:a.getUniformLocation(b,"uZoom"),uBrushRect:a.getUniformLocation(b,"uBrushRect"),uHighlight:a.getUniformLocation(b,"uHighlight")},this.lineSeg):null}function m(a){let c=this.gl,d=a.areaCount>0?k.call(this,c):null;if(a.areaCount>0&&!d)return!1;let e=a.segCount>0?l.call(this,c):null;if(a.segCount>0&&!e)return!1;let f=a.pointCount>0?b.n.call(this,c):null;if(a.pointCount>0&&!f)return!1;if(this.lastMode="line",this.markHover[0]=-1,this.lineAreaCount=a.areaCount,this.lineSegCount=a.segCount,this.linePointCount=a.pointCount,this.linePointStrokeWidth=a.pointStrokeWidth,this.lastCount=a.areaCount+a.segCount+a.pointCount,this.lastClip=!1,this.lastBlendMode="normal",0===this.lastCount)return this.clear(),!0;let g=new Map;for(let b=0;b<a.groupNames.length;b++)g.set(a.groupNames[b],b);return this.groupNameToIndex=g,d&&a.areaCount>0&&(c.bindVertexArray(d.vao),c.bindBuffer(c.ARRAY_BUFFER,d.topVbo),c.bufferData(c.ARRAY_BUFFER,a.areaTop,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,d.botAlphaVbo),c.bufferData(c.ARRAY_BUFFER,a.areaBotAlpha,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,d.colorVbo),c.bufferData(c.ARRAY_BUFFER,a.areaColor,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,d.groupVbo),c.bufferData(c.ARRAY_BUFFER,a.areaGroup,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,d.clipBoundsVbo),c.bufferData(c.ARRAY_BUFFER,a.areaClipBounds,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,d.gradYVbo),c.bufferData(c.ARRAY_BUFFER,a.areaGradY,c.DYNAMIC_DRAW),c.bindVertexArray(null)),e&&a.segCount>0&&(c.bindVertexArray(e.vao),c.bindBuffer(c.ARRAY_BUFFER,e.pointsVbo),c.bufferData(c.ARRAY_BUFFER,a.segPoints,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,e.colorVbo),c.bufferData(c.ARRAY_BUFFER,a.segColor,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,e.styleVbo),c.bufferData(c.ARRAY_BUFFER,a.segStyle,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,e.groupVbo),c.bufferData(c.ARRAY_BUFFER,a.segGroup,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,e.clipBoundsVbo),c.bufferData(c.ARRAY_BUFFER,a.segClipBounds,c.DYNAMIC_DRAW),c.bindVertexArray(null)),f&&a.pointCount>0&&(c.bindVertexArray(f.vao),c.bindBuffer(c.ARRAY_BUFFER,f.posRadRotVbo),c.bufferData(c.ARRAY_BUFFER,a.pointPosRadRot,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,f.fillVbo),c.bufferData(c.ARRAY_BUFFER,a.pointFill,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,f.strokeVbo),c.bufferData(c.ARRAY_BUFFER,a.pointStroke,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,f.symbolVbo),c.bufferData(c.ARRAY_BUFFER,a.pointSymbol,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,f.groupVbo),c.bufferData(c.ARRAY_BUFFER,a.pointGroup,c.DYNAMIC_DRAW),c.bindVertexArray(null)),j.call(this),!0}function n(a){return this.isAvailable&&m.call(this,a(c.r))}a.s(["i",0,m,"n",0,l,"r",0,function(a){a.renderGroupedLineBuffers=n,a.drawModes.line=j,a.releaseResources((b,c)=>{a.lineArea&&(b.deleteBuffer(a.lineArea.quadVbo),b.deleteBuffer(a.lineArea.topVbo),b.deleteBuffer(a.lineArea.botAlphaVbo),b.deleteBuffer(a.lineArea.colorVbo),b.deleteBuffer(a.lineArea.groupVbo),b.deleteBuffer(a.lineArea.clipBoundsVbo),b.deleteBuffer(a.lineArea.gradYVbo),b.deleteVertexArray(a.lineArea.vao),c&&b.deleteProgram(a.lineArea.program)),a.lineSeg&&(b.deleteBuffer(a.lineSeg.quadVbo),b.deleteBuffer(a.lineSeg.pointsVbo),b.deleteBuffer(a.lineSeg.colorVbo),b.deleteBuffer(a.lineSeg.styleVbo),b.deleteBuffer(a.lineSeg.groupVbo),b.deleteBuffer(a.lineSeg.clipBoundsVbo),b.deleteVertexArray(a.lineSeg.vao),c&&b.deleteProgram(a.lineSeg.program))})},"t",0,j])},44581,a=>{var b=a.i(73662),c=`#version 300 es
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
`,d=`#version 300 es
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
`;a.s(["n",0,function(a){if(this.scatter)return this.scatter;let e=this.acquireProgram("scatter",a,c,d),f=a.createVertexArray(),g=a.createBuffer(),h=a.createBuffer(),i=a.createBuffer(),j=a.createBuffer(),k=a.createBuffer(),l=a.createBuffer();return e&&f&&g&&h&&i&&j&&k&&l?(a.bindVertexArray(f),a.bindBuffer(a.ARRAY_BUFFER,g),a.bufferData(a.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0),(0,b.a)(a,1,h,4),(0,b.a)(a,2,i,4),(0,b.a)(a,3,j,4),(0,b.a)(a,4,k,1),(0,b.a)(a,5,l,1),a.bindVertexArray(null),this.scatter={program:e,vao:f,quadVbo:g,posRadRotVbo:h,fillVbo:i,strokeVbo:j,symbolVbo:k,groupVbo:l,uCanvasSize:a.getUniformLocation(e,"uCanvasSize"),uMargin:a.getUniformLocation(e,"uMargin"),uInnerSize:a.getUniformLocation(e,"uInnerSize"),uZoom:a.getUniformLocation(e,"uZoom"),uClip:a.getUniformLocation(e,"uClip"),uStrokeWidth:a.getUniformLocation(e,"uStrokeWidth"),uBrushRect:a.getUniformLocation(e,"uBrushRect"),uHighlight:a.getUniformLocation(e,"uHighlight"),uMarkHover:a.getUniformLocation(e,"uMarkHover")},this.scatter):null},"r",0,function(a){a.releaseResources((b,c)=>{a.scatter&&(b.deleteBuffer(a.scatter.quadVbo),b.deleteBuffer(a.scatter.posRadRotVbo),b.deleteBuffer(a.scatter.fillVbo),b.deleteBuffer(a.scatter.strokeVbo),b.deleteBuffer(a.scatter.symbolVbo),b.deleteBuffer(a.scatter.groupVbo),b.deleteVertexArray(a.scatter.vao),c&&b.deleteProgram(a.scatter.program))})},"t",0,{circle:0,rect:1,roundRect:2,triangle:3,diamond:4,pin:5,arrow:6,cross:7,star:8}])},73662,a=>{var b,c={alpha:!0,antialias:!0,premultipliedAlpha:!0,preserveDrawingBuffer:!1},d=new class{#a=null;#b=null;#c=new Map;#d=new Set;#e=!1;#f=a=>{this.handleContextLost(a)};#g=()=>{this.handleContextRestored()};get canvas(){return this.#a}get isContextLost(){return this.#e}get isAvailable(){return!this.#e&&null!==this.#b&&!("function"==typeof this.#b.isContextLost&&this.#b.isContextLost())}getStats(){return{activeSurfaces:this.#d.size,cachedPrograms:this.#c.size,hasContext:null!==this.#b,isContextLost:this.#e}}acquire(a){if(typeof document>"u")return null;if(!this.#b&&!this.#e){let a=this.#a??document.createElement("canvas"),b=a.getContext("webgl2",c);if(!b)return null;this.#a||=(a.addEventListener("webglcontextlost",this.#f,!1),a.addEventListener("webglcontextrestored",this.#g,!1),a),this.#b=b}return(this.#b||this.#e)&&this.#d.add(a),this.#b}release(a){if(this.#d.delete(a),this.#d.size>0)return;let b=this.#b,c=this.#e||null!==b&&"function"==typeof b.isContextLost&&b.isContextLost();if(b&&!c)for(let a of this.#c.values())b.deleteProgram(a);this.#c.clear(),this.#a&&(this.#a.removeEventListener("webglcontextlost",this.#f),this.#a.removeEventListener("webglcontextrestored",this.#g),this.#a.width=0,this.#a.height=0),this.#a=null,this.#b=null,this.#e=!1}getOrCreateProgram(a,b,c,d){let e=this.#b;if(!e||!this.isAvailable)return null;let f=this.#c.get(a);if(f)return f;let g=d(e,b,c);return g&&this.#c.set(a,g),g}beginFrame(a,b){let c=this.#b,d=this.#a;if(!c||!d||!this.isAvailable)return;let e=Math.max(1,a),f=Math.max(1,b);d.width<e&&(d.width=e),d.height<f&&(d.height=f);let g=d.height-f;c.viewport(0,g,e,f),(d.width!==e||d.height!==f)&&"function"==typeof c.scissor&&void 0!==c.SCISSOR_TEST&&(c.enable(c.SCISSOR_TEST),c.scissor(0,g,e,f))}presentFrame(a,b,c){let d=this.#b,e=this.#a;if(d&&"function"==typeof d.scissor&&void 0!==d.SCISSOR_TEST&&d.disable(d.SCISSOR_TEST),!e||!this.isAvailable)return;let f=Math.max(1,b),g=Math.max(1,c);a.clearRect(0,0,f,g),a.drawImage(e,0,0,f,g,0,0,f,g)}handleContextLost(a){if(a?.preventDefault(),!this.#e)for(let a of(this.#e=!0,this.#c.clear(),this.#d))a.onContextLost()}handleContextRestored(){if(this.#a)for(let a of(this.#e=!1,this.#c.clear(),this.#b=this.#a.getContext("webgl2",c),this.#d))a.onContextRestored(this.#b)}reset(){for(let a of Array.from(this.#d))this.release(a);0===this.#d.size&&(this.#b||this.#a)&&this.release({onContextLost:()=>void 0,onContextRestored:()=>void 0})}};function e(a,b,c){let d=a.createShader(b);return d?(a.shaderSource(d,c),a.compileShader(d),a.getShaderParameter(d,a.COMPILE_STATUS)?d:(a.deleteShader(d),null)):null}function f(a,b,c){let d=e(a,a.VERTEX_SHADER,b),f=e(a,a.FRAGMENT_SHADER,c);if(!d||!f)return d&&a.deleteShader(d),f&&a.deleteShader(f),null;let g=a.createProgram();return g?(a.attachShader(g,d),a.attachShader(g,f),a.linkProgram(g),a.deleteShader(d),a.deleteShader(f),a.getProgramParameter(g,a.LINK_STATUS)?g:(a.deleteProgram(g),null)):(a.deleteShader(d),a.deleteShader(f),null)}var g=()=>!1,h=class{#a;#b;#c;gl=null;#d=null;#e=!1;#f=1;#g=1;scatter=null;heatmap=null;lineArea=null;lineSeg=null;sankey=null;sankeyLinksOnTop=!1;sunburst=null;hoveredSunburstArc=-1;dims={width:0,height:0,marginLeft:0,marginTop:0,innerWidth:0,innerHeight:0};transform={k:1,x:0,y:0};barSvgPaints=[];lastMode=null;drawModes={};#h=[];renderScatterLayer=g;renderHeatmapLayer=g;renderTreemapLayer=g;renderSunburstLayer=g;renderBarLayer=g;renderRects=g;renderGroupedLineBuffers=g;renderLineLayer=g;renderSankeyLayer=g;renderTreeLayer=()=>null;lastCount=0;lastLinkCount=0;lastNodeCount=0;lineAreaCount=0;lineSegCount=0;linePointCount=0;linePointStrokeWidth=2.2;treeLinksOnTop=!1;lastClip=!1;lastBlendMode="normal";brushRect=[0,0,0,0];hoveredIndex=-1;markHover=[-1,0];focusedGroup=-1;dimAlpha=.22;groupNameToIndex=new Map;#i=!1;#j=!1;#k;#l;#m;constructor(a,b,c){let e=a.querySelector(".mc-chart-webgl"),f=e??document.createElement("canvas");e||(f.className="mc-chart-webgl",f.setAttribute("part","webgl-canvas"),f.setAttribute("aria-hidden","true"),f.hidden=!0,f.style.cssText="position:absolute;inset:0;pointer-events:none;z-index:0;",b.style.position="relative",b.style.zIndex="1",a.insertBefore(f,b)),this.#a=f,this.#b=b,this.#c=a;let g=()=>{this.scatter=null,this.heatmap=null,this.sankey=null,this.sunburst=null,this.lineArea=null,this.lineSeg=null};this.#k={onContextLost:()=>{this.#i=!0,g()},onContextRestored:a=>{this.#j||(this.#i=!1,this.gl=a,c?.())}};let h=f.getContext("2d");if(h&&"function"==typeof h.drawImage&&"function"==typeof h.clearRect){let a=d.acquire(this.#k);a&&(this.#e=!0,this.#d=h,this.gl=a)}else this.gl=f.getContext("webgl2",{alpha:!0,antialias:!0,premultipliedAlpha:!0,preserveDrawingBuffer:!1});this.#l=a=>{this.#e?d.handleContextLost(a):(a.preventDefault(),this.#i=!0,g())},this.#m=()=>{this.#j||(this.#e?d.handleContextRestored():(this.#i=!1,this.gl=this.#a.getContext("webgl2",{alpha:!0,antialias:!0,premultipliedAlpha:!0,preserveDrawingBuffer:!1}),c?.()))},this.gl&&(f.addEventListener("webglcontextlost",this.#l,!1),f.addEventListener("webglcontextrestored",this.#m,!1))}get isAvailable(){return!this.#j&&!this.#i&&null!==this.gl&&!("function"==typeof this.gl.isContextLost&&this.gl.isContextLost())}get isContextLost(){return this.#i}activate(a,b,c,d,e){this.gl&&this.isAvailable&&(this.dims={width:a.width,height:a.height,marginLeft:a.margin.left,marginTop:a.margin.top,innerWidth:a.innerWidth,innerHeight:a.innerHeight},this.#b=c,d&&(this.#c=d),this.#n(),this.#a.hidden=!1,c.style.background="transparent",d&&(d.style.background=b.background),this.transform={k:Number.isFinite(e.k)?e.k:1,x:Number.isFinite(e.x)?e.x:0,y:Number.isFinite(e.y)?e.y:0})}#n(){let a=this.gl;if(!a||!this.isAvailable)return;let b=Math.max(1,Math.min(3,"u">typeof window&&Number.isFinite(window.devicePixelRatio)?window.devicePixelRatio:1)),c=0,d=0,e=this.dims.width,f=this.dims.height,g=this.#b.getBoundingClientRect?.(),h=this.#c.getBoundingClientRect?.();if(g&&h&&g.width>0&&g.height>0&&this.dims.width>0&&this.dims.height>0){let a=Math.min(g.width/this.dims.width,g.height/this.dims.height);e=this.dims.width*a,f=this.dims.height*a,c=g.left-h.left+(g.width-e)/2,d=g.top-h.top+(g.height-f)/2}let i=Math.max(1,Math.round(e*b)),j=Math.max(1,Math.round(f*b));this.#f=i,this.#g=j,this.#a.width!==i&&(this.#a.width=i),this.#a.height!==j&&(this.#a.height=j),this.#a.style.left=`${c}px`,this.#a.style.top=`${d}px`,this.#a.style.width=`${e}px`,this.#a.style.height=`${f}px`,this.#e||a.viewport(0,0,i,j)}deactivate(a,b,c){this.barSvgPaints=[],this.brushRect=[0,0,0,0],this.hoveredIndex=-1,this.markHover[0]=-1,this.focusedGroup=-1,this.dimAlpha=.22,this.clear(),this.#a.hidden=!0,b.style.background=a.background,c&&(c.style.background="")}setTransform(a){this.transform={k:Number.isFinite(a.k)?a.k:1,x:Number.isFinite(a.x)?a.x:0,y:Number.isFinite(a.y)?a.y:0},this.#o(!0)}setBrushRect(a){let b=a&&Number.isFinite(a.x0)&&Number.isFinite(a.y0)&&Number.isFinite(a.x1)&&Number.isFinite(a.y1)&&a.x1>a.x0&&a.y1>a.y0?[a.x0,a.y0,a.x1,a.y1]:[0,0,0,0];(b[0]!==this.brushRect[0]||b[1]!==this.brushRect[1]||b[2]!==this.brushRect[2]||b[3]!==this.brushRect[3])&&(this.brushRect=b,this.#o(!1))}setHighlightState(a){let b=a?.hoveredIndex!==void 0&&null!==a.hoveredIndex&&Number.isFinite(a.hoveredIndex)&&a.hoveredIndex>=0?Math.trunc(a.hoveredIndex):-1,c=-1;if(a?.focusedGroup!==void 0&&null!==a.focusedGroup&&Number.isFinite(a.focusedGroup)&&a.focusedGroup>=0)c=Math.trunc(a.focusedGroup);else if(a?.focusedGroupId){let b=this.groupNameToIndex.get(a.focusedGroupId);void 0!==b&&(c=b)}let d=a?.dimAlpha!==void 0&&Number.isFinite(a.dimAlpha)?Math.max(.05,Math.min(1,a.dimAlpha)):.22;(b!==this.hoveredIndex||c!==this.focusedGroup||d!==this.dimAlpha)&&(this.hoveredIndex=b,this.focusedGroup=c,this.dimAlpha=d,this.#o(!1))}redraw(){this.#o(!0)}#o(a){this.isAvailable&&this.lastMode&&0!==this.lastCount&&(a&&this.#n(),this.drawModes[this.lastMode]?.call(this))}destroy(){if(this.#j)return;this.#j=!0,this.#a.removeEventListener("webglcontextlost",this.#l),this.#a.removeEventListener("webglcontextrestored",this.#m);let a=this.gl,b=!this.#e;if(a&&!("function"==typeof a.isContextLost&&a.isContextLost()))for(let c of this.#h)c(a,b);this.#e&&d.release(this.#k),this.barSvgPaints=[],this.scatter=null,this.heatmap=null,this.sankey=null,this.sunburst=null,this.lineArea=null,this.lineSeg=null,this.gl=null,this.#d=null,this.#e=!1,this.#a.remove()}clear(){let a=this.gl;a&&this.isAvailable&&(this.lastCount=0,this.lastLinkCount=0,this.lastNodeCount=0,this.lineAreaCount=0,this.lineSegCount=0,this.linePointCount=0,this.#e&&this.#d?this.#d.clearRect(0,0,this.#f,this.#g):(a.clearColor(0,0,0,0),a.clear(a.COLOR_BUFFER_BIT)))}beginDraw(a,b){this.#e&&d.beginFrame(this.#f,this.#g),a.disable(a.DEPTH_TEST),this.#p(a,b),a.clearColor(0,0,0,0),a.clear(a.COLOR_BUFFER_BIT)}endDraw(){this.#e&&this.#d&&d.presentFrame(this.#d,this.#f,this.#g)}acquireProgram(a,b,c,e){return this.#e?d.getOrCreateProgram(a,c,e,f):f(b,c,e)}#p(a,b){a.enable(a.BLEND),a.blendEquation(a.FUNC_ADD),"multiply"===b?a.blendFuncSeparate(a.DST_COLOR,a.ONE_MINUS_SRC_ALPHA,a.ONE,a.ONE_MINUS_SRC_ALPHA):"screen"===b?a.blendFuncSeparate(a.ONE,a.ONE_MINUS_SRC_COLOR,a.ONE,a.ONE_MINUS_SRC_ALPHA):"lighter"===b?a.blendFuncSeparate(a.SRC_ALPHA,a.ONE,a.ONE,a.ONE_MINUS_SRC_ALPHA):a.blendFuncSeparate(a.SRC_ALPHA,a.ONE_MINUS_SRC_ALPHA,a.ONE,a.ONE_MINUS_SRC_ALPHA)}setMarkHover(a,b){(a!==this.markHover[0]||b!==this.markHover[1])&&(this.markHover=[a,b],this.#o(!1))}applyInteractionUniforms(a,b){if(null!=b.uMarkHover){let[c,d]=this.markHover,e="sankey"!==this.lastMode;a.uniform2f(b.uMarkHover,e?c:-1,d)}"function"==typeof a.uniform4f&&a.uniform4f(b.uBrushRect,this.brushRect[0],this.brushRect[1],this.brushRect[2],this.brushRect[3]),a.uniform3f(b.uHighlight,this.hoveredIndex,this.focusedGroup,this.dimAlpha)}releaseResources(a){this.#h.push(a)}};function i(a){let b=a.trim();if(b.startsWith("#")){let a=b.slice(1);if(3===a.length||4===a.length)return[Number.parseInt(a[0]+a[0],16),Number.parseInt(a[1]+a[1],16),Number.parseInt(a[2]+a[2],16)];if(6===a.length||8===a.length)return[Number.parseInt(a.slice(0,2),16),Number.parseInt(a.slice(2,4),16),Number.parseInt(a.slice(4,6),16)]}let c=/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?=[\s/,)])/i.exec(b);if(c)return[+c[1],+c[2],+c[3]];let d=/^hsla?\(\s*([\d.]+)(?:deg)?[,\s]+([\d.]+)%[,\s]+([\d.]+)%/i.exec(b);if(d){let a=(d[1]%360+360)%360/60,b=d[2]/100,c=d[3]/100,e=(1-Math.abs(2*c-1))*b,f=e*(1-Math.abs(a%2-1)),g=c-e/2,[h,i,j]=a<1?[e,f,0]:a<2?[f,e,0]:a<3?[0,e,f]:a<4?[0,f,e]:a<5?[f,0,e]:[e,0,f];return[Math.round((h+g)*255),Math.round((i+g)*255),Math.round((j+g)*255)]}}a.s(["a",0,function(a,b,c,d){a.bindBuffer(a.ARRAY_BUFFER,c),a.enableVertexAttribArray(b),a.vertexAttribPointer(b,d,a.FLOAT,!1,0,0),a.vertexAttribDivisor(b,1)},"i",0,function(...a){return(b,c,d)=>{let e=new h(b,c,d);if(!e.isAvailable)return e.destroy(),null;for(let b of a)b(e);return e}},"n",0,function(a,b){let c=a.get(b);return void 0===c&&(c=a.size,a.set(b,c)),c},"r",0,function(a,c,d=1){let e=1===d?a:`${a}|${d}`,f=c.get(e);if(f)return f;let g=c.get(a);if(!g){let d=a.trim(),e=d.toLowerCase();if("transparent"===e||"none"===e)g=[0,0,0,0];else{var h;let a=i(d);a||=(h=d,void 0===b&&"u">typeof document&&(b=document.createElement("canvas").getContext("2d")),i(d=b?(b.fillStyle="#64748b",b.fillStyle=h,b.fillStyle):h)??[100,116,139]),g=[a[0]/255,a[1]/255,a[2]/255,function(a){let b=a.trim();if("transparent"===b.toLowerCase())return 0;if(b.startsWith("#"))return 5===b.length?Number.parseInt(b[4].repeat(2),16)/255:9===b.length?Number.parseInt(b.slice(-2),16)/255:1;let c=b.indexOf("/");if(c>=0){let a=b.slice(c+1).replace(")","").trim(),d=Number.parseFloat(a);if(Number.isFinite(d))return Math.max(0,Math.min(1,a.includes("%")?d/100:d))}let d=b.split(",");if(d.length>=4){let a=d[3].replace(")","").trim(),b=Number.parseFloat(a);if(Number.isFinite(b))return Math.max(0,Math.min(1,a.includes("%")?b/100:b))}return 1}(d)]}c.set(a,g)}if(1===d)return g;let j=[g[0],g[1],g[2],Math.max(0,Math.min(1,g[3]*d))];return c.set(e,j),j},"t",0,"http://www.w3.org/2000/svg"])}]);})()