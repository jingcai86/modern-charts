import type { ActiveChartRenderer, MCBaseChart } from '../../../../src/index';
import type { BootstrapFeatures } from '../../utils/bootstrap-code';
import { renderSectionInfoTooltip } from './section-info';

const WEBGL_CAPABLE_CHARTS = new Set([
  'bar',
  'line',
  'scatter',
  'heatmap',
  'treemap',
  'sunburst',
  'sankey'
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
  line: { br: 68.5, gz: 81.9, raw: 318.4, chartOnlyGz: 9.4, chartOnlyRaw: 35.5 },
  pie: { br: 66.8, gz: 79.7, raw: 301.8, chartOnlyGz: 4.6, chartOnlyRaw: 13.4 },
  scatter: { br: 65.5, gz: 78.5, raw: 298.8, chartOnlyGz: 4.5, chartOnlyRaw: 12.5 },
  heatmap: { br: 69.8, gz: 83.3, raw: 313.5, chartOnlyGz: 7.4, chartOnlyRaw: 20.2 },
  radar: { br: 63.6, gz: 76.2, raw: 292.4, chartOnlyGz: 5.4, chartOnlyRaw: 16.7 },
  gauge: { br: 67.7, gz: 80.7, raw: 305.6, chartOnlyGz: 6.2, chartOnlyRaw: 18.3 },
  sankey: { br: 65.9, gz: 78.8, raw: 301.0, chartOnlyGz: 6.7, chartOnlyRaw: 22.2 },
  treemap: { br: 65.2, gz: 78.0, raw: 296.1, chartOnlyGz: 4.1, chartOnlyRaw: 11.3 },
  sunburst: { br: 65.7, gz: 78.6, raw: 297.0, chartOnlyGz: 3.1, chartOnlyRaw: 8.0 }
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
): { pkg: ChartPackageMetrics; dl: number; mem: number; activeChunks: number; savedPct: number } {
  const pkg = STANDALONE_CHART_PKG[chartId] ?? STANDALONE_CHART_PKG.bar;
  let dl = pkg.gz;
  let mem = pkg.raw;
  let activeChunks = 0;
  (Object.keys(FEATURE_CHUNK_KB) as Array<keyof BootstrapFeatures>).forEach((key) => {
    if (features[key]) {
      dl += FEATURE_CHUNK_KB[key].dl;
      mem += FEATURE_CHUNK_KB[key].mem;
      activeChunks += 1;
    }
  });
  const savedPct = Math.round(((FULL_LIBRARY_GZ_KB - pkg.gz) / FULL_LIBRARY_GZ_KB) * 100);
  return { pkg, dl, mem, activeChunks, savedPct };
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

  const rendererControlHtml = supportsWebGL
    ? `<div class="memory-renderer-toggle" role="group" aria-label="Switch chart renderer between SVG and WebGL2">
         <button type="button" class="memory-renderer-opt" data-renderer="svg" aria-pressed="true">SVG</button>
         <button type="button" class="memory-renderer-opt" data-renderer="webgl" aria-pressed="false">WebGL2</button>
       </div>`
    : `<span class="memory-renderer-pill" id="mem-renderer-pill" title="This chart renders in SVG">SVG only</span>`;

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
          `Reads live <code>performance.memory</code> (JS heap on Chromium browsers), live <code>&lt;${tagName}&gt;</code> Shadow DOM / SVG node counts, WebGL2 framebuffer size, browser Resource Timing script bytes, and exact standalone bundle footprint for active features.`
        )}
      </div>
      <div class="memory-inspector-actions">
        ${rendererControlHtml}
        <button type="button" class="memory-refresh-btn" id="mem-refresh-btn" title="Refresh live browser memory snapshot">Refresh</button>
      </div>
    </div>
    <div class="memory-metrics-grid" aria-live="polite">
      <div class="memory-metric-tile" id="mem-heap-tile">
        <span class="memory-metric-label">JS Heap</span>
        <span class="memory-metric-value" id="mem-heap-val">—</span>
        <span class="memory-metric-sub" id="mem-heap-sub">Measuring…</span>
      </div>
      <div class="memory-metric-tile" id="mem-dom-tile">
        <span class="memory-metric-label">Chart DOM</span>
        <span class="memory-metric-value" id="mem-dom-val">—</span>
        <span class="memory-metric-sub" id="mem-dom-sub">Shadow DOM</span>
      </div>
      <div class="memory-metric-tile" id="mem-pkg-tile" title="modern-charts/${chartId}">
        <span class="memory-metric-label">Package</span>
        <span class="memory-metric-value" id="mem-pkg-val">—</span>
        <span class="memory-metric-sub" id="mem-pkg-sub">modern-charts/${chartId}</span>
      </div>
      <div class="memory-metric-tile" id="mem-bundle-tile">
        <span class="memory-metric-label">Active Bundle</span>
        <span class="memory-metric-value" id="mem-bundle-val">—</span>
        <span class="memory-metric-sub" id="mem-bundle-sub">Entry + chunks</span>
      </div>
      <div class="memory-metric-tile" id="mem-render-tile">
        <span class="memory-metric-label">Render</span>
        <span class="memory-metric-value" id="mem-render-val">—</span>
        <span class="memory-metric-sub" id="mem-render-sub">Loaded JS</span>
      </div>
    </div>
  `;

  const rendererPill = box.querySelector('#mem-renderer-pill') as HTMLElement | null;
  const rendererBtns = Array.from(
    box.querySelectorAll<HTMLButtonElement>('.memory-renderer-opt')
  );
  const refreshBtn = box.querySelector('#mem-refresh-btn') as HTMLButtonElement;
  const heapTile = box.querySelector('#mem-heap-tile') as HTMLElement;
  const heapVal = box.querySelector('#mem-heap-val') as HTMLElement;
  const heapSub = box.querySelector('#mem-heap-sub') as HTMLElement;
  const domTile = box.querySelector('#mem-dom-tile') as HTMLElement;
  const domVal = box.querySelector('#mem-dom-val') as HTMLElement;
  const domSub = box.querySelector('#mem-dom-sub') as HTMLElement;
  const pkgTile = box.querySelector('#mem-pkg-tile') as HTMLElement;
  const pkgVal = box.querySelector('#mem-pkg-val') as HTMLElement;
  const pkgSub = box.querySelector('#mem-pkg-sub') as HTMLElement;
  const bundleTile = box.querySelector('#mem-bundle-tile') as HTMLElement;
  const bundleVal = box.querySelector('#mem-bundle-val') as HTMLElement;
  const bundleSub = box.querySelector('#mem-bundle-sub') as HTMLElement;
  const renderTile = box.querySelector('#mem-render-tile') as HTMLElement;
  const renderVal = box.querySelector('#mem-render-val') as HTMLElement;
  const renderSub = box.querySelector('#mem-render-sub') as HTMLElement;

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
      heapVal.textContent = formatMb(mem.usedJSHeapSize);
      const deltaBytes =
        initialHeapBytes !== null ? mem.usedJSHeapSize - initialHeapBytes : 0;
      const sign = deltaBytes >= 0 ? '+' : '−';
      const deltaStr = `${sign}${formatMb(Math.abs(deltaBytes))}`;
      heapSub.textContent = `${deltaStr} · ${formatMb(mem.totalJSHeapSize)}`;
      heapTile.title = `Browser JS Heap: ${formatMb(mem.usedJSHeapSize)} used (${deltaStr} since open) · ${formatMb(mem.totalJSHeapSize)} allocated`;
    } else {
      heapVal.textContent = 'Chrome only';
      heapSub.textContent = 'Not exposed';
      heapTile.title = 'performance.memory is only exposed in Chromium-based browsers';
    }

    // 2. Live Shadow DOM / SVG nodes & WebGL2 framebuffer bytes
    const shadow = latestChart.shadowRoot;
    const totalNodes = shadow ? shadow.querySelectorAll('*').length : 0;
    const svgNodes = shadow ? shadow.querySelectorAll('svg *').length : 0;
    const activeRenderer = latestChart.activeRenderer ?? 'svg';
    if (rendererPill) {
      rendererPill.textContent = activeRenderer === 'webgl' ? 'WebGL2 + SVG' : 'SVG only';
      rendererPill.classList.toggle('memory-renderer-pill--webgl', activeRenderer === 'webgl');
    }
    for (const btn of rendererBtns) {
      const selected = btn.dataset.renderer === activeRenderer;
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
    domTile.title =
      glBytes > 0
        ? `${totalNodes.toLocaleString()} Shadow DOM nodes (${svgNodes.toLocaleString()} SVG) · ${formatMb(glBytes)} WebGL2 framebuffer`
        : `${totalNodes.toLocaleString()} Shadow DOM nodes (${svgNodes.toLocaleString()} SVG elements)`;

    // 3. Chart subpath package size & active feature bundle footprint
    const bundle = computeStandaloneBundleKb(chartId, latestFeatures);
    const chunkLabel = bundle.activeChunks === 1 ? 'chunk' : 'chunks';
    pkgVal.textContent = `${bundle.pkg.br.toFixed(1)} KB br`;
    pkgSub.textContent = `${bundle.pkg.gz.toFixed(1)} KB gz · −${bundle.savedPct}%`;
    pkgTile.title = `modern-charts/${chartId}: ${bundle.pkg.br.toFixed(1)} KB brotli · ${bundle.pkg.gz.toFixed(1)} KB gzip · Chart module +${bundle.pkg.chartOnlyGz.toFixed(1)} KB gz (${bundle.pkg.chartOnlyRaw.toFixed(1)} KB raw) · ${bundle.savedPct}% smaller vs. full package`;
    bundleVal.textContent = `${bundle.dl.toFixed(1)} KB gz`;
    bundleSub.textContent = `${Math.round(bundle.mem)} KB JS · ${bundle.activeChunks} ${chunkLabel}`;
    bundleTile.title = `Active bundle: ${bundle.dl.toFixed(1)} KB gzip (${bundle.mem.toFixed(1)} KB parsed JS) with ${bundle.activeChunks} enabled lazy ${chunkLabel}`;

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
      renderTile.title = `Last render: ${renderLabel} · ${xfer}${formatMb(resources.decodedBytes)} decoded page JS (${resources.count} scripts)`;
    } else {
      renderSub.textContent = `${resources.count} scripts`;
      renderTile.title = `Last render: ${renderLabel} · ${resources.count} browser scripts loaded`;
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
