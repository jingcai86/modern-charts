import { guideInstructionTitle } from './guide-instructions';
import { createGuideChartLoader } from './guide-chart-loader';
import { setStudioCopyMessage } from '../state/interface-copy';
import { generateHeatmapDataset } from '../heatmap-dataset';
import type {
  BarDatum,
  ChartRendererMode,
  HeatmapRow,
  LineSeries,
  MCBarChart,
  MCBaseChart,
  MCHeatmapChart,
  MCLineChart,
  MCScatterChart,
  ScatterSeries,
  ThemeModePreference
} from '../../../src/index';
import '../../../src/entries/webgl';
import { getGlobalPalette } from '../state/theme';
import { appendGuideTabs, type GuideTabSpec } from './guide-tabs';
import { createCodeBlock } from './shared';
import { createBetaBenchmarkChart, isBetaBenchmarkChart } from './webgl-beta-benchmark';

const comparisonAnimation = new URL(
  './assets/webgl-benchmark-comparison.webp',
  import.meta.url
).href;
const comparisonPoster = new URL(
  './assets/webgl-benchmark-comparison-poster.webp',
  import.meta.url
).href;

const autoLazySnippet = `import 'modern-charts/scatter';

const chart = document.querySelector('mc-scatter-chart');
chart.config = {
  renderer: 'auto',      // switches to WebGL2 at >= webglThreshold marks
  webglThreshold: 2000,  // default: 2000
  data: largeScatterData,
  view: { enabled: true, zoomable: true, pannable: true }
};`;

const treeWebGLSnippet = `import { registerTreeChart } from 'modern-charts/tree';

await registerTreeChart({ features: { selection: true, zoom: true } });
const chart = document.querySelector('mc-tree-chart');
chart.config = {
  data: organizationTree,
  renderer: 'auto',
  webglThreshold: 2000,
  initialTreeDepth: -1,
  enableLabels: false,
  view: { zoomable: true, pannable: true, showControls: true },
  selection: { enabled: true, mode: 'multiple' }
};`;

const forceWebGLSnippet = `import 'modern-charts/heatmap';

const chart = document.querySelector('mc-heatmap-chart');
chart.config = {
  renderer: 'webgl',     // always use WebGL2 (auto-falls back to SVG if unavailable)
  data: largeMatrixRows,
  cellPadding: 0.04,
  enableLabels: false
};`;

const eagerPreloadSnippet = `// Option A: side-effect subpath import (self-registers immediately)
import 'modern-charts/scatter';
import 'modern-charts/webgl';

// Option B: preload during feature bootstrapping (zero first-frame async wait)
import { registerScatterChart } from 'modern-charts/scatter';

await registerScatterChart({
  features: { webgl: true, zoom: true }
});`;

const htmlAttributeSnippet = `<mc-scatter-chart
  renderer="auto"
  webgl-threshold="2000"
  style="display: block; width: 100%; height: 400px;"
></mc-scatter-chart>

<script type="module">
  import 'modern-charts/scatter';
  const el = document.querySelector('mc-scatter-chart');
  el.data = largeScatterSeries;
  // Inspect which renderer actually activated ('svg' | 'webgl'):
  console.log(el.activeRenderer, el.shadowRoot.querySelector('.mc-chart-svg')?.dataset.renderer);
</script>`;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateScatterDataset(totalPoints: number): ScatterSeries[] {
  const rand = mulberry32(42);
  const clusters = [
    { id: 'Cluster A', cx: 28, cy: 36, sx: 14, sy: 15, symbol: 'circle' as const },
    { id: 'Cluster B', cx: 64, cy: 68, sx: 15, sy: 13, symbol: 'diamond' as const },
    { id: 'Cluster C', cx: 74, cy: 28, sx: 12, sy: 12, symbol: 'triangle' as const }
  ];
  const per = Math.floor(totalPoints / clusters.length);
  return clusters.map((c, ci) => {
    const count =
      ci === clusters.length - 1 ? totalPoints - per * (clusters.length - 1) : per;
    const data = new Array(count);
    for (let i = 0; i < count; i++) {
      const u1 = Math.max(1e-6, rand());
      const u2 = rand();
      const g1 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      const g2 = Math.sqrt(-2 * Math.log(u1)) * Math.sin(2 * Math.PI * u2);
      data[i] = {
        x: Math.round((c.cx + g1 * c.sx) * 100) / 100,
        y: Math.round((c.cy + g2 * c.sy) * 100) / 100,
        size: 3 + rand() * 4,
        label: `${c.id} #${i}`
      };
    }
    return { id: c.id, symbol: c.symbol, data };
  });
}

