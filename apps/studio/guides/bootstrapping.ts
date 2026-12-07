import { loadChartById } from '../chart-loader';
import { setStudioCopyMessage } from '../state/interface-copy';
import { CHART_CATALOG } from '../catalog';
import { getGlobalPalette } from '../state/theme';
import type { MCBaseChart } from '../../../src/core/base-chart';
import { configureChartFeatures } from '../../../src/core/features';
import type { ThemeModePreference } from '../../../src/core/types';
import { formatBootstrap, parseBootstrap } from '../utils/bootstrap-code';
import { escapeHtml } from '../utils/html';
import { appendGuideTabs, type GuideTabSpec } from './guide-tabs';
import { createCodeBlock, createLiveCodeEditor } from './shared';

export { createFeatureGuideBootstrap } from './bootstrap-code';

const lazyLoadingAnimation = new URL(
  './assets/lazy-loading-overview.webp',
  import.meta.url
).href;
const lazyLoadingPoster = new URL(
  './assets/lazy-loading-overview-poster.webp',
  import.meta.url
).href;

interface BootstrapFeatureRow {
  label: string;
  optionKey: string;
  defaultValue: string;
  description: string;
  guideHref: string;
  guideKey: string;
  guideTitle: string;
}

interface ChunkFootprintRow {
  chunk: string;
  downloadKb: number;
  memoryKb: number;
  defaultState: string;
  impact: string;
}

/** Exact measured static closure sizes (gzip download KB vs. raw parsed JS KB) from dist/. */
const ENTRY_FOOTPRINT_KB: Readonly<Record<string, { downloadKb: number; memoryKb: number }>> = {
  library: { downloadKb: 148.1, memoryKb: 514.8 },
  bar: { downloadKb: 82.6, memoryKb: 314.4 },
  candlestick: { downloadKb: 79.2, memoryKb: 300.0 },
  line: { downloadKb: 81.4, memoryKb: 316.4 },
  pie: { downloadKb: 79.2, memoryKb: 299.7 },
  scatter: { downloadKb: 78.0, memoryKb: 296.8 },
  heatmap: { downloadKb: 82.8, memoryKb: 311.4 },
  radar: { downloadKb: 75.7, memoryKb: 290.4 },
  gauge: { downloadKb: 80.3, memoryKb: 303.5 },
  sankey: { downloadKb: 78.3, memoryKb: 298.9 },
  chord: { downloadKb: 79.4, memoryKb: 302.0 },
  treemap: { downloadKb: 77.5, memoryKb: 294.1 },
  tree: { downloadKb: 79.5, memoryKb: 302.0 },
  'circle-packing': { downloadKb: 78.4, memoryKb: 297.2 },
  sunburst: { downloadKb: 78.1, memoryKb: 295.0 },
  funnel: { downloadKb: 78.7, memoryKb: 298.0 },
  bump: { downloadKb: 78.9, memoryKb: 310.3 },
  boxplot: { downloadKb: 79.8, memoryKb: 314.8 },
  'radial-bar': { downloadKb: 79.4, memoryKb: 306.0 }
};

/** Exact measured dynamic feature chunk sizes (gzip download KB vs. raw parsed JS KB) from dist/chunks/. */
const FEATURE_CHUNK_KB = {
  tooltip: { downloadKb: 3.0, memoryKb: 9.4 },
  chartState: { downloadKb: 2.3, memoryKb: 9.0 },
  zoom: { downloadKb: 3.4, memoryKb: 10.2 },
  csvExport: { downloadKb: 3.1, memoryKb: 8.5 },
  imageExport: { downloadKb: 3.9, memoryKb: 10.7 },
  selection: { downloadKb: 2.4, memoryKb: 7.0 },
  webgl: { downloadKb: 26.7, memoryKb: 108.5 }
} as const;

const FULL_WITH_ALL_FEATURES_KB = {
  downloadKb: 192.9,
  memoryKb: 678.1
} as const;

