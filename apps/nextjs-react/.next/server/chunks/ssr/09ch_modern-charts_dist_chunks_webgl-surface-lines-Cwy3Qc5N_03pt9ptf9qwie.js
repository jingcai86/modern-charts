module.exports=[56477,a=>{"use strict";var b=a.i(19580),c=a.i(5999),d=`#version 300 es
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
`;function h(a){if(this.linePointCount>0&&this.scatter){let b=this.scatter;a.useProgram(b.program),a.uniform2f(b.uCanvasSize,this.dims.width,this.dims.height),a.uniform2f(b.uMargin,this.dims.marginLeft,this.dims.marginTop),a.uniform2f(b.uInnerSize,this.dims.innerWidth,this.dims.innerHeight),a.uniform3f(b.uZoom,this.transform.x,this.transform.y,this.transform.k),a.uniform1f(b.uClip,0),a.uniform1f(b.uStrokeWidth,this.linePointStrokeWidth),this.applyInteractionUniforms(a,b),a.bindVertexArray(b.vao),a.drawArraysInstanced(a.TRIANGLES,0,6,this.linePointCount),a.bindVertexArray(null)}}function i(a){if(this.lineSegCount>0&&this.lineSeg){let b=this.lineSeg;a.useProgram(b.program),a.uniform2f(b.uCanvasSize,this.dims.width,this.dims.height),a.uniform2f(b.uMargin,this.dims.marginLeft,this.dims.marginTop),a.uniform3f(b.uZoom,this.transform.x,this.transform.y,this.transform.k),this.applyInteractionUniforms(a,b),a.bindVertexArray(b.vao),a.drawArraysInstanced(a.TRIANGLES,0,6,this.lineSegCount),a.bindVertexArray(null)}}function j(){let a=this.gl;if(a&&this.isAvailable){if(this.beginDraw(a,"normal"),this.lineAreaCount>0&&this.lineArea){let b=this.lineArea;a.useProgram(b.program),a.uniform2f(b.uCanvasSize,this.dims.width,this.dims.height),a.uniform2f(b.uMargin,this.dims.marginLeft,this.dims.marginTop),a.uniform3f(b.uZoom,this.transform.x,this.transform.y,this.transform.k),this.applyInteractionUniforms(a,b),a.bindVertexArray(b.vao),a.drawArraysInstanced(a.TRIANGLES,0,6,this.lineAreaCount),a.bindVertexArray(null)}"tree"===this.lastMode&&this.treeLinksOnTop?(h.call(this,a),i.call(this,a)):(i.call(this,a),h.call(this,a)),this.endDraw()}}function k(a){if(this.lineArea)return this.lineArea;let b=this.acquireProgram("lineArea",a,d,e),f=a.createVertexArray(),g=a.createBuffer(),h=a.createBuffer(),i=a.createBuffer(),j=a.createBuffer(),k=a.createBuffer(),l=a.createBuffer(),m=a.createBuffer();return b&&f&&g&&h&&i&&j&&k&&l&&m?(a.bindVertexArray(f),a.bindBuffer(a.ARRAY_BUFFER,g),a.bufferData(a.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,0,1,1,0,1,1]),a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0),(0,c.a)(a,1,h,4),(0,c.a)(a,2,i,4),(0,c.a)(a,3,j,4),(0,c.a)(a,4,k,1),(0,c.a)(a,5,l,4),(0,c.a)(a,6,m,2),a.bindVertexArray(null),this.lineArea={program:b,vao:f,quadVbo:g,topVbo:h,botAlphaVbo:i,colorVbo:j,groupVbo:k,clipBoundsVbo:l,gradYVbo:m,uCanvasSize:a.getUniformLocation(b,"uCanvasSize"),uMargin:a.getUniformLocation(b,"uMargin"),uZoom:a.getUniformLocation(b,"uZoom"),uBrushRect:a.getUniformLocation(b,"uBrushRect"),uHighlight:a.getUniformLocation(b,"uHighlight")},this.lineArea):null}function l(a){if(this.lineSeg)return this.lineSeg;let b=this.acquireProgram("lineSeg",a,f,g),d=a.createVertexArray(),e=a.createBuffer(),h=a.createBuffer(),i=a.createBuffer(),j=a.createBuffer(),k=a.createBuffer(),l=a.createBuffer();return b&&d&&e&&h&&i&&j&&k&&l?(a.bindVertexArray(d),a.bindBuffer(a.ARRAY_BUFFER,e),a.bufferData(a.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0),(0,c.a)(a,1,h,4),(0,c.a)(a,2,i,4),(0,c.a)(a,3,j,4),(0,c.a)(a,4,k,1),(0,c.a)(a,5,l,4),a.bindVertexArray(null),this.lineSeg={program:b,vao:d,quadVbo:e,pointsVbo:h,colorVbo:i,styleVbo:j,groupVbo:k,clipBoundsVbo:l,uCanvasSize:a.getUniformLocation(b,"uCanvasSize"),uMargin:a.getUniformLocation(b,"uMargin"),uZoom:a.getUniformLocation(b,"uZoom"),uBrushRect:a.getUniformLocation(b,"uBrushRect"),uHighlight:a.getUniformLocation(b,"uHighlight")},this.lineSeg):null}function m(a){let c=this.gl,d=a.areaCount>0?k.call(this,c):null;if(a.areaCount>0&&!d)return!1;let e=a.segCount>0?l.call(this,c):null;if(a.segCount>0&&!e)return!1;let f=a.pointCount>0?b.n.call(this,c):null;if(a.pointCount>0&&!f)return!1;if(this.lastMode="line",this.markHover[0]=-1,this.lineAreaCount=a.areaCount,this.lineSegCount=a.segCount,this.linePointCount=a.pointCount,this.linePointStrokeWidth=a.pointStrokeWidth,this.lastCount=a.areaCount+a.segCount+a.pointCount,this.lastClip=!1,this.lastBlendMode="normal",0===this.lastCount)return this.clear(),!0;let g=new Map;for(let b=0;b<a.groupNames.length;b++)g.set(a.groupNames[b],b);return this.groupNameToIndex=g,d&&a.areaCount>0&&(c.bindVertexArray(d.vao),c.bindBuffer(c.ARRAY_BUFFER,d.topVbo),c.bufferData(c.ARRAY_BUFFER,a.areaTop,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,d.botAlphaVbo),c.bufferData(c.ARRAY_BUFFER,a.areaBotAlpha,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,d.colorVbo),c.bufferData(c.ARRAY_BUFFER,a.areaColor,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,d.groupVbo),c.bufferData(c.ARRAY_BUFFER,a.areaGroup,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,d.clipBoundsVbo),c.bufferData(c.ARRAY_BUFFER,a.areaClipBounds,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,d.gradYVbo),c.bufferData(c.ARRAY_BUFFER,a.areaGradY,c.DYNAMIC_DRAW),c.bindVertexArray(null)),e&&a.segCount>0&&(c.bindVertexArray(e.vao),c.bindBuffer(c.ARRAY_BUFFER,e.pointsVbo),c.bufferData(c.ARRAY_BUFFER,a.segPoints,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,e.colorVbo),c.bufferData(c.ARRAY_BUFFER,a.segColor,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,e.styleVbo),c.bufferData(c.ARRAY_BUFFER,a.segStyle,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,e.groupVbo),c.bufferData(c.ARRAY_BUFFER,a.segGroup,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,e.clipBoundsVbo),c.bufferData(c.ARRAY_BUFFER,a.segClipBounds,c.DYNAMIC_DRAW),c.bindVertexArray(null)),f&&a.pointCount>0&&(c.bindVertexArray(f.vao),c.bindBuffer(c.ARRAY_BUFFER,f.posRadRotVbo),c.bufferData(c.ARRAY_BUFFER,a.pointPosRadRot,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,f.fillVbo),c.bufferData(c.ARRAY_BUFFER,a.pointFill,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,f.strokeVbo),c.bufferData(c.ARRAY_BUFFER,a.pointStroke,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,f.symbolVbo),c.bufferData(c.ARRAY_BUFFER,a.pointSymbol,c.DYNAMIC_DRAW),c.bindBuffer(c.ARRAY_BUFFER,f.groupVbo),c.bufferData(c.ARRAY_BUFFER,a.pointGroup,c.DYNAMIC_DRAW),c.bindVertexArray(null)),j.call(this),!0}function n(a){return this.isAvailable&&m.call(this,a(c.r))}a.s(["i",0,m,"n",0,l,"r",0,function(a){a.renderGroupedLineBuffers=n,a.drawModes.line=j,a.releaseResources((b,c)=>{a.lineArea&&(b.deleteBuffer(a.lineArea.quadVbo),b.deleteBuffer(a.lineArea.topVbo),b.deleteBuffer(a.lineArea.botAlphaVbo),b.deleteBuffer(a.lineArea.colorVbo),b.deleteBuffer(a.lineArea.groupVbo),b.deleteBuffer(a.lineArea.clipBoundsVbo),b.deleteBuffer(a.lineArea.gradYVbo),b.deleteVertexArray(a.lineArea.vao),c&&b.deleteProgram(a.lineArea.program)),a.lineSeg&&(b.deleteBuffer(a.lineSeg.quadVbo),b.deleteBuffer(a.lineSeg.pointsVbo),b.deleteBuffer(a.lineSeg.colorVbo),b.deleteBuffer(a.lineSeg.styleVbo),b.deleteBuffer(a.lineSeg.groupVbo),b.deleteBuffer(a.lineSeg.clipBoundsVbo),b.deleteVertexArray(a.lineSeg.vao),c&&b.deleteProgram(a.lineSeg.program))})},"t",0,j])}];

//# sourceMappingURL=09ch_modern-charts_dist_chunks_webgl-surface-lines-Cwy3Qc5N_03pt9ptf9qwie.js.map