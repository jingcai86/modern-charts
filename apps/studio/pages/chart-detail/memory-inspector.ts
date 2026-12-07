import type { ActiveChartRenderer, MCBaseChart } from '../../../../src/index';
import type { BootstrapFeatures } from '../../utils/bootstrap-code';
import { escapeHtml, escapeHtmlAttribute } from '../../utils/html';
import { renderSectionInfoTooltip } from './section-info';

const WEBGL_CAPABLE_CHARTS = new Set([
  'bar',
  'line',
  'scatter',
  'heatmap',
  'treemap',
  'sunburst',
  'sankey',
  'tree',
  'candlestick',
  'bump'
]);

interface ChromiumPerformanceMemory {
  readonly jsHeapSizeLimit: number;
  readonly totalJSHeapSize: number;
  readonly usedJSHeapSize: number;
}

interface PerformanceWithMemory extends Performance {
  memory?: ChromiumPerformanceMemory;
}

interface ChartPackageMetrics {
  /** Standalone subpath static closure: brotli KB, gzip KB, uncompressed raw JS KB. */
  readonly br: number;
  readonly gz: number;
  readonly raw: number;
  /** Chart-specific chunk alone (gzip KB / raw JS KB) on top of shared modern-charts/core. */
  readonly chartOnlyGz: number;
  readonly chartOnlyRaw: number;
}

const FULL_LIBRARY_GZ_KB = 148.6;

/** Exact measured package sizes from dist/ (brotli, gzip level 9, and uncompressed JS). */
const STANDALONE_CHART_PKG: Readonly<Record<string, ChartPackageMetrics>> = {
  bar: { br: 69.6, gz: 83.0, raw: 316.5, chartOnlyGz: 9.3, chartOnlyRaw: 30.7 },
  candlestick: { br: 66.8, gz: 79.8, raw: 303.0, chartOnlyGz: 5.2, chartOnlyRaw: 15.0 },
  line: { br: 68.5, gz: 81.9, raw: 318.4, chartOnlyGz: 9.4, chartOnlyRaw: 35.5 },
  pie: { br: 66.8, gz: 79.7, raw: 301.8, chartOnlyGz: 4.6, chartOnlyRaw: 13.4 },
  scatter: { br: 65.5, gz: 78.5, raw: 298.8, chartOnlyGz: 4.5, chartOnlyRaw: 12.5 },
  heatmap: { br: 69.8, gz: 83.3, raw: 313.5, chartOnlyGz: 7.4, chartOnlyRaw: 20.2 },
  radar: { br: 63.6, gz: 76.2, raw: 292.4, chartOnlyGz: 5.4, chartOnlyRaw: 16.7 },
  gauge: { br: 67.7, gz: 80.7, raw: 305.6, chartOnlyGz: 6.2, chartOnlyRaw: 18.3 },
  sankey: { br: 65.9, gz: 78.8, raw: 301.0, chartOnlyGz: 6.7, chartOnlyRaw: 22.2 },
  chord: { br: 66.5, gz: 79.4, raw: 302.0, chartOnlyGz: 5.5, chartOnlyRaw: 17.5 },
  treemap: { br: 65.2, gz: 78.0, raw: 296.1, chartOnlyGz: 4.1, chartOnlyRaw: 11.3 },
  tree: { br: 67.0, gz: 80.0, raw: 304.0, chartOnlyGz: 5.5, chartOnlyRaw: 16.0 },
  'circle-packing': { br: 65.6, gz: 78.4, raw: 297.2, chartOnlyGz: 4.5, chartOnlyRaw: 12.4 },
  sunburst: { br: 65.7, gz: 78.6, raw: 297.0, chartOnlyGz: 3.1, chartOnlyRaw: 8.0 },
  funnel: { br: 65.8, gz: 78.7, raw: 298.0, chartOnlyGz: 3.5, chartOnlyRaw: 10.2 },
  bump: { br: 65.2, gz: 78.9, raw: 310.3, chartOnlyGz: 6.6, chartOnlyRaw: 22.6 },
  boxplot: { br: 66.2, gz: 79.8, raw: 314.8, chartOnlyGz: 7.5, chartOnlyRaw: 27.5 },
  'radial-bar': { br: 66.2, gz: 79.4, raw: 306.0, chartOnlyGz: 5.8, chartOnlyRaw: 18.5 }
};

