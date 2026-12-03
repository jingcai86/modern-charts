import type { MCBaseChart } from '../../../../src/index';
import type { BootstrapFeatures } from '../../utils/bootstrap-code';
import { renderSectionInfoTooltip } from './section-info';

interface ChromiumPerformanceMemory {
  readonly jsHeapSizeLimit: number;
  readonly totalJSHeapSize: number;
  readonly usedJSHeapSize: number;
}

interface PerformanceWithMemory extends Performance {
  memory?: ChromiumPerformanceMemory;
}

/** Exact measured static closure sizes (gzip transfer KB / uncompressed JS KB) from dist/. */
const STANDALONE_CHART_KB: Readonly<Record<string, { dl: number; mem: number }>> = {
  bar: { dl: 82.6, mem: 314.4 },
  line: { dl: 81.4, mem: 316.4 },
  pie: { dl: 79.2, mem: 299.7 },
  scatter: { dl: 78.0, mem: 296.8 },
  heatmap: { dl: 82.8, mem: 311.4 },
  radar: { dl: 75.7, mem: 290.4 },
  gauge: { dl: 80.3, mem: 303.5 },
  sankey: { dl: 78.3, mem: 298.9 },
  treemap: { dl: 77.5, mem: 294.1 },
  sunburst: { dl: 78.1, mem: 295.0 }
};

/** Exact measured dynamic feature chunk sizes (gzip transfer KB / uncompressed JS KB) from dist/chunks/. */
const FEATURE_CHUNK_KB: Readonly<Record<keyof BootstrapFeatures, { dl: number; mem: number }>> = {
  tooltip: { dl: 3.0, mem: 9.4 },
  chartState: { dl: 2.3, mem: 9.0 },
  zoom: { dl: 3.4, mem: 10.2 },
  csvExport: { dl: 3.1, mem: 8.5 },
  imageExport: { dl: 3.9, mem: 10.7 },
  selection: { dl: 2.4, mem: 7.0 },
  webgl: { dl: 26.7, mem: 108.5 }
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
): { dl: number; mem: number; activeChunks: number } {
  const base = STANDALONE_CHART_KB[chartId] ?? STANDALONE_CHART_KB.bar;
  let dl = base.dl;
  let mem = base.mem;
  let activeChunks = 0;
  (Object.keys(FEATURE_CHUNK_KB) as Array<keyof BootstrapFeatures>).forEach((key) => {
    if (features[key]) {
      dl += FEATURE_CHUNK_KB[key].dl;
      mem += FEATURE_CHUNK_KB[key].mem;
      activeChunks += 1;
    }
  });
  return { dl, mem, activeChunks };
}

export interface MemoryInspectorController {
  readonly element: HTMLElement;
  update(chart: MCBaseChart<any>, features: BootstrapFeatures, lastRenderMs?: number): void;
  destroy(): void;
}

export function createMemoryInspector(
  chartId: string,
  tagName: string
): MemoryInspectorController {
  const perf = typeof performance !== 'undefined' ? (performance as PerformanceWithMemory) : null;
  const initialHeapBytes = perf?.memory?.usedJSHeapSize ?? null;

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
        <span class="memory-renderer-pill" id="mem-renderer-pill">SVG</span>
        <button type="button" class="memory-refresh-btn" id="mem-refresh-btn" title="Refresh live browser memory snapshot">Refresh</button>
      </div>
    </div>
    <div class="memory-metrics-grid" aria-live="polite">
      <div class="memory-metric-tile">
        <span class="memory-metric-label">Browser JS Heap</span>
        <span class="memory-metric-value" id="mem-heap-val">—</span>
        <span class="memory-metric-sub" id="mem-heap-sub">Measuring…</span>
      </div>
      <div class="memory-metric-tile">
        <span class="memory-metric-label">Live Chart DOM</span>
        <span class="memory-metric-value" id="mem-dom-val">—</span>
        <span class="memory-metric-sub" id="mem-dom-sub">Shadow DOM &amp; SVG nodes</span>
      </div>
      <div class="memory-metric-tile">
        <span class="memory-metric-label">Chart Bundle (Est.)</span>
        <span class="memory-metric-value" id="mem-bundle-val">—</span>
        <span class="memory-metric-sub" id="mem-bundle-sub">Standalone + active features</span>
      </div>
      <div class="memory-metric-tile">
        <span class="memory-metric-label">Render / Scripts</span>
        <span class="memory-metric-value" id="mem-render-val">—</span>
        <span class="memory-metric-sub" id="mem-render-sub">Last render &amp; loaded JS</span>
      </div>
    </div>
  `;

  const rendererPill = box.querySelector('#mem-renderer-pill') as HTMLElement;
  const refreshBtn = box.querySelector('#mem-refresh-btn') as HTMLButtonElement;
  const heapVal = box.querySelector('#mem-heap-val') as HTMLElement;
  const heapSub = box.querySelector('#mem-heap-sub') as HTMLElement;
  const domVal = box.querySelector('#mem-dom-val') as HTMLElement;
  const domSub = box.querySelector('#mem-dom-sub') as HTMLElement;
  const bundleVal = box.querySelector('#mem-bundle-val') as HTMLElement;
  const bundleSub = box.querySelector('#mem-bundle-sub') as HTMLElement;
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
      heapSub.textContent = `${deltaStr} since open · ${formatMb(mem.totalJSHeapSize)} alloc`;
    } else {
      heapVal.textContent = 'Chromium only';
      heapSub.textContent = 'performance.memory not exposed here';
    }

    // 2. Live Shadow DOM / SVG nodes & WebGL2 framebuffer bytes
    const shadow = latestChart.shadowRoot;
    const totalNodes = shadow ? shadow.querySelectorAll('*').length : 0;
    const svgNodes = shadow ? shadow.querySelectorAll('svg *').length : 0;
    const activeRenderer = latestChart.activeRenderer ?? 'svg';
    rendererPill.textContent = activeRenderer === 'webgl' ? 'WebGL2 + SVG' : 'SVG';
    rendererPill.classList.toggle('memory-renderer-pill--webgl', activeRenderer === 'webgl');

    const glCanvas = shadow?.querySelector<HTMLCanvasElement>('.mc-chart-webgl');
    const glBytes =
      activeRenderer === 'webgl' && glCanvas && !glCanvas.hidden
        ? glCanvas.width * glCanvas.height * 4
        : 0;
    domVal.textContent = `${totalNodes.toLocaleString()} nodes`;
    domSub.textContent =
      glBytes > 0
        ? `${svgNodes.toLocaleString()} SVG · ${formatMb(glBytes)} GPU buffer`
        : `${svgNodes.toLocaleString()} SVG elements in Shadow DOM`;

    // 3. Standalone chart bundle footprint (gzip dl vs parsed JS in memory)
    const bundle = computeStandaloneBundleKb(chartId, latestFeatures);
    bundleVal.textContent = `${bundle.dl.toFixed(1)} KB dl`;
    bundleSub.textContent = `${bundle.mem.toFixed(1)} KB parsed JS · ${bundle.activeChunks} feature chunks`;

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
      renderSub.textContent = `${xfer}${formatMb(resources.decodedBytes)} page JS (${resources.count} scripts)`;
    } else {
      renderSub.textContent = `${resources.count} browser scripts loaded`;
    }
  };

  refreshBtn.addEventListener('click', sampleNow);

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