const BAR_DEMO_KEYS = Array.from({ length: 10 }, (_, i) => `S${i + 1}`);

function generateBarDataset(totalBars: number): BarDatum[] {
  const categories = Math.max(1, Math.round(totalBars / BAR_DEMO_KEYS.length));
  const rows: BarDatum[] = new Array(categories);
  for (let i = 0; i < categories; i++) {
    const t = i / Math.max(1, categories - 1);
    const row: BarDatum = { bin: `B${i}` };
    for (let k = 0; k < BAR_DEMO_KEYS.length; k++) {
      const phase = k * 0.7;
      const val =
        18 +
        Math.sin(t * Math.PI * (4 + (k % 3)) + phase) * 10 +
        Math.cos(t * Math.PI * 9 - phase) * 4;
      row[BAR_DEMO_KEYS[k]] = Math.round(Math.max(2, val) * 10) / 10;
    }
    rows[i] = row;
  }
  return rows;
}

function generateLineDataset(totalPoints: number): LineSeries[] {
  const seriesCount = 3;
  const per = Math.max(2, Math.floor(totalPoints / seriesCount));
  const specs = [
    { id: 'Throughput', phase: 0, base: 65, amp: 24 },
    { id: 'Latency p95', phase: 1.4, base: 42, amp: 18 },
    { id: 'Baseline', phase: 2.7, base: 24, amp: 10 }
  ];
  return specs.map((spec) => {
    const data = new Array(per);
    for (let i = 0; i < per; i++) {
      const t = i / Math.max(1, per - 1);
      const y =
        spec.base +
        Math.sin(t * Math.PI * 6 + spec.phase) * spec.amp +
        Math.cos(t * Math.PI * 19 + spec.phase) * (spec.amp * 0.25);
      data[i] = { x: i, y: Math.round(y * 10) / 10 };
    }
    return { id: spec.id, data };
  });
}

