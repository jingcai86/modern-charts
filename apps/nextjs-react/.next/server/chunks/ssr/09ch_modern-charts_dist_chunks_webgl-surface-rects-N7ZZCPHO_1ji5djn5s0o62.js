module.exports=[9271,a=>{"use strict";var b=a.i(5999),c=`#version 300 es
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
`,d=`#version 300 es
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
`;function e(a){if(this.heatmap)return this.heatmap;let e=this.acquireProgram("heatmap",a,c,d),f=a.createVertexArray(),g=a.createBuffer(),h=a.createBuffer(),i=a.createBuffer(),j=a.createBuffer(),k=a.createBuffer();return e&&f&&g&&h&&i&&j&&k?(a.bindVertexArray(f),a.bindBuffer(a.ARRAY_BUFFER,g),a.bufferData(a.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,0,1,1,0,1,1]),a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0),(0,b.a)(a,1,h,4),(0,b.a)(a,2,i,4),(0,b.a)(a,3,j,2),(0,b.a)(a,4,k,1),a.bindVertexArray(null),this.heatmap={program:e,vao:f,quadVbo:g,rectVbo:h,fillVbo:i,cornerShapeVbo:j,groupVbo:k,uCanvasSize:a.getUniformLocation(e,"uCanvasSize"),uMargin:a.getUniformLocation(e,"uMargin"),uZoom:a.getUniformLocation(e,"uZoom"),uBrushRect:a.getUniformLocation(e,"uBrushRect"),uHighlight:a.getUniformLocation(e,"uHighlight"),uMarkHover:a.getUniformLocation(e,"uMarkHover")},this.heatmap):null}function f(a,b,c,d,e,f){a.bindVertexArray(b.vao),a.bindBuffer(a.ARRAY_BUFFER,b.rectVbo),a.bufferData(a.ARRAY_BUFFER,c,a.DYNAMIC_DRAW),a.bindBuffer(a.ARRAY_BUFFER,b.fillVbo),a.bufferData(a.ARRAY_BUFFER,d,a.DYNAMIC_DRAW),a.bindBuffer(a.ARRAY_BUFFER,b.cornerShapeVbo),a.bufferData(a.ARRAY_BUFFER,e,a.DYNAMIC_DRAW),a.bindBuffer(a.ARRAY_BUFFER,b.groupVbo),a.bufferData(a.ARRAY_BUFFER,f,a.DYNAMIC_DRAW),a.bindVertexArray(null)}function g(){let a=this.gl,b=this.heatmap;a&&b&&this.isAvailable&&(this.beginDraw(a,"normal"),a.useProgram(b.program),a.uniform2f(b.uCanvasSize,this.dims.width,this.dims.height),a.uniform2f(b.uMargin,this.dims.marginLeft,this.dims.marginTop),a.uniform3f(b.uZoom,this.transform.x,this.transform.y,this.transform.k),this.applyInteractionUniforms(a,b),a.bindVertexArray(b.vao),a.drawArraysInstanced(a.TRIANGLES,0,6,this.lastCount),a.bindVertexArray(null),this.endDraw())}function h(a){if(!this.isAvailable)return!1;let c=this.gl,d=e.call(this,c);if(!d)return!1;let h=new Map,i=a(a=>(0,b.r)(a,h));return this.lastMode="heatmap",this.lastCount=i.groups.length,this.markHover[0]=-1,this.groupNameToIndex=i.groupMap,i.groups.length>0?(f.call(this,c,d,i.rects,i.fills,i.corners,i.groups),g.call(this)):this.clear(),!0}a.s(["i",0,f,"n",0,e,"r",0,function(a){a.renderRects=h,a.drawModes.heatmap=g,a.releaseResources((b,c)=>{a.heatmap&&(b.deleteBuffer(a.heatmap.quadVbo),b.deleteBuffer(a.heatmap.rectVbo),b.deleteBuffer(a.heatmap.fillVbo),b.deleteBuffer(a.heatmap.cornerShapeVbo),b.deleteBuffer(a.heatmap.groupVbo),b.deleteVertexArray(a.heatmap.vao),c&&b.deleteProgram(a.heatmap.program))})},"t",0,g])}];

//# sourceMappingURL=09ch_modern-charts_dist_chunks_webgl-surface-rects-N7ZZCPHO_1ji5djn5s0o62.js.map