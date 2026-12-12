(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,30930,a=>{var b=a.i(89346),c=a.i(73662),d=a.i(5096),e=a.i(36313),f=`#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuadPos;
layout(location = 1) in vec4 aCenterRadii;
layout(location = 2) in vec4 aArcBounds;
layout(location = 3) in vec4 aFillColor;
layout(location = 4) in mat4 aBoundary0;
layout(location = 8) in mat4 aBoundary1;
layout(location = 12) in mat2x4 aBoundary2;

uniform vec2 uCanvasSize;
uniform vec2 uMargin;
uniform vec3 uZoom;
uniform float uHoveredArc;

out vec2 vLocal;
flat out vec2 vRadii;
flat out int vSegmentCount;
flat out mat4 vBoundary0;
flat out mat4 vBoundary1;
flat out mat2x4 vBoundary2;
flat out vec4 vFill;

const float TWO_PI = 6.28318530718;
const float HALF_PI = 1.57079632679;
const float PI = 3.14159265359;

bool angleInSpan(float target, float aMin, float sweep) {
  float diff = mod(target - aMin, TWO_PI);
  return diff <= sweep;
}

void main() {
  float rIn = min(aCenterRadii.z, aCenterRadii.w);
  float rOut = max(aCenterRadii.z, aCenterRadii.w);
  float aMin = min(aArcBounds.x, aArcBounds.y);
  float aMax = max(aArcBounds.x, aArcBounds.y);
  float sweep = max(0.0, aMax - aMin);
  int segmentCount = int(aArcBounds.w);

  vec2 bbMin;
  vec2 bbMax;
  if (segmentCount < 0) {
    bbMin = vec2(-rOut);
    bbMax = vec2(rOut);
  } else {
    vec2 dir0 = vec2(sin(aMin), -cos(aMin));
    vec2 dir1 = vec2(sin(aMax), -cos(aMax));
    vec2 p0 = dir0 * rIn;
    vec2 p1 = dir0 * rOut;
    vec2 p2 = dir1 * rIn;
    vec2 p3 = dir1 * rOut;
    bbMin = min(min(p0, p1), min(p2, p3));
    bbMax = max(max(p0, p1), max(p2, p3));
    if (angleInSpan(0.0, aMin, sweep)) bbMin.y = min(bbMin.y, -rOut);
    if (angleInSpan(HALF_PI, aMin, sweep)) bbMax.x = max(bbMax.x, rOut);
    if (angleInSpan(PI, aMin, sweep)) bbMax.y = max(bbMax.y, rOut);
    if (angleInSpan(PI + HALF_PI, aMin, sweep)) bbMin.x = min(bbMin.x, -rOut);
  }

  float padPx = 2.0 / max(0.25, uZoom.z);
  bbMin -= vec2(padPx);
  bbMax += vec2(padPx);

  vec2 local = mix(bbMin, bbMax, aQuadPos);
  vec2 plotPos = aCenterRadii.xy + local;
  vec2 screenPos = (plotPos + uMargin) * uZoom.z + uZoom.xy;
  vec2 clipPos = vec2(
    (screenPos.x / max(1.0, uCanvasSize.x)) * 2.0 - 1.0,
    1.0 - (screenPos.y / max(1.0, uCanvasSize.y)) * 2.0
  );

  gl_Position = vec4(clipPos, 0.0, 1.0);
  vLocal = local;
  vRadii = vec2(rIn, rOut);
  vSegmentCount = segmentCount;
  vBoundary0 = aBoundary0;
  vBoundary1 = aBoundary1;
  vBoundary2 = aBoundary2;
  float brightness = float(gl_InstanceID) == uHoveredArc ? ${e.t} : 1.0;
  vFill = vec4(min(vec3(1.0), aFillColor.rgb * brightness), aFillColor.a);
}
`,g=`#version 300 es
precision highp float;

in vec2 vLocal;
flat in vec2 vRadii;
flat in int vSegmentCount;
flat in mat4 vBoundary0;
flat in mat4 vBoundary1;
flat in mat2x4 vBoundary2;
flat in vec4 vFill;

out vec4 outColor;

const float TWO_PI = 6.28318530718;

float boundaryValue(int i) {
  if (i < 16) return vBoundary0[i / 4][i % 4];
  if (i < 32) return vBoundary1[(i - 16) / 4][i % 4];
  return vBoundary2[(i - 32) / 4][i % 4];
}

vec4 readSegment(int i) {
  return vec4(boundaryValue(i), boundaryValue(i + 1), boundaryValue(i + 2), boundaryValue(i + 3));
}

vec2 circlePoint(vec4 segment, float advance) {
  float angle = segment.w + advance;
  return segment.xy + segment.z * vec2(cos(angle), sin(angle));
}

float angleProgress(vec2 p, float start, float sweep) {
  return mod(sign(sweep) * (atan(p.y, p.x) - start), TWO_PI);
}

void visitLine(vec2 a, vec2 b, inout int winding, inout float distance) {
  vec2 edge = b - a;
  vec2 relative = vLocal - a;
  float t = clamp(dot(relative, edge) / max(dot(edge, edge), 1e-12), 0.0, 1.0);
  distance = min(distance, length(relative - t * edge));
  if ((a.y > vLocal.y) != (b.y > vLocal.y) && relative.x < relative.y * edge.x / edge.y) {
    winding += int(sign(edge.y));
  }
}

void visitArc(vec4 segment, float sweep, inout int winding, inout float distance) {
  float r = segment.z;
  if (r <= 0.0) return;
  vec2 relative = vLocal - segment.xy;
  if (angleProgress(relative, segment.w, sweep) <= abs(sweep)) {
    distance = min(distance, abs(length(relative) - r));
  }
  if (abs(relative.y) < r) {
    float dx = sqrt((r + relative.y) * (r - relative.y));
    if (relative.x < -dx && angleProgress(vec2(-dx, relative.y), segment.w, sweep) < abs(sweep)) {
      winding -= int(sign(sweep));
    }
    if (relative.x < dx && angleProgress(vec2(dx, relative.y), segment.w, sweep) < abs(sweep)) {
      winding += int(sign(sweep));
    }
  }
}

float sectorDistance() {
  int last = (vSegmentCount - 1) * 5;
  vec2 previous = circlePoint(readSegment(last), boundaryValue(last + 4));
  int winding = 0;
  float distance = 1e10;
  for (int segment = 0; segment < vSegmentCount; segment++) {
    int i = segment * 5;
    vec4 circle = readSegment(i);
    float sweep = boundaryValue(i + 4);
    visitLine(previous, circlePoint(circle, 0.0), winding, distance);
    visitArc(circle, sweep, winding, distance);
    previous = circlePoint(circle, sweep);
  }
  return winding == 0 ? distance : -distance;
}

void main() {
  if (vSegmentCount == 0) discard;
  float r = length(vLocal);
  float d = vSegmentCount > 0 ? sectorDistance() : r - vRadii.y;
  if (vSegmentCount < 0 && vRadii.x > 0.0) d = max(d, vRadii.x - r);
  float aa = max(fwidth(d) * 0.5, 0.35);
  float alpha = vFill.a * (1.0 - smoothstep(-aa, aa, d));
  if (alpha <= 0.002) discard;
  outColor = vec4(vFill.rgb, alpha);
}
`,h=2*Math.PI;function i(a){let b=a%h;return b<0?b+h:b}var j=2*Math.PI;function k(a){return{target:"sunburstArc",category:"item",id:a.name,data:{id:a.name,name:a.name,breadcrumb:a.breadcrumb,pathNames:a.pathNames,depth:a.depth,value:a.value,percentage:a.percentage,index:a.index,count:a.totalCount,hasChildren:a.hasChildren,color:a.color}}}function l(a){let b=a%j;return b<0?b+j:b}function m(a,b,c,d,e){let f=a.arc.geometry;if(b<Math.min(f.innerRadius,f.outerRadius)||b>Math.max(f.innerRadius,f.outerRadius))return!1;let g=l(c-a.aMin);return(a.sweep>=j-1e-4||g<=a.sweep)&&a.contains(d,e)}var n=(0,b.t)({createWebGL2ChartSurface:()=>s,installSunburstRenderer:()=>r});function o(a){return this.sunburst??=function(a,b,c){let d=b(a,f,g),e=a.createVertexArray(),h=a.createBuffer(),i=a.createBuffer(),j=a.createBuffer(),k=a.createBuffer(),l=a.createBuffer();if(!d||!e||!h||!i||!j||!k||!l)return null;a.bindVertexArray(e),a.bindBuffer(a.ARRAY_BUFFER,h),a.bufferData(a.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,0,1,1,0,1,1]),a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0),c(a,1,i,4),c(a,2,j,4),c(a,3,k,4),a.bindBuffer(a.ARRAY_BUFFER,l);let m=40*Float32Array.BYTES_PER_ELEMENT;for(let b=0;b<10;b++){let c=4+b;a.enableVertexAttribArray(c),a.vertexAttribPointer(c,4,a.FLOAT,!1,m,4*b*Float32Array.BYTES_PER_ELEMENT),a.vertexAttribDivisor(c,1)}return a.bindVertexArray(null),{program:d,vao:e,quadVbo:h,centerRadiiVbo:i,arcBoundsVbo:j,fillVbo:k,boundaryVbo:l,uCanvasSize:a.getUniformLocation(d,"uCanvasSize"),uMargin:a.getUniformLocation(d,"uMargin"),uZoom:a.getUniformLocation(d,"uZoom"),uHoveredArc:a.getUniformLocation(d,"uHoveredArc")}}(a,(a,b,c)=>this.acquireProgram("sunburst",a,b,c),c.a),this.sunburst}function p(){var a,b,c,d;let e=this.gl,f=this.sunburst;e&&f&&this.isAvailable&&(this.beginDraw(e,"normal"),a=this.dims,b=this.transform,c=this.lastCount,d=this.hoveredSunburstArc,e.useProgram(f.program),e.uniform2f(f.uCanvasSize,a.width,a.height),e.uniform2f(f.uMargin,a.marginLeft,a.marginTop),e.uniform3f(f.uZoom,b.x,b.y,b.k),e.uniform1f(f.uHoveredArc,d),e.bindVertexArray(f.vao),e.drawArraysInstanced(e.TRIANGLES,0,6,c),e.bindVertexArray(null),this.endDraw())}function q(a,b,f){if(!this.isAvailable)return!1;let g=this.gl,n=o.call(this,g);if(!n)return!1;let q=a.arcs.length;if(b.layerGroup.replaceChildren(),this.lastMode="sunburst",this.hoveredSunburstArc=-1,this.lastCount=q,this.lastClip=!1,this.lastBlendMode="normal",0===q)return this.clear(),!0;let r=function(a,b,c){let d=a.arcs,e=d.length,f=new Float32Array(4*e),g=new Float32Array(4*e),j=new Float32Array(4*e),k=new Float32Array(40*e),l=new Map;for(let m=0;m<e;m++){let e=d[m],n=e.geometry,o=4*m;f[o]=a.cx,f[o+1]=a.cy,f[o+2]=n.innerRadius,f[o+3]=n.outerRadius,g[o]=n.startAngle,g[o+1]=n.endAngle,g[o+2]=n.padAngle,g[o+3]=function(a,b,c,d){if(1e-12>=Math.abs(a.outerRadius-a.innerRadius))return 0;if(Math.abs(a.endAngle-a.startAngle)>h-1e-12)return -1;let e=0,f=0,g=0,j=!1;for(let[,a,h]of b.matchAll(/([MLA])([^MLAZ]+)/g)){let b=h.split(",").map(Number);if("A"===a){if(5*e==40)return 0;(function(a,b,c,d,e){let[f,,,g,h,j,k]=e,l=(c-j)/2,m=(d-k)/2,n=Math.hypot(l,m);if(n<=1e-12||f<=0)return!1;let o=Math.max(f,n),p=(g===h?-1:1)*Math.sqrt((o/n)**2-1),q=(c+j)/2+p*m,r=(d+k)/2-p*l,s=Math.atan2(d-r,c-q),t=Math.atan2(k-r,j-q),u=h?1:-1;return a[b]=q,a[b+1]=r,a[b+2]=o,a[b+3]=s,a[b+4]=u*i(u*(t-s)),!0})(c,d+5*e,f,g,b)&&e++,f=b[5],g=b[6],j=!1}else[f,g]=b,j="L"===a}if(e>0&&j){if(5*e==40)return 0;c[d+5*e]=f,c[d+5*e+1]=g,e++}return e}(n,e.pathD,k,40*m);let p=c(function(a,b){let c=b.resolveFill?.({id:a.name,seriesId:a.pathNames[0]||a.name,category:a.pathNames[0]||a.name,index:a.index,value:a.value,color:a.color,chartType:"sunburst",target:"arc",datum:{id:a.name,name:a.name,breadcrumb:a.breadcrumb,pathNames:a.pathNames,depth:a.depth,value:a.value}});return c&&!c.trim().startsWith("url(")?c:a.color}(e,b),l,1);j[o]=p[0],j[o+1]=p[1],j[o+2]=p[2],j[o+3]=p[3]}return{centerRadii:f,arcBounds:g,fillColors:j,boundary:k}}(a,b,c.r);return g.bindVertexArray(n.vao),g.bindBuffer(g.ARRAY_BUFFER,n.centerRadiiVbo),g.bufferData(g.ARRAY_BUFFER,r.centerRadii,g.DYNAMIC_DRAW),g.bindBuffer(g.ARRAY_BUFFER,n.arcBoundsVbo),g.bufferData(g.ARRAY_BUFFER,r.arcBounds,g.DYNAMIC_DRAW),g.bindBuffer(g.ARRAY_BUFFER,n.fillVbo),g.bufferData(g.ARRAY_BUFFER,r.fillColors,g.DYNAMIC_DRAW),g.bindBuffer(g.ARRAY_BUFFER,n.boundaryVbo),g.bufferData(g.ARRAY_BUFFER,r.boundary,g.DYNAMIC_DRAW),g.bindVertexArray(null),p.call(this),(0,d.r)(b,a.arcs,a=>a.name,k,b=>(0,d.n)("path",{d:b.pathD,transform:`translate(${a.cx}, ${a.cy})`}),a=>({type:"sunburst-arc",label:a.breadcrumb,category:a.pathNames[0]||a.name})),function(a,b,c){if(!1===b.isInteractive||0===a.arcs.length)return;let d=document.createElementNS("http://www.w3.org/2000/svg","rect");d.setAttribute("class","mc-sunburst-webgl-hit"),d.setAttribute("x","0"),d.setAttribute("y","0"),d.setAttribute("width",String(Math.max(0,b.innerWidth))),d.setAttribute("height",String(Math.max(0,b.innerHeight))),d.setAttribute("fill","transparent"),b.layerGroup.appendChild(d);let f=function(a,b){if(0===a.arcs.length)return()=>null;let c=a.startAngle*Math.PI/180,d=a.endAngle*Math.PI/180,e=Math.min(c,d),f=Math.abs(d-c)<=j+1e-4,g=new Map;for(let c=0;c<a.arcs.length;c++){let d=a.arcs[c],f=d.geometry,h=Math.min(f.startAngle,f.endAngle),j=Math.max(f.startAngle,f.endAngle),k=b.arcBounds[4*c+3],l=(a,d)=>-1===k||k>0&&function(a,b,c,d,e){let f=0,g=d+(e-1)*5,h=c[g+3]+c[g+4],j=c[g]+c[g+2]*Math.cos(h),k=c[g+1]+c[g+2]*Math.sin(h);for(let e=d;e<=g;e+=5){var l,m;let d=c[e],g=c[e+1],h=c[e+2],n=c[e+3],o=c[e+4],p=d+h*Math.cos(n),q=g+h*Math.sin(n);l=j,(m=k)>b!=q>b&&a<l+(b-m)*(p-l)/(q-m)&&(f+=Math.sign(q-k)),f+=function(a,b,c,d,e,f,g){let h=b-d;if(Math.abs(h)>=e)return 0;let j=Math.sqrt((e+h)*(e-h)),k=Math.sign(g),l=Math.abs(g),m=b=>{let d=i(k*(Math.atan2(h,b)-f));return a<c+b&&d<l};return k*(Number(m(j))-Number(m(-j)))}(a,b,d,g,h,n,o),j=d+h*Math.cos(n+o),k=g+h*Math.sin(n+o)}return 0!==f}(a,d,b.boundary,40*c,k),m=Math.min(f.innerRadius,f.outerRadius),n=Math.max(f.innerRadius,f.outerRadius),o={arc:d,contains:l,aMin:h,aMax:j,sweep:j-h,relMin:h-e,relMax:j-e},p=g.get(d.depth);p?(m<p.minInner&&(p.minInner=m),n>p.maxOuter&&(p.maxOuter=n)):(p={minInner:m,maxOuter:n,entries:[]},g.set(d.depth,p)),p.entries.push(o)}let h=Array.from(g.values());if(f)for(let a of h)a.entries.sort((a,b)=>a.relMin-b.relMin);return(b,c)=>{let d=b-a.cx,g=c-a.cy,i=Math.hypot(d,g),j=Math.atan2(d,-g),k=l(j-e);for(let a=0;a<h.length;a++){let b=h[a];if(i<b.minInner||i>b.maxOuter)continue;let c=function(a,b,c,d,e,f,g){let h=a.entries;if(g&&h.length>16){let a=0,g=h.length-1,i=-1;for(;a<=g;){let b=Math.trunc((a+g)/2);h[b].relMin<=d?(i=b,a=b+1):g=b-1}if(i>=0){let a=h[i];if(d<=a.relMax&&m(a,b,c,e,f))return a.arc}}for(let a=0;a<h.length;a++)if(m(h[a],b,c,e,f))return h[a].arc;return null}(b,i,j,k,d,g,f);if(c)return c}return null}}(a,c.packed),g=a=>{if("number"!=typeof a.clientX)return null;let{x:d,y:e}=c.resolvePlotCoords(a,b);return f(d,e)};b.registerEventTargetResolver?.(d,a=>{let b=g(a);return b?k(b):null});let h=null,n=f=>{let g;if(h&&b.hideTooltip(),h=f,d.style.cursor=a.interactiveDrilldown&&f?.hasChildren?"pointer":"default","none"!==a.focusMode){let b=c.packed.fillColors,d=f?(0,e.r)(a,f.pathNames):null;g=d?function(a,b,c){let d=new Float32Array(b);for(let e=0;e<a.arcs.length;e++)c.has(a.arcs[e].pathKey)||(d[4*e+3]=.25*b[4*e+3]);return d}(a,b,d):b}c.onHoverChange(f?.index??-1,g)};if(d.addEventListener("mousemove",c=>{let d=g(c);d!==h&&(n(d),d&&(0,e.n)(d,b,a.cx,a.cy,c))}),d.addEventListener("mouseleave",()=>{h&&n(null)}),a.interactiveDrilldown&&c.callbacks?.onDrilldown){let a=c.callbacks.onDrilldown;d.addEventListener("click",c=>{if(b.isSelectionEnabled)return;let d=g(c);d?.hasChildren&&(b.hideTooltip(),a(d.pathNames))})}}(a,b,{resolvePlotCoords:d.i,packed:r,onHoverChange:(a,b)=>{var c,d;this.isAvailable&&this.gl&&this.sunburst&&(this.hoveredSunburstArc=a,b&&(c=this.gl,d=this.sunburst,c.bindBuffer(c.ARRAY_BUFFER,d.fillVbo),c.bufferData(c.ARRAY_BUFFER,b,c.DYNAMIC_DRAW)),p.call(this))},callbacks:f}),!0}function r(a){a.renderSunburstLayer=q,a.drawModes.sunburst=p,a.releaseResources((b,c)=>{a.sunburst&&function(a,b,c=!0){a.deleteBuffer(b.quadVbo),a.deleteBuffer(b.centerRadiiVbo),a.deleteBuffer(b.arcBoundsVbo),a.deleteBuffer(b.fillVbo),a.deleteBuffer(b.boundaryVbo),a.deleteVertexArray(b.vao),c&&a.deleteProgram(b.program)}(b,a.sunburst,c)})}var s=(0,c.i)(r);a.s(["n",0,n,"t",0,r])},73662,a=>{var b,c={alpha:!0,antialias:!0,premultipliedAlpha:!0,preserveDrawingBuffer:!1},d=new class{#a=null;#b=null;#c=new Map;#d=new Set;#e=!1;#f=a=>{this.handleContextLost(a)};#g=()=>{this.handleContextRestored()};get canvas(){return this.#a}get isContextLost(){return this.#e}get isAvailable(){return!this.#e&&null!==this.#b&&!("function"==typeof this.#b.isContextLost&&this.#b.isContextLost())}getStats(){return{activeSurfaces:this.#d.size,cachedPrograms:this.#c.size,hasContext:null!==this.#b,isContextLost:this.#e}}acquire(a){if(typeof document>"u")return null;if(!this.#b&&!this.#e){let a=this.#a??document.createElement("canvas"),b=a.getContext("webgl2",c);if(!b)return null;this.#a||=(a.addEventListener("webglcontextlost",this.#f,!1),a.addEventListener("webglcontextrestored",this.#g,!1),a),this.#b=b}return(this.#b||this.#e)&&this.#d.add(a),this.#b}release(a){if(this.#d.delete(a),this.#d.size>0)return;let b=this.#b,c=this.#e||null!==b&&"function"==typeof b.isContextLost&&b.isContextLost();if(b&&!c)for(let a of this.#c.values())b.deleteProgram(a);this.#c.clear(),this.#a&&(this.#a.removeEventListener("webglcontextlost",this.#f),this.#a.removeEventListener("webglcontextrestored",this.#g),this.#a.width=0,this.#a.height=0),this.#a=null,this.#b=null,this.#e=!1}getOrCreateProgram(a,b,c,d){let e=this.#b;if(!e||!this.isAvailable)return null;let f=this.#c.get(a);if(f)return f;let g=d(e,b,c);return g&&this.#c.set(a,g),g}beginFrame(a,b){let c=this.#b,d=this.#a;if(!c||!d||!this.isAvailable)return;let e=Math.max(1,a),f=Math.max(1,b);d.width<e&&(d.width=e),d.height<f&&(d.height=f);let g=d.height-f;c.viewport(0,g,e,f),(d.width!==e||d.height!==f)&&"function"==typeof c.scissor&&void 0!==c.SCISSOR_TEST&&(c.enable(c.SCISSOR_TEST),c.scissor(0,g,e,f))}presentFrame(a,b,c){let d=this.#b,e=this.#a;if(d&&"function"==typeof d.scissor&&void 0!==d.SCISSOR_TEST&&d.disable(d.SCISSOR_TEST),!e||!this.isAvailable)return;let f=Math.max(1,b),g=Math.max(1,c);a.clearRect(0,0,f,g),a.drawImage(e,0,0,f,g,0,0,f,g)}handleContextLost(a){if(a?.preventDefault(),!this.#e)for(let a of(this.#e=!0,this.#c.clear(),this.#d))a.onContextLost()}handleContextRestored(){if(this.#a)for(let a of(this.#e=!1,this.#c.clear(),this.#b=this.#a.getContext("webgl2",c),this.#d))a.onContextRestored(this.#b)}reset(){for(let a of Array.from(this.#d))this.release(a);0===this.#d.size&&(this.#b||this.#a)&&this.release({onContextLost:()=>void 0,onContextRestored:()=>void 0})}};function e(a,b,c){let d=a.createShader(b);return d?(a.shaderSource(d,c),a.compileShader(d),a.getShaderParameter(d,a.COMPILE_STATUS)?d:(a.deleteShader(d),null)):null}function f(a,b,c){let d=e(a,a.VERTEX_SHADER,b),f=e(a,a.FRAGMENT_SHADER,c);if(!d||!f)return d&&a.deleteShader(d),f&&a.deleteShader(f),null;let g=a.createProgram();return g?(a.attachShader(g,d),a.attachShader(g,f),a.linkProgram(g),a.deleteShader(d),a.deleteShader(f),a.getProgramParameter(g,a.LINK_STATUS)?g:(a.deleteProgram(g),null)):(a.deleteShader(d),a.deleteShader(f),null)}var g=()=>!1,h=class{#a;#b;#c;gl=null;#d=null;#e=!1;#f=1;#g=1;scatter=null;heatmap=null;lineArea=null;lineSeg=null;sankey=null;sankeyLinksOnTop=!1;sunburst=null;hoveredSunburstArc=-1;dims={width:0,height:0,marginLeft:0,marginTop:0,innerWidth:0,innerHeight:0};transform={k:1,x:0,y:0};barSvgPaints=[];lastMode=null;drawModes={};#h=[];renderScatterLayer=g;renderHeatmapLayer=g;renderTreemapLayer=g;renderSunburstLayer=g;renderBarLayer=g;renderRects=g;renderGroupedLineBuffers=g;renderLineLayer=g;renderSankeyLayer=g;renderTreeLayer=()=>null;lastCount=0;lastLinkCount=0;lastNodeCount=0;lineAreaCount=0;lineSegCount=0;linePointCount=0;linePointStrokeWidth=2.2;treeLinksOnTop=!1;lastClip=!1;lastBlendMode="normal";brushRect=[0,0,0,0];hoveredIndex=-1;markHover=[-1,0];focusedGroup=-1;dimAlpha=.22;groupNameToIndex=new Map;#i=!1;#j=!1;#k;#l;#m;constructor(a,b,c){let e=a.querySelector(".mc-chart-webgl"),f=e??document.createElement("canvas");e||(f.className="mc-chart-webgl",f.setAttribute("part","webgl-canvas"),f.setAttribute("aria-hidden","true"),f.hidden=!0,f.style.cssText="position:absolute;inset:0;pointer-events:none;z-index:0;",b.style.position="relative",b.style.zIndex="1",a.insertBefore(f,b)),this.#a=f,this.#b=b,this.#c=a;let g=()=>{this.scatter=null,this.heatmap=null,this.sankey=null,this.sunburst=null,this.lineArea=null,this.lineSeg=null};this.#k={onContextLost:()=>{this.#i=!0,g()},onContextRestored:a=>{this.#j||(this.#i=!1,this.gl=a,c?.())}};let h=f.getContext("2d");if(h&&"function"==typeof h.drawImage&&"function"==typeof h.clearRect){let a=d.acquire(this.#k);a&&(this.#e=!0,this.#d=h,this.gl=a)}else this.gl=f.getContext("webgl2",{alpha:!0,antialias:!0,premultipliedAlpha:!0,preserveDrawingBuffer:!1});this.#l=a=>{this.#e?d.handleContextLost(a):(a.preventDefault(),this.#i=!0,g())},this.#m=()=>{this.#j||(this.#e?d.handleContextRestored():(this.#i=!1,this.gl=this.#a.getContext("webgl2",{alpha:!0,antialias:!0,premultipliedAlpha:!0,preserveDrawingBuffer:!1}),c?.()))},this.gl&&(f.addEventListener("webglcontextlost",this.#l,!1),f.addEventListener("webglcontextrestored",this.#m,!1))}get isAvailable(){return!this.#j&&!this.#i&&null!==this.gl&&!("function"==typeof this.gl.isContextLost&&this.gl.isContextLost())}get isContextLost(){return this.#i}activate(a,b,c,d,e){this.gl&&this.isAvailable&&(this.dims={width:a.width,height:a.height,marginLeft:a.margin.left,marginTop:a.margin.top,innerWidth:a.innerWidth,innerHeight:a.innerHeight},this.#b=c,d&&(this.#c=d),this.#n(),this.#a.hidden=!1,c.style.background="transparent",d&&(d.style.background=b.background),this.transform={k:Number.isFinite(e.k)?e.k:1,x:Number.isFinite(e.x)?e.x:0,y:Number.isFinite(e.y)?e.y:0})}#n(){let a=this.gl;if(!a||!this.isAvailable)return;let b=Math.max(1,Math.min(3,"u">typeof window&&Number.isFinite(window.devicePixelRatio)?window.devicePixelRatio:1)),c=0,d=0,e=this.dims.width,f=this.dims.height,g=this.#b.getBoundingClientRect?.(),h=this.#c.getBoundingClientRect?.();if(g&&h&&g.width>0&&g.height>0&&this.dims.width>0&&this.dims.height>0){let a=Math.min(g.width/this.dims.width,g.height/this.dims.height);e=this.dims.width*a,f=this.dims.height*a,c=g.left-h.left+(g.width-e)/2,d=g.top-h.top+(g.height-f)/2}let i=Math.max(1,Math.round(e*b)),j=Math.max(1,Math.round(f*b));this.#f=i,this.#g=j,this.#a.width!==i&&(this.#a.width=i),this.#a.height!==j&&(this.#a.height=j),this.#a.style.left=`${c}px`,this.#a.style.top=`${d}px`,this.#a.style.width=`${e}px`,this.#a.style.height=`${f}px`,this.#e||a.viewport(0,0,i,j)}deactivate(a,b,c){this.barSvgPaints=[],this.brushRect=[0,0,0,0],this.hoveredIndex=-1,this.markHover[0]=-1,this.focusedGroup=-1,this.dimAlpha=.22,this.clear(),this.#a.hidden=!0,b.style.background=a.background,c&&(c.style.background="")}setTransform(a){this.transform={k:Number.isFinite(a.k)?a.k:1,x:Number.isFinite(a.x)?a.x:0,y:Number.isFinite(a.y)?a.y:0},this.#o(!0)}setBrushRect(a){let b=a&&Number.isFinite(a.x0)&&Number.isFinite(a.y0)&&Number.isFinite(a.x1)&&Number.isFinite(a.y1)&&a.x1>a.x0&&a.y1>a.y0?[a.x0,a.y0,a.x1,a.y1]:[0,0,0,0];(b[0]!==this.brushRect[0]||b[1]!==this.brushRect[1]||b[2]!==this.brushRect[2]||b[3]!==this.brushRect[3])&&(this.brushRect=b,this.#o(!1))}setHighlightState(a){let b=a?.hoveredIndex!==void 0&&null!==a.hoveredIndex&&Number.isFinite(a.hoveredIndex)&&a.hoveredIndex>=0?Math.trunc(a.hoveredIndex):-1,c=-1;if(a?.focusedGroup!==void 0&&null!==a.focusedGroup&&Number.isFinite(a.focusedGroup)&&a.focusedGroup>=0)c=Math.trunc(a.focusedGroup);else if(a?.focusedGroupId){let b=this.groupNameToIndex.get(a.focusedGroupId);void 0!==b&&(c=b)}let d=a?.dimAlpha!==void 0&&Number.isFinite(a.dimAlpha)?Math.max(.05,Math.min(1,a.dimAlpha)):.22;(b!==this.hoveredIndex||c!==this.focusedGroup||d!==this.dimAlpha)&&(this.hoveredIndex=b,this.focusedGroup=c,this.dimAlpha=d,this.#o(!1))}redraw(){this.#o(!0)}#o(a){this.isAvailable&&this.lastMode&&0!==this.lastCount&&(a&&this.#n(),this.drawModes[this.lastMode]?.call(this))}destroy(){if(this.#j)return;this.#j=!0,this.#a.removeEventListener("webglcontextlost",this.#l),this.#a.removeEventListener("webglcontextrestored",this.#m);let a=this.gl,b=!this.#e;if(a&&!("function"==typeof a.isContextLost&&a.isContextLost()))for(let c of this.#h)c(a,b);this.#e&&d.release(this.#k),this.barSvgPaints=[],this.scatter=null,this.heatmap=null,this.sankey=null,this.sunburst=null,this.lineArea=null,this.lineSeg=null,this.gl=null,this.#d=null,this.#e=!1,this.#a.remove()}clear(){let a=this.gl;a&&this.isAvailable&&(this.lastCount=0,this.lastLinkCount=0,this.lastNodeCount=0,this.lineAreaCount=0,this.lineSegCount=0,this.linePointCount=0,this.#e&&this.#d?this.#d.clearRect(0,0,this.#f,this.#g):(a.clearColor(0,0,0,0),a.clear(a.COLOR_BUFFER_BIT)))}beginDraw(a,b){this.#e&&d.beginFrame(this.#f,this.#g),a.disable(a.DEPTH_TEST),this.#p(a,b),a.clearColor(0,0,0,0),a.clear(a.COLOR_BUFFER_BIT)}endDraw(){this.#e&&this.#d&&d.presentFrame(this.#d,this.#f,this.#g)}acquireProgram(a,b,c,e){return this.#e?d.getOrCreateProgram(a,c,e,f):f(b,c,e)}#p(a,b){a.enable(a.BLEND),a.blendEquation(a.FUNC_ADD),"multiply"===b?a.blendFuncSeparate(a.DST_COLOR,a.ONE_MINUS_SRC_ALPHA,a.ONE,a.ONE_MINUS_SRC_ALPHA):"screen"===b?a.blendFuncSeparate(a.ONE,a.ONE_MINUS_SRC_COLOR,a.ONE,a.ONE_MINUS_SRC_ALPHA):"lighter"===b?a.blendFuncSeparate(a.SRC_ALPHA,a.ONE,a.ONE,a.ONE_MINUS_SRC_ALPHA):a.blendFuncSeparate(a.SRC_ALPHA,a.ONE_MINUS_SRC_ALPHA,a.ONE,a.ONE_MINUS_SRC_ALPHA)}setMarkHover(a,b){(a!==this.markHover[0]||b!==this.markHover[1])&&(this.markHover=[a,b],this.#o(!1))}applyInteractionUniforms(a,b){if(null!=b.uMarkHover){let[c,d]=this.markHover,e="sankey"!==this.lastMode;a.uniform2f(b.uMarkHover,e?c:-1,d)}"function"==typeof a.uniform4f&&a.uniform4f(b.uBrushRect,this.brushRect[0],this.brushRect[1],this.brushRect[2],this.brushRect[3]),a.uniform3f(b.uHighlight,this.hoveredIndex,this.focusedGroup,this.dimAlpha)}releaseResources(a){this.#h.push(a)}};function i(a){let b=a.trim();if(b.startsWith("#")){let a=b.slice(1);if(3===a.length||4===a.length)return[Number.parseInt(a[0]+a[0],16),Number.parseInt(a[1]+a[1],16),Number.parseInt(a[2]+a[2],16)];if(6===a.length||8===a.length)return[Number.parseInt(a.slice(0,2),16),Number.parseInt(a.slice(2,4),16),Number.parseInt(a.slice(4,6),16)]}let c=/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?=[\s/,)])/i.exec(b);if(c)return[+c[1],+c[2],+c[3]];let d=/^hsla?\(\s*([\d.]+)(?:deg)?[,\s]+([\d.]+)%[,\s]+([\d.]+)%/i.exec(b);if(d){let a=(d[1]%360+360)%360/60,b=d[2]/100,c=d[3]/100,e=(1-Math.abs(2*c-1))*b,f=e*(1-Math.abs(a%2-1)),g=c-e/2,[h,i,j]=a<1?[e,f,0]:a<2?[f,e,0]:a<3?[0,e,f]:a<4?[0,f,e]:a<5?[f,0,e]:[e,0,f];return[Math.round((h+g)*255),Math.round((i+g)*255),Math.round((j+g)*255)]}}a.s(["a",0,function(a,b,c,d){a.bindBuffer(a.ARRAY_BUFFER,c),a.enableVertexAttribArray(b),a.vertexAttribPointer(b,d,a.FLOAT,!1,0,0),a.vertexAttribDivisor(b,1)},"i",0,function(...a){return(b,c,d)=>{let e=new h(b,c,d);if(!e.isAvailable)return e.destroy(),null;for(let b of a)b(e);return e}},"n",0,function(a,b){let c=a.get(b);return void 0===c&&(c=a.size,a.set(b,c)),c},"r",0,function(a,c,d=1){let e=1===d?a:`${a}|${d}`,f=c.get(e);if(f)return f;let g=c.get(a);if(!g){let d=a.trim(),e=d.toLowerCase();if("transparent"===e||"none"===e)g=[0,0,0,0];else{var h;let a=i(d);a||=(h=d,void 0===b&&"u">typeof document&&(b=document.createElement("canvas").getContext("2d")),i(d=b?(b.fillStyle="#64748b",b.fillStyle=h,b.fillStyle):h)??[100,116,139]),g=[a[0]/255,a[1]/255,a[2]/255,function(a){let b=a.trim();if("transparent"===b.toLowerCase())return 0;if(b.startsWith("#"))return 5===b.length?Number.parseInt(b[4].repeat(2),16)/255:9===b.length?Number.parseInt(b.slice(-2),16)/255:1;let c=b.indexOf("/");if(c>=0){let a=b.slice(c+1).replace(")","").trim(),d=Number.parseFloat(a);if(Number.isFinite(d))return Math.max(0,Math.min(1,a.includes("%")?d/100:d))}let d=b.split(",");if(d.length>=4){let a=d[3].replace(")","").trim(),b=Number.parseFloat(a);if(Number.isFinite(b))return Math.max(0,Math.min(1,a.includes("%")?b/100:b))}return 1}(d)]}c.set(a,g)}if(1===d)return g;let j=[g[0],g[1],g[2],Math.max(0,Math.min(1,g[3]*d))];return c.set(e,j),j},"t",0,"http://www.w3.org/2000/svg"])}]);})()