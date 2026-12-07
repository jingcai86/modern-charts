import { setStudioCopyMessage } from '../state/interface-copy';
import { getGlobalPalette } from '../state/theme';
import { renderSectionInfoTooltip, wireSectionInfoTooltips } from '../pages/chart-detail/section-info';
import {
  SAMPLE_BAR_DATA,
  SAMPLE_LINE_DATA,
  SAMPLE_PIE_DATA
} from '../sample-data';
import type {
  BarDatum,
  ImageExportFormat,
  ImageExportWebGLSvgMode,
  LabelStyleOverride,
  MCBaseChart,
  ScatterSeries,
  ThemeModePreference
} from '../../../src/index';
import '../../../src/entries/webgl';
import { configureChartFeatures } from '../../../src/core/features';
import { createCodeBlock } from './shared';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createDenseScatterData(total: number): ScatterSeries[] {
  const rand = mulberry32(181);
  const clusters = [
    { id: 'Cluster A', cx: 30, cy: 38, sx: 12, sy: 13, symbol: 'circle' as const },
    { id: 'Cluster B', cx: 66, cy: 66, sx: 13, sy: 12, symbol: 'diamond' as const },
    { id: 'Cluster C', cx: 70, cy: 28, sx: 10, sy: 10, symbol: 'triangle' as const }
  ];
  const per = Math.floor(total / clusters.length);
  return clusters.map((c) => {
    const data = Array.from({ length: per }, (_, i) => {
      const u1 = Math.max(1e-6, rand());
      const u2 = rand();
      const g1 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      const g2 = Math.sqrt(-2 * Math.log(u1)) * Math.sin(2 * Math.PI * u2);
      return {
        x: Math.round((c.cx + g1 * c.sx) * 100) / 100,
        y: Math.round((c.cy + g2 * c.sy) * 100) / 100,
        label: `${c.id} #${i + 1}`
      };
    });
    return { id: c.id, symbol: c.symbol, data };
  });
}

function createDenseBarData(): { rows: BarDatum[]; keys: string[] } {
  const keys = Array.from({ length: 8 }, (_, i) => `S${i + 1}`);
  const rows: BarDatum[] = Array.from({ length: 300 }, (_, i) => {
    const t = i / 299;
    const row: BarDatum = { bin: `B${i + 1}` };
    for (let k = 0; k < keys.length; k++) {
      const phase = k * 0.7;
      const val =
        16 +
        Math.sin(t * Math.PI * (3 + (k % 3)) + phase) * 8 +
        Math.cos(t * Math.PI * 7 - phase) * 3;
      row[keys[k]] = Math.max(3, Math.round(val * 10) / 10);
    }
    return row;
  });
  return { rows, keys };
}

const OPT_IN_SNIPPET = `import { registerBarChart } from 'modern-charts/bar';

// Opt-in lazy chunk (3.9 KB gzip / 10.7 KB JS — 0 B downloaded when false)
await registerBarChart({
  features: { imageExport: true }
});

const chart = document.querySelector('mc-bar-chart');
// Export crisp vector SVG or Retina 2× PNG (auto-composites WebGL2 + SVG chrome)
await chart.exportSvg({ filename: 'quarterly-revenue' });
await chart.exportPng({ scale: 2, background: 'theme' });`;

const ON_DEMAND_SNIPPET = `import { configureChartFeatures } from 'modern-charts/core';

// Defer the 3.9 KB gzip image-export chunk until the user clicks Download
downloadBtn.addEventListener('click', async () => {
  await configureChartFeatures({ features: { imageExport: true } });
  const result = await chart.exportImage({
    format: 'png',
    scale: 2,
    background: 'theme',
    // Custom handler receives { blob, dataUrl, svg, filename, mimeType, renderer }
    handler: (payload) => {
      previewImg.src = payload.dataUrl;
    }
  });
  console.log(result.renderer, result.width * result.scale, result.height * result.scale);
});`;

const CORS_SAFE_SNIPPET = `// When rendering external images inside <foreignObject> or custom SVG layers,
// set crossOrigin="anonymous" so raster PNG/WebP export does not taint the canvas:
const img = document.createElement('img');
img.crossOrigin = 'anonymous';
img.src = 'https://cdn.example.com/icon.png'; // must send Access-Control-Allow-Origin

try {
  await chart.exportPng();
} catch (err) {
  if (err.code === 'MC_IMAGE_EXPORT_TAINTED_CANVAS') {
    // Fallback cleanly to vector SVG export
    await chart.exportSvg();
  }
}`;

