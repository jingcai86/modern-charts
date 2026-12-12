(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,85539,a=>{var b=a.i(89346),c=a.i(73662),d=a.i(5096),e=a.i(91488),f=a.i(62748),g=`#version 300 es
precision highp float;

layout(location = 0) in vec2 aRibbonUV;
layout(location = 1) in vec4 aEndpoints;
layout(location = 2) in vec3 aParams;
layout(location = 3) in vec4 aSourceColor;
layout(location = 4) in vec4 aTargetColor;

uniform vec2 uCanvasSize;
uniform vec2 uMargin;
uniform vec3 uZoom;

out vec4 vColor;
out float vEdgeDist;
out float vHalfWidth;

void main() {
  float t = aRibbonUV.x;
  float v = aRibbonUV.y;
  float u = 1.0 - t;

  float width = max(0.5, aParams.x);
  float c = aParams.y;
  float isVert = aParams.z;

  float sMajor = 3.0 * u * u * t * c + 3.0 * u * t * t * (1.0 - c) + t * t * t;
  float sMinor = 3.0 * u * t * t + t * t * t;

  float aaPad = 1.0 / max(0.25, uZoom.z);
  float halfW = width * 0.5;
  float offset = v * (halfW + aaPad);

  vec2 plotPos;
  if (isVert > 0.5) {
    plotPos = vec2(
      mix(aEndpoints.x, aEndpoints.z, sMinor) + offset,
      mix(aEndpoints.y, aEndpoints.w, sMajor)
    );
  } else {
    plotPos = vec2(
      mix(aEndpoints.x, aEndpoints.z, sMajor),
      mix(aEndpoints.y, aEndpoints.w, sMinor) + offset
    );
  }

  vec2 screenPos = (plotPos + uMargin) * uZoom.z + uZoom.xy;
  vec2 clipPos = vec2(
    (screenPos.x / max(1.0, uCanvasSize.x)) * 2.0 - 1.0,
    1.0 - (screenPos.y / max(1.0, uCanvasSize.y)) * 2.0
  );

  gl_Position = vec4(clipPos, 0.0, 1.0);
  vColor = mix(aSourceColor, aTargetColor, sMajor);
  vEdgeDist = offset;
  vHalfWidth = halfW;
}
`,h=`#version 300 es
precision highp float;

in vec4 vColor;
in float vEdgeDist;
in float vHalfWidth;

out vec4 outColor;

void main() {
  float d = abs(vEdgeDist) - vHalfWidth;
  float aa = max(fwidth(d), 0.5);
  float edgeAlpha = 1.0 - smoothstep(-aa, aa, d);
  float alpha = vColor.a * edgeAlpha;
  if (alpha <= 0.002) discard;
  outColor = vec4(vColor.rgb, alpha);
}
`;function i(a,b){if(a<=0)return 0;if(a>=1)return 1;let c=0,d=1;for(let e=0;e<18;e++){let e=(c+d)*.5;(function(a,b){let c=1-a;return 3*c*c*a*b+3*c*a*a*(1-b)+a*a*a})(e,b)<a?c=e:d=e}return(c+d)*.5}function j(a,b,c){for(let d=a.length-1;d>=0;d--){let e=a[d];if(function(a,b,c){let d=Math.max(4,a.x1-a.x0),e=Math.max(4,a.y1-a.y0),f=b-a.x0,g=c-a.y0;if(f<0||g<0||f>d||g>e)return!1;let h=Math.min(d,e)/2;if(h<3)return!0;let i=Math.min(a.borderRadius,h),j=Math.max(0,i-f,f-(d-i)),k=Math.max(0,i-g,g-(e-i));return j*j+k*k<=i*i}(e,b,c))return{kind:"node",id:e.id,node:e}}return null}function k(a,b,c){for(let d=a.length-1;d>=0;d--){let e=a[d];if(function(a,b,c){let d=.5*a.width;if(a.isVertical){let e=Math.min(a.sy,a.ty),f=Math.max(a.sy,a.ty);if(c<e||c>f)return!1;let g=Math.min(a.sx,a.tx)-d,h=Math.max(a.sx,a.tx)+d;if(b<g||b>h)return!1;let j=a.ty-a.sy,k=i(Math.abs(j)>1e-6?(c-a.sy)/j:.5,a.curveness);return Math.abs(b-(a.sx+(a.tx-a.sx)*(3*(1-k)*k*k+k*k*k)))<=d}let e=Math.min(a.sx,a.tx),f=Math.max(a.sx,a.tx);if(b<e||b>f)return!1;let g=Math.min(a.sy,a.ty)-d,h=Math.max(a.sy,a.ty)+d;if(c<g||c>h)return!1;let j=a.tx-a.sx,k=i(Math.abs(j)>1e-6?(b-a.sx)/j:.5,a.curveness);return Math.abs(c-(a.sy+(a.ty-a.sy)*(3*(1-k)*k*k+k*k*k)))<=d}(e,b,c))return{kind:"link",id:e.id,link:e}}return null}function l(a){return{target:"sankeyNode",category:"item",id:a.id,data:{id:a.id,name:a.name,column:a.column,value:a.value,index:a.index,count:a.totalNodes,color:a.color,bounds:{x:a.x0,y:a.y0,width:Math.max(4,a.x1-a.x0),height:Math.max(4,a.y1-a.y0)}}}}function m(a){return{target:"sankeyLink",category:"item",id:a.id,data:{id:a.id,source:a.source.id,sourceName:a.source.name,target:a.target.id,targetName:a.target.name,value:a.value,index:a.index,count:a.totalLinks,width:a.width,color:a.source.color}}}var n=(0,b.t)({createWebGL2ChartSurface:()=>w,installSankeyRenderer:()=>v}),o={renderLinks:!0,renderNodes:!0};function p(a){let b=this.sankey;b&&0!==this.lastLinkCount&&(a.useProgram(b.program),a.uniform2f(b.uCanvasSize,this.dims.width,this.dims.height),a.uniform2f(b.uMargin,this.dims.marginLeft,this.dims.marginTop),a.uniform3f(b.uZoom,this.transform.x,this.transform.y,this.transform.k),a.bindVertexArray(b.vao),a.drawArraysInstanced(a.TRIANGLES,0,144,this.lastLinkCount),a.bindVertexArray(null))}function q(a){let b=this.heatmap;b&&0!==this.lastNodeCount&&(a.useProgram(b.program),a.uniform2f(b.uCanvasSize,this.dims.width,this.dims.height),a.uniform2f(b.uMargin,this.dims.marginLeft,this.dims.marginTop),a.uniform3f(b.uZoom,this.transform.x,this.transform.y,this.transform.k),this.applyInteractionUniforms(a,b),a.bindVertexArray(b.vao),a.drawArraysInstanced(a.TRIANGLES,0,6,this.lastNodeCount),a.bindVertexArray(null))}function r(){let a=this.gl;a&&this.isAvailable&&(this.beginDraw(a,"normal"),this.sankeyLinksOnTop?(q.call(this,a),p.call(this,a)):(p.call(this,a),q.call(this,a)),this.endDraw())}function s(a,b,c){let d=this.gl;if(!d||!this.isAvailable||"sankey"!==this.lastMode)return;let{linkSourceColors:e,linkTargetColors:g,nodeColors:h}=function(a,b,c){if(!c)return{linkSourceColors:b.linkSourceColors,linkTargetColors:b.linkTargetColors,nodeColors:b.nodeColors};let d=(0,f.r)(a,{kind:c.kind,id:c.id},a.focusMode);if(!d){if("link"!==c.kind)return{linkSourceColors:b.linkSourceColors,linkTargetColors:b.linkTargetColors,nodeColors:b.nodeColors};let a=new Float32Array(b.linkSourceColors),d=new Float32Array(b.linkTargetColors),e=c.link.index,f=Math.min(.92,c.link.opacity+.35);return a[4*e+3]=b.linkPaintAlphas[2*e]*f,d[4*e+3]=b.linkPaintAlphas[2*e+1]*f,{linkSourceColors:a,linkTargetColors:d,nodeColors:b.nodeColors}}let{activeNodeIds:e,activeLinkIds:g}=d,h=new Float32Array(b.linkSourceColors),i=new Float32Array(b.linkTargetColors),j=new Float32Array(b.nodeColors);for(let c=0;c<h.length/4;c++){let d=a.links[c],e=g.has(d.id)?Math.min(.92,d.opacity+.35):Math.max(.06,.18*d.opacity);h[4*c+3]=b.linkPaintAlphas[2*c]*e,i[4*c+3]=b.linkPaintAlphas[2*c+1]*e}for(let c=0;c<j.length/4;c++){let d=a.nodes[c],f=e.has(d.id);j[4*c+3]=f?b.nodeColors[4*c+3]:.22*b.nodeColors[4*c+3]}return{linkSourceColors:h,linkTargetColors:i,nodeColors:j}}(a,b,c);this.lastLinkCount>0&&this.sankey&&(d.bindVertexArray(this.sankey.vao),d.bindBuffer(d.ARRAY_BUFFER,this.sankey.sourceColorVbo),d.bufferData(d.ARRAY_BUFFER,e,d.DYNAMIC_DRAW),d.bindBuffer(d.ARRAY_BUFFER,this.sankey.targetColorVbo),d.bufferData(d.ARRAY_BUFFER,g,d.DYNAMIC_DRAW),d.bindVertexArray(null)),this.lastNodeCount>0&&this.heatmap&&(d.bindVertexArray(this.heatmap.vao),d.bindBuffer(d.ARRAY_BUFFER,this.heatmap.fillVbo),d.bufferData(d.ARRAY_BUFFER,h,d.DYNAMIC_DRAW),d.bindVertexArray(null)),r.call(this)}function t(a){var b;let d,e,f,i,j,k,l;return this.sankey??=(d=(b={linkProgram:(a,b,c)=>this.acquireProgram("sankey",a,b,c),bindInstancedFloatAttr:c.a}).linkProgram(a,g,h),e=a.createVertexArray(),f=a.createBuffer(),i=a.createBuffer(),j=a.createBuffer(),k=a.createBuffer(),l=a.createBuffer(),d&&e&&f&&i&&j&&k&&l?(a.bindVertexArray(e),a.bindBuffer(a.ARRAY_BUFFER,f),a.bufferData(a.ARRAY_BUFFER,function(){let a=new Float32Array(288),b=0;for(let c=0;c<24;c++){let d=c/24,e=(c+1)/24;a[b++]=d,a[b++]=-1,a[b++]=e,a[b++]=-1,a[b++]=d,a[b++]=1,a[b++]=d,a[b++]=1,a[b++]=e,a[b++]=-1,a[b++]=e,a[b++]=1}return a}(),a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0),b.bindInstancedFloatAttr(a,1,i,4),b.bindInstancedFloatAttr(a,2,j,3),b.bindInstancedFloatAttr(a,3,k,4),b.bindInstancedFloatAttr(a,4,l,4),a.bindVertexArray(null),{program:d,vao:e,stripVbo:f,endpointsVbo:i,paramsVbo:j,sourceColorVbo:k,targetColorVbo:l,uCanvasSize:a.getUniformLocation(d,"uCanvasSize"),uMargin:a.getUniformLocation(d,"uMargin"),uZoom:a.getUniformLocation(d,"uZoom")}):null),this.sankey}function u(a,b,g=o){if(!this.isAvailable)return!1;let h=this.gl,i=g.renderLinks?a.links.length:0,n=g.renderNodes?a.nodes.length:0,p=i>0?t.call(this,h):null,q=n>0?e.n.call(this,h):null;if(i>0&&!p||n>0&&!q)return!1;if(b.layerGroup.replaceChildren(),this.lastMode="sankey",this.sankeyLinksOnTop=!0===g.linksOnTop,this.lastLinkCount=i,this.lastNodeCount=n,this.lastCount=i+n,this.lastClip=!1,this.lastBlendMode="normal",0===this.lastCount)return this.clear(),!0;let v=function(a,b,c,d){let e=d.renderLinks?a.links.length:0,f=d.renderNodes?a.nodes.length:0,g=new Float32Array(4*e),h=new Float32Array(3*e),i=new Float32Array(4*e),j=new Float32Array(4*e),k=new Float32Array(2*e),l=new Float32Array(4*f),m=new Float32Array(4*f),n=new Float32Array(2*f),o=new Map;for(let d=0;d<e;d++){let e=a.links[d],f=4*d,l=3*d;g[f]=e.sx,g[f+1]=e.sy,g[f+2]=e.tx,g[f+3]=e.ty,h[l]=e.width,h[l+1]=e.curveness,h[l+2]=+!!e.isVertical;let m=b.resolveFill?.({id:e.id,seriesId:e.source.id,category:e.target.id,index:e.index,value:e.value,color:e.source.color,chartType:"sankey",target:"link",datum:{id:e.id,source:e.source.id,target:e.target.id,value:e.value}}),n=!!m&&m!==e.source.color&&!m.startsWith("url("),p=n?m:e.source.color,q=n?m:e.target.color,r=c(p,o),s=c(q,o),t=Math.max(0,Math.min(1,e.opacity));k[2*d]=r[3],k[2*d+1]=s[3],i[f]=r[0],i[f+1]=r[1],i[f+2]=r[2],i[f+3]=r[3]*t,j[f]=s[0],j[f+1]=s[1],j[f+2]=s[2],j[f+3]=s[3]*t}for(let d=0;d<f;d++){var p,q;let e=a.nodes[d],f=4*d,g=2*d;l[f]=e.x0,l[f+1]=e.y0,l[f+2]=Math.max(4,e.x1-e.x0),l[f+3]=Math.max(4,e.y1-e.y0);let h=c((p=b.resolveFill?.({id:e.id,seriesId:e.id,category:e.name,index:e.index,value:e.value,color:e.color,chartType:"sankey",target:"node",datum:e}),q=e.color,!p||p.startsWith("url(")?q:p),o,1);m[f]=h[0],m[f+1]=h[1],m[f+2]=h[2],m[f+3]=h[3],n[g]=e.borderRadius,n[g+1]=0}return{linkEndpoints:g,linkParams:h,linkSourceColors:i,linkTargetColors:j,linkPaintAlphas:k,nodeRects:l,nodeColors:m,nodeCornerShape:n}}(a,b,c.r,g);if(p&&(h.bindVertexArray(p.vao),h.bindBuffer(h.ARRAY_BUFFER,p.endpointsVbo),h.bufferData(h.ARRAY_BUFFER,v.linkEndpoints,h.DYNAMIC_DRAW),h.bindBuffer(h.ARRAY_BUFFER,p.paramsVbo),h.bufferData(h.ARRAY_BUFFER,v.linkParams,h.DYNAMIC_DRAW),h.bindBuffer(h.ARRAY_BUFFER,p.sourceColorVbo),h.bufferData(h.ARRAY_BUFFER,v.linkSourceColors,h.DYNAMIC_DRAW),h.bindBuffer(h.ARRAY_BUFFER,p.targetColorVbo),h.bufferData(h.ARRAY_BUFFER,v.linkTargetColors,h.DYNAMIC_DRAW),h.bindVertexArray(null)),q){let a=new Float32Array(n).fill(-1);h.bindVertexArray(q.vao),h.bindBuffer(h.ARRAY_BUFFER,q.rectVbo),h.bufferData(h.ARRAY_BUFFER,v.nodeRects,h.DYNAMIC_DRAW),h.bindBuffer(h.ARRAY_BUFFER,q.fillVbo),h.bufferData(h.ARRAY_BUFFER,v.nodeColors,h.DYNAMIC_DRAW),h.bindBuffer(h.ARRAY_BUFFER,q.cornerShapeVbo),h.bufferData(h.ARRAY_BUFFER,v.nodeCornerShape,h.DYNAMIC_DRAW),h.bindBuffer(h.ARRAY_BUFFER,q.groupVbo),h.bufferData(h.ARRAY_BUFFER,a,h.DYNAMIC_DRAW),h.bindVertexArray(null)}return r.call(this),g.renderLinks&&(0,d.r)(b,a.links,a=>a.id,m,a=>(0,d.n)("path",{d:a.pathD}),a=>({type:"sankey-link",label:`${a.source.name} → ${a.target.name}`,source:a.source.name,target:a.target.name})),g.renderNodes&&(0,d.r)(b,a.nodes,a=>a.id,l,a=>(0,d.t)(a.x0,a.y0,Math.max(4,a.x1-a.x0),Math.max(4,a.y1-a.y0),a.borderRadius),a=>({type:"sankey-node",label:a.name})),function(a,b,c,d,e){if(!1===b.isInteractive||0===a.nodes.length&&0===a.links.length)return;let g=document.createElementNS("http://www.w3.org/2000/svg","rect");g.setAttribute("class","mc-sankey-webgl-hit"),g.setAttribute("x","0"),g.setAttribute("y","0"),g.setAttribute("width",String(Math.max(0,b.innerWidth))),g.setAttribute("height",String(Math.max(0,b.innerHeight))),g.setAttribute("fill","transparent"),b.layerGroup.appendChild(g);let h=e=>{if("number"!=typeof e.clientX)return null;let{x:f,y:g}=c(e,b);return d.linksOnTop&&d.renderLinks?k(a.links,f,g)??(d.renderNodes?j(a.nodes,f,g):null):(d.renderNodes?j(a.nodes,f,g):null)??(d.renderLinks?k(a.links,f,g):null)};b.registerEventTargetResolver?.(g,a=>{let b=h(a);return b?"node"===b.kind?l(b.node):m(b.link):null});let i=null;g.addEventListener("mousemove",a=>{let c=h(a);(c?.kind!==i?.kind||c?.id!==i?.id)&&(i&&b.hideTooltip(),i=c,g.style.cursor=c?"pointer":"default",e(c),c?.kind==="node"?(0,f.n)(c.node,b,a):c?.kind==="link"&&(0,f.t)(c.link,b,a))}),g.addEventListener("mouseleave",()=>{i&&(i=null,g.style.cursor="default",e(null),b.hideTooltip())})}(a,b,d.i,g,b=>s.call(this,a,v,b)),!0}function v(a){a.renderSankeyLayer=u,a.drawModes.sankey=r,a.releaseResources((b,c)=>{a.sankey&&function(a,b,c=!0){a.deleteBuffer(b.stripVbo),a.deleteBuffer(b.endpointsVbo),a.deleteBuffer(b.paramsVbo),a.deleteBuffer(b.sourceColorVbo),a.deleteBuffer(b.targetColorVbo),a.deleteVertexArray(b.vao),c&&a.deleteProgram(b.program)}(b,a.sankey,c)})}var w=(0,c.i)(e.r,v);a.s(["n",0,n,"t",0,v])},91488,a=>{var b=a.i(73662),c=`#version 300 es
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
`;function e(a){if(this.heatmap)return this.heatmap;let e=this.acquireProgram("heatmap",a,c,d),f=a.createVertexArray(),g=a.createBuffer(),h=a.createBuffer(),i=a.createBuffer(),j=a.createBuffer(),k=a.createBuffer();return e&&f&&g&&h&&i&&j&&k?(a.bindVertexArray(f),a.bindBuffer(a.ARRAY_BUFFER,g),a.bufferData(a.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,0,1,1,0,1,1]),a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0),(0,b.a)(a,1,h,4),(0,b.a)(a,2,i,4),(0,b.a)(a,3,j,2),(0,b.a)(a,4,k,1),a.bindVertexArray(null),this.heatmap={program:e,vao:f,quadVbo:g,rectVbo:h,fillVbo:i,cornerShapeVbo:j,groupVbo:k,uCanvasSize:a.getUniformLocation(e,"uCanvasSize"),uMargin:a.getUniformLocation(e,"uMargin"),uZoom:a.getUniformLocation(e,"uZoom"),uBrushRect:a.getUniformLocation(e,"uBrushRect"),uHighlight:a.getUniformLocation(e,"uHighlight"),uMarkHover:a.getUniformLocation(e,"uMarkHover")},this.heatmap):null}function f(a,b,c,d,e,f){a.bindVertexArray(b.vao),a.bindBuffer(a.ARRAY_BUFFER,b.rectVbo),a.bufferData(a.ARRAY_BUFFER,c,a.DYNAMIC_DRAW),a.bindBuffer(a.ARRAY_BUFFER,b.fillVbo),a.bufferData(a.ARRAY_BUFFER,d,a.DYNAMIC_DRAW),a.bindBuffer(a.ARRAY_BUFFER,b.cornerShapeVbo),a.bufferData(a.ARRAY_BUFFER,e,a.DYNAMIC_DRAW),a.bindBuffer(a.ARRAY_BUFFER,b.groupVbo),a.bufferData(a.ARRAY_BUFFER,f,a.DYNAMIC_DRAW),a.bindVertexArray(null)}function g(){let a=this.gl,b=this.heatmap;a&&b&&this.isAvailable&&(this.beginDraw(a,"normal"),a.useProgram(b.program),a.uniform2f(b.uCanvasSize,this.dims.width,this.dims.height),a.uniform2f(b.uMargin,this.dims.marginLeft,this.dims.marginTop),a.uniform3f(b.uZoom,this.transform.x,this.transform.y,this.transform.k),this.applyInteractionUniforms(a,b),a.bindVertexArray(b.vao),a.drawArraysInstanced(a.TRIANGLES,0,6,this.lastCount),a.bindVertexArray(null),this.endDraw())}function h(a){if(!this.isAvailable)return!1;let c=this.gl,d=e.call(this,c);if(!d)return!1;let h=new Map,i=a(a=>(0,b.r)(a,h));return this.lastMode="heatmap",this.lastCount=i.groups.length,this.markHover[0]=-1,this.groupNameToIndex=i.groupMap,i.groups.length>0?(f.call(this,c,d,i.rects,i.fills,i.corners,i.groups),g.call(this)):this.clear(),!0}a.s(["i",0,f,"n",0,e,"r",0,function(a){a.renderRects=h,a.drawModes.heatmap=g,a.releaseResources((b,c)=>{a.heatmap&&(b.deleteBuffer(a.heatmap.quadVbo),b.deleteBuffer(a.heatmap.rectVbo),b.deleteBuffer(a.heatmap.fillVbo),b.deleteBuffer(a.heatmap.cornerShapeVbo),b.deleteBuffer(a.heatmap.groupVbo),b.deleteVertexArray(a.heatmap.vao),c&&b.deleteProgram(a.heatmap.program))})},"t",0,g])},73662,a=>{var b,c={alpha:!0,antialias:!0,premultipliedAlpha:!0,preserveDrawingBuffer:!1},d=new class{#a=null;#b=null;#c=new Map;#d=new Set;#e=!1;#f=a=>{this.handleContextLost(a)};#g=()=>{this.handleContextRestored()};get canvas(){return this.#a}get isContextLost(){return this.#e}get isAvailable(){return!this.#e&&null!==this.#b&&!("function"==typeof this.#b.isContextLost&&this.#b.isContextLost())}getStats(){return{activeSurfaces:this.#d.size,cachedPrograms:this.#c.size,hasContext:null!==this.#b,isContextLost:this.#e}}acquire(a){if(typeof document>"u")return null;if(!this.#b&&!this.#e){let a=this.#a??document.createElement("canvas"),b=a.getContext("webgl2",c);if(!b)return null;this.#a||=(a.addEventListener("webglcontextlost",this.#f,!1),a.addEventListener("webglcontextrestored",this.#g,!1),a),this.#b=b}return(this.#b||this.#e)&&this.#d.add(a),this.#b}release(a){if(this.#d.delete(a),this.#d.size>0)return;let b=this.#b,c=this.#e||null!==b&&"function"==typeof b.isContextLost&&b.isContextLost();if(b&&!c)for(let a of this.#c.values())b.deleteProgram(a);this.#c.clear(),this.#a&&(this.#a.removeEventListener("webglcontextlost",this.#f),this.#a.removeEventListener("webglcontextrestored",this.#g),this.#a.width=0,this.#a.height=0),this.#a=null,this.#b=null,this.#e=!1}getOrCreateProgram(a,b,c,d){let e=this.#b;if(!e||!this.isAvailable)return null;let f=this.#c.get(a);if(f)return f;let g=d(e,b,c);return g&&this.#c.set(a,g),g}beginFrame(a,b){let c=this.#b,d=this.#a;if(!c||!d||!this.isAvailable)return;let e=Math.max(1,a),f=Math.max(1,b);d.width<e&&(d.width=e),d.height<f&&(d.height=f);let g=d.height-f;c.viewport(0,g,e,f),(d.width!==e||d.height!==f)&&"function"==typeof c.scissor&&void 0!==c.SCISSOR_TEST&&(c.enable(c.SCISSOR_TEST),c.scissor(0,g,e,f))}presentFrame(a,b,c){let d=this.#b,e=this.#a;if(d&&"function"==typeof d.scissor&&void 0!==d.SCISSOR_TEST&&d.disable(d.SCISSOR_TEST),!e||!this.isAvailable)return;let f=Math.max(1,b),g=Math.max(1,c);a.clearRect(0,0,f,g),a.drawImage(e,0,0,f,g,0,0,f,g)}handleContextLost(a){if(a?.preventDefault(),!this.#e)for(let a of(this.#e=!0,this.#c.clear(),this.#d))a.onContextLost()}handleContextRestored(){if(this.#a)for(let a of(this.#e=!1,this.#c.clear(),this.#b=this.#a.getContext("webgl2",c),this.#d))a.onContextRestored(this.#b)}reset(){for(let a of Array.from(this.#d))this.release(a);0===this.#d.size&&(this.#b||this.#a)&&this.release({onContextLost:()=>void 0,onContextRestored:()=>void 0})}};function e(a,b,c){let d=a.createShader(b);return d?(a.shaderSource(d,c),a.compileShader(d),a.getShaderParameter(d,a.COMPILE_STATUS)?d:(a.deleteShader(d),null)):null}function f(a,b,c){let d=e(a,a.VERTEX_SHADER,b),f=e(a,a.FRAGMENT_SHADER,c);if(!d||!f)return d&&a.deleteShader(d),f&&a.deleteShader(f),null;let g=a.createProgram();return g?(a.attachShader(g,d),a.attachShader(g,f),a.linkProgram(g),a.deleteShader(d),a.deleteShader(f),a.getProgramParameter(g,a.LINK_STATUS)?g:(a.deleteProgram(g),null)):(a.deleteShader(d),a.deleteShader(f),null)}var g=()=>!1,h=class{#a;#b;#c;gl=null;#d=null;#e=!1;#f=1;#g=1;scatter=null;heatmap=null;lineArea=null;lineSeg=null;sankey=null;sankeyLinksOnTop=!1;sunburst=null;hoveredSunburstArc=-1;dims={width:0,height:0,marginLeft:0,marginTop:0,innerWidth:0,innerHeight:0};transform={k:1,x:0,y:0};barSvgPaints=[];lastMode=null;drawModes={};#h=[];renderScatterLayer=g;renderHeatmapLayer=g;renderTreemapLayer=g;renderSunburstLayer=g;renderBarLayer=g;renderRects=g;renderGroupedLineBuffers=g;renderLineLayer=g;renderSankeyLayer=g;renderTreeLayer=()=>null;lastCount=0;lastLinkCount=0;lastNodeCount=0;lineAreaCount=0;lineSegCount=0;linePointCount=0;linePointStrokeWidth=2.2;treeLinksOnTop=!1;lastClip=!1;lastBlendMode="normal";brushRect=[0,0,0,0];hoveredIndex=-1;markHover=[-1,0];focusedGroup=-1;dimAlpha=.22;groupNameToIndex=new Map;#i=!1;#j=!1;#k;#l;#m;constructor(a,b,c){let e=a.querySelector(".mc-chart-webgl"),f=e??document.createElement("canvas");e||(f.className="mc-chart-webgl",f.setAttribute("part","webgl-canvas"),f.setAttribute("aria-hidden","true"),f.hidden=!0,f.style.cssText="position:absolute;inset:0;pointer-events:none;z-index:0;",b.style.position="relative",b.style.zIndex="1",a.insertBefore(f,b)),this.#a=f,this.#b=b,this.#c=a;let g=()=>{this.scatter=null,this.heatmap=null,this.sankey=null,this.sunburst=null,this.lineArea=null,this.lineSeg=null};this.#k={onContextLost:()=>{this.#i=!0,g()},onContextRestored:a=>{this.#j||(this.#i=!1,this.gl=a,c?.())}};let h=f.getContext("2d");if(h&&"function"==typeof h.drawImage&&"function"==typeof h.clearRect){let a=d.acquire(this.#k);a&&(this.#e=!0,this.#d=h,this.gl=a)}else this.gl=f.getContext("webgl2",{alpha:!0,antialias:!0,premultipliedAlpha:!0,preserveDrawingBuffer:!1});this.#l=a=>{this.#e?d.handleContextLost(a):(a.preventDefault(),this.#i=!0,g())},this.#m=()=>{this.#j||(this.#e?d.handleContextRestored():(this.#i=!1,this.gl=this.#a.getContext("webgl2",{alpha:!0,antialias:!0,premultipliedAlpha:!0,preserveDrawingBuffer:!1}),c?.()))},this.gl&&(f.addEventListener("webglcontextlost",this.#l,!1),f.addEventListener("webglcontextrestored",this.#m,!1))}get isAvailable(){return!this.#j&&!this.#i&&null!==this.gl&&!("function"==typeof this.gl.isContextLost&&this.gl.isContextLost())}get isContextLost(){return this.#i}activate(a,b,c,d,e){this.gl&&this.isAvailable&&(this.dims={width:a.width,height:a.height,marginLeft:a.margin.left,marginTop:a.margin.top,innerWidth:a.innerWidth,innerHeight:a.innerHeight},this.#b=c,d&&(this.#c=d),this.#n(),this.#a.hidden=!1,c.style.background="transparent",d&&(d.style.background=b.background),this.transform={k:Number.isFinite(e.k)?e.k:1,x:Number.isFinite(e.x)?e.x:0,y:Number.isFinite(e.y)?e.y:0})}#n(){let a=this.gl;if(!a||!this.isAvailable)return;let b=Math.max(1,Math.min(3,"u">typeof window&&Number.isFinite(window.devicePixelRatio)?window.devicePixelRatio:1)),c=0,d=0,e=this.dims.width,f=this.dims.height,g=this.#b.getBoundingClientRect?.(),h=this.#c.getBoundingClientRect?.();if(g&&h&&g.width>0&&g.height>0&&this.dims.width>0&&this.dims.height>0){let a=Math.min(g.width/this.dims.width,g.height/this.dims.height);e=this.dims.width*a,f=this.dims.height*a,c=g.left-h.left+(g.width-e)/2,d=g.top-h.top+(g.height-f)/2}let i=Math.max(1,Math.round(e*b)),j=Math.max(1,Math.round(f*b));this.#f=i,this.#g=j,this.#a.width!==i&&(this.#a.width=i),this.#a.height!==j&&(this.#a.height=j),this.#a.style.left=`${c}px`,this.#a.style.top=`${d}px`,this.#a.style.width=`${e}px`,this.#a.style.height=`${f}px`,this.#e||a.viewport(0,0,i,j)}deactivate(a,b,c){this.barSvgPaints=[],this.brushRect=[0,0,0,0],this.hoveredIndex=-1,this.markHover[0]=-1,this.focusedGroup=-1,this.dimAlpha=.22,this.clear(),this.#a.hidden=!0,b.style.background=a.background,c&&(c.style.background="")}setTransform(a){this.transform={k:Number.isFinite(a.k)?a.k:1,x:Number.isFinite(a.x)?a.x:0,y:Number.isFinite(a.y)?a.y:0},this.#o(!0)}setBrushRect(a){let b=a&&Number.isFinite(a.x0)&&Number.isFinite(a.y0)&&Number.isFinite(a.x1)&&Number.isFinite(a.y1)&&a.x1>a.x0&&a.y1>a.y0?[a.x0,a.y0,a.x1,a.y1]:[0,0,0,0];(b[0]!==this.brushRect[0]||b[1]!==this.brushRect[1]||b[2]!==this.brushRect[2]||b[3]!==this.brushRect[3])&&(this.brushRect=b,this.#o(!1))}setHighlightState(a){let b=a?.hoveredIndex!==void 0&&null!==a.hoveredIndex&&Number.isFinite(a.hoveredIndex)&&a.hoveredIndex>=0?Math.trunc(a.hoveredIndex):-1,c=-1;if(a?.focusedGroup!==void 0&&null!==a.focusedGroup&&Number.isFinite(a.focusedGroup)&&a.focusedGroup>=0)c=Math.trunc(a.focusedGroup);else if(a?.focusedGroupId){let b=this.groupNameToIndex.get(a.focusedGroupId);void 0!==b&&(c=b)}let d=a?.dimAlpha!==void 0&&Number.isFinite(a.dimAlpha)?Math.max(.05,Math.min(1,a.dimAlpha)):.22;(b!==this.hoveredIndex||c!==this.focusedGroup||d!==this.dimAlpha)&&(this.hoveredIndex=b,this.focusedGroup=c,this.dimAlpha=d,this.#o(!1))}redraw(){this.#o(!0)}#o(a){this.isAvailable&&this.lastMode&&0!==this.lastCount&&(a&&this.#n(),this.drawModes[this.lastMode]?.call(this))}destroy(){if(this.#j)return;this.#j=!0,this.#a.removeEventListener("webglcontextlost",this.#l),this.#a.removeEventListener("webglcontextrestored",this.#m);let a=this.gl,b=!this.#e;if(a&&!("function"==typeof a.isContextLost&&a.isContextLost()))for(let c of this.#h)c(a,b);this.#e&&d.release(this.#k),this.barSvgPaints=[],this.scatter=null,this.heatmap=null,this.sankey=null,this.sunburst=null,this.lineArea=null,this.lineSeg=null,this.gl=null,this.#d=null,this.#e=!1,this.#a.remove()}clear(){let a=this.gl;a&&this.isAvailable&&(this.lastCount=0,this.lastLinkCount=0,this.lastNodeCount=0,this.lineAreaCount=0,this.lineSegCount=0,this.linePointCount=0,this.#e&&this.#d?this.#d.clearRect(0,0,this.#f,this.#g):(a.clearColor(0,0,0,0),a.clear(a.COLOR_BUFFER_BIT)))}beginDraw(a,b){this.#e&&d.beginFrame(this.#f,this.#g),a.disable(a.DEPTH_TEST),this.#p(a,b),a.clearColor(0,0,0,0),a.clear(a.COLOR_BUFFER_BIT)}endDraw(){this.#e&&this.#d&&d.presentFrame(this.#d,this.#f,this.#g)}acquireProgram(a,b,c,e){return this.#e?d.getOrCreateProgram(a,c,e,f):f(b,c,e)}#p(a,b){a.enable(a.BLEND),a.blendEquation(a.FUNC_ADD),"multiply"===b?a.blendFuncSeparate(a.DST_COLOR,a.ONE_MINUS_SRC_ALPHA,a.ONE,a.ONE_MINUS_SRC_ALPHA):"screen"===b?a.blendFuncSeparate(a.ONE,a.ONE_MINUS_SRC_COLOR,a.ONE,a.ONE_MINUS_SRC_ALPHA):"lighter"===b?a.blendFuncSeparate(a.SRC_ALPHA,a.ONE,a.ONE,a.ONE_MINUS_SRC_ALPHA):a.blendFuncSeparate(a.SRC_ALPHA,a.ONE_MINUS_SRC_ALPHA,a.ONE,a.ONE_MINUS_SRC_ALPHA)}setMarkHover(a,b){(a!==this.markHover[0]||b!==this.markHover[1])&&(this.markHover=[a,b],this.#o(!1))}applyInteractionUniforms(a,b){if(null!=b.uMarkHover){let[c,d]=this.markHover,e="sankey"!==this.lastMode;a.uniform2f(b.uMarkHover,e?c:-1,d)}"function"==typeof a.uniform4f&&a.uniform4f(b.uBrushRect,this.brushRect[0],this.brushRect[1],this.brushRect[2],this.brushRect[3]),a.uniform3f(b.uHighlight,this.hoveredIndex,this.focusedGroup,this.dimAlpha)}releaseResources(a){this.#h.push(a)}};function i(a){let b=a.trim();if(b.startsWith("#")){let a=b.slice(1);if(3===a.length||4===a.length)return[Number.parseInt(a[0]+a[0],16),Number.parseInt(a[1]+a[1],16),Number.parseInt(a[2]+a[2],16)];if(6===a.length||8===a.length)return[Number.parseInt(a.slice(0,2),16),Number.parseInt(a.slice(2,4),16),Number.parseInt(a.slice(4,6),16)]}let c=/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?=[\s/,)])/i.exec(b);if(c)return[+c[1],+c[2],+c[3]];let d=/^hsla?\(\s*([\d.]+)(?:deg)?[,\s]+([\d.]+)%[,\s]+([\d.]+)%/i.exec(b);if(d){let a=(d[1]%360+360)%360/60,b=d[2]/100,c=d[3]/100,e=(1-Math.abs(2*c-1))*b,f=e*(1-Math.abs(a%2-1)),g=c-e/2,[h,i,j]=a<1?[e,f,0]:a<2?[f,e,0]:a<3?[0,e,f]:a<4?[0,f,e]:a<5?[f,0,e]:[e,0,f];return[Math.round((h+g)*255),Math.round((i+g)*255),Math.round((j+g)*255)]}}a.s(["a",0,function(a,b,c,d){a.bindBuffer(a.ARRAY_BUFFER,c),a.enableVertexAttribArray(b),a.vertexAttribPointer(b,d,a.FLOAT,!1,0,0),a.vertexAttribDivisor(b,1)},"i",0,function(...a){return(b,c,d)=>{let e=new h(b,c,d);if(!e.isAvailable)return e.destroy(),null;for(let b of a)b(e);return e}},"n",0,function(a,b){let c=a.get(b);return void 0===c&&(c=a.size,a.set(b,c)),c},"r",0,function(a,c,d=1){let e=1===d?a:`${a}|${d}`,f=c.get(e);if(f)return f;let g=c.get(a);if(!g){let d=a.trim(),e=d.toLowerCase();if("transparent"===e||"none"===e)g=[0,0,0,0];else{var h;let a=i(d);a||=(h=d,void 0===b&&"u">typeof document&&(b=document.createElement("canvas").getContext("2d")),i(d=b?(b.fillStyle="#64748b",b.fillStyle=h,b.fillStyle):h)??[100,116,139]),g=[a[0]/255,a[1]/255,a[2]/255,function(a){let b=a.trim();if("transparent"===b.toLowerCase())return 0;if(b.startsWith("#"))return 5===b.length?Number.parseInt(b[4].repeat(2),16)/255:9===b.length?Number.parseInt(b.slice(-2),16)/255:1;let c=b.indexOf("/");if(c>=0){let a=b.slice(c+1).replace(")","").trim(),d=Number.parseFloat(a);if(Number.isFinite(d))return Math.max(0,Math.min(1,a.includes("%")?d/100:d))}let d=b.split(",");if(d.length>=4){let a=d[3].replace(")","").trim(),b=Number.parseFloat(a);if(Number.isFinite(b))return Math.max(0,Math.min(1,a.includes("%")?b/100:b))}return 1}(d)]}c.set(a,g)}if(1===d)return g;let j=[g[0],g[1],g[2],Math.max(0,Math.min(1,g[3]*d))];return c.set(e,j),j},"t",0,"http://www.w3.org/2000/svg"])}]);})()