const BOOTSTRAP_FEATURES: readonly BootstrapFeatureRow[] = [
  {
    label: 'Viewport Zoom & Pan Controls',
    optionKey: 'features.zoom',
    defaultValue: 'false',
    description:
      'Lazy-loads Zoom In, Zoom Out, and Reset controls, wheel zoom, brush, range slider, and chart.toggleZoom().',
    guideHref: '#/guide/view-zoom',
    guideKey: 'view-zoom',
    guideTitle: '🔍 Zoom Controls & Viewport Lock'
  },
  {
    label: 'Customizable CSV Data Export',
    optionKey: 'features.csvExport',
    defaultValue: 'false',
    description:
      'Lazy-loads the RFC 4180 CSV serializer & downloader (chart.toCsv(), chart.exportCsv(), custom columns/headers/serializers).',
    guideHref: '#/guide/csv-export',
    guideKey: 'csv-export',
    guideTitle: '📥 Customizable CSV Data Export'
  },
  {
    label: 'Chart Image Export (SVG, PNG & WebGL2)',
    optionKey: 'features.imageExport',
    defaultValue: 'false',
    description:
      'Lazy-loads standalone SVG and high-DPI PNG/JPEG/WebP export (chart.exportSvg(), chart.exportPng(), chart.exportImage()) with Shadow DOM style inlining and WebGL2 canvas compositing.',
    guideHref: '#/guide/image-export',
    guideKey: 'image-export',
    guideTitle: '🖼️ Chart Image Export'
  },
  {
    label: 'Interactive Item Selection',
    optionKey: 'features.selection',
    defaultValue: 'false',
    description:
      'Lazy-loads single-select and multi-select item selection across all 16 chart types (pointer, keyboard, chart.selectedItems, mc-selection-change).',
    guideHref: '#/guide/selection',
    guideKey: 'selection',
    guideTitle: '🎯 Interactive Item Selection'
  },
  {
    label: 'Loading & Empty State Overlay',
    optionKey: 'features.chartState',
    defaultValue: 'true',
    description:
      'Loads the overlay as a separate chunk at registration. Set the flag to false to skip the built-in visuals and continue receiving chart state events.',
    guideHref: '#/guide/chart-state',
    guideKey: 'chart-state',
    guideTitle: '⏳ Loading & Empty States'
  },
  {
    label: 'Unified Built-In Tooltips',
    optionKey: 'features.tooltip',
    defaultValue: 'true',
    description:
      'Loads the built-in item and legend <mc-tooltip> renderer as a separate chunk at registration. Set to false to skip downloading and mounting the built-in tooltip hosts and mount custom UI in slot="tooltip".',
    guideHref: '#/guide/tooltips',
    guideKey: 'tooltips',
    guideTitle: '💬 Unified Tooltips'
  },
  {
    label: 'Canvas WebGL2 Renderer',
    optionKey: 'features.webgl',
    defaultValue: 'false',
    description:
      'Preloads the GPU-instanced WebGL2 renderer chunk at registration instead of waiting for renderer: "auto" to cross webglThreshold on dense datasets.',
    guideHref: '#/guide/webgl',
    guideKey: 'webgl',
    guideTitle: '🧊 Canvas WebGL2 Rendering'
  }
];

const CHUNK_FOOTPRINT_ROWS: readonly ChunkFootprintRow[] = [
  {
    chunk: 'modern-charts/bar (core + bar)',
    downloadKb: 82.6,
    memoryKb: 314.4,
    defaultState: 'Entrypoint',
    impact: 'Base runtime + single chart class (other standalone entries range from 75.7 to 82.8 KB gzip).'
  },
  {
    chunk: 'modern-charts (all 16 charts)',
    downloadKb: 148.1,
    memoryKb: 514.8,
    defaultState: 'Entrypoint',
    impact: 'Registers all 16 chart custom elements upfront before any optional feature chunks.'
  },
  {
    chunk: 'tooltip-view (features.tooltip)',
    downloadKb: 3.0,
    memoryKb: 9.4,
    defaultState: 'true',
    impact: 'Loaded on registration by default. Setting false skips the chunk and avoids mounting 2 <mc-tooltip> Shadow DOM hosts per chart.'
  },
  {
    chunk: 'chart-state-view (features.chartState)',
    downloadKb: 2.3,
    memoryKb: 9.0,
    defaultState: 'true',
    impact: 'Loaded on registration by default. Setting false skips the chunk and omits the <mc-chart-state> overlay host per chart.'
  },
  {
    chunk: 'chart-view-controller (features.zoom)',
    downloadKb: 3.4,
    memoryKb: 10.2,
    defaultState: 'false',
    impact: '0 KB downloaded or parsed until features.zoom is enabled; mounts zoom/pan listeners and controls only when requested.'
  },
  {
    chunk: 'csv-export (features.csvExport)',
    downloadKb: 3.1,
    memoryKb: 8.5,
    defaultState: 'false',
    impact: '0 KB downloaded or parsed until features.csvExport is enabled; attaches RFC 4180 serialization on demand.'
  },
  {
    chunk: 'image-export (features.imageExport)',
    downloadKb: 3.9,
    memoryKb: 10.7,
    defaultState: 'false',
    impact: '0 KB downloaded or parsed until features.imageExport is enabled; lazy-loads SVG serialization and WebGL2 + SVG raster compositing.'
  },
  {
    chunk: 'selection-engine (features.selection)',
    downloadKb: 2.4,
    memoryKb: 7.0,
    defaultState: 'false',
    impact: '0 KB downloaded or parsed until features.selection is enabled; avoids per-chart selection state and listeners when unused.'
  },
  {
    chunk: 'webgl-renderer (features.webgl / auto)',
    downloadKb: 26.7,
    memoryKb: 108.5,
    defaultState: 'false',
    impact: '0 KB for standard SVG dashboards; auto-fetched once when renderer: "auto" crosses webglThreshold or features.webgl is true.'
  }
];

