module.exports=[81759,a=>{"use strict";var b=a.i(37327),c=a.i(5999),d=a.i(96481),e=a.i(43623),f=`#version 300 es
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
`,h=2*Math.PI;function i(a){let b=a%h;return b<0?b+h:b}var j=2*Math.PI;function k(a){return{target:"sunburstArc",category:"item",id:a.name,data:{id:a.name,name:a.name,breadcrumb:a.breadcrumb,pathNames:a.pathNames,depth:a.depth,value:a.value,percentage:a.percentage,index:a.index,count:a.totalCount,hasChildren:a.hasChildren,color:a.color}}}function l(a){let b=a%j;return b<0?b+j:b}function m(a,b,c,d,e){let f=a.arc.geometry;if(b<Math.min(f.innerRadius,f.outerRadius)||b>Math.max(f.innerRadius,f.outerRadius))return!1;let g=l(c-a.aMin);return(a.sweep>=j-1e-4||g<=a.sweep)&&a.contains(d,e)}var n=(0,b.t)({createWebGL2ChartSurface:()=>s,installSunburstRenderer:()=>r});function o(a){return this.sunburst??=function(a,b,c){let d=b(a,f,g),e=a.createVertexArray(),h=a.createBuffer(),i=a.createBuffer(),j=a.createBuffer(),k=a.createBuffer(),l=a.createBuffer();if(!d||!e||!h||!i||!j||!k||!l)return null;a.bindVertexArray(e),a.bindBuffer(a.ARRAY_BUFFER,h),a.bufferData(a.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,0,1,1,0,1,1]),a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0),c(a,1,i,4),c(a,2,j,4),c(a,3,k,4),a.bindBuffer(a.ARRAY_BUFFER,l);let m=40*Float32Array.BYTES_PER_ELEMENT;for(let b=0;b<10;b++){let c=4+b;a.enableVertexAttribArray(c),a.vertexAttribPointer(c,4,a.FLOAT,!1,m,4*b*Float32Array.BYTES_PER_ELEMENT),a.vertexAttribDivisor(c,1)}return a.bindVertexArray(null),{program:d,vao:e,quadVbo:h,centerRadiiVbo:i,arcBoundsVbo:j,fillVbo:k,boundaryVbo:l,uCanvasSize:a.getUniformLocation(d,"uCanvasSize"),uMargin:a.getUniformLocation(d,"uMargin"),uZoom:a.getUniformLocation(d,"uZoom"),uHoveredArc:a.getUniformLocation(d,"uHoveredArc")}}(a,(a,b,c)=>this.acquireProgram("sunburst",a,b,c),c.a),this.sunburst}function p(){var a,b,c,d;let e=this.gl,f=this.sunburst;e&&f&&this.isAvailable&&(this.beginDraw(e,"normal"),a=this.dims,b=this.transform,c=this.lastCount,d=this.hoveredSunburstArc,e.useProgram(f.program),e.uniform2f(f.uCanvasSize,a.width,a.height),e.uniform2f(f.uMargin,a.marginLeft,a.marginTop),e.uniform3f(f.uZoom,b.x,b.y,b.k),e.uniform1f(f.uHoveredArc,d),e.bindVertexArray(f.vao),e.drawArraysInstanced(e.TRIANGLES,0,6,c),e.bindVertexArray(null),this.endDraw())}function q(a,b,f){if(!this.isAvailable)return!1;let g=this.gl,n=o.call(this,g);if(!n)return!1;let q=a.arcs.length;if(b.layerGroup.replaceChildren(),this.lastMode="sunburst",this.hoveredSunburstArc=-1,this.lastCount=q,this.lastClip=!1,this.lastBlendMode="normal",0===q)return this.clear(),!0;let r=function(a,b,c){let d=a.arcs,e=d.length,f=new Float32Array(4*e),g=new Float32Array(4*e),j=new Float32Array(4*e),k=new Float32Array(40*e),l=new Map;for(let m=0;m<e;m++){let e=d[m],n=e.geometry,o=4*m;f[o]=a.cx,f[o+1]=a.cy,f[o+2]=n.innerRadius,f[o+3]=n.outerRadius,g[o]=n.startAngle,g[o+1]=n.endAngle,g[o+2]=n.padAngle,g[o+3]=function(a,b,c,d){if(1e-12>=Math.abs(a.outerRadius-a.innerRadius))return 0;if(Math.abs(a.endAngle-a.startAngle)>h-1e-12)return -1;let e=0,f=0,g=0,j=!1;for(let[,a,h]of b.matchAll(/([MLA])([^MLAZ]+)/g)){let b=h.split(",").map(Number);if("A"===a){if(5*e==40)return 0;(function(a,b,c,d,e){let[f,,,g,h,j,k]=e,l=(c-j)/2,m=(d-k)/2,n=Math.hypot(l,m);if(n<=1e-12||f<=0)return!1;let o=Math.max(f,n),p=(g===h?-1:1)*Math.sqrt((o/n)**2-1),q=(c+j)/2+p*m,r=(d+k)/2-p*l,s=Math.atan2(d-r,c-q),t=Math.atan2(k-r,j-q),u=h?1:-1;return a[b]=q,a[b+1]=r,a[b+2]=o,a[b+3]=s,a[b+4]=u*i(u*(t-s)),!0})(c,d+5*e,f,g,b)&&e++,f=b[5],g=b[6],j=!1}else[f,g]=b,j="L"===a}if(e>0&&j){if(5*e==40)return 0;c[d+5*e]=f,c[d+5*e+1]=g,e++}return e}(n,e.pathD,k,40*m);let p=c(function(a,b){let c=b.resolveFill?.({id:a.name,seriesId:a.pathNames[0]||a.name,category:a.pathNames[0]||a.name,index:a.index,value:a.value,color:a.color,chartType:"sunburst",target:"arc",datum:{id:a.name,name:a.name,breadcrumb:a.breadcrumb,pathNames:a.pathNames,depth:a.depth,value:a.value}});return c&&!c.trim().startsWith("url(")?c:a.color}(e,b),l,1);j[o]=p[0],j[o+1]=p[1],j[o+2]=p[2],j[o+3]=p[3]}return{centerRadii:f,arcBounds:g,fillColors:j,boundary:k}}(a,b,c.r);return g.bindVertexArray(n.vao),g.bindBuffer(g.ARRAY_BUFFER,n.centerRadiiVbo),g.bufferData(g.ARRAY_BUFFER,r.centerRadii,g.DYNAMIC_DRAW),g.bindBuffer(g.ARRAY_BUFFER,n.arcBoundsVbo),g.bufferData(g.ARRAY_BUFFER,r.arcBounds,g.DYNAMIC_DRAW),g.bindBuffer(g.ARRAY_BUFFER,n.fillVbo),g.bufferData(g.ARRAY_BUFFER,r.fillColors,g.DYNAMIC_DRAW),g.bindBuffer(g.ARRAY_BUFFER,n.boundaryVbo),g.bufferData(g.ARRAY_BUFFER,r.boundary,g.DYNAMIC_DRAW),g.bindVertexArray(null),p.call(this),(0,d.r)(b,a.arcs,a=>a.name,k,b=>(0,d.n)("path",{d:b.pathD,transform:`translate(${a.cx}, ${a.cy})`}),a=>({type:"sunburst-arc",label:a.breadcrumb,category:a.pathNames[0]||a.name})),function(a,b,c){if(!1===b.isInteractive||0===a.arcs.length)return;let d=document.createElementNS("http://www.w3.org/2000/svg","rect");d.setAttribute("class","mc-sunburst-webgl-hit"),d.setAttribute("x","0"),d.setAttribute("y","0"),d.setAttribute("width",String(Math.max(0,b.innerWidth))),d.setAttribute("height",String(Math.max(0,b.innerHeight))),d.setAttribute("fill","transparent"),b.layerGroup.appendChild(d);let f=function(a,b){if(0===a.arcs.length)return()=>null;let c=a.startAngle*Math.PI/180,d=a.endAngle*Math.PI/180,e=Math.min(c,d),f=Math.abs(d-c)<=j+1e-4,g=new Map;for(let c=0;c<a.arcs.length;c++){let d=a.arcs[c],f=d.geometry,h=Math.min(f.startAngle,f.endAngle),j=Math.max(f.startAngle,f.endAngle),k=b.arcBounds[4*c+3],l=(a,d)=>-1===k||k>0&&function(a,b,c,d,e){let f=0,g=d+(e-1)*5,h=c[g+3]+c[g+4],j=c[g]+c[g+2]*Math.cos(h),k=c[g+1]+c[g+2]*Math.sin(h);for(let e=d;e<=g;e+=5){var l,m;let d=c[e],g=c[e+1],h=c[e+2],n=c[e+3],o=c[e+4],p=d+h*Math.cos(n),q=g+h*Math.sin(n);l=j,(m=k)>b!=q>b&&a<l+(b-m)*(p-l)/(q-m)&&(f+=Math.sign(q-k)),f+=function(a,b,c,d,e,f,g){let h=b-d;if(Math.abs(h)>=e)return 0;let j=Math.sqrt((e+h)*(e-h)),k=Math.sign(g),l=Math.abs(g),m=b=>{let d=i(k*(Math.atan2(h,b)-f));return a<c+b&&d<l};return k*(Number(m(j))-Number(m(-j)))}(a,b,d,g,h,n,o),j=d+h*Math.cos(n+o),k=g+h*Math.sin(n+o)}return 0!==f}(a,d,b.boundary,40*c,k),m=Math.min(f.innerRadius,f.outerRadius),n=Math.max(f.innerRadius,f.outerRadius),o={arc:d,contains:l,aMin:h,aMax:j,sweep:j-h,relMin:h-e,relMax:j-e},p=g.get(d.depth);p?(m<p.minInner&&(p.minInner=m),n>p.maxOuter&&(p.maxOuter=n)):(p={minInner:m,maxOuter:n,entries:[]},g.set(d.depth,p)),p.entries.push(o)}let h=Array.from(g.values());if(f)for(let a of h)a.entries.sort((a,b)=>a.relMin-b.relMin);return(b,c)=>{let d=b-a.cx,g=c-a.cy,i=Math.hypot(d,g),j=Math.atan2(d,-g),k=l(j-e);for(let a=0;a<h.length;a++){let b=h[a];if(i<b.minInner||i>b.maxOuter)continue;let c=function(a,b,c,d,e,f,g){let h=a.entries;if(g&&h.length>16){let a=0,g=h.length-1,i=-1;for(;a<=g;){let b=Math.trunc((a+g)/2);h[b].relMin<=d?(i=b,a=b+1):g=b-1}if(i>=0){let a=h[i];if(d<=a.relMax&&m(a,b,c,e,f))return a.arc}}for(let a=0;a<h.length;a++)if(m(h[a],b,c,e,f))return h[a].arc;return null}(b,i,j,k,d,g,f);if(c)return c}return null}}(a,c.packed),g=a=>{if("number"!=typeof a.clientX)return null;let{x:d,y:e}=c.resolvePlotCoords(a,b);return f(d,e)};b.registerEventTargetResolver?.(d,a=>{let b=g(a);return b?k(b):null});let h=null,n=f=>{let g;if(h&&b.hideTooltip(),h=f,d.style.cursor=a.interactiveDrilldown&&f?.hasChildren?"pointer":"default","none"!==a.focusMode){let b=c.packed.fillColors,d=f?(0,e.r)(a,f.pathNames):null;g=d?function(a,b,c){let d=new Float32Array(b);for(let e=0;e<a.arcs.length;e++)c.has(a.arcs[e].pathKey)||(d[4*e+3]=.25*b[4*e+3]);return d}(a,b,d):b}c.onHoverChange(f?.index??-1,g)};if(d.addEventListener("mousemove",c=>{let d=g(c);d!==h&&(n(d),d&&(0,e.n)(d,b,a.cx,a.cy,c))}),d.addEventListener("mouseleave",()=>{h&&n(null)}),a.interactiveDrilldown&&c.callbacks?.onDrilldown){let a=c.callbacks.onDrilldown;d.addEventListener("click",c=>{if(b.isSelectionEnabled)return;let d=g(c);d?.hasChildren&&(b.hideTooltip(),a(d.pathNames))})}}(a,b,{resolvePlotCoords:d.i,packed:r,onHoverChange:(a,b)=>{var c,d;this.isAvailable&&this.gl&&this.sunburst&&(this.hoveredSunburstArc=a,b&&(c=this.gl,d=this.sunburst,c.bindBuffer(c.ARRAY_BUFFER,d.fillVbo),c.bufferData(c.ARRAY_BUFFER,b,c.DYNAMIC_DRAW)),p.call(this))},callbacks:f}),!0}function r(a){a.renderSunburstLayer=q,a.drawModes.sunburst=p,a.releaseResources((b,c)=>{a.sunburst&&function(a,b,c=!0){a.deleteBuffer(b.quadVbo),a.deleteBuffer(b.centerRadiiVbo),a.deleteBuffer(b.arcBoundsVbo),a.deleteBuffer(b.fillVbo),a.deleteBuffer(b.boundaryVbo),a.deleteVertexArray(b.vao),c&&a.deleteProgram(b.program)}(b,a.sunburst,c)})}var s=(0,c.i)(r);a.s(["n",0,n,"t",0,r])}];

//# sourceMappingURL=09ch_modern-charts_dist_chunks_webgl-render-sunburst-7xt09B-h_1heqwzuky7an-.js.map