export function renderImageExportGuide(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  const mounted: MCBaseChart<any>[] = [];
  void configureChartFeatures({ features: { imageExport: true, webgl: true } });

  // 1. Overview & API Reference Table
  const intro = document.createElement('section');
  intro.className = 'panel-card guide-section';
  intro.innerHTML = `
    <h2 class="panel-title">Chart Image Export — SVG, PNG, JPEG &amp; WebP (SVG + WebGL2)</h2>
    <p class="guide-prose">
      Export any of the 16 chart types to standalone <strong>SVG</strong> or high-DPI raster images
      (<strong>PNG</strong>, <strong>JPEG</strong>, <strong>WebP</strong>) using <code>chart.exportSvg()</code>,
      <code>chart.exportPng()</code>, <code>chart.exportImage()</code>, and synchronous <code>chart.toSvgString()</code>.
      The feature defaults to <code>false</code> and is <strong>strictly lazy-loaded</strong> (<code>~3.9 KB</code> gzip /
      <code>~10.7 KB</code> parsed JS chunk) only when enabled via <code>features: { imageExport: true }</code>
      (see <a href="#/guide/bootstrapping">🚀 Feature Bootstrapping &amp; Lazy Loading</a>).
    </p>
    <p class="guide-prose">
      For high-density charts running on <a href="#/guide/webgl">🧊 Canvas WebGL2 Rendering</a>, raster exports
      automatically composite the GPU marks underneath the crisp vector SVG axes, labels, markers, and legends,
      while <code>exportSvg()</code> embeds the WebGL2 canvas snapshot as an <code>&lt;image&gt;</code> layer
      (or omits it with <code>webglSvgMode: 'svg-only'</code>). Need raw tabular rows instead? See
      <a href="#/guide/csv-export">📥 Customizable CSV Data Export</a>.
    </p>
    <div class="guide-table-wrap" style="max-width:100%;overflow-x:auto;">
      <table class="guide-table">
        <thead>
          <tr>
            <th scope="col">Surface</th>
            <th scope="col">API / Option</th>
            <th scope="col">Behavior</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Opt-In Bootstrap</strong></td>
            <td><code>features: { imageExport: true }</code></td>
            <td>Defaults to <code>false</code> (0 B downloaded when unused). Dynamically imports the <code>image-export</code> chunk once on demand.</td>
          </tr>
          <tr>
            <td><strong>Export Methods</strong></td>
            <td><code>chart.exportSvg()</code>, <code>chart.exportPng()</code>, <code>chart.exportImage()</code>, <code>chart.toSvgString()</code></td>
            <td>Inlines Shadow DOM styles &amp; theme tokens, preserves RTL/i18n and <code>&lt;foreignObject&gt;</code> XHTML namespaces, and returns <code>{ blob, dataUrl, svg, filename, mimeType, renderer, width, height, scale }</code>.</td>
          </tr>
          <tr>
            <td><strong>Format, Scale &amp; Background</strong></td>
            <td><code>format</code>, <code>scale</code> / <code>dpr</code>, <code>quality</code>, <code>background</code></td>
            <td>Supports <code>'svg' | 'png' | 'jpeg' | 'webp'</code>, default <code>2×</code> scale for crisp Retina exports, lossy quality <code>0–1</code>, and <code>'theme' | 'transparent' | '#hex'</code> backgrounds.</td>
          </tr>
          <tr>
            <td><strong>WebGL2 Compositing</strong></td>
            <td><code>activeRenderer === 'webgl'</code>, <code>webglSvgMode</code></td>
            <td>Synchronously refreshes the WebGL2 surface (pooled or per-chart), draws GPU marks onto the offscreen 2D canvas, and layers vector SVG chrome on top. In SVG mode, <code>'embed'</code> (default) embeds the GPU snapshot; <code>'svg-only'</code> exports chrome only.</td>
          </tr>
          <tr>
            <td><strong>Events &amp; Custom Handler</strong></td>
            <td><code>mc-image-export</code>, <code>handler</code> / <code>onExport</code>, <code>download</code></td>
            <td>Emits cancelable composed <code>mc-image-export</code>; intercept payload for previews, clipboard, or server uploads without forcing a file download.</td>
          </tr>
        </tbody>
      </table>
    </div>
  `;

  // 2. Interactive Live SVG vs. WebGL2 Export Playground
  const demo = document.createElement('section');
  demo.className = 'panel-card guide-section';
  demo.innerHTML = `
    <h2 class="panel-title">Interactive Export Playground (SVG &amp; WebGL2)</h2>
    <p class="guide-prose">
      Pick an SVG or WebGL2 chart, choose format, DPR scale, and background, then click <strong>Preview Export</strong>
      to inspect the real exported output side-by-side or <strong>Download Image</strong> to save it locally.
    </p>
    <div class="guide-controls-row">
      <label>Chart &amp; Renderer
        <select id="ie-preset">
          <option value="svg-bar">Bar Chart (SVG)</option>
          <option value="svg-line">Line Chart (SVG)</option>
          <option value="svg-pie">Pie Chart (SVG)</option>
          <option value="webgl-scatter">Scatter 2,400 pts (WebGL2)</option>
          <option value="webgl-bar">Stacked Bar 2,400 bars (WebGL2)</option>
        </select>
      </label>
      <label>Format
        <select id="ie-format">
          <option value="png" selected>PNG</option>
          <option value="svg">SVG</option>
          <option value="webp">WebP</option>
          <option value="jpeg">JPEG</option>
        </select>
      </label>
      <label>Scale (DPR)
        <select id="ie-scale">
          <option value="1">1×</option>
          <option value="2" selected>2× (Retina)</option>
          <option value="3">3×</option>
        </select>
      </label>
      <label>Background
        <select id="ie-bg">
          <option value="theme" selected>Active theme</option>
          <option value="transparent">Transparent</option>
          <option value="#ffffff">White (#ffffff)</option>
          <option value="#0f172a">Slate (#0f172a)</option>
        </select>
      </label>
    </div>
    <div class="guide-controls-row" style="margin-top: 8px;">
      <label>WebGL SVG Mode
        <select id="ie-webgl-svg">
          <option value="embed" selected>Embed GPU snapshot</option>
          <option value="svg-only">SVG chrome only</option>
        </select>
      </label>
      <div class="guide-control-with-help">
        <label>
          <input type="checkbox" id="ie-html-labels" aria-describedby="ie-html-labels-info" />
          <span data-studio-message>HTML labels (<code>foreignObject</code>)</span>
        </label>
        ${renderSectionInfoTooltip(
          'ie-html-labels-info',
          'About HTML label export',
          '<p><code>&lt;foreignObject&gt;</code> embeds HTML inside SVG. Some image viewers omit it, and browser raster exports may lose content or fail. SVG labels are more portable.</p>'
        )}
      </div>
      <button type="button" id="ie-preview-btn" class="btn-primary">Preview Export</button>
      <button type="button" id="ie-download-btn">Download Image</button>
    </div>

    <div class="guide-example-grid" style="margin-top: 12px;">
      <div>
        <div class="guide-chart-stage" id="ie-chart-stage"></div>
      </div>
      <div class="guide-body-stack">
        <div class="bs-metric-card" style="height: 100%; gap: 8px;">
          <div>
            <span class="bs-metric-label">Exported Image Preview</span>
            <p class="bs-metric-sub" id="ie-meta" style="margin: 4px 0 8px;" role="status" hidden></p>
          </div>
          <div id="ie-preview-frame" style="display:flex;flex:1;align-items:center;justify-content:center;min-height:240px;border-radius:10px;border:1px dashed var(--border-subtle);background:repeating-conic-gradient(rgba(148,163,184,0.12) 0% 25%, transparent 0% 50%) 50% / 16px 16px;padding:8px;overflow:hidden;">
            <img id="ie-preview-img" alt="Exported chart preview" hidden style="max-width:100%;max-height:290px;height:auto;border-radius:6px;" />
            <span id="ie-preview-placeholder" class="guide-prose">No snapshot generated yet.</span>
          </div>
        </div>
      </div>
    </div>

    <div id="ie-live-snippet" style="margin-top: 14px;"></div>
  `;

  const presetSelect = demo.querySelector<HTMLSelectElement>('#ie-preset')!;
  const formatSelect = demo.querySelector<HTMLSelectElement>('#ie-format')!;
  const scaleSelect = demo.querySelector<HTMLSelectElement>('#ie-scale')!;
  const bgSelect = demo.querySelector<HTMLSelectElement>('#ie-bg')!;
  const webglSvgSelect = demo.querySelector<HTMLSelectElement>('#ie-webgl-svg')!;
  const htmlLabelsToggle = demo.querySelector<HTMLInputElement>('#ie-html-labels')!;
  const previewBtn = demo.querySelector<HTMLButtonElement>('#ie-preview-btn')!;
  const downloadBtn = demo.querySelector<HTMLButtonElement>('#ie-download-btn')!;
  const stage = demo.querySelector<HTMLElement>('#ie-chart-stage')!;
  const metaEl = demo.querySelector<HTMLElement>('#ie-meta')!;
  const previewImg = demo.querySelector<HTMLImageElement>('#ie-preview-img')!;
  const placeholder = demo.querySelector<HTMLElement>('#ie-preview-placeholder')!;
  const snippetHost = demo.querySelector<HTMLElement>('#ie-live-snippet')!;

  const denseScatterData = createDenseScatterData(2400);
  const denseBar = createDenseBarData();
  let activeChart: MCBaseChart<any> | null = null;

  const snippetBlock = createCodeBlock('', 'Generated export call');
  const snippetCode = snippetBlock.querySelector('code')!;
  snippetHost.appendChild(snippetBlock);

  const getLabelOverrides = (): LabelStyleOverride[] => htmlLabelsToggle.checked
    ? [{ target: 'all', renderMode: 'foreignObject' }]
    : [];

  const syncSnippet = () => {
    const format = formatSelect.value as ImageExportFormat;
    const scale = Number(scaleSelect.value);
    const background = bgSelect.value;
    const webglSvgMode = webglSvgSelect.value as ImageExportWebGLSvgMode;
    const lines = [
      "import { configureChartFeatures } from 'modern-charts/core';",
      'await configureChartFeatures({ features: { imageExport: true } });',
      '',
      ...(htmlLabelsToggle.checked
        ? [
            'chart.setConfig({',
            '  ...chart.config,',
            '  labels: [',
            "    { target: 'all', renderMode: 'foreignObject' },",
            '    ...(chart.config.labels ?? [])',
            '  ]',
            '});',
            ''
          ]
        : []),
      'const result = await chart.exportImage({',
      `  format: '${format}',`,
      ...(format !== 'svg' ? [`  scale: ${scale},`] : []),
      `  background: '${background}',`,
      ...(format === 'svg' ? [`  webglSvgMode: '${webglSvgMode}',`] : []),
      "  filename: 'chart-snapshot'",
      '});'
    ];
    snippetCode.textContent = lines.join('\n');
  };

  const mountPreset = () => {
    const preset = presetSelect.value;
    let tag = 'mc-bar-chart';
    let config: Record<string, any> = {
      title: 'Quarterly Cloud & Edge Revenue',
      data: SAMPLE_BAR_DATA,
      indexBy: 'quarter',
      keys: ['Cloud', 'Edge']
    };

    if (preset === 'svg-line') {
      tag = 'mc-line-chart';
      config = { title: 'Weekly Throughput', data: SAMPLE_LINE_DATA };
    } else if (preset === 'svg-pie') {
      tag = 'mc-pie-chart';
      config = { title: 'Traffic Breakdown', data: SAMPLE_PIE_DATA };
    } else if (preset === 'webgl-scatter') {
      tag = 'mc-scatter-chart';
      config = {
        title: 'WebGL2 Scatter (2,400 pts)',
        data: denseScatterData,
        renderer: 'webgl',
        symbolSize: 5
      };
    } else if (preset === 'webgl-bar') {
      tag = 'mc-bar-chart';
      config = {
        title: 'WebGL2 Stacked Bar (2,400 bars)',
        data: denseBar.rows,
        indexBy: 'bin',
        keys: denseBar.keys,
        groupMode: 'stacked',
        enableLabel: false,
        axisBottom: null,
        renderer: 'webgl'
      };
    }

    const chart = document.createElement(tag) as MCBaseChart<any>;
    chart.style.cssText = 'display:block;width:100%;height:100%;';
    chart.setConfig({
      ...config,
      autoSize: true,
      themeMode,
      palette: getGlobalPalette(),
      labels: getLabelOverrides(),
      animate: false
    });
    stage.replaceChildren(chart);
    activeChart = chart;
    mounted[0] = chart;
  };

  const runExport = async (download: boolean) => {
    if (!activeChart) return;
    placeholder.hidden = true;
    metaEl.hidden = false;
    metaEl.textContent = 'Exporting image…';
    try {
      await configureChartFeatures({ features: { imageExport: true } });
      const format = formatSelect.value as ImageExportFormat;
      const scale = Number(scaleSelect.value);
      const background = bgSelect.value;
      const webglSvgMode = webglSvgSelect.value as ImageExportWebGLSvgMode;

      const payload = await activeChart.exportImage({
        format,
        scale,
        background,
        webglSvgMode,
        download
      });

      const pxW = Math.round(payload.width * payload.scale);
      const pxH = Math.round(payload.height * payload.scale);
      const sizeKb = payload.blob
        ? `${(payload.blob.size / 1024).toFixed(1)} KB`
        : `${(payload.dataUrl.length / 1024).toFixed(1)} KB`;
      setStudioCopyMessage(metaEl, '{{0}} · {{1}} · {{2}} px ({{3}}×) · renderer: {{4}} · {{5}}', [
        payload.filename,
        payload.format.toUpperCase(),
        `${pxW}×${pxH}`,
        String(payload.scale),
        payload.renderer,
        sizeKb
      ]);
      if (payload.dataUrl) {
        previewImg.src = payload.dataUrl;
        previewImg.hidden = false;
      }
    } catch (error) {
      if (error instanceof Error) {
        setStudioCopyMessage(metaEl, 'Unable to export chart image. {{0}}', [error.message]);
      } else {
        metaEl.textContent = 'Unable to export chart image.';
      }
    }
  };

  presetSelect.addEventListener('change', () => {
    mountPreset();
    syncSnippet();
  });
  formatSelect.addEventListener('change', syncSnippet);
  scaleSelect.addEventListener('change', syncSnippet);
  bgSelect.addEventListener('change', syncSnippet);
  webglSvgSelect.addEventListener('change', syncSnippet);
  htmlLabelsToggle.addEventListener('change', () => {
    if (htmlLabelsToggle.checked) formatSelect.value = 'svg';
    if (activeChart) activeChart.setConfig({ ...activeChart.config, labels: getLabelOverrides() });
    syncSnippet();
  });
  previewBtn.addEventListener('click', () => {
    void runExport(false);
  });
  downloadBtn.addEventListener('click', () => {
    void runExport(true);
  });

  mountPreset();
  syncSnippet();

  // 3. Code Recipes & Browser Caveats
  const recipes = document.createElement('section');
  recipes.className = 'panel-card guide-section';
  recipes.innerHTML = `
    <h2 class="panel-title">Lazy-Loading Setup &amp; Browser Caveats</h2>
    <div class="guide-pillars-grid" style="margin-bottom: 14px;">
      <div class="guide-pillar-card">
        <h3>📦 Strict Lazy Loading (+0 B Default)</h3>
        <p>
          <code>features.imageExport</code> defaults to <code>false</code>. Applications that never enable it never download
          the <code>image-export</code> chunk (<code>3.9 KB</code> gzip / <code>10.7 KB</code> parsed JS).
        </p>
      </div>
      <div class="guide-pillar-card">
        <h3>🛡️ CORS &amp; Tainted Canvases</h3>
        <p>
          External images inside <code>&lt;foreignObject&gt;</code> or custom SVG layers require
          <code>crossorigin="anonymous"</code> and server <code>Access-Control-Allow-Origin</code> headers for PNG/WebP/JPEG export.
          If tainted, Modern Charts throws a <code>SecurityError</code> with code <code>MC_IMAGE_EXPORT_TAINTED_CANVAS</code>.
        </p>
      </div>
      <div class="guide-pillar-card">
        <h3>🔤 Webfonts in Standalone SVGs</h3>
        <p>
          Resolved font stacks are inlined automatically, but external <code>@font-face</code> files are not fetched inside
          sandboxed <code>&lt;img src="data:image/svg+xml..."&gt;</code> contexts. Use system fallbacks or embed base64 font data URIs when exact custom typography is required.
        </p>
      </div>
    </div>
    <div class="guide-body-stack" id="ie-recipe-blocks"></div>
  `;
  recipes.querySelector('#ie-recipe-blocks')!.append(
    createCodeBlock(OPT_IN_SNIPPET, 'Opt in at registration (SVG + PNG)', ['Way', 1]),
    createCodeBlock(ON_DEMAND_SNIPPET, 'Lazy-load on button click with custom handler', ['Way', 2]),
    createCodeBlock(CORS_SAFE_SNIPPET, 'Handling cross-origin <foreignObject> images safely')
  );

  container.append(intro, demo, recipes);
  wireSectionInfoTooltips(demo);
  return mounted;
}