const BOOTSTRAP_FULL_SNIPPET = `import { registerModernCharts } from 'modern-charts';

// Opt in to zoom & CSV export across all charts while skipping unused chunks
await registerModernCharts({
  features: {
    zoom: true,
    csvExport: true
  }
});`;

const BOOTSTRAP_STANDALONE_SNIPPET = `import { registerBarChart } from 'modern-charts/bar';

// Minimal footprint: single chart class + custom slot="tooltip" UI
await registerBarChart({
  features: {
    tooltip: false,
    chartState: false
  }
});`;

const LAZY_DYNAMIC_ENTRY_SNIPPET = `// Load a chart bundle only when its dashboard tab or viewport becomes visible
const observer = new IntersectionObserver(async (entries) => {
  if (!entries.some((entry) => entry.isIntersecting)) return;
  observer.disconnect();

  const { registerBarChart } = await import('modern-charts/bar');
  await registerBarChart(); // 87.9 KB gzip dl · 332.8 KB parsed JS in memory
});

observer.observe(document.querySelector('mc-bar-chart'));`;

const LAZY_ON_DEMAND_FEATURE_SNIPPET = `import { configureChartFeatures } from 'modern-charts/core';

// Fetch the 3.1 KB gzip CSV chunk only when the user actually clicks Export
exportBtn.addEventListener('click', async () => {
  await configureChartFeatures({ features: { csvExport: true } });
  chart.exportCsv({ filename: 'quarterly-revenue.csv' });
});`;

const LAZY_AUTO_WEBGL_SNIPPET = `import 'modern-charts/bar';

// WebGL2 chunk (26.7 KB gzip / 108.5 KB JS) stays at 0 KB until data >= 2,000 marks
chart.config = {
  renderer: 'auto',
  webglThreshold: 2000,
  data: incomingRows
};`;

