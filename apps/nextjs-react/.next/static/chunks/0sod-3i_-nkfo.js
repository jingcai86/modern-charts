(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,40735,a=>{"use strict";var b=a.i(10094);function c(a,b){return"number"==typeof a?b.formatNumber(a,{useGrouping:!1}):String(a??"")}function d(a,b){let d=document.createElement("div");if(d.className="mc-tooltip-default-content",a.items&&a.items.length>0)for(let e of a.items){let a=document.createElement("div");a.className="mc-tooltip-row",a.setAttribute("part","row");let f=document.createElement("span");if(f.className="mc-tooltip-row-left",e.color){let a=document.createElement("span");a.className="mc-tooltip-swatch",a.setAttribute("part","swatch"),a.style.background=e.color,f.appendChild(a)}let g=document.createElement("span");g.className="mc-tooltip-label",g.setAttribute("part","label"),g.textContent=`${e.label}:`,f.appendChild(g);let h=document.createElement("strong");h.className="mc-tooltip-value",h.setAttribute("part","value");let i=void 0===e.formattedValue?c(e.value,b):e.formattedValue;h.textContent=e.badge?`${i} ${e.badge}`:i,a.append(f,h),d.appendChild(a)}else if(void 0!==a.label||void 0!==a.value||void 0!==a.formattedValue){let e=document.createElement("div");e.className="mc-tooltip-row",e.setAttribute("part","row");let f=document.createElement("span");if(f.className="mc-tooltip-row-left",a.color){let b=document.createElement("span");b.className="mc-tooltip-swatch",b.setAttribute("part","swatch"),b.style.background=a.color,f.appendChild(b)}if(a.label){let b=document.createElement("span");b.className="mc-tooltip-label",b.setAttribute("part","label"),b.textContent=`${a.label}:`,f.appendChild(b)}let g=document.createElement("strong");g.className="mc-tooltip-value",g.setAttribute("part","value"),g.textContent=void 0===a.formattedValue?c(a.value,b):a.formattedValue,e.append(f,g),d.appendChild(e)}else a.defaultHtml&&(d.innerHTML=a.defaultHtml);if(a.badge){let b=document.createElement("div");b.className="mc-tooltip-badge",b.setAttribute("part","badge"),b.textContent=a.badge,d.appendChild(b)}return d}function e(a,b,c,e){let f=!!a.title&&!a.label&&!a.color&&!a.badge&&!a.defaultHtml&&(!a.items||0===a.items.length)&&(void 0===a.value||String(a.formattedValue??a.value)===a.title);b.classList.toggle("mc-tooltip-header--solo",f),a.title?(b.hidden=!1,b.textContent=a.title):(b.hidden=!0,b.textContent=""),c.replaceChildren(),f?c.hidden=!0:(c.hidden=!1,c.replaceChildren(d(a,e)))}var f=(0,b.e)(`
  <div class="mc-tooltip-surface" part="tooltip container">
    <div class="mc-tooltip-header" part="header" hidden></div>
    <div class="mc-tooltip-body" part="body"></div>
  </div>
  <slot style="display:none"></slot>
`),g=null;function h(a,b,c,d,e,f){let g=a.offsetWidth||f.offsetWidth||160,h=a.offsetHeight||f.offsetHeight||56,i=d.width>0||d.height>0,j=d.width||a.parentElement?.clientWidth||600,k=d.height||a.parentElement?.clientHeight||360,l="u">typeof window&&window.innerWidth>0?window.innerWidth:j,m="u">typeof window&&window.innerHeight>0?window.innerHeight:k,n=i?Math.max(8,8-d.left):8,o=Math.max(n,i?Math.min(j-g-8,l-d.left-g-8):j-g-8),p=i?Math.max(8,8-d.top):8,q=Math.max(p,i?Math.min(k-h-8,m-d.top-h-8):k-h-8);if("item"===b&&c.anchor){let b=c.anchor,f=b.relative?b.left:b.left-d.left,i=b.relative?b.top:b.top-d.top,j=Math.max(0,b.width),k=Math.max(0,b.height),l=Number.isFinite(e.offsetX)?e.offsetX:0,m=Number.isFinite(e.offsetY)?e.offsetY:e.anchorGap??10,r=Math.max(n,Math.min(f+j/2-g/2+l,o)),s=i-h-m,t=i+k+m,u,v;s>=p?(u=Math.min(s,q),v="top"):t<=q?(u=Math.max(p,t),v="bottom"):i-p>=q+h-(i+k)?(u=p,v="top"):(u=q,v="bottom"),a.setAttribute("data-placement",v),a.style.transform=`translate(${Math.round(r)}px, ${Math.round(u)}px)`;return}let r=Number.isFinite(e.offsetX)?e.offsetX:14,s=Number.isFinite(e.offsetY)?e.offsetY:14,t=c.clientX-d.left,u=c.clientY-d.top,v=t+r;v>o&&r>=0&&t-g-r>=n&&(v=t-g-r);let w=u+s;w>q&&s>=0&&u-h-s>=p&&(w=u-h-s);let x=Math.max(n,Math.min(v,o)),y=Math.max(p,Math.min(w,q));a.setAttribute("data-placement","follow"),a.style.transform=`translate(${Math.round(x)}px, ${Math.round(y)}px)`}a.s(["createTooltipView",0,function(a,i){let j=g||("u">typeof CSSStyleSheet&&"replaceSync"in CSSStyleSheet.prototype&&(g=new CSSStyleSheet).replaceSync(`
      :host {
        position: absolute;
        top: 0;
        left: 0;
        pointer-events: none;
        z-index: 20;
        display: block;
        max-width: 280px;
        will-change: transform;
      }

      :host([hidden]),
      :host([data-config-only]) {
        display: none;
      }

      .mc-tooltip-surface {
        background: var(--_mc-tooltip-bg, rgba(15, 23, 42, 0.95));
        color: var(--_mc-tooltip-color, #f8fafc);
        border: 1px solid var(--_mc-tooltip-border, #334155);
        border-radius: 8px;
        padding: 8px 11px;
        font-size: 12px;
        line-height: 1.45;
        box-shadow: 0 10px 26px rgba(0, 0, 0, 0.24);
        backdrop-filter: blur(8px);
        box-sizing: border-box;
      }

      .mc-tooltip-header {
        font-weight: 700;
        margin-bottom: 4px;
        word-break: break-word;
      }

      .mc-tooltip-header[hidden] {
        display: none;
      }

      .mc-tooltip-header.mc-tooltip-header--solo {
        margin-bottom: 0;
        font-weight: 600;
      }

      .mc-tooltip-body {
        display: flex;
        flex-direction: column;
        gap: 3px;
      }

      .mc-tooltip-body[hidden] {
        display: none;
      }

      .mc-tooltip-row {
        display: flex;
        align-items: center;
        gap: 6px;
        justify-content: space-between;
      }

      .mc-tooltip-row-left {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }

      .mc-tooltip-swatch {
        width: 8px;
        height: 8px;
        border-radius: 999px;
        flex-shrink: 0;
        display: inline-block;
      }

      .mc-tooltip-label {
        opacity: 0.88;
      }

      .mc-tooltip-value {
        font-weight: 700;
        margin-inline-start: 6px;
        font-variant-numeric: tabular-nums;
      }

      .mc-tooltip-badge {
        margin-top: 3px;
        font-size: 11px;
        font-weight: 600;
        color: #fda4af;
      }
    `),g);j&&"adoptedStyleSheets"in i&&(i.adoptedStyleSheets=[j]),i.append(f().content.cloneNode(!0));let k=i.querySelector(".mc-tooltip-surface"),l=i.querySelector(".mc-tooltip-header"),m=i.querySelector(".mc-tooltip-body");return{buildDefaultContent:(a,b)=>d(a,b),show(f,g,i,j,n,o,p,q){let r=n.renderer??p,s=n.formatter??q;if(r){let b=r(f,()=>{let a=document.createElement("div");if(a.className="mc-tooltip-default-wrapper",f.title){let b=document.createElement("div");b.className="mc-tooltip-header",b.setAttribute("part","header"),b.textContent=f.title,a.appendChild(b)}return a.appendChild(d(f,o)),a});if(null===b)return a.hide(),!1;l.hidden=!0,l.textContent="",m.hidden=!1,m.replaceChildren(),void 0===b?e(f,l,m,o):"string"==typeof b?m.innerHTML=b:m.replaceChildren(b)}else if(s){let b=s(f);if(null===b)return a.hide(),!1;l.hidden=!0,l.textContent="",m.hidden=!1,void 0===b?e(f,l,m,o):m.innerHTML=b}else{var t;n.templateHtml?(l.hidden=!0,l.textContent="",m.hidden=!1,t=n.templateHtml,m.innerHTML=(0,b.Nt)(t,a=>(function(a,b,d){if("chartType"===b)return String(a.chartType??"");if("target"===b)return String(a.target??"");if("title"===b)return String(a.title??"");if("label"===b)return String(a.label??"");if("seriesId"===b)return String(a.seriesId??"");if("category"===b)return String(a.category??"");if("value"===b)return String(a.value??"");if("formattedValue"===b)return a.formattedValue??c(a.value,d);if("color"===b)return String(a.color??"");if("percentage"===b)return void 0===a.percentage?"":d.formatPercent(a.percentage/100,{minimumFractionDigits:1,maximumFractionDigits:1});if("badge"===b)return String(a.badge??"");if(b.startsWith("datum.")&&a.datum&&"object"==typeof a.datum){let c=b.slice(6);if("__proto__"!==c&&"constructor"!==c&&"prototype"!==c&&Object.prototype.hasOwnProperty.call(a.datum,c))return String(a.datum[c]??"")}return""})(f,a,o).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;"))):e(f,l,m,o)}return a.hidden=!1,h(a,g,f,j,n,k),!0},moveToPointer(b,c,d){h(a,"follow",b,c,d,k)}}}])}]);