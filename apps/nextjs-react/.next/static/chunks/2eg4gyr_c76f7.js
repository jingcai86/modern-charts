(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,10906,a=>{var b=a.i(36872);a.s(["t",0,function(){let a,c=new Map;return(d,e,f,g,h,i=0)=>{let j=g*g+h*h,k=e+f/2;if("circle"===d||typeof Path2D>"u"||(void 0===a&&(a=document.createElement("canvas").getContext("2d")),!a))return j<=k*k;let l=`${d}:${e}`,m=c.get(l);if(m||(m=new Path2D((0,b.n)(d,0,0,e)),256===c.size&&c.clear(),c.set(l,m)),0!==i){let a=-i*Math.PI/180,b=Math.cos(a),c=Math.sin(a);[g,h]=[g*b-h*c,g*c+h*b]}return!!a.isPointInPath(m,g,h)||!(f<=0)&&(a.lineWidth=f,a.isPointInStroke(m,g,h))}}])},36083,a=>{var b=a.i(5065),c=a.i(54990),d=a.i(36872),e=[-1e6,-1e6,1e6,1e6];function f(a){if(!a)return[0,0];let b=a.trim().split(/[\s,]+/).map(a=>Number.parseFloat(a)).filter(a=>Number.isFinite(a)&&a>=0);return 0===b.length?[0,0]:1===b.length?[b[0],b[0]]:[b[0],b[1]]}function g(a,d,e){let f="string"==typeof d?(0,c.n)(d):d,g=[],h=[],i=a[0].x,j=a[0].y,k=0;return(0,b.Y)().x(a=>a.x).y(a=>a.y).curve(f).context({moveTo(a,b){i=a,j=b,g.push({x:a,y:b})},lineTo(a,b){i=a,j=b,g.push({x:a,y:b})},bezierCurveTo(a,b,c,d,f,l){let m=i,n=j,o=Math.hypot(f-m,l-n),p=e?.[k]??Math.min(16,Math.max(4,Math.ceil(o/8)));h.push(p),k++;for(let e=1;e<=p;e++){let h=e/p,i=1-h,j=i*i,k=h*h;g.push({x:j*i*m+3*j*h*a+3*i*k*c+k*h*f,y:j*i*n+3*j*h*b+3*i*k*d+k*h*l})}i=f,j=l}})(a),{pts:g.length>=2?g:a.map(a=>({x:a.x,y:a.y})),spanSteps:h}}function h(a,b,c){let e=1/0,f=-1/0,g=1/0,h=-1/0;for(let b of a.points)b.defined&&(Number.isFinite(b.py)&&(b.py<e&&(e=b.py),b.py>f&&(f=b.py)),c&&Number.isFinite(b.py0)&&(b.py0<e&&(e=b.py0),b.py0>f&&(f=b.py0)),Number.isFinite(b.px)&&(b.px<g&&(g=b.px),b.px>h&&(h=b.px)));let i=(0,d.o)("y",Number.isFinite(e)?e:0,Number.isFinite(f)?f:b.innerHeight,b);return i.isPartial||i.isFullMatch?i:(0,d.o)("x",Number.isFinite(g)?g:0,Number.isFinite(h)?h:b.innerWidth,b)}function i(a,b){return"y"===a?[-1e6,b.start,1e6,b.end]:[b.start,-1e6,b.end,1e6]}function j(a){return a>0?[Math.min(.65,1.9*a),.02]:[0,0]}function k(a,b,c){if(!c.axis||!c.interval)return!0;if("y"===c.axis){let d=Math.min(a.py,b.py,a.py0,b.py0);return Math.max(a.py,b.py,a.py0,b.py0)>=c.interval.start&&d<=c.interval.end}let d=Math.min(a.px,b.px);return Math.max(a.px,b.px)>=c.interval.start&&d<=c.interval.end}function l(a,b,c){if(!c.axis||!c.interval)return!0;let d=.5*c.strokeWidth+2;if("y"===c.axis){let e=Math.min(a.py,b.py)-d;return Math.max(a.py,b.py)+d>=c.interval.start&&e<=c.interval.end}let e=Math.min(a.px,b.px)-d;return Math.max(a.px,b.px)+d>=c.interval.start&&e<=c.interval.end}a.s(["n",0,g,"t",0,function(a,b,c,d,m){let n=c.renderAreas??!!(a.enableArea||a.stacked||b.scaleConfig.y.stacked),o=!1!==c.renderLines,p=!1!==c.renderPoints,{totalDefined:q,visiblePoints:r}=function(a,b){let c=0,d=0;for(let e of a.series)for(let a of e.points)a.defined&&Number.isFinite(a.px)&&Number.isFinite(a.py)&&(c++,b&&a.radius>0&&d++);return{totalDefined:c,visiblePoints:d}}(a,p),s=new Map,{runs:t,areaCount:u,segCount:v}=n||o?function(a,b,c,d,m){let n=[],o=0,p=0;for(let q=0;q<a.series.length;q++){let r=a.series[q],{areaBands:s,lineBands:t}=function(a,b){let c=h(a,b,!1),d=c.isPartial||c.isFullMatch?h(a,b,!0):c,g=b.markers.find(a=>a.condition&&("item"===a.matchScope||"function"==typeof a.condition)),k=!!(a.hasThresholdMatches&&g),l=[],[m,n]=j(a.areaOpacity);if(d.isPartial){for(let b of d.baseIntervals)l.push({color:a.color,topAlpha:m,botAlpha:n,clipBounds:i(d.axis,b),axis:d.axis,interval:b});for(let b of d.overlays){let c=b.style.fill||b.style.color||a.color,[e,f]=j(b.style.opacity??a.areaOpacity);for(let a of b.intervals)l.push({color:c,topAlpha:e,botAlpha:f,clipBounds:i(d.axis,a),axis:d.axis,interval:a})}}else{let b=d.isFullMatch?d.overlays[d.overlays.length-1]:void 0,c=b?b.style.fill||b.style.color||a.color:k&&g&&(g.matchStyle?.color||g.matchStyle?.stroke)||a.color,[f,h]=j(b?.style.opacity??a.areaOpacity);l.push({color:c,topAlpha:f,botAlpha:h,clipBounds:e,axis:null,interval:null})}let o=[],[p,q]=f(a.strokeDasharray);if(c.isPartial){for(let b of c.baseIntervals)o.push({color:a.color,strokeWidth:a.strokeWidth,strokeOpacity:1,dashLen:p,gapLen:q,clipBounds:i(c.axis,b),axis:c.axis,interval:b});for(let b of c.overlays){let[d,e]=f(b.style.strokeDasharray??a.strokeDasharray);for(let f of b.intervals)o.push({color:b.style.stroke||b.style.color||a.color,strokeWidth:b.style.strokeWidth??a.strokeWidth,strokeOpacity:b.style.opacity??1,dashLen:d,gapLen:e,clipBounds:i(c.axis,f),axis:c.axis,interval:f})}}else{let b=c.isFullMatch?c.overlays[c.overlays.length-1]:void 0,d=a.color,h=a.strokeWidth,i=a.strokeDasharray,j=1;b?(d=b.style.stroke||b.style.color||a.color,h=b.style.strokeWidth??a.strokeWidth,i=b.style.strokeDasharray??a.strokeDasharray,j=b.style.opacity??1):k&&g&&(d=g.matchStyle?.stroke||g.matchStyle?.color||g.stroke||"#ef4444",h=g.matchStyle?.strokeWidth??a.strokeWidth,i=g.matchStyle?.strokeDasharray??a.strokeDasharray,j=g.matchStyle?.opacity??1);let[l,m]=f(i);o.push({color:d,strokeWidth:h,strokeOpacity:j,dashLen:l,gapLen:m,clipBounds:e,axis:null,interval:null})}return{areaBands:l,lineBands:o}}(r,b),u=function(a,b){let c=[];if(b){let b=a.filter(a=>a.defined&&Number.isFinite(a.px)&&Number.isFinite(a.py));return b.length>0&&c.push(b),c}let d=[];for(let b of a)b.defined&&Number.isFinite(b.px)&&Number.isFinite(b.py)?d.push(b):d.length>0&&(c.push(d),d=[]);return d.length>0&&c.push(d),c}(r.points,a.connectNulls),v=[],w=1/0,x=-1/0;for(let b of u){if(b.length<2)continue;let d=function(a,b,c){let d=a.map(a=>({px:a.px,py:a.py,py0:Number.isFinite(a.py0)?a.py0:a.py}));return d.length<2||"linear"===b?d:"step"===b||"stepAfter"===b||"stepBefore"===b?function(a,b){let c=[a[0]];for(let d=0;d<a.length-1;d++){let e=a[d],f=a[d+1];if("stepAfter"===b)c.push({...e,px:f.px},f);else if("stepBefore"===b)c.push({...f,px:e.px},f);else{let a=(e.px+f.px)*.5;c.push({...e,px:a},{...f,px:a})}}return"step"===b&&c.push(a[a.length-1]),c}(d,b):c&&d.length>=3?function(a,b){let c=g(a.map(a=>({x:a.px,y:a.py})),b),d=a[0].py0;if(a.every(a=>1e-4>=Math.abs(a.py0-d)))return c.pts.map(a=>({px:a.x,py:a.y,py0:d}));let e=g(a.map(a=>({x:a.px,y:a.py0})),b,c.spanSteps),f=e.pts.length===c.pts.length;return c.pts.map((a,b)=>({px:a.x,py:a.y,py0:f?e.pts[b].y:function(a,b){if(0===a.length)return 0;if(b<=a[0].x)return a[0].y;for(let c=1;c<a.length;c++){let d=a[c-1],e=a[c];if(b<=e.x){let a=e.x-d.x;if(1e-6>=Math.abs(a))return e.y;let c=(b-d.x)/a;return d.y+(e.y-d.y)*c}}return a[a.length-1].y}(e.pts,a.x)}))}(d,b):d}(b,a.curve,c);if(!(d.length<2))for(let a of(v.push(d),d))a.py<w&&(w=a.py),a.py>x&&(x=a.py),a.py0<w&&(w=a.py0),a.py0>x&&(x=a.py0)}let y=Number.isFinite(w)?w:0,z=Number.isFinite(x)&&x-y>1e-4?x:y+1;for(let a of v){if(d)for(let b of s)for(let c=0;c<a.length-1;c++)k(a[c],a[c+1],b)&&o++;if(m)for(let b of t)for(let c=0;c<a.length-1;c++)l(a[c],a[c+1],b)&&p++;n.push({verts:a,groupId:q,gradMinY:y,gradMaxY:z,areaBands:s,lineBands:t})}}return{runs:n,areaCount:o,segCount:p}}(a,b,q<=1500,n,o):{runs:[],areaCount:0,segCount:0},w=new Float32Array(4*u),x=new Float32Array(4*u),y=new Float32Array(4*u),z=new Float32Array(u),A=new Float32Array(4*u),B=new Float32Array(2*u),C=new Float32Array(4*v),D=new Float32Array(4*v),E=new Float32Array(4*v),F=new Float32Array(v),G=new Float32Array(4*v),H=0,I=0;for(let a of t){let b=a.verts;if(n)for(let c of a.areaBands){let e=d(c.color,s,1);for(let d=0;d<b.length-1;d++){let f=b[d],g=b[d+1];if(!k(f,g,c))continue;let h=4*H,i=2*H;w[h]=f.px,w[h+1]=f.py,w[h+2]=g.px,w[h+3]=g.py,x[h]=f.py0,x[h+1]=g.py0,x[h+2]=c.topAlpha,x[h+3]=c.botAlpha,y[h]=e[0],y[h+1]=e[1],y[h+2]=e[2],y[h+3]=e[3],A[h]=c.clipBounds[0],A[h+1]=c.clipBounds[1],A[h+2]=c.clipBounds[2],A[h+3]=c.clipBounds[3],B[i]=a.gradMinY,B[i+1]=a.gradMaxY,z[H]=a.groupId,H++}}if(o)for(let c of a.lineBands){let e=d(c.color,s,c.strokeOpacity),f=0;for(let d=0;d<b.length-1;d++){let g=b[d],h=b[d+1],i=Math.hypot(h.px-g.px,h.py-g.py);if(l(g,h,c)){let b=4*I;C[b]=g.px,C[b+1]=g.py,C[b+2]=h.px,C[b+3]=h.py,D[b]=e[0],D[b+1]=e[1],D[b+2]=e[2],D[b+3]=e[3],E[b]=c.strokeWidth,E[b+1]=c.dashLen,E[b+2]=c.gapLen,E[b+3]=f,G[b]=c.clipBounds[0],G[b+1]=c.clipBounds[1],G[b+2]=c.clipBounds[2],G[b+3]=c.clipBounds[3],F[I]=a.groupId,I++}f+=i}}}let J=p?r:0,{pointPosRadRot:K,pointFill:L,pointStroke:M,pointSymbol:N,pointGroup:O}=function(a,b,c,d,e,f){let g=new Float32Array(4*c),h=new Float32Array(4*c),i=new Float32Array(4*c),j=new Float32Array(c),k=new Float32Array(c);if(0===c)return{pointPosRadRot:g,pointFill:h,pointStroke:i,pointSymbol:j,pointGroup:k};let l=0;for(let c=0;c<a.series.length;c++)for(let m of a.series[c].points){if(!m.defined||m.radius<=0||!Number.isFinite(m.px)||!Number.isFinite(m.py))continue;let a=4*l;g[a]=m.px,g[a+1]=m.py,g[a+2]=m.radius,g[a+3]=0;let n=m.threshold.style.opacity??1,o=e(m.threshold.matched?m.color:b.theme.background,d,n);h[a]=o[0],h[a+1]=o[1],h[a+2]=o[2],h[a+3]=o[3];let p=e(m.threshold.style.stroke||m.color,d,n);i[a]=p[0],i[a+1]=p[1],i[a+2]=p[2],i[a+3]=p[3],j[l]=f[m.symbol]??0,k[l]=c,l++}return{pointPosRadRot:g,pointFill:h,pointStroke:i,pointSymbol:j,pointGroup:k}}(a,b,J,s,d,m);return{areaTop:w,areaBotAlpha:x,areaColor:y,areaGroup:z,areaClipBounds:A,areaGradY:B,areaCount:u,segPoints:C,segColor:D,segStyle:E,segGroup:F,segClipBounds:G,segCount:v,pointPosRadRot:K,pointFill:L,pointStroke:M,pointSymbol:N,pointGroup:O,pointCount:J,pointStrokeWidth:a.pointBorderWidth,groupNames:a.series.map(a=>a.id)}}])},57738,a=>{a.s(["t",0,function(a,b,c,d,e,f,g){if(!(f>=a)||!(f<=a+c)||!(g>=b)||!(g<=b+d))return!1;let h=Math.min(c,d)/2,i=Math.max(0,Math.min(e,h));if(0===i||h<3)return!0;let j=Math.max(a+i-f,f-(a+c-i),0),k=Math.max(b+i-g,g-(b+d-i),0);return j*j+k*k<=i*i}])},56368,a=>{var b=a.i(89346),c=a.i(73662),d=a.i(5096),e=a.i(90589),f=a.i(19475),g=a.i(57738),h=a.i(91488),i=(0,b.t)({createWebGL2ChartSurface:()=>r,installBarRenderer:()=>q}),j={coverage:"none",markerIds:[]};function k(a){let b=new Map;for(let c=0;c<a.length;c++){let d=a[c],e=b.get(d.indexValue);e||(e={count:0,absTotal:0,stackTotal:0},b.set(d.indexValue,e)),e.count+=1,e.absTotal+=Math.abs(d.value),e.stackTotal+=d.value}return b}function l(a,b,c,d){let e=d.get(a.indexValue),f=e?.absTotal??Math.abs(a.value),g=e?.stackTotal??a.value,h=f>0?Math.abs(a.value)/f*100:0,i="full"===c.coverage?a.color:a.originalColor;return{target:"barItem",category:"item",id:a.id,data:{id:a.id,key:a.key,seriesId:a.key,category:a.indexValue,indexValue:a.indexValue,value:a.value,index:a.index,count:a.total,total:a.total,seriesCount:b.activeKeys.length||1,categoryBarCount:e?.count??1,stackTotal:g,percentage:h,color:i,originalColor:a.originalColor,layout:b.layout,groupMode:b.groupMode,isHorizontal:a.isHorizontal,bounds:{x:a.x,y:a.y,width:a.width,height:a.height},threshold:a.threshold,thresholdCoverage:c.coverage,matchedMarkerIds:c.markerIds,datum:a.datum}}}function m(a,b,f,h){let i;if(!1===b.isInteractive||0===a.bars.length)return;let m=document.createElementNS(c.t,"rect");m.setAttribute("class","mc-bar-webgl-hit"),m.setAttribute("x","0"),m.setAttribute("y","0"),m.setAttribute("width",String(Math.max(0,b.innerWidth))),m.setAttribute("height",String(Math.max(0,b.innerHeight))),m.setAttribute("fill","transparent"),b.layerGroup.appendChild(m);let n=function(a){let b=a.bars;if(0===b.length)return()=>null;let c="horizontal"===a.layout,d=Math.max(4,Math.max(1,c?a.innerHeight:a.innerWidth)/Math.min(b.length,512)),e=new Map;for(let a=0;a<b.length;a++){let f=b[a];if(!Number.isFinite(f.x)||!Number.isFinite(f.y)||f.width<=0||f.height<=0)continue;let g=c?f.height:f.width,h=g<1?(1-g)/2:0,i=(c?f.y:f.x)-h,j=(c?f.y+f.height:f.x+f.width)+h,k=Math.floor(i/d),l=Math.floor(j/d);for(let b=k;b<=l;b++){let c=e.get(b);c||(c=[],e.set(b,c)),c.push(a)}}return(a,f)=>{let h=c?f:a,i=e.get(Math.floor(h/d));if(!i)return null;for(let c=i.length-1;c>=0;c--){let d=b[i[c]];if(function(a,b,c){if(a.width>=1&&a.height>=1)return(0,g.t)(a.x,a.y,a.width,a.height,a.rx,b,c);let d=a.width<1?(1-a.width)/2:0,e=a.height<1?(1-a.height)/2:0;return b>=a.x-d&&b<=a.x+a.width+d&&c>=a.y-e&&c<=a.y+a.height+e}(d,a,f))return d}return null}}(a),o=k(a.bars),p=a=>{if("number"!=typeof a.clientX)return null;let{x:c,y:e}=(0,d.i)(a,b);return n(c,e)},q=a=>f[a.index]??j;b.registerEventTargetResolver?.(m,b=>{let c=p(b);return c?l(c,a,q(c),o):null}),(0,d.a)(m,p,b.hideTooltip,(a,c)=>{i?.style.removeProperty("filter");let d=a?h[a.index]:-1;(i="number"==typeof d?void 0:d)&&(i.style.filter="brightness(1.1)"),this.setMarkHover("number"==typeof d?d:-1,1.1),a&&(0,e.t)(a,q(a),b,c,i)})}function n(){let{k:a,x:b,y:c}=this.transform,[d,e,f,g]=this.brushRect,h=f>d&&g>e;for(let{element:i,bar:j,groupId:k}of this.barSvgPaints){let l=(j.x+j.width/2+this.dims.marginLeft)*a+b,m=(j.y+j.height/2+this.dims.marginTop)*a+c;this.focusedGroup>=0&&k!==this.focusedGroup||h&&(l<d||l>f||m<e||m>g)?i.style.opacity=String(this.dimAlpha):i.style.removeProperty("opacity")}}function o(){n.call(this),0===this.lastCount?this.clear():h.t.call(this)}function p(a,b){if(!this.isAvailable)return!1;let e=this.gl,g=h.n.call(this,e);if(!g)return!1;if(b.layerGroup.replaceChildren(),this.lastMode="bar",this.markHover[0]=-1,this.barSvgPaints=[],this.lastClip=!1,this.lastBlendMode="normal",0===a.bars.length)return this.lastCount=0,this.clear(),!0;let{rects:i,fillColors:n,cornerAndShape:p,groupIds:q,groupMap:r,instanceCount:s,metaByIndex:t,svgPaints:u,hoverPaintByIndex:v}=function(a,b){let d=new Map,e=new Map,g=a.length,h=new Float32Array(4*g),i=new Float32Array(4*g),j=new Float32Array(2*g),k=new Float32Array(g),l=Array(g),m=b.markers.length>0,n=[],o=[],p=0;for(let g of a){let a=(0,f.n)(g,b),q=m?(0,f.r)(g,b,a):void 0,{plan:r,hasItemScopeMatch:s,fullStyle:t}=q??{},u=t?(0,f.i)(t,g.color,b):a,v=r?.isPartial&&!s,w=v?"partial":t?"full":"none";"none"!==w&&(l[g.index]={coverage:w,markerIds:r?.matchedMarkerIds.length?r.matchedMarkerIds:g.threshold.matchedMarkerIds});let x=(0,c.n)(e,g.key);if(v||t?.stroke||!function(a){if(!a)return!1;let b=a.trim().toLowerCase();return"transparent"===b||b.startsWith("#")||b.startsWith("rgb")||b.startsWith("hsl")}(u)){let{element:c}=(0,f.t)(g,b,q??(0,f.r)(g,b,a));c.setAttribute("aria-hidden","true"),c.setAttribute("pointer-events","none"),c.classList.add("mc-bar-webgl-paint"),b.layerGroup.appendChild(c),n.push({element:c,bar:g,groupId:x}),o[g.index]=c;continue}let y=4*p;h[y]=g.x,h[y+1]=g.y,h[y+2]=g.width,h[y+3]=g.height;let z=g.width>0&&g.height>0?t?.opacity??1:0;i.set((0,c.r)(u,d,z),y),j[2*p]=g.rx,k[p]=x,o[g.index]=p++}return{rects:h.subarray(0,4*p),fillColors:i.subarray(0,4*p),cornerAndShape:j.subarray(0,2*p),groupIds:k.subarray(0,p),groupMap:e,instanceCount:p,metaByIndex:l,svgPaints:n,hoverPaintByIndex:o}}(a.bars,b);if(this.lastCount=s,this.barSvgPaints=u,this.groupNameToIndex=r,s>0&&h.i.call(this,e,g,i,n,p,q),b.registerWebGLSelectionItem){let c=k(a.bars);(0,d.r)(b,a.bars,a=>a.id,b=>l(b,a,t?.[b.index]??j,c),a=>(0,d.t)(a.x,a.y,a.width,a.height,a.rx),a=>({type:"bar",label:`${a.key} in ${a.indexValue}`}))}return o.call(this),m.call(this,a,b,t,v),!0}function q(a){a.renderBarLayer=p,a.drawModes.bar=o}var r=(0,c.i)(h.r,q);a.s(["n",0,i,"t",0,q])},80997,a=>{var b=a.i(89346),c=a.i(73662),d=a.i(5096),e=a.i(90589),f=a.i(57738),g=a.i(91488),h=(0,b.t)({createWebGL2ChartSurface:()=>n,installHeatmapRenderer:()=>m});function i(a){return{target:"heatmapCell",category:"item",id:`${a.rowId}-${a.colId}`,data:{id:`${a.rowId}-${a.colId}`,row:a.rowId,column:a.colId,rowId:a.rowId,colId:a.colId,x:a.colId,y:a.rowId,value:a.value,index:a.index,count:a.totalCount,color:a.color,bounds:{x:a.x,y:a.y,width:a.width,height:a.height}}}}function j(a,b,c){if("circle"===a.shape){let d=a.x+a.width/2,e=a.y+a.height/2,f=a.width/2,g=b-d,h=c-e;return g*g+h*h<=f*f}return(0,f.t)(a.x,a.y,a.width,a.height,a.rx,b,c)}function k(a,b){if(!1===b.isInteractive||0===a.cells.length)return;let f=document.createElementNS(c.t,"rect");f.setAttribute("class","mc-heatmap-webgl-hit"),f.setAttribute("x","0"),f.setAttribute("y","0"),f.setAttribute("width",String(Math.max(0,b.innerWidth))),f.setAttribute("height",String(Math.max(0,b.innerHeight))),f.setAttribute("fill","transparent"),b.layerGroup.appendChild(f);let g=function(a,b){let c=a.rowIds.length,d=a.colIds.length;if(0===c||0===d||0===a.cells.length)return()=>null;let e="function"==typeof b.xScale?.bandwidth?b.xScale.bandwidth():36,f="function"==typeof b.yScale?.bandwidth?b.yScale.bandwidth():36,g=Number(b.xScale?.(a.colIds[0])??0),h=Number(b.xScale?.(a.colIds[d-1])??g),i=Number(b.yScale?.(a.rowIds[0])??0),k=Number(b.yScale?.(a.rowIds[c-1])??i),l=d>1?(h-g)/(d-1):e,m=c>1?(k-i)/(c-1):f;return(b,h)=>{let k=d>1&&Math.abs(l)>1e-6?Math.round((b-g-e/2)/l):0,n=c>1&&Math.abs(m)>1e-6?Math.round((h-i-f/2)/m):0,o=Math.max(0,Math.min(d-1,k)),p=Math.max(0,Math.min(c-1,n)),q=a.cells[p*d+o];if(q&&j(q,b,h))return q;for(let e=-1;e<=1;e++){let f=p+e;if(!(f<0||f>=c))for(let c=-1;c<=1;c++){if(0===e&&0===c)continue;let g=o+c;if(g<0||g>=d)continue;let i=a.cells[f*d+g];if(i&&j(i,b,h))return i}}return null}}(a,b),h=a=>{if("number"!=typeof a.clientX)return null;let{x:c,y:e}=(0,d.i)(a,b);return g(c,e)};b.registerEventTargetResolver?.(f,a=>{let b=h(a);return b?i(b):null}),(0,d.a)(f,h,b.hideTooltip,(a,c)=>{this.setMarkHover(a?.index??-1,1.12),a&&(0,e.n)(a,b,c)})}function l(a,b){if(!this.isAvailable)return!1;let e=this.gl,f=g.n.call(this,e);if(!f)return!1;let h=a.cells,j=h.length;if(b.layerGroup.replaceChildren(),this.lastMode="heatmap",this.markHover[0]=-1,this.lastCount=j,this.lastClip=!1,this.lastBlendMode="normal",0===j)return this.clear(),!0;let l=new Float32Array(4*j),m=new Float32Array(4*j),n=new Float32Array(2*j),o=new Float32Array(j),p=new Map,q=new Map;for(let a=0;a<j;a++){let b=h[a],d=4*a,e=2*a;l[d]=b.x,l[d+1]=b.y,l[d+2]=b.width,l[d+3]=b.height;let f=(0,c.r)(b.color,q,1);m[d]=f[0],m[d+1]=f[1],m[d+2]=f[2],m[d+3]=f[3],n[e]=b.rx,n[e+1]=+("circle"===b.shape),o[a]=(0,c.n)(p,b.rowId)}return this.groupNameToIndex=p,g.i.call(this,e,f,l,m,n,o),g.t.call(this),(0,d.r)(b,h,a=>`${a.rowId}-${a.colId}`,i,a=>"circle"===a.shape?(0,d.n)("circle",{cx:a.x+a.width/2,cy:a.y+a.height/2,r:a.width/2}):(0,d.t)(a.x,a.y,a.width,a.height,a.rx),a=>({type:"cell",label:`${a.rowId} \xd7 ${a.colId}`,seriesId:a.rowId,category:a.colId})),k.call(this,a,b),!0}function m(a){a.renderHeatmapLayer=l}var n=(0,c.i)(g.r,m);a.s(["n",0,h,"t",0,m])},13471,a=>{var b=a.i(89346),c=a.i(36872),d=a.i(21886),e=a.i(5096),f=a.i(73662),g=a.i(18882),h=a.i(10906),i=a.i(36083),j=a.i(44581),k="http://www.w3.org/2000/svg";function l(a){for(let b=1;b<a.length;b++)if(a[b].px<a[b-1].px)return!1;return!0}function m(a,b,c=!1){let d=0,e=a.length;for(;d<e;){let f=Math.trunc((d+e)/2);a[f].px<b||c&&a[f].px===b?d=f+1:e=f}return d}function n(a){return a.threshold.style.strokeWidth??a.borderWidth}function o(a){return{target:"linePoint",category:"item",id:a.id,data:{id:a.id,seriesId:a.seriesId,x:a.xValue,y:a.yValue,value:a.yValue,index:a.globalIndex,pointIndex:a.pointIndex,count:a.totalPoints,total:a.totalPoints,color:a.color,position:{x:a.px,y:a.py},threshold:a.threshold,datum:a.raw}}}var p=(0,b.t)({createWebGL2ChartSurface:()=>s,installLineRenderer:()=>r});function q(a,b,p={}){if(!this.isAvailable)return!1;let r=(0,i.t)(a,b,p,f.r,j.t);return!!g.i.call(this,r)&&(b.layerGroup.replaceChildren(),this.lastCount>0&&function(a,b,d){if(b.registerWebGLSelectionItem&&!1!==d.renderPoints)for(let d of a.series)(0,e.r)(b,d.points.filter(a=>a.defined&&a.radius>0),a=>a.id,o,a=>(0,e.n)("path",{d:(0,c.n)(a.symbol,a.px,a.py,a.radius)}),a=>({type:"point",label:`${a.seriesId} ${a.xValue}`,category:String(a.xValue)}))}(a,b,p),function(a,b,c,e,f){var g;let i,j,p,q,r,s;if(!1===b.isInteractive||0===a.series.length)return;let t=(c.enableSlices??a.enableSlices)&&a.series[0].points.length>0,u=t?(j=(g=b.innerWidth)/(i=a.series[0].points).length,p=i.every(a=>Number.isFinite(a.px))&&l(i),a=>{let b=p?m(i,a+j/2,!0)-1:i.length-1;for(;b>=0;b--){let c=(0,d.r)(i[b].px,g,j);if(a>=c.left&&a<=c.left+c.width)return b;if(p&&a>c.left+c.width)break}return -1}):void 0,v=!1===c.renderPoints?void 0:(q=0,r=a.series.map(({points:a})=>{let b=a.filter(a=>a.defined&&a.radius>0&&Number.isFinite(a.px)&&Number.isFinite(a.py)),c=b.reduce((a,b)=>Math.max(a,1.12*b.radius+2*n(b)),0),d=q;return q+=b.length,{points:b,sorted:l(b),maxHitR:c,firstIndex:d}}),s=(0,h.t)(),(a,b,c)=>{for(let d=r.length-1;d>=0;d--){let{points:e,sorted:f,maxHitR:g,firstIndex:h}=r[d],i=g+2.24*!!c,j=f?m(e,a-i):0,k=f?m(e,a+i,!0):e.length;for(let d=k-1;d>=j;d--){let f=e[d],g=f.radius+2*(f===c);if(s(f.symbol,g,n(f),a-f.px,b-f.py))return{point:f,gpuIndex:h+d}}}return null});if(!v&&!u)return;let w=t?(0,d.n)(a,b):null,x=document.createElementNS(k,"rect");x.setAttribute("class","mc-line-webgl-hit"),x.setAttribute("x","0"),x.setAttribute("y","0"),x.setAttribute("width",String(Math.max(0,b.innerWidth))),x.setAttribute("height",String(Math.max(0,b.innerHeight))),x.setAttribute("fill","transparent"),b.layerGroup.appendChild(x);let y=document.createElementNS(k,"path");y.setAttribute("class","mc-line-webgl-highlight"),y.setAttribute("pointer-events","none"),y.setAttribute("display","none"),b.layerGroup.appendChild(y);let z=null,A,B=a=>{let{x:d,y:f}=e(a,b),g=u?.(d)??-1,h=g<0||c.pointsAboveSlices?v?.(d,f,z):null;return{slice:h?-1:g,point:h?.point??null,gpuIndex:h?.gpuIndex??-1}};b.registerEventTargetResolver?.(x,b=>{if("number"!=typeof b.clientX)return null;let{point:c,slice:e}=B(b);return c?o(c):e>=0?(0,d.t)(a,e):null});let C=()=>{z=null,A=-1,y.setAttribute("display","none"),y.removeAttribute("data-series-id"),y.removeAttribute("data-point-index"),w?.hide(),x.style.cursor="default",b.hideTooltip()};x.addEventListener("mousemove",c=>{let{point:e,slice:g,gpuIndex:h}=B(c);(e!==z||g!==A)&&(C(),z=e,A=g,f(h),e?((0,d.o)(y,e,e.radius+2),y.setAttribute("fill",e.color),y.setAttribute("stroke",e.threshold.style.stroke||e.color),y.setAttribute("stroke-width",String(n(e))),y.setAttribute("opacity",String(e.threshold.style.opacity??1)),e.threshold.style.strokeDasharray?y.setAttribute("stroke-dasharray",e.threshold.style.strokeDasharray):y.removeAttribute("stroke-dasharray"),y.setAttribute("data-series-id",e.seriesId),y.setAttribute("data-point-index",String(e.pointIndex)),y.removeAttribute("display"),x.style.cursor="pointer",(0,d.s)(e,y,b,c)):g>=0&&w&&(x.style.cursor="crosshair",(0,d.i)(a,g,b,c,w)))}),x.addEventListener("mouseleave",()=>{C(),f(-1)})}(a,b,p,e.i,a=>this.setMarkHover(a,-1)),!0)}function r(a){a.renderLineLayer=q}var s=(0,f.i)(j.r,g.r,r);a.s(["n",0,p,"t",0,r])},85539,a=>{var b=a.i(89346),c=a.i(73662),d=a.i(5096),e=a.i(91488),f=a.i(62748),g=`#version 300 es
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
`;function i(a,b){if(a<=0)return 0;if(a>=1)return 1;let c=0,d=1;for(let e=0;e<18;e++){let e=(c+d)*.5;(function(a,b){let c=1-a;return 3*c*c*a*b+3*c*a*a*(1-b)+a*a*a})(e,b)<a?c=e:d=e}return(c+d)*.5}function j(a,b,c){for(let d=a.length-1;d>=0;d--){let e=a[d];if(function(a,b,c){let d=Math.max(4,a.x1-a.x0),e=Math.max(4,a.y1-a.y0),f=b-a.x0,g=c-a.y0;if(f<0||g<0||f>d||g>e)return!1;let h=Math.min(d,e)/2;if(h<3)return!0;let i=Math.min(a.borderRadius,h),j=Math.max(0,i-f,f-(d-i)),k=Math.max(0,i-g,g-(e-i));return j*j+k*k<=i*i}(e,b,c))return{kind:"node",id:e.id,node:e}}return null}function k(a,b,c){for(let d=a.length-1;d>=0;d--){let e=a[d];if(function(a,b,c){let d=.5*a.width;if(a.isVertical){let e=Math.min(a.sy,a.ty),f=Math.max(a.sy,a.ty);if(c<e||c>f)return!1;let g=Math.min(a.sx,a.tx)-d,h=Math.max(a.sx,a.tx)+d;if(b<g||b>h)return!1;let j=a.ty-a.sy,k=i(Math.abs(j)>1e-6?(c-a.sy)/j:.5,a.curveness);return Math.abs(b-(a.sx+(a.tx-a.sx)*(3*(1-k)*k*k+k*k*k)))<=d}let e=Math.min(a.sx,a.tx),f=Math.max(a.sx,a.tx);if(b<e||b>f)return!1;let g=Math.min(a.sy,a.ty)-d,h=Math.max(a.sy,a.ty)+d;if(c<g||c>h)return!1;let j=a.tx-a.sx,k=i(Math.abs(j)>1e-6?(b-a.sx)/j:.5,a.curveness);return Math.abs(c-(a.sy+(a.ty-a.sy)*(3*(1-k)*k*k+k*k*k)))<=d}(e,b,c))return{kind:"link",id:e.id,link:e}}return null}function l(a){return{target:"sankeyNode",category:"item",id:a.id,data:{id:a.id,name:a.name,column:a.column,value:a.value,index:a.index,count:a.totalNodes,color:a.color,bounds:{x:a.x0,y:a.y0,width:Math.max(4,a.x1-a.x0),height:Math.max(4,a.y1-a.y0)}}}}function m(a){return{target:"sankeyLink",category:"item",id:a.id,data:{id:a.id,source:a.source.id,sourceName:a.source.name,target:a.target.id,targetName:a.target.name,value:a.value,index:a.index,count:a.totalLinks,width:a.width,color:a.source.color}}}var n=(0,b.t)({createWebGL2ChartSurface:()=>w,installSankeyRenderer:()=>v}),o={renderLinks:!0,renderNodes:!0};function p(a){let b=this.sankey;b&&0!==this.lastLinkCount&&(a.useProgram(b.program),a.uniform2f(b.uCanvasSize,this.dims.width,this.dims.height),a.uniform2f(b.uMargin,this.dims.marginLeft,this.dims.marginTop),a.uniform3f(b.uZoom,this.transform.x,this.transform.y,this.transform.k),a.bindVertexArray(b.vao),a.drawArraysInstanced(a.TRIANGLES,0,144,this.lastLinkCount),a.bindVertexArray(null))}function q(a){let b=this.heatmap;b&&0!==this.lastNodeCount&&(a.useProgram(b.program),a.uniform2f(b.uCanvasSize,this.dims.width,this.dims.height),a.uniform2f(b.uMargin,this.dims.marginLeft,this.dims.marginTop),a.uniform3f(b.uZoom,this.transform.x,this.transform.y,this.transform.k),this.applyInteractionUniforms(a,b),a.bindVertexArray(b.vao),a.drawArraysInstanced(a.TRIANGLES,0,6,this.lastNodeCount),a.bindVertexArray(null))}function r(){let a=this.gl;a&&this.isAvailable&&(this.beginDraw(a,"normal"),this.sankeyLinksOnTop?(q.call(this,a),p.call(this,a)):(p.call(this,a),q.call(this,a)),this.endDraw())}function s(a,b,c){let d=this.gl;if(!d||!this.isAvailable||"sankey"!==this.lastMode)return;let{linkSourceColors:e,linkTargetColors:g,nodeColors:h}=function(a,b,c){if(!c)return{linkSourceColors:b.linkSourceColors,linkTargetColors:b.linkTargetColors,nodeColors:b.nodeColors};let d=(0,f.r)(a,{kind:c.kind,id:c.id},a.focusMode);if(!d){if("link"!==c.kind)return{linkSourceColors:b.linkSourceColors,linkTargetColors:b.linkTargetColors,nodeColors:b.nodeColors};let a=new Float32Array(b.linkSourceColors),d=new Float32Array(b.linkTargetColors),e=c.link.index,f=Math.min(.92,c.link.opacity+.35);return a[4*e+3]=b.linkPaintAlphas[2*e]*f,d[4*e+3]=b.linkPaintAlphas[2*e+1]*f,{linkSourceColors:a,linkTargetColors:d,nodeColors:b.nodeColors}}let{activeNodeIds:e,activeLinkIds:g}=d,h=new Float32Array(b.linkSourceColors),i=new Float32Array(b.linkTargetColors),j=new Float32Array(b.nodeColors);for(let c=0;c<h.length/4;c++){let d=a.links[c],e=g.has(d.id)?Math.min(.92,d.opacity+.35):Math.max(.06,.18*d.opacity);h[4*c+3]=b.linkPaintAlphas[2*c]*e,i[4*c+3]=b.linkPaintAlphas[2*c+1]*e}for(let c=0;c<j.length/4;c++){let d=a.nodes[c],f=e.has(d.id);j[4*c+3]=f?b.nodeColors[4*c+3]:.22*b.nodeColors[4*c+3]}return{linkSourceColors:h,linkTargetColors:i,nodeColors:j}}(a,b,c);this.lastLinkCount>0&&this.sankey&&(d.bindVertexArray(this.sankey.vao),d.bindBuffer(d.ARRAY_BUFFER,this.sankey.sourceColorVbo),d.bufferData(d.ARRAY_BUFFER,e,d.DYNAMIC_DRAW),d.bindBuffer(d.ARRAY_BUFFER,this.sankey.targetColorVbo),d.bufferData(d.ARRAY_BUFFER,g,d.DYNAMIC_DRAW),d.bindVertexArray(null)),this.lastNodeCount>0&&this.heatmap&&(d.bindVertexArray(this.heatmap.vao),d.bindBuffer(d.ARRAY_BUFFER,this.heatmap.fillVbo),d.bufferData(d.ARRAY_BUFFER,h,d.DYNAMIC_DRAW),d.bindVertexArray(null)),r.call(this)}function t(a){var b;let d,e,f,i,j,k,l;return this.sankey??=(d=(b={linkProgram:(a,b,c)=>this.acquireProgram("sankey",a,b,c),bindInstancedFloatAttr:c.a}).linkProgram(a,g,h),e=a.createVertexArray(),f=a.createBuffer(),i=a.createBuffer(),j=a.createBuffer(),k=a.createBuffer(),l=a.createBuffer(),d&&e&&f&&i&&j&&k&&l?(a.bindVertexArray(e),a.bindBuffer(a.ARRAY_BUFFER,f),a.bufferData(a.ARRAY_BUFFER,function(){let a=new Float32Array(288),b=0;for(let c=0;c<24;c++){let d=c/24,e=(c+1)/24;a[b++]=d,a[b++]=-1,a[b++]=e,a[b++]=-1,a[b++]=d,a[b++]=1,a[b++]=d,a[b++]=1,a[b++]=e,a[b++]=-1,a[b++]=e,a[b++]=1}return a}(),a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0),b.bindInstancedFloatAttr(a,1,i,4),b.bindInstancedFloatAttr(a,2,j,3),b.bindInstancedFloatAttr(a,3,k,4),b.bindInstancedFloatAttr(a,4,l,4),a.bindVertexArray(null),{program:d,vao:e,stripVbo:f,endpointsVbo:i,paramsVbo:j,sourceColorVbo:k,targetColorVbo:l,uCanvasSize:a.getUniformLocation(d,"uCanvasSize"),uMargin:a.getUniformLocation(d,"uMargin"),uZoom:a.getUniformLocation(d,"uZoom")}):null),this.sankey}function u(a,b,g=o){if(!this.isAvailable)return!1;let h=this.gl,i=g.renderLinks?a.links.length:0,n=g.renderNodes?a.nodes.length:0,p=i>0?t.call(this,h):null,q=n>0?e.n.call(this,h):null;if(i>0&&!p||n>0&&!q)return!1;if(b.layerGroup.replaceChildren(),this.lastMode="sankey",this.sankeyLinksOnTop=!0===g.linksOnTop,this.lastLinkCount=i,this.lastNodeCount=n,this.lastCount=i+n,this.lastClip=!1,this.lastBlendMode="normal",0===this.lastCount)return this.clear(),!0;let v=function(a,b,c,d){let e=d.renderLinks?a.links.length:0,f=d.renderNodes?a.nodes.length:0,g=new Float32Array(4*e),h=new Float32Array(3*e),i=new Float32Array(4*e),j=new Float32Array(4*e),k=new Float32Array(2*e),l=new Float32Array(4*f),m=new Float32Array(4*f),n=new Float32Array(2*f),o=new Map;for(let d=0;d<e;d++){let e=a.links[d],f=4*d,l=3*d;g[f]=e.sx,g[f+1]=e.sy,g[f+2]=e.tx,g[f+3]=e.ty,h[l]=e.width,h[l+1]=e.curveness,h[l+2]=+!!e.isVertical;let m=b.resolveFill?.({id:e.id,seriesId:e.source.id,category:e.target.id,index:e.index,value:e.value,color:e.source.color,chartType:"sankey",target:"link",datum:{id:e.id,source:e.source.id,target:e.target.id,value:e.value}}),n=!!m&&m!==e.source.color&&!m.startsWith("url("),p=n?m:e.source.color,q=n?m:e.target.color,r=c(p,o),s=c(q,o),t=Math.max(0,Math.min(1,e.opacity));k[2*d]=r[3],k[2*d+1]=s[3],i[f]=r[0],i[f+1]=r[1],i[f+2]=r[2],i[f+3]=r[3]*t,j[f]=s[0],j[f+1]=s[1],j[f+2]=s[2],j[f+3]=s[3]*t}for(let d=0;d<f;d++){var p,q;let e=a.nodes[d],f=4*d,g=2*d;l[f]=e.x0,l[f+1]=e.y0,l[f+2]=Math.max(4,e.x1-e.x0),l[f+3]=Math.max(4,e.y1-e.y0);let h=c((p=b.resolveFill?.({id:e.id,seriesId:e.id,category:e.name,index:e.index,value:e.value,color:e.color,chartType:"sankey",target:"node",datum:e}),q=e.color,!p||p.startsWith("url(")?q:p),o,1);m[f]=h[0],m[f+1]=h[1],m[f+2]=h[2],m[f+3]=h[3],n[g]=e.borderRadius,n[g+1]=0}return{linkEndpoints:g,linkParams:h,linkSourceColors:i,linkTargetColors:j,linkPaintAlphas:k,nodeRects:l,nodeColors:m,nodeCornerShape:n}}(a,b,c.r,g);if(p&&(h.bindVertexArray(p.vao),h.bindBuffer(h.ARRAY_BUFFER,p.endpointsVbo),h.bufferData(h.ARRAY_BUFFER,v.linkEndpoints,h.DYNAMIC_DRAW),h.bindBuffer(h.ARRAY_BUFFER,p.paramsVbo),h.bufferData(h.ARRAY_BUFFER,v.linkParams,h.DYNAMIC_DRAW),h.bindBuffer(h.ARRAY_BUFFER,p.sourceColorVbo),h.bufferData(h.ARRAY_BUFFER,v.linkSourceColors,h.DYNAMIC_DRAW),h.bindBuffer(h.ARRAY_BUFFER,p.targetColorVbo),h.bufferData(h.ARRAY_BUFFER,v.linkTargetColors,h.DYNAMIC_DRAW),h.bindVertexArray(null)),q){let a=new Float32Array(n).fill(-1);h.bindVertexArray(q.vao),h.bindBuffer(h.ARRAY_BUFFER,q.rectVbo),h.bufferData(h.ARRAY_BUFFER,v.nodeRects,h.DYNAMIC_DRAW),h.bindBuffer(h.ARRAY_BUFFER,q.fillVbo),h.bufferData(h.ARRAY_BUFFER,v.nodeColors,h.DYNAMIC_DRAW),h.bindBuffer(h.ARRAY_BUFFER,q.cornerShapeVbo),h.bufferData(h.ARRAY_BUFFER,v.nodeCornerShape,h.DYNAMIC_DRAW),h.bindBuffer(h.ARRAY_BUFFER,q.groupVbo),h.bufferData(h.ARRAY_BUFFER,a,h.DYNAMIC_DRAW),h.bindVertexArray(null)}return r.call(this),g.renderLinks&&(0,d.r)(b,a.links,a=>a.id,m,a=>(0,d.n)("path",{d:a.pathD}),a=>({type:"sankey-link",label:`${a.source.name} → ${a.target.name}`,source:a.source.name,target:a.target.name})),g.renderNodes&&(0,d.r)(b,a.nodes,a=>a.id,l,a=>(0,d.t)(a.x0,a.y0,Math.max(4,a.x1-a.x0),Math.max(4,a.y1-a.y0),a.borderRadius),a=>({type:"sankey-node",label:a.name})),function(a,b,c,d,e){if(!1===b.isInteractive||0===a.nodes.length&&0===a.links.length)return;let g=document.createElementNS("http://www.w3.org/2000/svg","rect");g.setAttribute("class","mc-sankey-webgl-hit"),g.setAttribute("x","0"),g.setAttribute("y","0"),g.setAttribute("width",String(Math.max(0,b.innerWidth))),g.setAttribute("height",String(Math.max(0,b.innerHeight))),g.setAttribute("fill","transparent"),b.layerGroup.appendChild(g);let h=e=>{if("number"!=typeof e.clientX)return null;let{x:f,y:g}=c(e,b);return d.linksOnTop&&d.renderLinks?k(a.links,f,g)??(d.renderNodes?j(a.nodes,f,g):null):(d.renderNodes?j(a.nodes,f,g):null)??(d.renderLinks?k(a.links,f,g):null)};b.registerEventTargetResolver?.(g,a=>{let b=h(a);return b?"node"===b.kind?l(b.node):m(b.link):null});let i=null;g.addEventListener("mousemove",a=>{let c=h(a);(c?.kind!==i?.kind||c?.id!==i?.id)&&(i&&b.hideTooltip(),i=c,g.style.cursor=c?"pointer":"default",e(c),c?.kind==="node"?(0,f.n)(c.node,b,a):c?.kind==="link"&&(0,f.t)(c.link,b,a))}),g.addEventListener("mouseleave",()=>{i&&(i=null,g.style.cursor="default",e(null),b.hideTooltip())})}(a,b,d.i,g,b=>s.call(this,a,v,b)),!0}function v(a){a.renderSankeyLayer=u,a.drawModes.sankey=r,a.releaseResources((b,c)=>{a.sankey&&function(a,b,c=!0){a.deleteBuffer(b.stripVbo),a.deleteBuffer(b.endpointsVbo),a.deleteBuffer(b.paramsVbo),a.deleteBuffer(b.sourceColorVbo),a.deleteBuffer(b.targetColorVbo),a.deleteVertexArray(b.vao),c&&a.deleteProgram(b.program)}(b,a.sankey,c)})}var w=(0,c.i)(e.r,v);a.s(["n",0,n,"t",0,v])},26660,a=>{var b=a.i(89346),c=a.i(73662),d=a.i(5096),e=a.i(36872),f=a.i(10906),g=a.i(44581),h=(0,b.t)({createWebGL2ChartSurface:()=>m,installScatterRenderer:()=>l});function i(a,b,g,h){if(!1===b.isInteractive||0===a.nodes.length)return;let i=document.createElementNS(c.t,"rect");i.setAttribute("class","mc-scatter-webgl-hit"),i.setAttribute("x","0"),i.setAttribute("y","0"),i.setAttribute("width",String(Math.max(0,b.innerWidth))),i.setAttribute("height",String(Math.max(0,b.innerHeight))),i.setAttribute("fill","transparent"),a.useMesh&&(i.style.cursor="crosshair");let j=document.createElementNS(c.t,"path");j.setAttribute("class","mc-scatter-webgl-highlight"),j.setAttribute("aria-hidden","true"),j.setAttribute("pointer-events","none"),j.setAttribute("display","none"),b.layerGroup.appendChild(i),b.layerGroup.appendChild(j);let k=function(a,b,c,d){let e=a=>1.12*a+3.6,g=(0,f.t)(),h=6;for(let b=0;b<a.length;b++)a[b].radius>h&&(h=a[b].radius);let i=Math.max(18,Math.ceil(2*e(h))),j=new Map,k=(a,b)=>(a+32768)*65536+(b+32768);for(let b=0;b<a.length;b++){let c=a[b];if(!Number.isFinite(c.px)||!Number.isFinite(c.py))continue;let d=k(Math.floor(c.px/i),Math.floor(c.py/i)),e=j.get(d);e||(e=[],j.set(d,e)),e.push(b)}let l=[],m=(a,b)=>j.get(k(a,b))??l,n=(b,c,d,f)=>{for(let h=b.length-1;h>=0&&b[h]>f;h--){let f=a[b[h]],i=c-f.px,j=d-f.py,k=e(f.radius);if(!(Math.abs(i)>k||Math.abs(j)>k)&&g(f.symbol,f.radius,1.8,i,j,f.symbolRotate))return b[h]}return f};return(e,f,g)=>{if(b&&(e<0||e>c||f<0||f>d))return null;let h=Math.floor(e/i),j=Math.floor(f/i);return((b,c,d,e)=>{let f=-1;for(let a=-1;a<=1;a++)for(let g=-1;g<=1;g++)f=n(m(d+a,e+g),b,c,f);return f>=0?a[f]:null})(e,f,h,j)??(g?((b,c,d,e)=>{let f=-1,g=1/0,h=d=>{let{px:e,py:h}=a[d],i=e-b,j=h-c,k=i*i+j*j;(k<g||k===g&&d<f)&&(g=k,f=d)};for(let j=0;j<=24;j++){for(let a=-j;a<=j;a++)for(let b=-j;b<=j;b++)(Math.abs(a)===j||Math.abs(b)===j)&&m(d+a,e+b).forEach(h);let k=Math.min(b-(d-j)*i,(d+j+1)*i-b,c-(e-j)*i,(e+j+1)*i-c);if(g<k*k)return a[f]}return a.forEach((a,b)=>h(b)),f>=0?a[f]:null})(e,f,h,j):null)}}(a.nodes,a.clip,b.innerWidth,b.innerHeight),l=c=>{if("number"!=typeof c.clientX)return null;let{x:e,y:f}=(0,d.i)(c,b);return k(e,f,a.useMesh)};b.registerEventTargetResolver?.(i,a=>{let b=l(a);return b?(0,e.t)(b):null}),(0,d.a)(i,l,b.hideTooltip,(a,d)=>{if(!a){j.setAttribute("display","none"),j.removeAttribute("data-active-index"),this.setMarkHover(-1,0);return}j.setAttribute("d",(0,e.n)(a.symbol,a.px,a.py,a.radius)),a.symbolRotate?j.setAttribute("transform",`rotate(${a.symbolRotate} ${a.px} ${a.py})`):j.removeAttribute("transform");let f=g[a.index]??a.color,i=/^\s*url\(/i.test(f);j.setAttribute("fill",i?f:"none"),j.setAttribute("fill-opacity","0.96"),j.setAttribute("stroke",i?a.threshold.style.stroke||a.color:"none"),j.setAttribute("stroke-width","1.8"),j.setAttribute("data-active-index",String(a.index)),j.removeAttribute("display");let k=i?-1:.96*(0,c.r)(f,h)[3];this.setMarkHover(a.index,k),(0,e.i)(a,j,b,d.clientX,d.clientY)},a.useMesh?()=>"crosshair":void 0)}function j(){let a=this.gl,b=this.scatter;a&&b&&this.isAvailable&&(this.beginDraw(a,this.lastBlendMode),a.useProgram(b.program),a.uniform2f(b.uCanvasSize,this.dims.width,this.dims.height),a.uniform2f(b.uMargin,this.dims.marginLeft,this.dims.marginTop),a.uniform2f(b.uInnerSize,this.dims.innerWidth,this.dims.innerHeight),a.uniform3f(b.uZoom,this.transform.x,this.transform.y,this.transform.k),a.uniform1f(b.uClip,+!!this.lastClip),a.uniform1f(b.uStrokeWidth,1.8),this.applyInteractionUniforms(a,b),a.bindVertexArray(b.vao),a.drawArraysInstanced(a.TRIANGLES,0,6,this.lastCount),a.bindVertexArray(null),this.endDraw())}function k(a,b){if(!this.isAvailable)return!1;let f=this.gl,h=g.n.call(this,f);if(!h)return!1;let k=a.nodes,l=k.length;if(b.layerGroup.replaceChildren(),b.layerGroup.removeAttribute("clip-path"),b.layerGroup.removeAttribute("data-clipped"),a.clip&&b.layerGroup.setAttribute("data-clipped","true"),this.lastMode="scatter",this.markHover[0]=-1,this.lastCount=l,this.lastClip=a.clip,this.lastBlendMode=a.blendMode||"normal",0===l)return this.clear(),!0;let m=new Float32Array(4*l),n=new Float32Array(4*l),o=!1===b.isInteractive?void 0:Array(l),p=new Float32Array(4*l),q=new Float32Array(l),r=new Float32Array(l),s=new Map,t=new Map;for(let a=0;a<l;a++){let d=k[a],f=4*a;m[f]=d.px,m[f+1]=d.py,m[f+2]=d.radius,m[f+3]=d.symbolRotate*Math.PI/180;let h=(0,e.r)(d,b),i=/^\s*url\(/i.test(h)?d.color:h;o&&(o[a]=h);let j=(0,c.r)(i,t,d.threshold.style.opacity??.74);n[f]=j[0],n[f+1]=j[1],n[f+2]=j[2],n[f+3]=j[3];let l=(0,c.r)(d.threshold.style.stroke||d.color,t,1);p[f]=l[0],p[f+1]=l[1],p[f+2]=l[2],p[f+3]=l[3],q[a]=g.t[d.symbol]??0,r[a]=(0,c.n)(s,d.seriesId)}return this.groupNameToIndex=s,f.bindVertexArray(h.vao),f.bindBuffer(f.ARRAY_BUFFER,h.posRadRotVbo),f.bufferData(f.ARRAY_BUFFER,m,f.DYNAMIC_DRAW),f.bindBuffer(f.ARRAY_BUFFER,h.fillVbo),f.bufferData(f.ARRAY_BUFFER,n,f.DYNAMIC_DRAW),f.bindBuffer(f.ARRAY_BUFFER,h.strokeVbo),f.bufferData(f.ARRAY_BUFFER,p,f.DYNAMIC_DRAW),f.bindBuffer(f.ARRAY_BUFFER,h.symbolVbo),f.bufferData(f.ARRAY_BUFFER,q,f.DYNAMIC_DRAW),f.bindBuffer(f.ARRAY_BUFFER,h.groupVbo),f.bufferData(f.ARRAY_BUFFER,r,f.DYNAMIC_DRAW),f.bindVertexArray(null),(0,d.r)(b,k,a=>a.label||`${a.seriesId}-${a.index}`,e.t,a=>(0,d.n)("path",{d:(0,e.n)(a.symbol,a.px,a.py,a.radius),transform:`rotate(${a.symbolRotate} ${a.px} ${a.py})`}),a=>({type:"scatter-node",label:a.label||a.seriesId,category:`x=${a.xValue}`})),j.call(this),o&&i.call(this,a,b,o,t),!0}function l(a){a.renderScatterLayer=k,a.drawModes.scatter=j}var m=(0,c.i)(g.r,l);a.s(["n",0,h,"t",0,l])},30930,a=>{var b=a.i(89346),c=a.i(73662),d=a.i(5096),e=a.i(36313),f=`#version 300 es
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
`,h=2*Math.PI;function i(a){let b=a%h;return b<0?b+h:b}var j=2*Math.PI;function k(a){return{target:"sunburstArc",category:"item",id:a.name,data:{id:a.name,name:a.name,breadcrumb:a.breadcrumb,pathNames:a.pathNames,depth:a.depth,value:a.value,percentage:a.percentage,index:a.index,count:a.totalCount,hasChildren:a.hasChildren,color:a.color}}}function l(a){let b=a%j;return b<0?b+j:b}function m(a,b,c,d,e){let f=a.arc.geometry;if(b<Math.min(f.innerRadius,f.outerRadius)||b>Math.max(f.innerRadius,f.outerRadius))return!1;let g=l(c-a.aMin);return(a.sweep>=j-1e-4||g<=a.sweep)&&a.contains(d,e)}var n=(0,b.t)({createWebGL2ChartSurface:()=>s,installSunburstRenderer:()=>r});function o(a){return this.sunburst??=function(a,b,c){let d=b(a,f,g),e=a.createVertexArray(),h=a.createBuffer(),i=a.createBuffer(),j=a.createBuffer(),k=a.createBuffer(),l=a.createBuffer();if(!d||!e||!h||!i||!j||!k||!l)return null;a.bindVertexArray(e),a.bindBuffer(a.ARRAY_BUFFER,h),a.bufferData(a.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,0,1,1,0,1,1]),a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0),c(a,1,i,4),c(a,2,j,4),c(a,3,k,4),a.bindBuffer(a.ARRAY_BUFFER,l);let m=40*Float32Array.BYTES_PER_ELEMENT;for(let b=0;b<10;b++){let c=4+b;a.enableVertexAttribArray(c),a.vertexAttribPointer(c,4,a.FLOAT,!1,m,4*b*Float32Array.BYTES_PER_ELEMENT),a.vertexAttribDivisor(c,1)}return a.bindVertexArray(null),{program:d,vao:e,quadVbo:h,centerRadiiVbo:i,arcBoundsVbo:j,fillVbo:k,boundaryVbo:l,uCanvasSize:a.getUniformLocation(d,"uCanvasSize"),uMargin:a.getUniformLocation(d,"uMargin"),uZoom:a.getUniformLocation(d,"uZoom"),uHoveredArc:a.getUniformLocation(d,"uHoveredArc")}}(a,(a,b,c)=>this.acquireProgram("sunburst",a,b,c),c.a),this.sunburst}function p(){var a,b,c,d;let e=this.gl,f=this.sunburst;e&&f&&this.isAvailable&&(this.beginDraw(e,"normal"),a=this.dims,b=this.transform,c=this.lastCount,d=this.hoveredSunburstArc,e.useProgram(f.program),e.uniform2f(f.uCanvasSize,a.width,a.height),e.uniform2f(f.uMargin,a.marginLeft,a.marginTop),e.uniform3f(f.uZoom,b.x,b.y,b.k),e.uniform1f(f.uHoveredArc,d),e.bindVertexArray(f.vao),e.drawArraysInstanced(e.TRIANGLES,0,6,c),e.bindVertexArray(null),this.endDraw())}function q(a,b,f){if(!this.isAvailable)return!1;let g=this.gl,n=o.call(this,g);if(!n)return!1;let q=a.arcs.length;if(b.layerGroup.replaceChildren(),this.lastMode="sunburst",this.hoveredSunburstArc=-1,this.lastCount=q,this.lastClip=!1,this.lastBlendMode="normal",0===q)return this.clear(),!0;let r=function(a,b,c){let d=a.arcs,e=d.length,f=new Float32Array(4*e),g=new Float32Array(4*e),j=new Float32Array(4*e),k=new Float32Array(40*e),l=new Map;for(let m=0;m<e;m++){let e=d[m],n=e.geometry,o=4*m;f[o]=a.cx,f[o+1]=a.cy,f[o+2]=n.innerRadius,f[o+3]=n.outerRadius,g[o]=n.startAngle,g[o+1]=n.endAngle,g[o+2]=n.padAngle,g[o+3]=function(a,b,c,d){if(1e-12>=Math.abs(a.outerRadius-a.innerRadius))return 0;if(Math.abs(a.endAngle-a.startAngle)>h-1e-12)return -1;let e=0,f=0,g=0,j=!1;for(let[,a,h]of b.matchAll(/([MLA])([^MLAZ]+)/g)){let b=h.split(",").map(Number);if("A"===a){if(5*e==40)return 0;(function(a,b,c,d,e){let[f,,,g,h,j,k]=e,l=(c-j)/2,m=(d-k)/2,n=Math.hypot(l,m);if(n<=1e-12||f<=0)return!1;let o=Math.max(f,n),p=(g===h?-1:1)*Math.sqrt((o/n)**2-1),q=(c+j)/2+p*m,r=(d+k)/2-p*l,s=Math.atan2(d-r,c-q),t=Math.atan2(k-r,j-q),u=h?1:-1;return a[b]=q,a[b+1]=r,a[b+2]=o,a[b+3]=s,a[b+4]=u*i(u*(t-s)),!0})(c,d+5*e,f,g,b)&&e++,f=b[5],g=b[6],j=!1}else[f,g]=b,j="L"===a}if(e>0&&j){if(5*e==40)return 0;c[d+5*e]=f,c[d+5*e+1]=g,e++}return e}(n,e.pathD,k,40*m);let p=c(function(a,b){let c=b.resolveFill?.({id:a.name,seriesId:a.pathNames[0]||a.name,category:a.pathNames[0]||a.name,index:a.index,value:a.value,color:a.color,chartType:"sunburst",target:"arc",datum:{id:a.name,name:a.name,breadcrumb:a.breadcrumb,pathNames:a.pathNames,depth:a.depth,value:a.value}});return c&&!c.trim().startsWith("url(")?c:a.color}(e,b),l,1);j[o]=p[0],j[o+1]=p[1],j[o+2]=p[2],j[o+3]=p[3]}return{centerRadii:f,arcBounds:g,fillColors:j,boundary:k}}(a,b,c.r);return g.bindVertexArray(n.vao),g.bindBuffer(g.ARRAY_BUFFER,n.centerRadiiVbo),g.bufferData(g.ARRAY_BUFFER,r.centerRadii,g.DYNAMIC_DRAW),g.bindBuffer(g.ARRAY_BUFFER,n.arcBoundsVbo),g.bufferData(g.ARRAY_BUFFER,r.arcBounds,g.DYNAMIC_DRAW),g.bindBuffer(g.ARRAY_BUFFER,n.fillVbo),g.bufferData(g.ARRAY_BUFFER,r.fillColors,g.DYNAMIC_DRAW),g.bindBuffer(g.ARRAY_BUFFER,n.boundaryVbo),g.bufferData(g.ARRAY_BUFFER,r.boundary,g.DYNAMIC_DRAW),g.bindVertexArray(null),p.call(this),(0,d.r)(b,a.arcs,a=>a.name,k,b=>(0,d.n)("path",{d:b.pathD,transform:`translate(${a.cx}, ${a.cy})`}),a=>({type:"sunburst-arc",label:a.breadcrumb,category:a.pathNames[0]||a.name})),function(a,b,c){if(!1===b.isInteractive||0===a.arcs.length)return;let d=document.createElementNS("http://www.w3.org/2000/svg","rect");d.setAttribute("class","mc-sunburst-webgl-hit"),d.setAttribute("x","0"),d.setAttribute("y","0"),d.setAttribute("width",String(Math.max(0,b.innerWidth))),d.setAttribute("height",String(Math.max(0,b.innerHeight))),d.setAttribute("fill","transparent"),b.layerGroup.appendChild(d);let f=function(a,b){if(0===a.arcs.length)return()=>null;let c=a.startAngle*Math.PI/180,d=a.endAngle*Math.PI/180,e=Math.min(c,d),f=Math.abs(d-c)<=j+1e-4,g=new Map;for(let c=0;c<a.arcs.length;c++){let d=a.arcs[c],f=d.geometry,h=Math.min(f.startAngle,f.endAngle),j=Math.max(f.startAngle,f.endAngle),k=b.arcBounds[4*c+3],l=(a,d)=>-1===k||k>0&&function(a,b,c,d,e){let f=0,g=d+(e-1)*5,h=c[g+3]+c[g+4],j=c[g]+c[g+2]*Math.cos(h),k=c[g+1]+c[g+2]*Math.sin(h);for(let e=d;e<=g;e+=5){var l,m;let d=c[e],g=c[e+1],h=c[e+2],n=c[e+3],o=c[e+4],p=d+h*Math.cos(n),q=g+h*Math.sin(n);l=j,(m=k)>b!=q>b&&a<l+(b-m)*(p-l)/(q-m)&&(f+=Math.sign(q-k)),f+=function(a,b,c,d,e,f,g){let h=b-d;if(Math.abs(h)>=e)return 0;let j=Math.sqrt((e+h)*(e-h)),k=Math.sign(g),l=Math.abs(g),m=b=>{let d=i(k*(Math.atan2(h,b)-f));return a<c+b&&d<l};return k*(Number(m(j))-Number(m(-j)))}(a,b,d,g,h,n,o),j=d+h*Math.cos(n+o),k=g+h*Math.sin(n+o)}return 0!==f}(a,d,b.boundary,40*c,k),m=Math.min(f.innerRadius,f.outerRadius),n=Math.max(f.innerRadius,f.outerRadius),o={arc:d,contains:l,aMin:h,aMax:j,sweep:j-h,relMin:h-e,relMax:j-e},p=g.get(d.depth);p?(m<p.minInner&&(p.minInner=m),n>p.maxOuter&&(p.maxOuter=n)):(p={minInner:m,maxOuter:n,entries:[]},g.set(d.depth,p)),p.entries.push(o)}let h=Array.from(g.values());if(f)for(let a of h)a.entries.sort((a,b)=>a.relMin-b.relMin);return(b,c)=>{let d=b-a.cx,g=c-a.cy,i=Math.hypot(d,g),j=Math.atan2(d,-g),k=l(j-e);for(let a=0;a<h.length;a++){let b=h[a];if(i<b.minInner||i>b.maxOuter)continue;let c=function(a,b,c,d,e,f,g){let h=a.entries;if(g&&h.length>16){let a=0,g=h.length-1,i=-1;for(;a<=g;){let b=Math.trunc((a+g)/2);h[b].relMin<=d?(i=b,a=b+1):g=b-1}if(i>=0){let a=h[i];if(d<=a.relMax&&m(a,b,c,e,f))return a.arc}}for(let a=0;a<h.length;a++)if(m(h[a],b,c,e,f))return h[a].arc;return null}(b,i,j,k,d,g,f);if(c)return c}return null}}(a,c.packed),g=a=>{if("number"!=typeof a.clientX)return null;let{x:d,y:e}=c.resolvePlotCoords(a,b);return f(d,e)};b.registerEventTargetResolver?.(d,a=>{let b=g(a);return b?k(b):null});let h=null,n=f=>{let g;if(h&&b.hideTooltip(),h=f,d.style.cursor=a.interactiveDrilldown&&f?.hasChildren?"pointer":"default","none"!==a.focusMode){let b=c.packed.fillColors,d=f?(0,e.r)(a,f.pathNames):null;g=d?function(a,b,c){let d=new Float32Array(b);for(let e=0;e<a.arcs.length;e++)c.has(a.arcs[e].pathKey)||(d[4*e+3]=.25*b[4*e+3]);return d}(a,b,d):b}c.onHoverChange(f?.index??-1,g)};if(d.addEventListener("mousemove",c=>{let d=g(c);d!==h&&(n(d),d&&(0,e.n)(d,b,a.cx,a.cy,c))}),d.addEventListener("mouseleave",()=>{h&&n(null)}),a.interactiveDrilldown&&c.callbacks?.onDrilldown){let a=c.callbacks.onDrilldown;d.addEventListener("click",c=>{if(b.isSelectionEnabled)return;let d=g(c);d?.hasChildren&&(b.hideTooltip(),a(d.pathNames))})}}(a,b,{resolvePlotCoords:d.i,packed:r,onHoverChange:(a,b)=>{var c,d;this.isAvailable&&this.gl&&this.sunburst&&(this.hoveredSunburstArc=a,b&&(c=this.gl,d=this.sunburst,c.bindBuffer(c.ARRAY_BUFFER,d.fillVbo),c.bufferData(c.ARRAY_BUFFER,b,c.DYNAMIC_DRAW)),p.call(this))},callbacks:f}),!0}function r(a){a.renderSunburstLayer=q,a.drawModes.sunburst=p,a.releaseResources((b,c)=>{a.sunburst&&function(a,b,c=!0){a.deleteBuffer(b.quadVbo),a.deleteBuffer(b.centerRadiiVbo),a.deleteBuffer(b.arcBoundsVbo),a.deleteBuffer(b.fillVbo),a.deleteBuffer(b.boundaryVbo),a.deleteVertexArray(b.vao),c&&a.deleteProgram(b.program)}(b,a.sunburst,c)})}var s=(0,c.i)(r);a.s(["n",0,n,"t",0,r])},63870,a=>{var b=a.i(89346),c=a.i(73662),d=a.i(18882),e=a.i(44581),f=(0,b.t)({createWebGL2ChartSurface:()=>i,installTreeRenderer:()=>h});function g(a,b,f){if(!this.isAvailable)return null;let g=this.gl,h=a(c.r);if(!h)return this.clear(),null;let i=h.segGroup.length,j=h.pointSymbol.length,k=i?d.n.call(this,g):null,l=j?e.n.call(this,g):null;if(i&&!k||j&&!l)return this.clear(),null;this.lastMode="tree",this.lastCount=i+j,this.lineAreaCount=0,this.lineSegCount=i,this.linePointCount=j,this.linePointStrokeWidth=f,this.treeLinksOnTop=b;let m=(a,b)=>{g.bindBuffer(g.ARRAY_BUFFER,a),g.bufferData(g.ARRAY_BUFFER,b,g.DYNAMIC_DRAW)};return k&&(m(k.pointsVbo,h.segPoints),m(k.colorVbo,h.segColor),m(k.styleVbo,h.segStyle),m(k.groupVbo,h.segGroup),m(k.clipBoundsVbo,h.segClipBounds)),l&&(m(l.posRadRotVbo,h.pointPosRadRot),m(l.fillVbo,h.pointFill),m(l.strokeVbo,h.pointStroke),m(l.symbolVbo,h.pointSymbol),m(l.groupVbo,h.pointGroup)),d.t.call(this),{geometry:h,update:a=>{if(!this.isAvailable)return;let b=(a,b,c,d)=>{c!==d&&(g.bindBuffer(g.ARRAY_BUFFER,a),g.bufferSubData(g.ARRAY_BUFFER,16*c,b,4*c,(d-c)*4))};if(k)for(let[c,d]of a.links)b(k.colorVbo,h.segColor,c,d),b(k.styleVbo,h.segStyle,c,d);if(l)for(let[c,d]of a.nodes)b(l.posRadRotVbo,h.pointPosRadRot,c,d),b(l.fillVbo,h.pointFill,c,d),b(l.strokeVbo,h.pointStroke,c,d);d.t.call(this)}}}function h(a){a.renderTreeLayer=g,a.drawModes.tree=d.t}var i=(0,c.i)(e.r,d.r,h);a.s(["n",0,f,"t",0,h])},94026,a=>{var b=a.i(89346),c=a.i(73662),d=a.i(5096),e=a.i(91488),f=a.i(90589),g=a.i(57738),h=(0,b.t)({createWebGL2ChartSurface:()=>n,installTreemapRenderer:()=>m});function i(a){return{target:"treemapTile",category:"item",id:a.name,data:{id:a.name,name:a.name,category:a.category,value:a.value,index:a.index,count:a.totalLeaves,color:a.color,bounds:{x:a.x0,y:a.y0,width:a.width,height:a.height}}}}function j(a,b,c){for(let d=a.length-1;d>=0;d--){let e=a[d];if(e.width>2&&e.height>2&&(0,g.t)(e.x0,e.y0,e.width,e.height,e.rx,b,c))return e}return null}function k(a,b,e,h,k){if(!1===h.isInteractive||0===b.length)return;let l=a.isDrilledDown&&a.breadcrumbHeight>0?a.breadcrumbHeight:0,m=document.createElementNS(c.t,"rect");m.setAttribute("class","mc-treemap-webgl-hit"),m.setAttribute("x","0"),m.setAttribute("y",String(l)),m.setAttribute("width",String(Math.max(0,h.innerWidth))),m.setAttribute("height",String(Math.max(0,h.innerHeight-l))),m.setAttribute("fill","transparent"),h.layerGroup.appendChild(m);let n=function(a,b,c){let d=a.length;if(0===d)return()=>null;if(d<=64)return(b,c)=>{for(let e=d-1;e>=0;e--){let d=a[e];if((0,g.t)(d.x0,d.y0,d.width,d.height,d.rx,b,c))return e}return null};let e=Math.max(1,b/24),f=Math.max(1,c/24),h=Array(576);for(let b=0;b<d;b++){let c=a[b],d=Math.max(0,Math.min(23,Math.floor(c.x0/e))),g=Math.max(0,Math.min(23,Math.floor((c.x0+c.width)/e))),i=Math.max(0,Math.min(23,Math.floor(c.y0/f))),j=Math.max(0,Math.min(23,Math.floor((c.y0+c.height)/f)));for(let a=i;a<=j;a++){let c=24*a;for(let a=d;a<=g;a++){let d=c+a,e=h[d];e||(e=[],h[d]=e),e.push(b)}}}return(b,c)=>{let d=Math.floor(b/e),i=Math.floor(c/f);if(d<0||d>=24||i<0||i>=24)return null;let j=h[24*i+d];if(!j)return null;for(let d=j.length-1;d>=0;d--){let e=a[j[d]];if((0,g.t)(e.x0,e.y0,e.width,e.height,e.rx,b,c))return j[d]}return null}}(b,h.innerWidth,h.innerHeight),o=a=>{if("number"!=typeof a.clientX)return null;let{x:b,y:c}=(0,d.i)(a,h);return n(b,c)};h.registerEventTargetResolver?.(m,a=>{let c=o(a);return null===c?null:i(b[c])});let p=a.interactiveDrilldown&&k?(b,c)=>{if(null!==b)return"pointer";let{x:e,y:f}=(0,d.i)(c,h);return j(a.parents,e,f)?"pointer":"default"}:void 0;(0,d.a)(m,o,h.hideTooltip,(a,c)=>{this.setMarkHover(null===a?-1:a+e,1.1),null!==a&&(0,f.r)(b[a],h,c)},p),a.interactiveDrilldown&&k&&m.addEventListener("click",c=>{if(h.isSelectionEnabled)return;let{x:e,y:f}=(0,d.i)(c,h),g=n(e,f);if(null!==g){let a=b[g];a.drillPathNames&&a.drillPathNames.length>0&&(h.hideTooltip(),k(a.drillPathNames));return}let i=j(a.parents,e,f);i&&(h.hideTooltip(),k(i.pathNames))})}function l(a,b,f){if(!this.isAvailable)return!1;let g=this.gl,h=e.n.call(this,g);if(!h)return!1;let j=a.leaves.filter(a=>a.width>1&&a.height>1),l=a.parents.filter(a=>a.width>2&&a.height>2),m=[...l,...j],n=m.length;if(b.layerGroup.replaceChildren(),b.state.renderedLeaves=j,this.lastMode="treemap",this.markHover[0]=-1,this.lastCount=n,this.lastClip=!1,this.lastBlendMode="normal",0===n)return this.clear(),!0;let o=new Float32Array(4*n),p=new Float32Array(4*n),q=new Float32Array(2*n),r=new Float32Array(n),s=new Map,t=new Map;for(let a=0;a<n;a++){let b=m[a],d=4*a,e=2*a;o[d]=b.x0,o[d+1]=b.y0,o[d+2]=b.width,o[d+3]=b.height;let f=(0,c.r)(b.color,t,b.opacity);p[d]=f[0],p[d+1]=f[1],p[d+2]=f[2],p[d+3]=f[3],q[e]=b.rx,r[a]=(0,c.n)(s,b.pathNames[0]||b.name)}return this.groupNameToIndex=s,e.i.call(this,g,h,o,p,q,r),(0,d.r)(b,j,a=>a.name,i,a=>(0,d.t)(a.x0,a.y0,a.width,a.height,a.rx),a=>({type:"treemap-tile",label:a.name})),e.t.call(this),k.call(this,a,j,l.length,b,f?.onDrilldown),!0}function m(a){a.renderTreemapLayer=l,a.drawModes.treemap=e.t}var n=(0,c.i)(e.r,m);a.s(["n",0,h,"t",0,m])},61673,a=>{var b=a.i(89346),c=a.i(56368),d=a.i(80997),e=a.i(13471),f=a.i(85539),g=a.i(26660),h=a.i(30930),i=a.i(63870),j=a.i(94026),k=a.i(73662),l=a.i(18882),m=a.i(44581),n=a.i(91488),o=(0,b.t)({createWebGL2ChartSurface:()=>p}),p=(0,k.i)(m.r,n.r,l.r,c.t,d.t,e.t,f.t,g.t,h.t,i.t,j.t);a.s(["n",0,o,"t",0,p])},18882,a=>{var b=a.i(44581),c=a.i(73662),d=`#version 300 es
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
`;a.s(["n",0,function(a){if(this.scatter)return this.scatter;let e=this.acquireProgram("scatter",a,c,d),f=a.createVertexArray(),g=a.createBuffer(),h=a.createBuffer(),i=a.createBuffer(),j=a.createBuffer(),k=a.createBuffer(),l=a.createBuffer();return e&&f&&g&&h&&i&&j&&k&&l?(a.bindVertexArray(f),a.bindBuffer(a.ARRAY_BUFFER,g),a.bufferData(a.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0),(0,b.a)(a,1,h,4),(0,b.a)(a,2,i,4),(0,b.a)(a,3,j,4),(0,b.a)(a,4,k,1),(0,b.a)(a,5,l,1),a.bindVertexArray(null),this.scatter={program:e,vao:f,quadVbo:g,posRadRotVbo:h,fillVbo:i,strokeVbo:j,symbolVbo:k,groupVbo:l,uCanvasSize:a.getUniformLocation(e,"uCanvasSize"),uMargin:a.getUniformLocation(e,"uMargin"),uInnerSize:a.getUniformLocation(e,"uInnerSize"),uZoom:a.getUniformLocation(e,"uZoom"),uClip:a.getUniformLocation(e,"uClip"),uStrokeWidth:a.getUniformLocation(e,"uStrokeWidth"),uBrushRect:a.getUniformLocation(e,"uBrushRect"),uHighlight:a.getUniformLocation(e,"uHighlight"),uMarkHover:a.getUniformLocation(e,"uMarkHover")},this.scatter):null},"r",0,function(a){a.releaseResources((b,c)=>{a.scatter&&(b.deleteBuffer(a.scatter.quadVbo),b.deleteBuffer(a.scatter.posRadRotVbo),b.deleteBuffer(a.scatter.fillVbo),b.deleteBuffer(a.scatter.strokeVbo),b.deleteBuffer(a.scatter.symbolVbo),b.deleteBuffer(a.scatter.groupVbo),b.deleteVertexArray(a.scatter.vao),c&&b.deleteProgram(a.scatter.program))})},"t",0,{circle:0,rect:1,roundRect:2,triangle:3,diamond:4,pin:5,arrow:6,cross:7,star:8}])},91488,a=>{var b=a.i(73662),c=`#version 300 es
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