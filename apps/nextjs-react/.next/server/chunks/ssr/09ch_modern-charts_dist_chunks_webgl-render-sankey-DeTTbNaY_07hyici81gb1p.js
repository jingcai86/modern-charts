module.exports=[26134,a=>{"use strict";var b=a.i(37327),c=a.i(5999),d=a.i(96481),e=a.i(9271),f=a.i(8105),g=`#version 300 es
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
`;function i(a,b){if(a<=0)return 0;if(a>=1)return 1;let c=0,d=1;for(let e=0;e<18;e++){let e=(c+d)*.5;(function(a,b){let c=1-a;return 3*c*c*a*b+3*c*a*a*(1-b)+a*a*a})(e,b)<a?c=e:d=e}return(c+d)*.5}function j(a,b,c){for(let d=a.length-1;d>=0;d--){let e=a[d];if(function(a,b,c){let d=Math.max(4,a.x1-a.x0),e=Math.max(4,a.y1-a.y0),f=b-a.x0,g=c-a.y0;if(f<0||g<0||f>d||g>e)return!1;let h=Math.min(d,e)/2;if(h<3)return!0;let i=Math.min(a.borderRadius,h),j=Math.max(0,i-f,f-(d-i)),k=Math.max(0,i-g,g-(e-i));return j*j+k*k<=i*i}(e,b,c))return{kind:"node",id:e.id,node:e}}return null}function k(a,b,c){for(let d=a.length-1;d>=0;d--){let e=a[d];if(function(a,b,c){let d=.5*a.width;if(a.isVertical){let e=Math.min(a.sy,a.ty),f=Math.max(a.sy,a.ty);if(c<e||c>f)return!1;let g=Math.min(a.sx,a.tx)-d,h=Math.max(a.sx,a.tx)+d;if(b<g||b>h)return!1;let j=a.ty-a.sy,k=i(Math.abs(j)>1e-6?(c-a.sy)/j:.5,a.curveness);return Math.abs(b-(a.sx+(a.tx-a.sx)*(3*(1-k)*k*k+k*k*k)))<=d}let e=Math.min(a.sx,a.tx),f=Math.max(a.sx,a.tx);if(b<e||b>f)return!1;let g=Math.min(a.sy,a.ty)-d,h=Math.max(a.sy,a.ty)+d;if(c<g||c>h)return!1;let j=a.tx-a.sx,k=i(Math.abs(j)>1e-6?(b-a.sx)/j:.5,a.curveness);return Math.abs(c-(a.sy+(a.ty-a.sy)*(3*(1-k)*k*k+k*k*k)))<=d}(e,b,c))return{kind:"link",id:e.id,link:e}}return null}function l(a){return{target:"sankeyNode",category:"item",id:a.id,data:{id:a.id,name:a.name,column:a.column,value:a.value,index:a.index,count:a.totalNodes,color:a.color,bounds:{x:a.x0,y:a.y0,width:Math.max(4,a.x1-a.x0),height:Math.max(4,a.y1-a.y0)}}}}function m(a){return{target:"sankeyLink",category:"item",id:a.id,data:{id:a.id,source:a.source.id,sourceName:a.source.name,target:a.target.id,targetName:a.target.name,value:a.value,index:a.index,count:a.totalLinks,width:a.width,color:a.source.color}}}var n=(0,b.t)({createWebGL2ChartSurface:()=>w,installSankeyRenderer:()=>v}),o={renderLinks:!0,renderNodes:!0};function p(a){let b=this.sankey;b&&0!==this.lastLinkCount&&(a.useProgram(b.program),a.uniform2f(b.uCanvasSize,this.dims.width,this.dims.height),a.uniform2f(b.uMargin,this.dims.marginLeft,this.dims.marginTop),a.uniform3f(b.uZoom,this.transform.x,this.transform.y,this.transform.k),a.bindVertexArray(b.vao),a.drawArraysInstanced(a.TRIANGLES,0,144,this.lastLinkCount),a.bindVertexArray(null))}function q(a){let b=this.heatmap;b&&0!==this.lastNodeCount&&(a.useProgram(b.program),a.uniform2f(b.uCanvasSize,this.dims.width,this.dims.height),a.uniform2f(b.uMargin,this.dims.marginLeft,this.dims.marginTop),a.uniform3f(b.uZoom,this.transform.x,this.transform.y,this.transform.k),this.applyInteractionUniforms(a,b),a.bindVertexArray(b.vao),a.drawArraysInstanced(a.TRIANGLES,0,6,this.lastNodeCount),a.bindVertexArray(null))}function r(){let a=this.gl;a&&this.isAvailable&&(this.beginDraw(a,"normal"),this.sankeyLinksOnTop?(q.call(this,a),p.call(this,a)):(p.call(this,a),q.call(this,a)),this.endDraw())}function s(a,b,c){let d=this.gl;if(!d||!this.isAvailable||"sankey"!==this.lastMode)return;let{linkSourceColors:e,linkTargetColors:g,nodeColors:h}=function(a,b,c){if(!c)return{linkSourceColors:b.linkSourceColors,linkTargetColors:b.linkTargetColors,nodeColors:b.nodeColors};let d=(0,f.r)(a,{kind:c.kind,id:c.id},a.focusMode);if(!d){if("link"!==c.kind)return{linkSourceColors:b.linkSourceColors,linkTargetColors:b.linkTargetColors,nodeColors:b.nodeColors};let a=new Float32Array(b.linkSourceColors),d=new Float32Array(b.linkTargetColors),e=c.link.index,f=Math.min(.92,c.link.opacity+.35);return a[4*e+3]=b.linkPaintAlphas[2*e]*f,d[4*e+3]=b.linkPaintAlphas[2*e+1]*f,{linkSourceColors:a,linkTargetColors:d,nodeColors:b.nodeColors}}let{activeNodeIds:e,activeLinkIds:g}=d,h=new Float32Array(b.linkSourceColors),i=new Float32Array(b.linkTargetColors),j=new Float32Array(b.nodeColors);for(let c=0;c<h.length/4;c++){let d=a.links[c],e=g.has(d.id)?Math.min(.92,d.opacity+.35):Math.max(.06,.18*d.opacity);h[4*c+3]=b.linkPaintAlphas[2*c]*e,i[4*c+3]=b.linkPaintAlphas[2*c+1]*e}for(let c=0;c<j.length/4;c++){let d=a.nodes[c],f=e.has(d.id);j[4*c+3]=f?b.nodeColors[4*c+3]:.22*b.nodeColors[4*c+3]}return{linkSourceColors:h,linkTargetColors:i,nodeColors:j}}(a,b,c);this.lastLinkCount>0&&this.sankey&&(d.bindVertexArray(this.sankey.vao),d.bindBuffer(d.ARRAY_BUFFER,this.sankey.sourceColorVbo),d.bufferData(d.ARRAY_BUFFER,e,d.DYNAMIC_DRAW),d.bindBuffer(d.ARRAY_BUFFER,this.sankey.targetColorVbo),d.bufferData(d.ARRAY_BUFFER,g,d.DYNAMIC_DRAW),d.bindVertexArray(null)),this.lastNodeCount>0&&this.heatmap&&(d.bindVertexArray(this.heatmap.vao),d.bindBuffer(d.ARRAY_BUFFER,this.heatmap.fillVbo),d.bufferData(d.ARRAY_BUFFER,h,d.DYNAMIC_DRAW),d.bindVertexArray(null)),r.call(this)}function t(a){var b;let d,e,f,i,j,k,l;return this.sankey??=(d=(b={linkProgram:(a,b,c)=>this.acquireProgram("sankey",a,b,c),bindInstancedFloatAttr:c.a}).linkProgram(a,g,h),e=a.createVertexArray(),f=a.createBuffer(),i=a.createBuffer(),j=a.createBuffer(),k=a.createBuffer(),l=a.createBuffer(),d&&e&&f&&i&&j&&k&&l?(a.bindVertexArray(e),a.bindBuffer(a.ARRAY_BUFFER,f),a.bufferData(a.ARRAY_BUFFER,function(){let a=new Float32Array(288),b=0;for(let c=0;c<24;c++){let d=c/24,e=(c+1)/24;a[b++]=d,a[b++]=-1,a[b++]=e,a[b++]=-1,a[b++]=d,a[b++]=1,a[b++]=d,a[b++]=1,a[b++]=e,a[b++]=-1,a[b++]=e,a[b++]=1}return a}(),a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0),b.bindInstancedFloatAttr(a,1,i,4),b.bindInstancedFloatAttr(a,2,j,3),b.bindInstancedFloatAttr(a,3,k,4),b.bindInstancedFloatAttr(a,4,l,4),a.bindVertexArray(null),{program:d,vao:e,stripVbo:f,endpointsVbo:i,paramsVbo:j,sourceColorVbo:k,targetColorVbo:l,uCanvasSize:a.getUniformLocation(d,"uCanvasSize"),uMargin:a.getUniformLocation(d,"uMargin"),uZoom:a.getUniformLocation(d,"uZoom")}):null),this.sankey}function u(a,b,g=o){if(!this.isAvailable)return!1;let h=this.gl,i=g.renderLinks?a.links.length:0,n=g.renderNodes?a.nodes.length:0,p=i>0?t.call(this,h):null,q=n>0?e.n.call(this,h):null;if(i>0&&!p||n>0&&!q)return!1;if(b.layerGroup.replaceChildren(),this.lastMode="sankey",this.sankeyLinksOnTop=!0===g.linksOnTop,this.lastLinkCount=i,this.lastNodeCount=n,this.lastCount=i+n,this.lastClip=!1,this.lastBlendMode="normal",0===this.lastCount)return this.clear(),!0;let v=function(a,b,c,d){let e=d.renderLinks?a.links.length:0,f=d.renderNodes?a.nodes.length:0,g=new Float32Array(4*e),h=new Float32Array(3*e),i=new Float32Array(4*e),j=new Float32Array(4*e),k=new Float32Array(2*e),l=new Float32Array(4*f),m=new Float32Array(4*f),n=new Float32Array(2*f),o=new Map;for(let d=0;d<e;d++){let e=a.links[d],f=4*d,l=3*d;g[f]=e.sx,g[f+1]=e.sy,g[f+2]=e.tx,g[f+3]=e.ty,h[l]=e.width,h[l+1]=e.curveness,h[l+2]=+!!e.isVertical;let m=b.resolveFill?.({id:e.id,seriesId:e.source.id,category:e.target.id,index:e.index,value:e.value,color:e.source.color,chartType:"sankey",target:"link",datum:{id:e.id,source:e.source.id,target:e.target.id,value:e.value}}),n=!!m&&m!==e.source.color&&!m.startsWith("url("),p=n?m:e.source.color,q=n?m:e.target.color,r=c(p,o),s=c(q,o),t=Math.max(0,Math.min(1,e.opacity));k[2*d]=r[3],k[2*d+1]=s[3],i[f]=r[0],i[f+1]=r[1],i[f+2]=r[2],i[f+3]=r[3]*t,j[f]=s[0],j[f+1]=s[1],j[f+2]=s[2],j[f+3]=s[3]*t}for(let d=0;d<f;d++){var p,q;let e=a.nodes[d],f=4*d,g=2*d;l[f]=e.x0,l[f+1]=e.y0,l[f+2]=Math.max(4,e.x1-e.x0),l[f+3]=Math.max(4,e.y1-e.y0);let h=c((p=b.resolveFill?.({id:e.id,seriesId:e.id,category:e.name,index:e.index,value:e.value,color:e.color,chartType:"sankey",target:"node",datum:e}),q=e.color,!p||p.startsWith("url(")?q:p),o,1);m[f]=h[0],m[f+1]=h[1],m[f+2]=h[2],m[f+3]=h[3],n[g]=e.borderRadius,n[g+1]=0}return{linkEndpoints:g,linkParams:h,linkSourceColors:i,linkTargetColors:j,linkPaintAlphas:k,nodeRects:l,nodeColors:m,nodeCornerShape:n}}(a,b,c.r,g);if(p&&(h.bindVertexArray(p.vao),h.bindBuffer(h.ARRAY_BUFFER,p.endpointsVbo),h.bufferData(h.ARRAY_BUFFER,v.linkEndpoints,h.DYNAMIC_DRAW),h.bindBuffer(h.ARRAY_BUFFER,p.paramsVbo),h.bufferData(h.ARRAY_BUFFER,v.linkParams,h.DYNAMIC_DRAW),h.bindBuffer(h.ARRAY_BUFFER,p.sourceColorVbo),h.bufferData(h.ARRAY_BUFFER,v.linkSourceColors,h.DYNAMIC_DRAW),h.bindBuffer(h.ARRAY_BUFFER,p.targetColorVbo),h.bufferData(h.ARRAY_BUFFER,v.linkTargetColors,h.DYNAMIC_DRAW),h.bindVertexArray(null)),q){let a=new Float32Array(n).fill(-1);h.bindVertexArray(q.vao),h.bindBuffer(h.ARRAY_BUFFER,q.rectVbo),h.bufferData(h.ARRAY_BUFFER,v.nodeRects,h.DYNAMIC_DRAW),h.bindBuffer(h.ARRAY_BUFFER,q.fillVbo),h.bufferData(h.ARRAY_BUFFER,v.nodeColors,h.DYNAMIC_DRAW),h.bindBuffer(h.ARRAY_BUFFER,q.cornerShapeVbo),h.bufferData(h.ARRAY_BUFFER,v.nodeCornerShape,h.DYNAMIC_DRAW),h.bindBuffer(h.ARRAY_BUFFER,q.groupVbo),h.bufferData(h.ARRAY_BUFFER,a,h.DYNAMIC_DRAW),h.bindVertexArray(null)}return r.call(this),g.renderLinks&&(0,d.r)(b,a.links,a=>a.id,m,a=>(0,d.n)("path",{d:a.pathD}),a=>({type:"sankey-link",label:`${a.source.name} → ${a.target.name}`,source:a.source.name,target:a.target.name})),g.renderNodes&&(0,d.r)(b,a.nodes,a=>a.id,l,a=>(0,d.t)(a.x0,a.y0,Math.max(4,a.x1-a.x0),Math.max(4,a.y1-a.y0),a.borderRadius),a=>({type:"sankey-node",label:a.name})),function(a,b,c,d,e){if(!1===b.isInteractive||0===a.nodes.length&&0===a.links.length)return;let g=document.createElementNS("http://www.w3.org/2000/svg","rect");g.setAttribute("class","mc-sankey-webgl-hit"),g.setAttribute("x","0"),g.setAttribute("y","0"),g.setAttribute("width",String(Math.max(0,b.innerWidth))),g.setAttribute("height",String(Math.max(0,b.innerHeight))),g.setAttribute("fill","transparent"),b.layerGroup.appendChild(g);let h=e=>{if("number"!=typeof e.clientX)return null;let{x:f,y:g}=c(e,b);return d.linksOnTop&&d.renderLinks?k(a.links,f,g)??(d.renderNodes?j(a.nodes,f,g):null):(d.renderNodes?j(a.nodes,f,g):null)??(d.renderLinks?k(a.links,f,g):null)};b.registerEventTargetResolver?.(g,a=>{let b=h(a);return b?"node"===b.kind?l(b.node):m(b.link):null});let i=null;g.addEventListener("mousemove",a=>{let c=h(a);(c?.kind!==i?.kind||c?.id!==i?.id)&&(i&&b.hideTooltip(),i=c,g.style.cursor=c?"pointer":"default",e(c),c?.kind==="node"?(0,f.n)(c.node,b,a):c?.kind==="link"&&(0,f.t)(c.link,b,a))}),g.addEventListener("mouseleave",()=>{i&&(i=null,g.style.cursor="default",e(null),b.hideTooltip())})}(a,b,d.i,g,b=>s.call(this,a,v,b)),!0}function v(a){a.renderSankeyLayer=u,a.drawModes.sankey=r,a.releaseResources((b,c)=>{a.sankey&&function(a,b,c=!0){a.deleteBuffer(b.stripVbo),a.deleteBuffer(b.endpointsVbo),a.deleteBuffer(b.paramsVbo),a.deleteBuffer(b.sourceColorVbo),a.deleteBuffer(b.targetColorVbo),a.deleteVertexArray(b.vao),c&&a.deleteProgram(b.program)}(b,a.sankey,c)})}var w=(0,c.i)(e.r,v);a.s(["n",0,n,"t",0,v])}];

//# sourceMappingURL=09ch_modern-charts_dist_chunks_webgl-render-sankey-DeTTbNaY_07hyici81gb1p.js.map