/** Exact measured dynamic feature chunk sizes (gzip transfer KB / uncompressed JS KB) from dist/chunks/. */
const FEATURE_CHUNK_KB: Readonly<Record<keyof BootstrapFeatures, { dl: number; mem: number }>> = {
  tooltip: { dl: 3.0, mem: 9.6 },
  chartState: { dl: 2.4, mem: 9.2 },
  zoom: { dl: 3.6, mem: 10.4 },
  csvExport: { dl: 3.1, mem: 8.8 },
  imageExport: { dl: 3.9, mem: 10.7 },
  selection: { dl: 2.5, mem: 7.2 },
  webgl: { dl: 27.7, mem: 111.2 }
};

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function readBrowserScriptResources(): {
  count: number;
  transferBytes: number;
  decodedBytes: number;
} {
  if (typeof performance?.getEntriesByType !== 'function') {
    return { count: 0, transferBytes: 0, decodedBytes: 0 };
  }
  let count = 0;
  let transferBytes = 0;
  let decodedBytes = 0;
  const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
  for (const entry of entries) {
    if (entry.initiatorType !== 'script' && !entry.name.endsWith('.js')) continue;
    count += 1;
    if (Number.isFinite(entry.transferSize) && entry.transferSize > 0) {
      transferBytes += entry.transferSize;
    }
    if (Number.isFinite(entry.decodedBodySize) && entry.decodedBodySize > 0) {
      decodedBytes += entry.decodedBodySize;
    }
  }
  return { count, transferBytes, decodedBytes };
}

function computeStandaloneBundleKb(
  chartId: string,
  features: BootstrapFeatures
): {
  pkg: ChartPackageMetrics;
  dl: number;
  mem: number;
  activeChunks: number;
  activeFeatureList: Array<{ key: keyof BootstrapFeatures; dl: number; mem: number }>;
  savedPct: number;
} {
  const pkg = STANDALONE_CHART_PKG[chartId] ?? STANDALONE_CHART_PKG.bar;
  let dl = pkg.gz;
  let mem = pkg.raw;
  const activeFeatureList: Array<{ key: keyof BootstrapFeatures; dl: number; mem: number }> = [];
  (Object.keys(FEATURE_CHUNK_KB) as Array<keyof BootstrapFeatures>).forEach((key) => {
    if (features[key]) {
      dl += FEATURE_CHUNK_KB[key].dl;
      mem += FEATURE_CHUNK_KB[key].mem;
      activeFeatureList.push({
        key,
        dl: FEATURE_CHUNK_KB[key].dl,
        mem: FEATURE_CHUNK_KB[key].mem
      });
    }
  });
  const savedPct = Math.round(((FULL_LIBRARY_GZ_KB - pkg.gz) / FULL_LIBRARY_GZ_KB) * 100);
  return { pkg, dl, mem, activeChunks: activeFeatureList.length, activeFeatureList, savedPct };
}

export interface MemoryInspectorController {
  readonly element: HTMLElement;
  update(chart: MCBaseChart<any>, features: BootstrapFeatures, lastRenderMs?: number): void;
  destroy(): void;
}