function createFeatureMatrixSection(): HTMLElement {
  const rowsHtml = BOOTSTRAP_FEATURES.map(
    (item) => `
      <tr>
        <td><strong>${item.label}</strong></td>
        <td><code>${item.optionKey}</code></td>
        <td><code>${item.defaultValue}</code></td>
        <td>
          ${escapeHtml(item.description)}
          See <a href="${item.guideHref}" data-guide-link="${item.guideKey}">${item.guideTitle}</a>.
        </td>
      </tr>`
  ).join('');

  const card = document.createElement('section');
  card.className = 'panel-card guide-section';
  card.innerHTML = `
    <h2 class="panel-title">Why Bootstrap Features On Demand?</h2>
    <p class="guide-prose">
      Pass <code>features</code> to <code>registerModernCharts()</code> or a standalone chart’s registration function
      to choose which capabilities register upfront and keep per-chart memory overhead low across dashboards.
    </p>
    <div class="guide-pillars-grid">
      <div class="guide-pillar-card">
        <h3>📦 Download Only What the Browser Needs</h3>
        <p>
          Disabled features never trigger a browser network request or JavaScript parse/compile cost.
          Each enabled capability downloads once as an independent async chunk.
        </p>
      </div>
      <div class="guide-pillar-card">
        <h3>🧠 Save Runtime Memory &amp; DOM Overhead</h3>
        <p>
          Skipping unused features avoids allocating per-chart controllers, listeners, and internal Shadow DOM hosts
          (for example, <code>tooltip: false</code> skips mounting item and legend <code>&lt;mc-tooltip&gt;</code> elements on every chart).
        </p>
      </div>
      <div class="guide-pillar-card">
        <h3>⚡ Lean Defaults, Full Control</h3>
        <p>
          Zoom, CSV export, item selection, and WebGL2 default to <code>false</code> so standard charts pay zero cost for them,
          while <code>chartState</code> and <code>tooltip</code> default to <code>true</code> and can be opted out when using custom UI.
        </p>
      </div>
    </div>
    <div class="guide-table-wrap" style="max-width:100%;overflow-x:auto;">
      <table class="guide-table">
        <thead>
          <tr>
            <th>Bootstrap Feature</th>
            <th>Option Key</th>
            <th>Default Bootstrap Included</th>
            <th>Lazy Chunk &amp; Guide Link</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
  return card;
}

function createRegistrationPatternsSection(): HTMLElement {
  const card = document.createElement('section');
  card.className = 'panel-card guide-section';
  card.innerHTML = `
    <h2 class="panel-title">Bootstrapping Registration Patterns</h2>
    <p class="guide-prose">
      Register either the full library or a standalone chart subpath once during application startup.
      Open the <strong>Lazy Loading</strong> tab to inspect exact download &amp; in-memory chunk sizes, or switch to
      <strong>Try Playground</strong> to test combinations live.
    </p>
    <div class="auto-size-compare-grid" id="bs-registration-snippets"></div>
  `;
  const grid = card.querySelector('#bs-registration-snippets')!;
  grid.append(
    createCodeBlock(BOOTSTRAP_FULL_SNIPPET, 'Full library registration', ['Way', 1]),
    createCodeBlock(BOOTSTRAP_STANDALONE_SNIPPET, 'Standalone chart (headless opt-out)', ['Way', 2])
  );
  return card;
}

function createLazyLoadingOverviewSection(): HTMLElement {
  const card = document.createElement('section');
  card.className = 'panel-card guide-section';
  card.innerHTML = `
    <h2 class="panel-title">How Lazy Loading Works</h2>
    <div class="auto-size-split-grid auto-size-split-grid--media-wide">
      <div class="auto-size-copy-stack">
        <p class="guide-prose">
          Modern Charts splits every chart entry and optional capability into independent ES module chunks.
          Nothing is downloaded, parsed into JavaScript heap memory, or mounted in Shadow DOM until a chart
          or user interaction actually asks for it.
        </p>
        <ol class="guide-prose auto-size-steps">
          <li>
            <strong>Start lean with a standalone entry:</strong> importing <code>modern-charts/bar</code>
            downloads <strong>87.9 KB</strong> gzip (<strong>332.8 KB</strong> parsed JS in memory) with default
            <code>tooltip</code> and <code>chartState</code> — skipping 9 unused charts and 4 opt-in chunks
            (<strong>53% smaller download</strong> than loading everything upfront).
          </li>
          <li>
            <strong>Fetch feature chunks on demand:</strong> enabling <code>zoom</code> (+3.4 KB dl / +10.2 KB mem),
            <code>csvExport</code> (+3.1 KB dl / +8.5 KB mem), or <code>selection</code> (+2.4 KB dl / +7.0 KB mem)
            downloads each module once and shares it across every chart on the page.
          </li>
          <li>
            <strong>Auto-load WebGL2 only for dense data:</strong> the <code>webgl-renderer</code> chunk
            (+26.7 KB gzip / +108.5 KB parsed JS) stays at <strong>0 KB</strong> until <code>renderer: 'auto'</code>
            crosses <code>webglThreshold</code> (2,000 marks) or <code>features.webgl: true</code> is requested.
          </li>
        </ol>
      </div>
      <figure class="auto-size-figure auto-size-card">
        <a href="${lazyLoadingAnimation}" target="_blank" rel="noopener">
          <picture>
            <source srcset="${lazyLoadingPoster}" type="image/webp" media="(prefers-reduced-motion: reduce)" />
            <img
              src="${lazyLoadingAnimation}"
              width="840"
              height="493"
              alt="Animated walkthrough showing modern-charts lazy loading step by step: starting at 87.9 KB gzip downloaded and 332.8 KB parsed JS in memory with standalone modern-charts/bar, then incrementally loading zoom (+3.4 KB dl / +10.2 KB mem), csvExport (+3.1 KB dl / +8.5 KB mem), selection (+2.4 KB dl / +7.0 KB mem), and auto WebGL2 (+26.7 KB dl / +108.5 KB mem) on a 2,400-bar chart."
            />
          </picture>
        </a>
        <figcaption class="guide-prose">
          Step-by-step chunk progression with real measured download (gzip KB) and parsed JS memory (KB) counters.
          With <code>prefers-reduced-motion: reduce</code>, a static poster frame is displayed instead.
        </figcaption>
      </figure>
    </div>
  `;
  return card;
}

function createLazyLoadingMetricsSection(): HTMLElement {
  const rowsHtml = CHUNK_FOOTPRINT_ROWS.map(
    (row) => `
      <tr>
        <td><code>${escapeHtml(row.chunk)}</code></td>
        <td><strong>${row.downloadKb.toFixed(1)} KB</strong></td>
        <td>${row.memoryKb.toFixed(1)} KB</td>
        <td><code>${escapeHtml(row.defaultState)}</code></td>
        <td>${escapeHtml(row.impact)}</td>
      </tr>`
  ).join('');

  const card = document.createElement('section');
  card.className = 'panel-card guide-section';
  card.innerHTML = `
    <h2 class="panel-title">Measured Download KB vs. Parsed JS in Memory</h2>
    <p class="guide-prose">
      Measured directly from the production <code>dist/</code> ESM build (gzip level 9 for network transfer;
      uncompressed minified JS for browser script parse &amp; in-memory footprint).
    </p>
    <div class="bs-metrics-grid">
      <div class="bs-metric-card">
        <span class="bs-metric-label">Standalone Bar (Default)</span>
        <span class="bs-metric-value">87.9 KB dl · 332.8 KB mem</span>
        <span class="bs-metric-sub">core + bar + tooltip + chartState (3 chunks)</span>
      </div>
      <div class="bs-metric-card">
        <span class="bs-metric-label">Standalone Bar (Headless)</span>
        <span class="bs-metric-value">82.6 KB dl · 314.4 KB mem</span>
        <span class="bs-metric-sub">tooltip: false &amp; chartState: false (0 overlay Shadow DOM hosts)</span>
      </div>
      <div class="bs-metric-card">
        <span class="bs-metric-label">Full Library + All Chunks</span>
        <span class="bs-metric-value">189.0 KB dl · 667.4 KB mem</span>
        <span class="bs-metric-sub">All 17 charts + all 6 lazy feature chunks loaded</span>
      </div>
      <div class="bs-metric-card bs-metric-card--savings">
        <span class="bs-metric-label">Standalone Savings</span>
        <span class="bs-metric-value">−101.1 KB dl (53%)</span>
        <span class="bs-metric-sub">−334.6 KB parsed JS in memory vs. full + all features</span>
      </div>
    </div>
    <div class="guide-table-wrap" style="max-width:100%;overflow-x:auto;">
      <table class="guide-table">
        <thead>
          <tr>
            <th scope="col">Chunk / Entrypoint</th>
            <th scope="col">Download (gzip)</th>
            <th scope="col">In Memory (parsed JS)</th>
            <th scope="col">Default</th>
            <th scope="col">Load Trigger &amp; Runtime Memory Impact</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
  return card;
}