export function renderWebGLGuide(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  const charts: MCBaseChart<any>[] = [];

  // ── Tab 1: Overview & Benchmarks ───────────────────────────────────────────
  const overviewCard = document.createElement('section');
  overviewCard.className = 'panel-card guide-section';
  overviewCard.innerHTML = `
    <h2 class="panel-title">Hybrid Canvas WebGL2 + SVG Architecture</h2>
    <p class="guide-prose">
      When a scatter plot or heatmap grows past a few thousand marks, building and laying out tens of thousands of SVG DOM nodes becomes the main-thread bottleneck.
      <code>modern-charts</code> solves this with an opt-in <strong>hybrid WebGL2 renderer</strong>: heavy data marks draw in GPU-instanced
      <code>drawArraysInstanced</code> passes onto a <code>&lt;canvas class="mc-chart-webgl"&gt;</code> underneath a transparent <code>&lt;svg&gt;</code> overlay
      that keeps axes, gridlines, Pretext labels, markers, legends, and <code>&lt;mc-tooltip&gt;</code> razor-sharp.
    </p>
    <p class="guide-prose">
      The WebGL2 renderer is <strong>lazy-loaded per chart on demand</strong>—pages that stay in SVG
      never download the WebGL chunk, and environments without WebGL2 (SSR, restricted GPUs, context loss) fall back to SVG automatically.
      For PNG/SVG snapshots that composite WebGL2 marks beneath SVG chrome, see <a href="#/guide/image-export">🖼️ Chart Image Export</a>.
    </p>
  `;

  const animationCard = document.createElement('section');
  animationCard.className = 'panel-card guide-section';
  animationCard.innerHTML = `
    <h2 class="panel-title">Side-by-Side Walkthrough: Same 10,000-Mark Dataset</h2>
    <p class="guide-prose">
      Captured in Chrome (ANGLE Metal · Apple M2 Max) rendering the exact same <strong>10,000-point scatter plot</strong> and
      <strong>100 × 100 (10,000-cell) heatmap</strong> with identical axes, legends, interactive hover tooltips, and zoom controls.
    </p>
    <figure class="guide-figure">
      <a href="${comparisonAnimation}" target="_blank" rel="noopener">
        <picture>
          <source srcset="${comparisonPoster}" type="image/webp" media="(prefers-reduced-motion: reduce)" />
          <img
            src="${comparisonAnimation}"
            width="960"
            height="533"
            style="width: 100%; height: auto; border-radius: 10px; border: 1px solid var(--border-subtle, #334155);"
            alt="Side-by-side comparison of SVG vs Canvas WebGL2 rendering 10,000 scatter points (558.3 ms and 20,099 SVG nodes vs 45.1 ms and 99 SVG nodes) and a 100 by 100 heatmap (527.1 ms and 20,633 SVG nodes vs 37.2 ms and 635 SVG nodes), including WebGL2 hover tooltips and GPU zoom."
          />
        </picture>
      </a>
      <figcaption class="guide-prose">
        Left: baseline SVG DOM renderer. Right: Canvas WebGL2 instanced renderer with SVG chrome overlay.
        With <code>prefers-reduced-motion: reduce</code>, a static poster frame is shown instead of the animation.
      </figcaption>
    </figure>
  `;

  const benchTablesCard = document.createElement('section');
  benchTablesCard.className = 'panel-card guide-section';
  benchTablesCard.innerHTML = `
    <h2 class="panel-title">Measured Performance on Identical Datasets</h2>
    <p class="guide-prose">
      End-to-end initial render + paint time (<code>chart.config = …</code> through two <code>requestAnimationFrame</code> paints)
      and Shadow DOM <code>&lt;svg&gt;</code> element count measured in Chrome (ANGLE Metal · Apple M2 Max) on identical deterministic datasets.
    </p>

    <h3 class="guide-subheading">Scatter Plot (<code>&lt;mc-scatter-chart&gt;</code>)</h3>
    <div class="guide-table-wrap">
      <table class="guide-table">
        <thead>
          <tr>
            <th scope="col">Dataset Size</th>
            <th scope="col">SVG Render</th>
            <th scope="col">WebGL2 Render</th>
            <th scope="col">Speedup</th>
            <th scope="col">SVG DOM Nodes</th>
            <th scope="col">WebGL2 SVG Nodes</th>
            <th scope="col">DOM Reduction</th>
          </tr>
        </thead>
        <tbody translate="no">
          <tr>
            <th scope="row">1,000 points</th>
            <td>39.2 ms</td>
            <td>25.7 ms</td>
            <td>1.5×</td>
            <td>2,099</td>
            <td>99</td>
            <td>21× fewer</td>
          </tr>
          <tr>
            <th scope="row">5,000 points</th>
            <td>223.4 ms</td>
            <td>40.0 ms</td>
            <td><strong>5.6×</strong></td>
            <td>10,095</td>
            <td>95</td>
            <td><strong>106× fewer</strong></td>
          </tr>
          <tr>
            <th scope="row">10,000 points</th>
            <td>558.3 ms</td>
            <td>45.1 ms</td>
            <td><strong>12.4×</strong></td>
            <td>20,099</td>
            <td>99</td>
            <td><strong>203× fewer</strong></td>
          </tr>
          <tr>
            <th scope="row">25,000 points</th>
            <td>2,621.3 ms</td>
            <td>46.7 ms</td>
            <td><strong>56.1×</strong></td>
            <td>50,077</td>
            <td>77</td>
            <td><strong>650× fewer</strong></td>
          </tr>
        </tbody>
      </table>
    </div>

    <h3 class="guide-subheading" style="margin-top: 1.25rem;">Heatmap Matrix (<code>&lt;mc-heatmap-chart&gt;</code>)</h3>
    <div class="guide-table-wrap">
      <table class="guide-table">
        <thead>
          <tr>
            <th scope="col">Matrix Size</th>
            <th scope="col">SVG Render</th>
            <th scope="col">WebGL2 Render</th>
            <th scope="col">Speedup</th>
            <th scope="col">SVG DOM Nodes</th>
            <th scope="col">WebGL2 SVG Nodes</th>
            <th scope="col">DOM Reduction</th>
          </tr>
        </thead>
        <tbody translate="no">
          <tr>
            <th scope="row">30 × 30 (900 cells)</th>
            <td>59.3 ms</td>
            <td>109.0 ms*</td>
            <td>0.5× (SVG wins)</td>
            <td>2,013</td>
            <td>215</td>
            <td>9× fewer</td>
          </tr>
          <tr>
            <th scope="row">75 × 75 (5,625 cells)</th>
            <td>226.0 ms</td>
            <td>39.4 ms</td>
            <td><strong>5.7×</strong></td>
            <td>11,733</td>
            <td>485</td>
            <td><strong>24× fewer</strong></td>
          </tr>
          <tr>
            <th scope="row">100 × 100 (10,000 cells)</th>
            <td>527.1 ms</td>
            <td>37.2 ms</td>
            <td><strong>14.2×</strong></td>
            <td>20,633</td>
            <td>635</td>
            <td><strong>32× fewer</strong></td>
          </tr>
          <tr>
            <th scope="row">150 × 150 (22,500 cells)</th>
            <td>2,176.6 ms</td>
            <td>28.7 ms</td>
            <td><strong>75.8×</strong></td>
            <td>45,933</td>
            <td>935</td>
            <td><strong>49× fewer</strong></td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="guide-prose" style="margin-top: 0.75rem;">
      * The first WebGL2 heatmap call includes one-time GLSL shader compilation (~60–70 ms). Below ~2,000 marks, SVG avoids WebGL context setup and is equally fast or faster—which is why <code>renderer: 'auto'</code> defaults to <code>webglThreshold: 2000</code>.
    </p>
  `;

  const comparisonCard = document.createElement('section');
  comparisonCard.className = 'panel-card guide-section';
  comparisonCard.innerHTML = `
    <h2 class="panel-title">SVG vs. Canvas WebGL2 Trade-Off Comparison</h2>
    <div class="guide-table-wrap">
      <table class="guide-table">
        <thead>
          <tr>
            <th scope="col">Capability</th>
            <th scope="col">SVG (Default)</th>
            <th scope="col">Canvas WebGL2 (Hybrid)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Sweet Spot</th>
            <td>1 – 2,000 marks</td>
            <td>2,000 – 100,000+ marks</td>
          </tr>
          <tr>
            <th scope="row">DOM Overhead</th>
            <td>O(N) SVG elements (2×N+ nodes)</td>
            <td>O(1) canvas + SVG axes/legend chrome</td>
          </tr>
          <tr>
            <th scope="row">Runtime Bundle Cost</th>
            <td>0 B extra</td>
            <td>~6.8 kB brotli / ~7.7 kB gzip lazy chunk (0 B until activated)</td>
          </tr>
          <tr>
            <th scope="row">Zoom &amp; Pan</th>
            <td>SVG viewport transform</td>
            <td>GPU <code>uZoom</code> uniform redraw (zero VBO re-upload)</td>
          </tr>
          <tr>
            <th scope="row">Hover, Click &amp; Tooltips</th>
            <td>Native SVG element listeners</td>
            <td>Spatial grid (scatter) / O(1) band math (heatmap) + unified <code>EventEngine</code></td>
          </tr>
          <tr>
            <th scope="row">Axes, Legends, Markers &amp; Thresholds</th>
            <td>Full support</td>
            <td>Full support (threshold colors evaluated into GPU color VBO)</td>
          </tr>
          <tr>
            <th scope="row">Per-Item SVG DOM Hooks &amp; Patterns</th>
            <td><code>layerExtensions</code> per-mark SVG, <code>&lt;pattern&gt;</code> fills, per-mark CSS transitions</td>
            <td>Not applicable to GPU-instanced marks (use SVG mode when per-node DOM mutation is needed)</td>
          </tr>
          <tr>
            <th scope="row">SSR &amp; Context Loss</th>
            <td>SSR-safe</td>
            <td>SSR-safe; automatically falls back to SVG if WebGL2 is unavailable or lost</td>
          </tr>
        </tbody>
      </table>
    </div>
  `;

  // ── Tab 2: How to Activate ─────────────────────────────────────────────────
  const activateAutoCard = document.createElement('section');
  activateAutoCard.className = 'panel-card guide-section';
  activateAutoCard.innerHTML = `
    <h2 class="panel-title">${guideInstructionTitle(['Way', 1], "Automatic Threshold Mode (Recommended)")}</h2>
    <p class="guide-prose">
      Set <code>renderer: 'auto'</code> in <code>chart.config</code>. Charts below <code>webglThreshold</code> (default <code>2000</code>)
      stay in pure SVG; once the dataset reaches or exceeds the threshold, <code>&lt;mc-scatter-chart&gt;</code>,
      <code>&lt;mc-heatmap-chart&gt;</code>, <code>&lt;mc-treemap-chart&gt;</code>, <code>&lt;mc-sunburst-chart&gt;</code>,
      <code>&lt;mc-bar-chart&gt;</code>, <code>&lt;mc-line-chart&gt;</code>, <code>&lt;mc-sankey-chart&gt;</code>, <code>&lt;mc-tree-chart&gt;</code>, <code>&lt;mc-candlestick-chart&gt;</code>, and <code>&lt;mc-bump-chart&gt;</code> load the renderer on demand.
    </p>
  `;
  activateAutoCard.append(
    createCodeBlock(autoLazySnippet, 'Automatic lazy-loaded WebGL2')
  );

  const activateForceCard = document.createElement('section');
  activateForceCard.className = 'panel-card guide-section';
  activateForceCard.innerHTML = `
    <h2 class="panel-title">${guideInstructionTitle(['Way', 2], "Explicit WebGL2 &amp; Eager Preloading")}</h2>
    <p class="guide-prose">
      Set <code>renderer: 'webgl'</code> to always prefer WebGL2 regardless of point count. If you want zero async delay on the very first frame,
      preload the renderer via <code>import 'modern-charts/webgl'</code> or <code>features: { webgl: true }</code> at registration.
    </p>
  `;
  activateForceCard.append(
    createCodeBlock(forceWebGLSnippet, 'Always WebGL2 with automatic SVG fallback'),
    createCodeBlock(eagerPreloadSnippet, 'Optional eager preload (zero first-frame chunk wait)')
  );

  const activateAttrCard = document.createElement('section');
  activateAttrCard.className = 'panel-card guide-section';
  activateAttrCard.innerHTML = `
    <h2 class="panel-title">${guideInstructionTitle(['Way', 3], "HTML Attributes &amp; Runtime Inspection")}</h2>
    <p class="guide-prose">
      Configure rendering declaratively via <code>renderer="svg|webgl|auto"</code> and <code>webgl-threshold="2000"</code>,
      or inspect <code>chart.activeRenderer</code> and <code>data-renderer</code> on the Shadow DOM SVG at runtime.
    </p>
  `;
  activateAttrCard.append(
    createCodeBlock(htmlAttributeSnippet, 'Declarative attributes and activeRenderer check')
  );

  const treeExampleCard = document.createElement('section');
  treeExampleCard.className = 'panel-card guide-section';
  treeExampleCard.innerHTML = `
    <h2 class="panel-title">WebGL2 for a Large Tree</h2>
    <p class="guide-prose">
      Open the Tree playground and choose Large dataset to render 10,000 nodes. Zoom in to inspect a branch, then switch between WebGL2 and SVG in the renderer controls.
    </p>
    <p class="guide-prose"><a href="#/chart/tree">Tree Hierarchy Chart</a></p>
  `;
  treeExampleCard.appendChild(createCodeBlock(treeWebGLSnippet, 'Tree chart with automatic WebGL2'));

  // ── Tab 3: Supported Charts ────────────────────────────────────────────────
  const supportedCard = document.createElement('section');
  supportedCard.className = 'panel-card guide-section';
  supportedCard.innerHTML = `
    <h2 class="panel-title">Supported Charts &amp; Feature Parity</h2>
    <p class="guide-prose">
      WebGL2 acceleration targets high-cardinality charts first. Charts that do not declare WebGL support safely ignore
      <code>renderer: 'webgl'</code> / <code>'auto'</code> and continue rendering in crisp SVG.
    </p>
    <div class="guide-table-wrap">
      <table class="guide-table">
        <thead>
          <tr>
            <th scope="col">Chart Component</th>
            <th scope="col">WebGL2 Status</th>
            <th scope="col">GPU Primitives &amp; Hit-Testing</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row"><code>&lt;mc-scatter-chart&gt;</code></th>
            <td><strong>Supported</strong></td>
            <td>Instanced SDF shader for all 9 symbols + rotation, <code>clip</code>, <code>blendMode</code>, 2D spatial grid &amp; <code>useMesh</code> nearest-point picking</td>
          </tr>
          <tr>
            <th scope="row"><code>&lt;mc-heatmap-chart&gt;</code></th>
            <td><strong>Supported</strong></td>
            <td>Instanced SDF <code>rect</code> (with <code>borderRadius</code>) &amp; <code>circle</code> cells, <code>sizeVariation</code>, <code>forceSquare</code>, continuous/discrete legends, threshold colors, O(1) band grid picking</td>
          </tr>
          <tr>
            <th scope="row"><code>&lt;mc-treemap-chart&gt;</code></th>
            <td><strong>Supported</strong></td>
            <td>Instanced SDF rounded tiles with <code>borderRadius</code> &amp; <code>nodeOpacity</code>, SVG parent frames, visible labels &amp; clickable breadcrumb drilldown, 2D spatial grid picking</td>
          </tr>
          <tr>
            <th scope="row"><code>&lt;mc-sunburst-chart&gt;</code></th>
            <td><strong>Supported</strong></td>
            <td>Instanced polar arcs with SVG-matched <code>padAngle</code> and <code>cornerRadius</code>, full-circle support, <code>focusMode</code> dimming, curved-boundary hit-testing, interactive drilldown &amp; SVG center drill-up</td>
          </tr>
          <tr>
            <th scope="row"><code>&lt;mc-bar-chart&gt;</code></th>
            <td><strong>Supported</strong></td>
            <td>Instanced rounded-quad bars for vertical, horizontal, grouped, stacked, and negative series, partial &amp; full threshold coloring, crisp thin-bar fast path, and spatial-bucket hit-testing</td>
          </tr>
          <tr>
            <th scope="row"><code>&lt;mc-line-chart&gt;</code></th>
            <td><strong>Supported</strong></td>
            <td>Instanced area trapezoid fills, anti-aliased segment quad-strips (solid/dashed/dotted, curves, gap breaks), shared SDF point markers, O(log N) binary-search point &amp; slice picking</td>
          </tr>
          <tr>
            <th scope="row"><code>&lt;mc-sankey-chart&gt;</code></th>
            <td><strong>Supported</strong></td>
            <td>Instanced cubic-Bézier flow ribbons (<code>source → target</code> gradient &amp; solid fills, horizontal/vertical layouts, <code>curveness</code>) + instanced rounded-rect nodes, exact Bézier hit-testing &amp; live <code>adjacency</code> / <code>trajectory</code> focus dimming</td>
          </tr>
          <tr>
            <th scope="row"><code>&lt;mc-tree-chart&gt;</code></th>
            <td><strong>Supported</strong></td>
            <td>Instanced nodes and links with branch expansion, selection, and hover tooltips</td>
          </tr>
          <tr>
            <th scope="row"><code>&lt;mc-candlestick-chart&gt;</code></th>
            <td><strong>Supported</strong></td>
            <td>Instanced candle bodies and wicks with full OHLC tooltips and selection</td>
          </tr>
          <tr>
            <th scope="row"><code>&lt;mc-bump-chart&gt;</code></th>
            <td><strong>Supported</strong></td>
            <td>Instanced rank lines and points with gaps, hover tooltips, and selection</td>
          </tr>
          <tr>
            <th scope="row"><code>&lt;mc-pie-chart&gt;</code>, <code>&lt;mc-radar-chart&gt;</code>, <code>&lt;mc-gauge-chart&gt;</code></th>
            <td>SVG</td>
            <td>Low-to-medium element counts where vector SVG + DOM animations remain optimal</td>
          </tr>
        </tbody>
      </table>
    </div>
  `;

  // ── Tab 4: Interactive Live Benchmark ──────────────────────────────────────
  const liveCard = document.createElement('section');
  liveCard.className = 'panel-card guide-section';
  liveCard.innerHTML = `
    <h2 class="panel-title">Interactive Live Benchmark in Your Browser</h2>
    <p class="guide-prose">
      Switch between <strong>Canvas WebGL2</strong> and <strong>SVG</strong> on the exact same dataset right here to compare render time and Shadow DOM node count on your hardware.
    </p>
    <div class="guide-controls-row" style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-bottom: 12px;">
      <label class="guide-control">
        <span>Chart</span>
        <select id="webgl-demo-chart">
          <option value="scatter">Scatter Plot</option>
          <option value="heatmap">Heatmap Matrix</option>
          <option value="bar">Bar Chart</option>
          <option value="line">Line / Area Chart</option>
          <option value="tree">Tree Hierarchy Chart</option>
          <option value="candlestick">Candlestick OHLC Chart</option>
          <option value="bump">Bump Chart</option>
        </select>
      </label>
      <label class="guide-control">
        <span>Renderer</span>
        <select id="webgl-demo-renderer">
          <option value="webgl">Canvas WebGL2</option>
          <option value="svg">SVG</option>
          <option value="auto">Auto (threshold: 2,000)</option>
        </select>
      </label>
      <label class="guide-control">
        <span>Dataset Size</span>
        <select id="webgl-demo-size">
          <option value="500">500 marks</option>
          <option value="2500">2,500 marks</option>
          <option value="10000" selected>10,000 marks</option>
          <option value="25000">25,000 marks</option>
        </select>
      </label>
    </div>
    <output id="webgl-demo-stats" class="guide-prose" style="display: block; margin-bottom: 12px; font-weight: 600;"></output>
    <div id="webgl-demo-stage" style="width: 100%; height: 380px;"></div>
  `;

  const chartSelect = liveCard.querySelector<HTMLSelectElement>('#webgl-demo-chart')!;
  const rendererSelect = liveCard.querySelector<HTMLSelectElement>('#webgl-demo-renderer')!;
  const sizeSelect = liveCard.querySelector<HTMLSelectElement>('#webgl-demo-size')!;
  const statsOut = liveCard.querySelector<HTMLOutputElement>('#webgl-demo-stats')!;
  const stage = liveCard.querySelector<HTMLDivElement>('#webgl-demo-stage')!;

  const scatterCache = new Map<number, ScatterSeries[]>();
  const heatmapCache = new Map<number, HeatmapRow[]>();
  const barCache = new Map<number, BarDatum[]>();
  const lineCache = new Map<number, LineSeries[]>();
  let activeChart: MCBaseChart<any>;

  const renderLiveDemo = () => {
    const kind = chartSelect.value;
    const renderer = rendererSelect.value as ChartRendererMode;
    const targetCount = Number(sizeSelect.value);
    const palette = getGlobalPalette();

    stage.replaceChildren();
    const t0 = performance.now();

    let actualCount = targetCount;
    if (kind === 'scatter') {
      let data = scatterCache.get(targetCount);
      if (!data) {
        data = generateScatterDataset(targetCount);
        scatterCache.set(targetCount, data);
      }
      const el = document.createElement('mc-scatter-chart') as MCScatterChart;
      el.style.cssText = 'display: block; width: 100%; height: 380px;';
      stage.appendChild(el);
      el.config = {
        data,
        themeMode,
        palette,
        renderer,
        webglThreshold: 2000,
        animate: false,
        minNodeSize: 2.8,
        maxNodeSize: 5.5,
        enableLabels: false,
        clip: true,
        view: { enabled: true, zoomable: true, pannable: true, showControls: true }
      };
      activeChart = el;
    } else if (kind === 'line') {
      let data = lineCache.get(targetCount);
      if (!data) {
        data = generateLineDataset(targetCount);
        lineCache.set(targetCount, data);
      }
      actualCount = data.reduce((sum, s) => sum + s.data.length, 0);
      const el = document.createElement('mc-line-chart') as MCLineChart;
      el.style.cssText = 'display: block; width: 100%; height: 380px;';
      stage.appendChild(el);
      el.config = {
        data,
        themeMode,
        palette,
        renderer,
        webglThreshold: 2000,
        animate: false,
        enableArea: true,
        pointSize: 0,
        xScale: { type: 'linear' },
        view: { enabled: true, zoomable: true, pannable: true, showControls: true }
      };
      activeChart = el;
    } else if (kind === 'heatmap') {
      const dim = Math.max(10, Math.round(Math.sqrt(targetCount)));
      actualCount = dim * dim;
      let data = heatmapCache.get(dim);
      if (!data) {
        data = generateHeatmapDataset(dim, dim);
        heatmapCache.set(dim, data);
      }
      const el = document.createElement('mc-heatmap-chart') as MCHeatmapChart;
      el.style.cssText = 'display: block; width: 100%; height: 380px;';
      stage.appendChild(el);
      el.config = {
        data,
        themeMode,
        palette,
        renderer,
        webglThreshold: 2000,
        animate: false,
        cellPadding: 0.04,
        borderRadius: 1,
        enableLabels: false,
        view: { enabled: true, zoomable: true, pannable: true, showControls: true }
      };
      activeChart = el;
    } else if (isBetaBenchmarkChart(kind)) {
      activeChart = createBetaBenchmarkChart(kind, stage, targetCount, { themeMode, palette, renderer });
    } else {
      let data = barCache.get(targetCount);
      if (!data) {
        data = generateBarDataset(targetCount);
        barCache.set(targetCount, data);
      }
      actualCount = data.length * BAR_DEMO_KEYS.length;
      const el = document.createElement('mc-bar-chart') as MCBarChart;
      el.style.cssText = 'display: block; width: 100%; height: 380px;';
      stage.appendChild(el);
      el.config = {
        data,
        indexBy: 'bin',
        keys: BAR_DEMO_KEYS,
        groupMode: 'stacked',
        themeMode,
        palette,
        renderer,
        webglThreshold: 2000,
        animate: false,
        padding: 0.08,
        borderRadius: 1,
        enableLabels: false,
        view: { enabled: true, zoomable: true, pannable: true, showControls: true }
      };
      activeChart = el;
    }

    const syncMs = Math.round((performance.now() - t0) * 10) / 10;
    const svgNodes = activeChart.shadowRoot?.querySelectorAll('svg *').length ?? 0;
    setStudioCopyMessage(
      statsOut,
      'Active renderer: {{0}} · Marks: {{1}} · JS render: {{2}} ms · SVG DOM nodes: {{3}}',
      [
        activeChart.activeRenderer.toUpperCase(),
        actualCount.toLocaleString(),
        String(syncMs),
        svgNodes.toLocaleString()
      ]
    );
    charts.length = 0;
    charts.push(activeChart);
  };

  const loadChart = createGuideChartLoader(stage);
  const updateLiveDemo = () => {
    void loadChart(chartSelect.value, renderLiveDemo);
  };
  chartSelect.addEventListener('change', updateLiveDemo);
  rendererSelect.addEventListener('change', updateLiveDemo);
  sizeSelect.addEventListener('change', updateLiveDemo);
  renderLiveDemo();

  const tabs: GuideTabSpec[] = [
    {
      id: 'overview',
      group: 'reference',
      label: 'Overview & Benchmarks',
      cards: [overviewCard, animationCard, benchTablesCard, comparisonCard]
    },
    {
      id: 'activation',
      group: 'reference',
      label: 'How to Activate',
      cards: [activateAutoCard, activateForceCard, activateAttrCard, treeExampleCard]
    },
    {
      id: 'supported-charts',
      group: 'reference',
      label: 'Supported Charts',
      cards: [supportedCard]
    },
    {
      id: 'live-benchmark',
      group: 'use-cases',
      label: 'Live Benchmark',
      cards: [liveCard]
    }
  ];

  appendGuideTabs(container, {
    name: 'Canvas WebGL',
    id: 'webgl',
    tabs,
    legacyIds: {}
  });

  return charts;
}