export function createMemoryInspector(
  chartId: string,
  tagName: string,
  onRendererChange?: (renderer: ActiveChartRenderer) => void | Promise<void>
): MemoryInspectorController {
  const perf = typeof performance !== 'undefined' ? (performance as PerformanceWithMemory) : null;
  const initialHeapBytes = perf?.memory?.usedJSHeapSize ?? null;
  const supportsWebGL = WEBGL_CAPABLE_CHARTS.has(chartId);
  const safeChartId = escapeHtml(chartId);
  const safeTagName = escapeHtml(tagName);
  const tipPrefix = `mem-tip-${chartId}`;

  const rendererControlHtml = supportsWebGL
    ? `<div class="memory-renderer-toggle" role="group" aria-label="Switch chart renderer between SVG and WebGL2">
         <button type="button" class="memory-renderer-opt" data-renderer="svg" aria-pressed="true">SVG</button>
         <button type="button" class="memory-renderer-opt" data-renderer="webgl" aria-pressed="false">WebGL2</button>
       </div>`
    : `<span class="memory-renderer-pill" id="mem-renderer-pill" title="This chart renders in SVG">SVG only</span>`;

  const renderMetricTile = (
    key: string,
    label: string,
    initialSub: string
  ): string => {
    const safeKeyAttr = escapeHtmlAttribute(key);
    const tipId = escapeHtmlAttribute(`${tipPrefix}-${key}`);
    return `
      <div class="memory-metric-slot">
        <button
          type="button"
          class="memory-metric-tile"
          id="mem-${safeKeyAttr}-tile"
          interestfor="${tipId}"
          popovertarget="${tipId}"
          popovertargetaction="show"
          data-info-target="${tipId}"
          data-info-click="open"
          aria-describedby="${tipId}"
        >
          <span class="memory-metric-label">${label}</span>
          <span class="memory-metric-value" id="mem-${safeKeyAttr}-val">—</span>
          <span class="memory-metric-sub" id="mem-${safeKeyAttr}-sub">${initialSub}</span>
        </button>
        <div
          id="${tipId}"
          data-mem-tip="${safeKeyAttr}"
          class="section-info-popover memory-metric-tooltip"
          popover="hint"
          role="tooltip"
        >
          <span class="memory-tip-title">${label}</span>
          <span class="memory-tip-note">Measuring…</span>
        </div>
      </div>
    `;
  };

  const box = document.createElement('div');
  box.className = 'memory-inspector-box';
  box.setAttribute('role', 'region');
  box.setAttribute('aria-label', 'Live Browser Memory and Footprint Inspector');
  box.innerHTML = `
    <div class="memory-inspector-header">
      <div class="memory-inspector-title-group">
        <span class="inspector-title">Live Browser Memory &amp; Footprint</span>
        ${renderSectionInfoTooltip(
          `detail-memory-info-${chartId}`,
          'About Live Browser Memory & Footprint',
          `Reads live <code>performance.memory</code> (JS heap on Chromium browsers), live <code>&lt;${safeTagName}&gt;</code> Shadow DOM / SVG node counts, WebGL2 framebuffer size, browser Resource Timing script bytes, and exact standalone bundle footprint for active features. Hover or focus any metric tile for its full breakdown.`
        )}
      </div>
      <div class="memory-inspector-actions">
        ${rendererControlHtml}
        <button type="button" class="memory-refresh-btn" id="mem-refresh-btn" title="Refresh live browser memory snapshot">Refresh</button>
      </div>
    </div>
    <div class="memory-metrics-grid" aria-live="polite">
      ${renderMetricTile('heap', 'JS Heap', 'Measuring…')}
      ${renderMetricTile('dom', 'Chart DOM', 'Shadow DOM')}
      ${renderMetricTile('pkg', 'Package', `modern-charts/${safeChartId}`)}
      ${renderMetricTile('bundle', 'Active Bundle', 'Entry + chunks')}
      ${renderMetricTile('render', 'Render', 'Loaded JS')}
    </div>
  `;

  const rendererPill = box.querySelector('#mem-renderer-pill') as HTMLElement | null;
  const rendererBtns = Array.from(
    box.querySelectorAll<HTMLButtonElement>('.memory-renderer-opt')
  );
  const refreshBtn = box.querySelector('#mem-refresh-btn') as HTMLButtonElement;
  const heapVal = box.querySelector('#mem-heap-val') as HTMLElement;
  const heapSub = box.querySelector('#mem-heap-sub') as HTMLElement;
  const heapTip = box.querySelector('[data-mem-tip="heap"]') as HTMLElement;
  const domVal = box.querySelector('#mem-dom-val') as HTMLElement;
  const domSub = box.querySelector('#mem-dom-sub') as HTMLElement;
  const domTip = box.querySelector('[data-mem-tip="dom"]') as HTMLElement;
  const pkgVal = box.querySelector('#mem-pkg-val') as HTMLElement;
  const pkgSub = box.querySelector('#mem-pkg-sub') as HTMLElement;
  const pkgTip = box.querySelector('[data-mem-tip="pkg"]') as HTMLElement;
  const bundleVal = box.querySelector('#mem-bundle-val') as HTMLElement;
  const bundleSub = box.querySelector('#mem-bundle-sub') as HTMLElement;
  const bundleTip = box.querySelector('[data-mem-tip="bundle"]') as HTMLElement;
  const renderVal = box.querySelector('#mem-render-val') as HTMLElement;
  const renderSub = box.querySelector('#mem-render-sub') as HTMLElement;
  const renderTip = box.querySelector('[data-mem-tip="render"]') as HTMLElement;

  let latestChart: MCBaseChart<any> | null = null;
  let latestFeatures: BootstrapFeatures | null = null;
  let latestRenderMs: number | undefined;
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  const stopPolling = () => {
    if (pollTimer !== null) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  };

  const sampleNow = () => {
    if (!latestChart || !latestFeatures) return;
    if (!box.isConnected) {
      stopPolling();
      return;
    }

    // 1. Live browser JS heap (Chromium performance.memory)
    const mem = perf?.memory;
    if (mem && Number.isFinite(mem.usedJSHeapSize)) {
      const usedStr = formatMb(mem.usedJSHeapSize);
      const totalStr = formatMb(mem.totalJSHeapSize);
      const limitStr = formatMb(mem.jsHeapSizeLimit);
      heapVal.textContent = usedStr;
      const deltaBytes =
        initialHeapBytes !== null ? mem.usedJSHeapSize - initialHeapBytes : 0;
      const sign = deltaBytes >= 0 ? '+' : '−';
      const deltaStr = `${sign}${formatMb(Math.abs(deltaBytes))}`;
      heapSub.textContent = `${deltaStr} · ${totalStr}`;
      heapTip.innerHTML =
        `<span class="memory-tip-title">Browser JS Heap</span>` +
        `<span class="memory-tip-row">Used: ${usedStr} (${deltaStr} since open)</span>` +
        `<span class="memory-tip-row">Allocated: ${totalStr} · Limit: ${limitStr}</span>` +
        `<span class="memory-tip-note">Live <code>performance.memory</code> snapshot for this tab; refreshes every 2.5s.</span>`;
    } else {
      heapVal.textContent = 'Chrome only';
      heapSub.textContent = 'Not exposed';
      heapTip.innerHTML =
        `<span class="memory-tip-title">Browser JS Heap</span>` +
        `<span class="memory-tip-note"><code>performance.memory</code> is only exposed in Chromium-based browsers (Chrome, Edge, Arc, Brave).</span>`;
    }

    // 2. Live Shadow DOM / SVG nodes & WebGL2 framebuffer bytes
    const shadow = latestChart.shadowRoot;
    const totalNodes = shadow ? shadow.querySelectorAll('*').length : 0;
    const svgNodes = shadow ? shadow.querySelectorAll('svg *').length : 0;
    const activeRenderer = latestChart.activeRenderer ?? 'svg';
    const preferredRenderer = latestChart.renderer;
    const selectedRenderer = preferredRenderer === 'auto' ? activeRenderer : preferredRenderer;
    if (rendererPill) {
      rendererPill.textContent = activeRenderer === 'webgl' ? 'WebGL2 + SVG' : 'SVG only';
      rendererPill.classList.toggle('memory-renderer-pill--webgl', activeRenderer === 'webgl');
    }
    for (const btn of rendererBtns) {
      const selected = btn.dataset.renderer === selectedRenderer;
      btn.setAttribute('aria-pressed', String(selected));
      btn.classList.toggle('is-active', selected);
    }

    const glCanvas = shadow?.querySelector<HTMLCanvasElement>('.mc-chart-webgl');
    const glBytes =
      activeRenderer === 'webgl' && glCanvas && !glCanvas.hidden
        ? glCanvas.width * glCanvas.height * 4
        : 0;
    domVal.textContent = `${totalNodes.toLocaleString()} nodes`;
    domSub.textContent =
      glBytes > 0
        ? `${svgNodes.toLocaleString()} SVG · ${formatMb(glBytes)} GPU`
        : `${svgNodes.toLocaleString()} SVG nodes`;
    const rendererDesc =
      glBytes > 0 && glCanvas
        ? `<span class="memory-tip-row">WebGL2 GPU buffer: ${formatMb(glBytes)} (${glCanvas.width}×${glCanvas.height} RGBA)</span>`
        : `<span class="memory-tip-row">Renderer: ${activeRenderer === 'webgl' ? 'WebGL2 + SVG' : 'SVG'}</span>`;
    domTip.innerHTML =
      `<span class="memory-tip-title">Live <code>&lt;${safeTagName}&gt;</code> DOM</span>` +
      `<span class="memory-tip-row">Shadow DOM: ${totalNodes.toLocaleString()} total · ${svgNodes.toLocaleString()} SVG</span>` +
      rendererDesc +
      `<span class="memory-tip-note">Counts live elements inside the chart's Shadow DOM. Switching to WebGL2 moves data marks off SVG onto the GPU canvas.</span>`;

    // 3. Chart subpath package size & active feature bundle footprint
    const bundle = computeStandaloneBundleKb(chartId, latestFeatures);
    const chunkLabel = bundle.activeChunks === 1 ? 'chunk' : 'chunks';
    pkgVal.textContent = `${bundle.pkg.br.toFixed(1)} KB br`;
    pkgSub.textContent = `${bundle.pkg.gz.toFixed(1)} KB gz · −${bundle.savedPct}%`;
    pkgTip.innerHTML =
      `<span class="memory-tip-title"><code>modern-charts/${safeChartId}</code></span>` +
      `<span class="memory-tip-row">Standalone: ${bundle.pkg.br.toFixed(1)} KB brotli · ${bundle.pkg.gz.toFixed(1)} KB gzip</span>` +
      `<span class="memory-tip-row">Raw JS: ${bundle.pkg.raw.toFixed(1)} KB · Chart delta: +${bundle.pkg.chartOnlyGz.toFixed(1)} KB gz</span>` +
      `<span class="memory-tip-note">${bundle.savedPct}% smaller than importing the full library (${FULL_LIBRARY_GZ_KB.toFixed(1)} KB gz).</span>`;

    bundleVal.textContent = `${bundle.dl.toFixed(1)} KB gz`;
    bundleSub.textContent = `${Math.round(bundle.mem)} KB JS · ${bundle.activeChunks} ${chunkLabel}`;
    const enabledListHtml =
      bundle.activeFeatureList.length > 0
        ? bundle.activeFeatureList
            .map((item) => `<code>${item.key}</code> (+${item.dl.toFixed(1)} KB)`)
            .join(', ')
        : 'None enabled (base chart only)';
    bundleTip.innerHTML =
      `<span class="memory-tip-title">Active Feature Bundle</span>` +
      `<span class="memory-tip-row">Total: ${bundle.dl.toFixed(1)} KB gzip · ${bundle.mem.toFixed(1)} KB parsed JS</span>` +
      `<span class="memory-tip-note">Active lazy ${chunkLabel} (${bundle.activeChunks}): ${enabledListHtml}.</span>`;

    // 4. Last render timing & live page script Resource Timing
    const resources = readBrowserScriptResources();
    const renderLabel =
      latestRenderMs !== undefined ? `${latestRenderMs.toFixed(1)} ms` : 'Ready';
    renderVal.textContent = renderLabel;
    if (resources.decodedBytes > 0) {
      const xfer =
        resources.transferBytes > 0
          ? `${formatKb(resources.transferBytes)} net · `
          : '';
      renderSub.textContent = `${formatMb(resources.decodedBytes)} · ${resources.count} scripts`;
      renderTip.innerHTML =
        `<span class="memory-tip-title">Render Time &amp; Loaded JS</span>` +
        `<span class="memory-tip-row">Last render: ${renderLabel}</span>` +
        `<span class="memory-tip-row">Page JS: ${xfer}${formatMb(resources.decodedBytes)} decoded (${resources.count} scripts)</span>` +
        `<span class="memory-tip-note">Measured with <code>performance.now()</code> and browser <code>PerformanceResourceTiming</code>.</span>`;
    } else {
      renderSub.textContent = `${resources.count} scripts`;
      renderTip.innerHTML =
        `<span class="memory-tip-title">Render Time &amp; Loaded JS</span>` +
        `<span class="memory-tip-row">Last render: ${renderLabel} · ${resources.count} scripts loaded</span>` +
        `<span class="memory-tip-note">Measured with <code>performance.now()</code> and browser Resource Timing.</span>`;
    }
  };

  refreshBtn.addEventListener('click', sampleNow);
  for (const btn of rendererBtns) {
    btn.addEventListener('click', () => {
      const next = btn.dataset.renderer as ActiveChartRenderer | undefined;
      if (!next || !onRendererChange) return;
      void onRendererChange(next);
    });
  }

  // Poll every 2.5s while visible so live JS heap changes reflect after GC / interactions
  pollTimer = setInterval(sampleNow, 2500);

  return {
    element: box,
    update(chart, features, lastRenderMs) {
      latestChart = chart;
      latestFeatures = features;
      if (lastRenderMs !== undefined) {
        latestRenderMs = lastRenderMs;
      }
      sampleNow();
    },
    destroy: stopPolling
  };
}