function createLazyLoadingRecipesSection(): HTMLElement {
  const card = document.createElement('section');
  card.className = 'panel-card guide-section';
  card.innerHTML = `
    <h2 class="panel-title">Lazy-Loading Code Recipes</h2>
    <p class="guide-prose">
      Combine dynamic <code>import()</code> for chart entries with on-demand <code>configureChartFeatures()</code>
      and <code>renderer: 'auto'</code> so browsers only download and parse chunks when users actually need them.
    </p>
    <div class="guide-body-stack" id="bs-lazy-recipes"></div>
  `;
  const stack = card.querySelector('#bs-lazy-recipes')!;
  stack.append(
    createCodeBlock(LAZY_DYNAMIC_ENTRY_SNIPPET, 'Lazy-load a chart entry when scrolled into view'),
    createCodeBlock(LAZY_ON_DEMAND_FEATURE_SNIPPET, 'Lazy-load a feature chunk on button click'),
    createCodeBlock(LAZY_AUTO_WEBGL_SNIPPET, 'Auto lazy-load WebGL2 only for dense datasets')
  );
  return card;
}

function createBootstrapPlayground(
  themeMode: ThemeModePreference,
  mounted: MCBaseChart<any>[]
): HTMLElement {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.innerHTML = `
    <h2 class="panel-title">Try Feature Bootstrapping</h2>
    <p class="guide-prose">
      Edit the registration code or toggle entrypoints and features to inspect the live chart and real measured
      download &amp; in-memory KB impact.
    </p>
    <div class="guide-controls-row">
      <label>Registration
        <select id="bs-entrypoint">
          <option value="library">Full library</option>
          <option value="standalone">Standalone chart</option>
        </select>
      </label>
      <label>Chart <select id="bs-chart-type"></select></label>
      <div class="guide-controls-row" role="group" aria-label="Bootstrap features">
        <label><input id="bs-zoom" type="checkbox"> Zoom</label>
        <label><input id="bs-csv-export" type="checkbox"> CSV export</label>
        <label><input id="bs-selection" type="checkbox"> Item selection</label>
        <label><input id="bs-chart-state" type="checkbox" checked> Loading &amp; empty overlay</label>
        <label><input id="bs-tooltip" type="checkbox" checked> Built-in tooltip</label>
      </div>
    </div>
    <div class="bs-metrics-grid" aria-live="polite" aria-label="Estimated bundle download and memory status">
      <div class="bs-metric-card">
        <span class="bs-metric-label">Downloaded (gzip)</span>
        <span class="bs-metric-value" id="bs-live-dl">—</span>
        <span class="bs-metric-sub" id="bs-live-dl-sub">Entry + enabled feature chunks</span>
      </div>
      <div class="bs-metric-card">
        <span class="bs-metric-label">Parsed JS in Memory</span>
        <span class="bs-metric-value" id="bs-live-mem">—</span>
        <span class="bs-metric-sub" id="bs-live-mem-sub">Uncompressed JS loaded into runtime</span>
      </div>
      <div class="bs-metric-card">
        <span class="bs-metric-label">Lazy Chunks Loaded</span>
        <span class="bs-metric-value" id="bs-live-chunks">—</span>
        <span class="bs-metric-sub" id="bs-live-chunks-sub">Unused chunks stay at 0 KB</span>
      </div>
      <div class="bs-metric-card bs-metric-card--savings">
        <span class="bs-metric-label">Saved vs. Full + All</span>
        <span class="bs-metric-value" id="bs-live-saved">—</span>
        <span class="bs-metric-sub" id="bs-live-saved-sub">Compared to 189.0 KB dl / 667.4 KB mem</span>
      </div>
    </div>
    <div class="guide-example-grid">
      <div>
        <div class="guide-chart-stage" id="bs-chart"></div>
      </div>
      <div class="guide-body-stack">
        <div id="bs-bootstrap-code"></div>
        <div id="bs-feature-code" hidden></div>
      </div>
    </div>
    <div class="guide-controls-row">
      <label><input id="bs-example-loading" type="checkbox"> Set chart loading</label>
      <button type="button" id="bs-download-csv" disabled>Download CSV</button>
      <span id="bs-feature-status" role="status"></span>
    </div>
    <details id="bs-csv-preview" hidden>
      <summary>CSV preview</summary>
      <pre class="guide-code-pre" id="bs-csv-output"></pre>
    </details>
  `;

  const entrypoint = section.querySelector<HTMLSelectElement>('#bs-entrypoint')!;
  const chartType = section.querySelector<HTMLSelectElement>('#bs-chart-type')!;
  const zoom = section.querySelector<HTMLInputElement>('#bs-zoom')!;
  const csvExport = section.querySelector<HTMLInputElement>('#bs-csv-export')!;
  const selection = section.querySelector<HTMLInputElement>('#bs-selection')!;
  const chartState = section.querySelector<HTMLInputElement>('#bs-chart-state')!;
  const tooltip = section.querySelector<HTMLInputElement>('#bs-tooltip')!;
  const loading = section.querySelector<HTMLInputElement>('#bs-example-loading')!;
  const stage = section.querySelector('#bs-chart')!;
  const download = section.querySelector<HTMLButtonElement>('#bs-download-csv')!;
  const csvPreview = section.querySelector<HTMLDetailsElement>('#bs-csv-preview')!;
  const csvOutput = section.querySelector('#bs-csv-output')!;
  const status = section.querySelector('#bs-feature-status')!;
  const featureCode = section.querySelector<HTMLElement>('#bs-feature-code')!;
  const liveDl = section.querySelector('#bs-live-dl')!;
  const liveDlSub = section.querySelector('#bs-live-dl-sub')!;
  const liveMem = section.querySelector('#bs-live-mem')!;
  const liveMemSub = section.querySelector('#bs-live-mem-sub')!;
  const liveChunks = section.querySelector('#bs-live-chunks')!;
  const liveChunksSub = section.querySelector('#bs-live-chunks-sub')!;
  const liveSaved = section.querySelector('#bs-live-saved')!;
  const liveSavedSub = section.querySelector('#bs-live-saved-sub')!;
  const featureExample = createCodeBlock('', 'Use the enabled features');
  const featureSnippet = featureExample.querySelector('code')!;
  featureCode.appendChild(featureExample);

  for (const entry of CHART_CATALOG) {
    const option = document.createElement('option');
    option.value = entry.id;
    option.textContent = entry.title;
    chartType.appendChild(option);
  }
  chartType.value = 'bar';
  const selectedChart = () => CHART_CATALOG.find(({ id }) => id === chartType.value)!;
  let chart: MCBaseChart<any>;
  const selectedFeatures = () => ({
    zoom: zoom.checked,
    csvExport: csvExport.checked,
    imageExport: false,
    selection: selection.checked,
    chartState: chartState.checked,
    tooltip: tooltip.checked,
    webgl: false
  });

  const syncFootprintMetrics = () => {
    const isStandalone = entrypoint.value === 'standalone';
    const chartId = selectedChart().id;
    const base = isStandalone
      ? (ENTRY_FOOTPRINT_KB[chartId] ?? ENTRY_FOOTPRINT_KB.bar)
      : ENTRY_FOOTPRINT_KB.library;
    const features = selectedFeatures();
    let dl = base.downloadKb;
    let mem = base.memoryKb;
    let activeChunks = 0;

    (Object.keys(FEATURE_CHUNK_KB) as Array<keyof typeof FEATURE_CHUNK_KB>).forEach((key) => {
      if (features[key]) {
        dl += FEATURE_CHUNK_KB[key].downloadKb;
        mem += FEATURE_CHUNK_KB[key].memoryKb;
        activeChunks += 1;
      }
    });

    const totalChunks = Object.keys(FEATURE_CHUNK_KB).length;
    const skippedChunks = totalChunks - activeChunks;
    const savedDl = Math.max(0, FULL_WITH_ALL_FEATURES_KB.downloadKb - dl);
    const savedMem = Math.max(0, FULL_WITH_ALL_FEATURES_KB.memoryKb - mem);
    const savedPct = Math.round((savedDl / FULL_WITH_ALL_FEATURES_KB.downloadKb) * 100);

    liveDl.textContent = `${dl.toFixed(1)} KB`;
    setStudioCopyMessage(liveDlSub, '{{0}} ({{1}} KB) + chunks', [
      isStandalone ? `modern-charts/${chartId}` : 'modern-charts',
      base.downloadKb.toFixed(1)
    ]);
    liveMem.textContent = `${mem.toFixed(1)} KB`;
    liveMemSub.textContent = tooltip.checked
      ? 'Includes <mc-tooltip> Shadow DOM hosts'
      : 'Skips 2 <mc-tooltip> Shadow DOM hosts/chart';
    liveChunks.textContent = `${activeChunks} / ${totalChunks}`;
    setStudioCopyMessage(liveChunksSub, 'Skipped chunks: {{0}} (0 KB download and memory, including WebGL2)', [
      String(skippedChunks)
    ]);
    liveSaved.textContent = `−${savedDl.toFixed(1)} KB (${savedPct}%)`;
    setStudioCopyMessage(liveSavedSub, '−{{0}} KB parsed JS in memory', [savedMem.toFixed(1)]);
  };

  const bootstrapCode = () => formatBootstrap(
    entrypoint.value === 'standalone' ? selectedChart().id : undefined,
    selectedFeatures(),
    true,
    true
  );

  const syncFeatureExample = () => {
    featureCode.hidden =
      !zoom.checked &&
      !csvExport.checked &&
      !selection.checked &&
      tooltip.checked;
    const lines = [`const chart = document.querySelector('${selectedChart().tagName}');`];
    if (zoom.checked) lines.push('chart.toggleZoom(true);');
    if (csvExport.checked) {
      lines.push('const csv = chart.toCsv();', '// Call chart.exportCsv() to download the CSV.');
    }
    if (selection.checked) {
      lines.push(
        'chart.selectable = true;',
        "chart.addEventListener('mc-selection-change', (e) => console.log(e.detail.selectedItems));"
      );
    }
    if (!tooltip.checked) {
      lines.push(
        "const customTooltip = document.createElement('dashboard-tooltip');",
        "customTooltip.slot = 'tooltip';",
        'chart.appendChild(customTooltip);'
      );
    }
    featureSnippet.textContent = lines.join('\n');
  };

  const syncCsvPreview = (available: boolean) => {
    download.disabled = !available;
    csvPreview.hidden = !available;
    csvOutput.textContent = available ? chart.toCsv() : '';
  };

  const mountChart = () => {
    const entry = selectedChart();
    if (chart?.localName === entry.tagName) return;
    chart = document.createElement(entry.tagName) as MCBaseChart<any>;
    chart.setConfig({
      ...entry.createDefaultConfig(themeMode),
      autoSize: true,
      themeMode,
      palette: getGlobalPalette(),
      animate: false,
      loading: loading.checked
    });
    stage.replaceChildren(chart);
    mounted[0] = chart;
    syncCsvPreview(!download.disabled);
  };

  let changeId = 0;
  const applyFeatures = async () => {
    const id = ++changeId;
    const features = selectedFeatures();
    const entry = selectedChart();
    syncFootprintMetrics();
    syncFeatureExample();
    syncCsvPreview(false);
    status.textContent = Object.values(features).some(Boolean) ? 'Loading features…' : '';
    try {
      if (!customElements.get(entry.tagName)) {
        await loadChartById(entry.id);
        if (id !== changeId || !section.isConnected) return;
      }
      const ready = configureChartFeatures({ features });
      mountChart();
      await ready;
      if (id !== changeId) return;
      chart.selectable = features.selection;
      status.textContent = '';
      syncCsvPreview(features.csvExport);
    } catch {
      if (id === changeId) status.textContent = 'A feature could not load. Toggle it to retry.';
    }
  };

  const editor = createLiveCodeEditor({
    title: 'Bootstrap and use chart features',
    initialValue: bootstrapCode(),
    language: 'js',
    hint: 'Edit the Modern Charts import and registration options. Uncomment chartState: false or tooltip: false to disable those built-in visuals in the preview.',
    onApply: (source) => {
      const parsed = parseBootstrap(source);
      entrypoint.value = parsed.chartId ? 'standalone' : 'library';
      if (parsed.chartId) chartType.value = parsed.chartId;
      zoom.checked = parsed.zoom;
      csvExport.checked = parsed.csvExport;
      selection.checked = parsed.selection;
      chartState.checked = parsed.chartState;
      tooltip.checked = parsed.tooltip;
      void applyFeatures();
    },
    onReset: () => {
      chartType.value = 'bar';
      loading.checked = false;
      editor.setValue(editorDefault, { resetBaseline: false });
      editor.applyCurrent();
      chart.loading = false;
    }
  });
  const editorDefault = editor.getValue();
  section.querySelector('#bs-bootstrap-code')!.appendChild(editor.element);

  const syncSnippet = () => editor.setValue(bootstrapCode(), { resetBaseline: false });
  const updateFeaturesFromControls = () => {
    syncSnippet();
    void applyFeatures();
  };
  entrypoint.addEventListener('change', () => {
    syncFootprintMetrics();
    syncSnippet();
  });
  chartType.addEventListener('change', updateFeaturesFromControls);
  zoom.addEventListener('change', updateFeaturesFromControls);
  csvExport.addEventListener('change', updateFeaturesFromControls);
  selection.addEventListener('change', updateFeaturesFromControls);
  chartState.addEventListener('change', updateFeaturesFromControls);
  tooltip.addEventListener('change', updateFeaturesFromControls);
  loading.addEventListener('change', () => { chart.loading = loading.checked; });
  download.addEventListener('click', () => chart.exportCsv());

  void applyFeatures();
  return section;
}

export function renderBootstrappingGuide(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  const mounted: MCBaseChart<any>[] = [];

  const tabs: GuideTabSpec[] = [
    {
      id: 'bootstrapping',
      group: 'reference',
      label: 'Bootstrapping',
      cards: [createFeatureMatrixSection(), createRegistrationPatternsSection()]
    },
    {
      id: 'lazy-loading',
      group: 'reference',
      label: 'Lazy Loading',
      cards: [
        createLazyLoadingOverviewSection(),
        createLazyLoadingMetricsSection(),
        createLazyLoadingRecipesSection()
      ]
    },
    {
      id: 'playground',
      group: 'use-cases',
      label: 'Try Playground',
      cards: [createBootstrapPlayground(themeMode, mounted)]
    }
  ];

  appendGuideTabs(container, {
    name: 'Bootstrapping',
    id: 'bootstrapping',
    tabs,
    legacyIds: { overview: 'bootstrapping' }
  });

  return mounted;
}
