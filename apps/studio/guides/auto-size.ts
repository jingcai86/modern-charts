import { guideInstructionTitle } from './guide-instructions';
import { createGuideChartLoader } from './guide-chart-loader';
import type {
  BarDatum,
  ChartConfig,
  ChartRenderContext,
  LegendPosition,
  MCBaseChart,
  MCCustomLayer,
  ThemeModePreference
} from '../../../src/index';
import { CHART_CATALOG, type ChartCatalogEntry } from '../catalog';
import { BAR_CHART_ENTRY } from '../catalog/charts/bar';
import { PIE_CHART_ENTRY } from '../catalog/charts/pie';
import { getLegendPositionOption, LEGEND_POSITION_OPTIONS } from '../catalog/legend-position-options';
import { getGlobalPalette } from '../state/theme';
import { formatConfigAsJsObject } from '../utils/code-sync';
import { createCodeBlock, createLiveConfigEditor } from './shared';

type SizingConfig = Pick<ChartConfig, 'autoSize' | 'width' | 'height' | 'margin' | 'title' | 'legend'>;

const beforeImage = new URL('./assets/auto-size-before.svg', import.meta.url).href;
const onImage = new URL('./assets/auto-size-on.svg', import.meta.url).href;
const offImage = new URL('./assets/auto-size-off.svg', import.meta.url).href;
const configOnImage = new URL('./assets/auto-size-config-on.svg', import.meta.url).href;
const configOffImage = new URL('./assets/auto-size-config-off.svg', import.meta.url).href;
const anatomyPlotImage = new URL('./assets/auto-size-anatomy-plot.svg', import.meta.url).href;
const anatomyLegendImage = new URL('./assets/auto-size-anatomy-legend.svg', import.meta.url).href;
const flowTriggerImage = new URL('./assets/auto-size-flow-trigger.svg', import.meta.url).href;
const flowStepsImage = new URL('./assets/auto-size-flow-steps.svg', import.meta.url).href;
const resizeOnAnimation = new URL('./assets/auto-size-resize-on.webp', import.meta.url).href;
const resizeOnPoster = new URL('./assets/auto-size-resize-on-poster.webp', import.meta.url).href;
const resizeOffAnimation = new URL('./assets/auto-size-resize-off.webp', import.meta.url).href;
const resizeOffPoster = new URL('./assets/auto-size-resize-off-poster.webp', import.meta.url).href;
const configOnAnimation = new URL('./assets/auto-size-config-on.webp', import.meta.url).href;
const configOnPoster = new URL('./assets/auto-size-config-on-poster.webp', import.meta.url).href;
const configOffAnimation = new URL('./assets/auto-size-config-off.webp', import.meta.url).href;
const configOffPoster = new URL('./assets/auto-size-config-off-poster.webp', import.meta.url).href;
const ticksOnAnimation = new URL('./assets/auto-size-ticks-on.webp', import.meta.url).href;
const ticksOnPoster = new URL('./assets/auto-size-ticks-on-poster.webp', import.meta.url).href;
const ticksOffAnimation = new URL('./assets/auto-size-ticks-off.webp', import.meta.url).href;
const ticksOffPoster = new URL('./assets/auto-size-ticks-off-poster.webp', import.meta.url).href;

const legendKeys = ['North America Sales', 'Europe Sales', 'Asia Pacific Sales'];
const workedBarConfig: ChartConfig<BarDatum[]> = {
  autoSize: true,
  data: [
    { quarter: 'Q1', [legendKeys[0]]: 50, [legendKeys[1]]: 25, [legendKeys[2]]: 75 },
    { quarter: 'Q2', [legendKeys[0]]: 75, [legendKeys[1]]: 50, [legendKeys[2]]: 100 }
  ],
  indexBy: 'quarter',
  keys: legendKeys,
  colors: ['#2563eb', '#10b981', '#f59e0b'],
  layout: 'vertical',
  groupMode: 'grouped',
  padding: 0.2,
  innerPadding: 2,
  theme: { fontFamily: 'Arial' },
  yScale: { type: 'linear', min: 0, max: 100, nice: false, tickCount: 2 },
  legend: { position: 'bottom', wrap: true, fontSize: 12 },
  enableLabels: false,
  outerLabels: false,
  animate: false,
  layers: ['axes', 'bars', 'legends']
};

const workedPieData = [
  { id: 'North America', value: 420 },
  { id: 'Europe West', value: 310 },
  { id: 'Asia Pacific', value: 245 },
  { id: 'Latin America', value: 185 },
  { id: 'Middle East', value: 140 }
];

const workedPieConfig: ChartConfig<typeof workedPieData> = {
  autoSize: true,
  data: workedPieData,
  innerRadius: 0.54,
  padAngle: 1.5,
  cornerRadius: 4,
  colors: ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'],
  theme: { fontFamily: 'Arial' },
  enableArcLabels: false,
  enableArcLinkLabels: false,
  legend: { position: 'bottom', wrap: true, enabled: true, fontSize: 12 },
  animate: false,
  layers: ['arcs', 'legends']
};

const responsiveExample = `
<div id="chart-container" style="width: 600px; height: 320px;">
  <mc-bar-chart id="sales-chart"></mc-bar-chart>
</div>
<button id="resize-chart" type="button">Toggle width between 600 and 360 px</button>

<script type="module">
  import 'modern-charts/bar';

  const container = document.getElementById('chart-container');
  const chart = document.getElementById('sales-chart');
  // No manual margin needed: autoSize measures wrapped legend rows with Pretext
  // and expands margin.bottom from 72 to 94 px automatically at 360 px.
  // Set autoSize: false to compare with the frozen snapshot behavior.
  chart.setConfig(${formatConfigAsJsObject(workedBarConfig, 2)});

  document.getElementById('resize-chart').addEventListener('click', () => {
    container.style.width = container.style.width === '600px' ? '360px' : '600px';
  });
</script>
`;

const freezeComparisonExample = `
<div style="width: 520px; height: 300px;">
  <mc-pie-chart id="region-donut"></mc-pie-chart>
</div>

<script type="module">
  import 'modern-charts/pie';

  const chart = document.getElementById('region-donut');
  chart.setConfig(${formatConfigAsJsObject(workedPieConfig, 2)});

  // Turn autoSize off to snapshot margins (20/80/74/80), plot (360×206),
  // outerRadius (87 px), and SVG center (260, 123). Subsequent legend
  // wrap, visibility, position, or title updates keep the donut motionless.
  // chart.setConfig({ ...chart.config, autoSize: false, legend: { position: 'right' } });
</script>
`;

const tickClearanceExample = `
<div style="width: 520px; height: 266px;">
  <mc-bar-chart id="dept-spend"></mc-bar-chart>
</div>

<script type="module">
  import 'modern-charts/bar';

  const chart = document.getElementById('dept-spend');
  // No manual margin needed: autoSize measures rotated and wrapped X-axis ticks
  // with Pretext before drawing and expands bottom/top/side margins automatically.
  chart.setConfig({
    autoSize: true,
    indexBy: 'dept',
    keys: ['Spend'],
    data: [
      { dept: 'Cloud Platform Engineering', Spend: 214 },
      { dept: 'Applied Machine Learning', Spend: 186 },
      { dept: 'Security & Compliance Ops', Spend: 129 },
      { dept: 'Developer Experience Tools', Spend: 158 }
    ],
    labels: [
      {
        target: 'axis-tick',
        fontSize: 11,
        overflow: { strategy: 'rotate', maxWidth: 82, maxRotation: -45 }
      }
    ],
    legend: { enabled: false },
    animate: false
  });
</script>
`;

function renderReducedMotionAnimation(
  animationUrl: string,
  posterUrl: string,
  width: number,
  height: number,
  alt: string
): string {
  return `
    <a href="${animationUrl}" target="_blank" rel="noopener">
      <picture>
        <source srcset="${posterUrl}" type="image/webp" media="(prefers-reduced-motion: reduce)" />
        <img src="${animationUrl}" width="${width}" height="${height}" loading="lazy" alt="${alt}" />
      </picture>
    </a>
  `;
}

export function renderAutoSizeGuide(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  const comparison = document.createElement('section');
  comparison.className = 'panel-card guide-section';
  comparison.innerHTML = `
    <h2 class="panel-title">1. Resize the container · dynamic auto-margins vs. frozen scale</h2>
    <div class="auto-size-split-grid">
      <div class="auto-size-copy-stack">
        <p class="guide-prose">
          The grouped bar chart shows three regional sales series for Q1 and Q2 with
          <strong>no hardcoded <code>margin</code></strong>. Both modes first render inside a
          600 × 320 px container, which then narrows to 360 × 320 px.
        </p>
        <p class="guide-prose">
          The CSS box is the screen space given to the host element. The SVG <code>viewBox</code>
          sets the coordinate system used to draw axes, bars, and legends. Open any diagram to inspect it full size.
        </p>
        <ul class="guide-prose auto-size-steps">
          <li><strong><code>autoSize: true</code> (Dynamic 4-side + Pretext reflow).</strong>
            The chart resolves a new <code>360 × 320</code> <code>viewBox</code>, measures the
            wrapped 2-row legend with Pretext (60 px box) before drawing, and automatically expands
            <code>margin.bottom</code> from <code>72</code> to <code>94 px</code> in one pass.
            The plot adapts in <em>both</em> width and height (<code>524 × 228</code> → <code>284 × 206</code>)
            with zero clipping.</li>
          <li><strong><code>autoSize: false</code> (Frozen snapshot).</strong>
            The chart keeps its locked <code>600 × 320</code> snapshot (<code>524 × 228</code> plot,
            <code>72 px</code> bottom margin, 1 legend row). The browser scales that SVG uniformly
            to <code>360 ÷ 600 = 60%</code> (360 × 192 px) with 64 px letterbox space above and below.
            Call <code>chart.resize()</code> to re-measure explicitly.</li>
        </ul>
        <details class="auto-size-example">
          <summary>Copy the bar resize example</summary>
        </details>
      </div>
      <figure class="auto-size-figure auto-size-card">
        <a href="${beforeImage}" target="_blank" rel="noopener">
          <img src="${beforeImage}" width="616" height="410" alt="Before resizing: the grouped bar chart and legend at 600 by 320 pixels with automatic margins (top 20, right 24, bottom 72, left 52), a 524 by 228 plot, and all three legend entries on one row." />
        </a>
        <figcaption class="guide-prose">
          <strong>Before resizing (600 × 320 px).</strong> Automatic margins resolve to <code>20/24/72/52</code>; all 3 entries fit on 1 row so the plot uses 228 px of height.
        </figcaption>
      </figure>
    </div>
    <div class="auto-size-compare-grid">
      <figure class="auto-size-figure auto-size-card">
        <a href="${onImage}" target="_blank" rel="noopener">
          <img src="${onImage}" width="616" height="410" alt="After resizing to 360 by 320 pixels with AutoSize on: Pretext measures two wrapped legend rows, margin.bottom expands from 72 to 94 px, the plot adapts to 284 by 206, and bars narrow to 36.5 pixels." />
        </a>
        <figcaption class="guide-prose">
          <strong>After resizing · <code>autoSize: true</code>.</strong> Redraws in a 360 × 320 <code>viewBox</code>, expands <code>margin.bottom</code> <code>72 → 94 px</code> for row 2, and adapts the plot to 284 × 206.
        </figcaption>
      </figure>
      <figure class="auto-size-figure auto-size-card">
        <a href="${offImage}" target="_blank" rel="noopener">
          <img src="${offImage}" width="616" height="410" alt="After resizing to 360 by 320 pixels with AutoSize off: the browser scales the frozen 600 by 320 viewBox and one-row legend to 60 percent with 64 pixels of letterbox space above and below." />
        </a>
        <figcaption class="guide-prose">
          <strong>After resizing · <code>autoSize: false</code>.</strong> Scales the frozen 600 × 320 <code>viewBox</code> to 60% with 64 px top/bottom letterbox space.
        </figcaption>
      </figure>
    </div>
  `;
  comparison.querySelector('details')!.append(createCodeBlock(responsiveExample, 'Bar chart auto-margin resize example'));

  const configComparison = document.createElement('section');
  configComparison.className = 'panel-card guide-section';
  configComparison.innerHTML = `
    <h2 class="panel-title">2. Config &amp; legend changes · why nothing moves when <code>autoSize: false</code></h2>
    <p class="guide-prose">
      <code>autoSize</code> does much more than toggle <code>ResizeObserver</code>. It controls whether
      the layout engine dynamically reflows all four margins around legends, titles, and controls, or
      freezes the entire layout snapshot (<code>#frozenLayout</code>) so the plot stays completely stationary.
      Follow a <strong>fixed 520 × 300 px</strong> donut chart across five live configuration changes:
    </p>
    <div class="auto-size-compare-grid">
      <figure class="auto-size-figure auto-size-card">
        ${renderReducedMotionAnimation(
          configOnAnimation,
          configOnPoster,
          560,
          400,
          'Animated comparison on a fixed 520 by 300 donut chart with autoSize enabled: unwrapping the legend grows radius from 87 to 98 px, hiding the legend grows radius to 114 px, moving the legend right expands right margin to 212 px and shifts center left to (194, 150), and adding a title with top legend expands top margin to 100 px.'
        )}
        <figcaption class="guide-prose">
          <strong><code>autoSize: true</code> · Dynamic 4-side reflow.</strong> Margins expand and release on every side; the donut grows, shrinks, and recenters cleanly. Users with <code>prefers-reduced-motion: reduce</code> see a static frame.
        </figcaption>
      </figure>
      <figure class="auto-size-figure auto-size-card">
        ${renderReducedMotionAnimation(
          configOffAnimation,
          configOffPoster,
          560,
          400,
          'Animated comparison on a fixed 520 by 300 donut chart with autoSize disabled: across legend unwrap, legend hide, moving legend right, and adding title plus top legend, margins stay locked at 20/80/74/80, radius stays 87 px, and center stays fixed at (260, 123).'
        )}
        <figcaption class="guide-prose">
          <strong><code>autoSize: false</code> · Frozen snapshot (0 px drift).</strong> Margins (<code>20/80/74/80</code>), radius (<code>87 px</code>), and center <code>(260, 123)</code> stay locked across every change; legends remain legible inside SVG bounds.
        </figcaption>
      </figure>
    </div>
    <div class="auto-size-compare-grid">
      <figure class="auto-size-figure auto-size-card">
        <a href="${configOnImage}" target="_blank" rel="noopener">
          <img src="${configOnImage}" width="640" height="498" loading="lazy" alt="Four static states of the 520 by 300 donut chart with autoSize enabled showing bottom margin dropping from 74 to 52 to 20 px, right margin expanding to 212 px, and donut radius adapting from 87 to 98 to 114 px." />
        </a>
        <figcaption class="guide-prose">
          <strong><code>autoSize: true</code> states.</strong> Unwrapping reclaims 22 px (+11 px radius); hiding releases 54 px (+27 px radius); moving right expands <code>margin.right</code> to 212 px.
        </figcaption>
      </figure>
      <figure class="auto-size-figure auto-size-card">
        <a href="${configOffImage}" target="_blank" rel="noopener">
          <img src="${configOffImage}" width="640" height="498" loading="lazy" alt="Four static states of the 520 by 300 donut chart with autoSize disabled showing identical 20/80/74/80 margins, 87 px radius, fixed center crosshair at (260, 123), and same legend anchor y = 212 when toggling wrap." />
        </a>
        <figcaption class="guide-prose">
          <strong><code>autoSize: false</code> states.</strong> Toggling <code>legend.wrap</code> changes only legend height while keeping its anchor at <code>y = 212</code>; hiding or moving the legend leaves the donut untouched.
        </figcaption>
      </figure>
    </div>
    <div class="guide-table-wrap" tabindex="0" role="region" aria-labelledby="auto-size-pie-states-heading">
      <table class="guide-table">
        <caption id="auto-size-pie-states-heading" class="visually-hidden">Fixed 520 by 300 donut chart geometry across five config changes with autoSize on versus off</caption>
        <thead>
          <tr>
            <th scope="col">Config change (520 × 300 px)</th>
            <th scope="col"><code>autoSize: true</code> (Dynamic reflow)</th>
            <th scope="col"><code>autoSize: false</code> (Frozen snapshot)</th>
          </tr>
        </thead>
        <tbody translate="no">
          <tr>
            <th scope="row">1. Start: <code>bottom</code>, <code>wrap: true</code></th>
            <td>Margins <code>20/80/74/80</code> · Plot <code>360×206</code> · R <strong>87 px</strong> · Center <code>(260, 123)</code> · 2 rows at <code>y=212</code></td>
            <td>Snapshot locked: <code>20/80/74/80</code> · Plot <code>360×206</code> · R <strong>87 px</strong> · Center <code>(260, 123)</code> · 2 rows at <code>y=212</code></td>
          </tr>
          <tr>
            <th scope="row">2. Toggle <code>legend.wrap: false</code></th>
            <td><code>bottom: 74 → 52</code> · Plot <code>360×228</code> · R <strong>98 px</strong> (+11) · Center <code>(260, 134)</code> · Track moves to <code>y=234</code></td>
            <td>Locked: <code>20/80/74/80</code> · R <strong>87 px</strong> · Center <code>(260, 123)</code> · 1 row stays anchored at <strong><code>y=212</code></strong></td>
          </tr>
          <tr>
            <th scope="row">3. Toggle <code>legend.enabled: false</code></th>
            <td><code>bottom: 74 → 20</code> · Plot <code>360×260</code> · R <strong>114 px</strong> (+27) · Center <code>(260, 150)</code></td>
            <td>Locked: <code>20/80/74/80</code> · R <strong>87 px</strong> · Center <code>(260, 123)</code> · Legend hides in place</td>
          </tr>
          <tr>
            <th scope="row">4. Move <code>legend.position: 'right'</code></th>
            <td><code>bottom → 20</code>, <code>right: 80 → 212</code> · Plot <code>228×260</code> · R <strong>98 px</strong> · Center shifts left <code>(194, 150)</code></td>
            <td>Locked: <code>20/80/74/80</code> · R <strong>87 px</strong> · Center stays <strong><code>(260, 123)</code></strong> · Legend renders in-bounds at right edge</td>
          </tr>
          <tr>
            <th scope="row">5. Add <code>title</code> + <code>position: 'top'</code></th>
            <td><code>top: 20 → 100</code> (36 title + 60 legend + 4 gap) · Plot <code>360×180</code> · R <strong>74 px</strong> · Center <code>(260, 190)</code></td>
            <td>Locked: <code>20/80/74/80</code> · R <strong>87 px</strong> · Center stays <strong><code>(260, 123)</code></strong> · Title &amp; legend render inside top bounds</td>
          </tr>
        </tbody>
      </table>
    </div>
    <h3 class="auto-size-subheading">Complete trigger-by-trigger comparison matrix</h3>
    <div class="guide-table-wrap" tabindex="0" role="region" aria-labelledby="auto-size-matrix-heading">
      <table class="guide-table">
        <caption id="auto-size-matrix-heading" class="visually-hidden">Complete behavior comparison between autoSize true and autoSize false for every layout trigger</caption>
        <thead>
          <tr>
            <th scope="col">Trigger / Change</th>
            <th scope="col"><code>autoSize: true</code></th>
            <th scope="col"><code>autoSize: false</code></th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Container CSS resize</th>
            <td><code>ResizeObserver</code> re-runs full layout when resolved width or height changes.</td>
            <td>Observer disconnected; browser uniformly scales the saved <code>viewBox</code> (even after later <code>setConfig()</code> redraws).</td>
          </tr>
          <tr>
            <th scope="row">Switching <code>autoSize</code></th>
            <td><code>false → true</code> clears the frozen lock and recalculates all 4 sides cleanly. In Studio, stale manual margins clear and sliders + <code>chart.config</code> sync to the live margins.</td>
            <td><code>true → false</code> snapshots the exact current layout into <code>#frozenLayout</code> — zero jump on toggle.</td>
          </tr>
          <tr>
            <th scope="row"><code>legend.wrap</code> (<code>true ↔ false</code>)</th>
            <td>Pretext pre-measures wrapped rows/columns and refines the legend side's margin in 1 pass, resizing the plot and moving the track.</td>
            <td>Skips margin reflow. Wrapping changes only the legend's own height/width; <strong>legend anchor and plot never move</strong>.</td>
          </tr>
          <tr>
            <th scope="row"><code>legend.enabled</code> / <code>legends</code> layer</th>
            <td>Hiding releases the legend margin back to base/axis clearance so the plot grows; showing reserves it again.</td>
            <td>Hides or shows the legend in place; margins and plot size stay frozen.</td>
          </tr>
          <tr>
            <th scope="row"><code>legend.position</code> (twelve positions)</th>
            <td>Reserves space on the chosen side outside axes, markers, and titles. Moving between slots on the same side keeps the plot in place.</td>
            <td>Moves the legend to the requested edge inside SVG bounds (with full legible column width) without moving the plot or pie.</td>
          </tr>
          <tr>
            <th scope="row"><code>legend.padding</code> / <code>fontSize</code> / <code>maxItemWidth</code></th>
            <td>Re-measures via Pretext and adjusts the legend side's margin automatically.</td>
            <td>Updates legend styling in place; outer size, margins, and plot origin stay frozen.</td>
          </tr>
          <tr>
            <th scope="row">Chart <code>title</code></th>
            <td>Reserves a top outer title band (<code>getChartTitleBand</code>) anchored via <code>getChartTitleY</code> above top axes and top legends.</td>
            <td>Renders or hides the title without changing <code>margin.top</code> or shifting the plot.</td>
          </tr>
          <tr>
            <th scope="row">Floating <code>view.showControls</code></th>
            <td>Reserves 38 px bottom clearance on edge-filling charts (<code>tree</code>, <code>treemap</code>, <code>sankey</code>, <code>funnel</code>) unless already covered.</td>
            <td>Toggles controls in place; <code>margin.bottom</code> stays frozen.</td>
          </tr>
          <tr>
            <th scope="row">Rotated / wrapped X ticks (<code>labelOverflow</code>)</th>
            <td>Pretext pre-measures Cartesian X-axis ticks (<code>__measureAxesOnly</code>) and expands bottom/top margins, rotated left/right overhang, <code>xTitle</code>, and bottom/top legends (including heatmap color legends) with safe caps (≤ 48% height, ≤ 25% width).</td>
            <td>Keeps frozen margins unchanged; long wrapped or rotated X ticks can clip unless explicit <code>margin</code> overrides are supplied.</td>
          </tr>
          <tr>
            <th scope="row">Narrow width (<code>&lt; 420 px</code>)</th>
            <td>Compacts default horizontal margins to ≤ 44% of width and scales <code>legendInnerClearance</code> proportionally when no explicit margin is set.</td>
            <td>No automatic compaction; frozen margins stay untouched.</td>
          </tr>
          <tr>
            <th scope="row">Explicit <code>width</code>, <code>height</code>, <code>margin</code>, or <code>chart.resize()</code></th>
            <td>Explicit <code>width</code>/<code>height</code> still apply; <code>margin</code> is ignored — computed clearances size the chart.</td>
            <td><strong>Always apply!</strong> Explicit <code>width</code>/<code>height</code>/<code>margin</code>, <code>chart.resize()</code>, and plot-space deltas (such as bar <code>outerLabels.padding</code>) update the locked box. Removing an explicit margin side restores its frozen baseline.</td>
          </tr>
        </tbody>
      </table>
    </div>
    <details class="auto-size-example">
      <summary>Copy the donut freeze comparison example</summary>
    </details>
  `;
  configComparison.querySelector('details')!.append(
    createCodeBlock(freezeComparisonExample, 'Donut chart autoSize freeze example')
  );

  const tickComparison = document.createElement('section');
  tickComparison.className = 'panel-card guide-section';
  tickComparison.innerHTML = `
    <h2 class="panel-title">3. Rotated &amp; wrapped X-axis ticks · Pretext tick clearance</h2>
    <p class="guide-prose">
      Long category names using <code>wrap</code>, <code>rotate</code>, <code>both</code>, or
      <code>rotate-wrap-truncate</code> need more vertical (and, when rotated, horizontal) margin than
      single-line truncated ticks. With <code>autoSize: true</code>, <code>MCBaseChart</code> runs a
      zero-DOM Pretext dry-run across Cartesian X-axis ticks (<code>__measureAxesOnly = true</code>)
      before painting so ticks, <code>xTitle</code>, and bottom/top legends (including heatmap color
      legends) stay inside the SVG with <strong>zero manual margin</strong>. Default single-line
      <code>truncate</code> charts remain untouched.
    </p>
    <div class="auto-size-compare-grid">
      <figure class="auto-size-figure auto-size-card">
        ${renderReducedMotionAnimation(
          ticksOnAnimation,
          ticksOnPoster,
          560,
          400,
          'Animated comparison on a 520 by 266 bar chart with autoSize enabled cycling through truncate, wrap, rotate -45 degrees, and both: bottom margin automatically expands from 34 to 63, 126, and 86 px so every X-axis tick stays inside the SVG with 0 px clipping.'
        )}
        <figcaption class="guide-prose">
          <strong><code>autoSize: true</code> · Tick-aware margins.</strong> Automatically expands <code>margin.bottom</code> (<code>34 → 63 → 126 → 86 px</code>) and rotated side overhang so every tick renders cleanly with <code>0 px</code> clipping.
        </figcaption>
      </figure>
      <figure class="auto-size-figure auto-size-card">
        ${renderReducedMotionAnimation(
          ticksOffAnimation,
          ticksOffPoster,
          560,
          400,
          'Animated comparison on a 520 by 266 bar chart with autoSize disabled cycling through truncate, wrap, rotate -45 degrees, and both: bottom margin stays locked at 34 px, clipping wrapped ticks by 21 px, rotated ticks by 83 px, and rotated-truncated ticks by 43 px.'
        )}
        <figcaption class="guide-prose">
          <strong><code>autoSize: false</code> · Frozen margins.</strong> Plot stays locked at <code>444 × 212</code> (<code>margin.bottom: 34</code>), clipping wrapped ticks by <code>21 px</code> and rotated ticks by <code>83 px</code> unless you pass explicit margins.
        </figcaption>
      </figure>
    </div>
    <div class="guide-table-wrap" tabindex="0" role="region" aria-labelledby="auto-size-tick-states-heading">
      <table class="guide-table">
        <caption id="auto-size-tick-states-heading" class="visually-hidden">520 by 266 bar chart geometry across four X-axis label overflow strategies with autoSize on versus off</caption>
        <thead>
          <tr>
            <th scope="col">Overflow strategy (<code>520 × 266 px</code>)</th>
            <th scope="col"><code>autoSize: true</code> (Pretext tick clearance)</th>
            <th scope="col"><code>autoSize: false</code> (Frozen <code>margin.bottom: 34</code>)</th>
          </tr>
        </thead>
        <tbody translate="no">
          <tr>
            <th scope="row"><code>truncate</code> (default)</th>
            <td>Margins <code>20/24/34/52</code> · Plot <code>444×212</code> · <strong>0 px clip</strong> (unchanged)</td>
            <td>Margins <code>20/24/34/52</code> · Plot <code>444×212</code> · 0 px clip</td>
          </tr>
          <tr>
            <th scope="row"><code>wrap</code> (<code>maxLines: 3</code>)</th>
            <td><code>bottom: 34 → 63</code> · Plot <code>444×183</code> · <strong>0 px clip</strong></td>
            <td>Locked <code>20/24/34/52</code> · Plot <code>444×212</code> · clipped <strong>20–21 px</strong></td>
          </tr>
          <tr>
            <th scope="row"><code>rotate</code> (<code>maxRotation: -45</code>)</th>
            <td><code>bottom: 34 → 126</code> · Plot <code>444×120</code> · <strong>0 px clip</strong></td>
            <td>Locked <code>20/24/34/52</code> · Plot <code>444×212</code> · clipped <strong>83 px</strong></td>
          </tr>
          <tr>
            <th scope="row"><code>both</code> (rotate + truncate)</th>
            <td><code>bottom: 34 → 86</code> · Plot <code>444×160</code> · <strong>0 px clip</strong></td>
            <td>Locked <code>20/24/34/52</code> · Plot <code>444×212</code> · clipped <strong>43 px</strong></td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="guide-prose">
      Safety caps keep the plot usable even on short containers: measured vertical X-axis clearance caps at
      <code>48%</code> of chart height (<code>32%</code> per side when <code>xScale.position: 'both'</code>),
      and horizontal overhang from rotated edge ticks caps at <code>25%</code> of chart width.
      See the <a href="#/guide/labels/overflow">Overflowing Text guide</a> to experiment with all six strategies live.
    </p>
    <details class="auto-size-example">
      <summary>Copy the rotated X-axis tick example</summary>
    </details>
  `;
  tickComparison.querySelector('details')!.append(
    createCodeBlock(tickClearanceExample, 'Bar chart autoSize rotated X-tick example')
  );

  const demo = document.createElement('section');
  demo.className = 'panel-card guide-section';
  demo.innerHTML = `
    <h2 class="panel-title">4. Live resize &amp; freeze playground</h2>
    <p class="guide-prose">
      Watch the container width slide between 600 px and 360 px with automatic Pretext legend reflow
      versus a frozen <code>viewBox</code>, then test any of the 18 charts interactively below.
      Try switching to <strong>Pie &amp; Donut Chart</strong>, turning <strong>AutoSize</strong> off,
      and moving the legend to <code>right</code>, <code>top</code>, or <code>off</code> — the dotted plot outline stays locked in place.
    </p>
    <div class="auto-size-compare-grid">
      <figure class="auto-size-figure auto-size-card">
        ${renderReducedMotionAnimation(
          resizeOnAnimation,
          resizeOnPoster,
          560,
          400,
          'Animated width slider resizing the container between 600 and 360 pixels with AutoSize on: the viewBox narrows continuously, bars narrow from 68.5 to 36.5 pixels, and at 456 px the third legend entry wraps to row 2 while Pretext expands bottom margin from 72 to 94 px.'
        )}
        <figcaption class="guide-prose">
          <strong>Sliding width · <code>autoSize: true</code>.</strong> Recalculates <code>viewBox</code>, bar widths, and expands <code>margin.bottom</code> <code>72 → 94 px</code> automatically at the wrap breakpoint.
        </figcaption>
      </figure>
      <figure class="auto-size-figure auto-size-card">
        ${renderReducedMotionAnimation(
          resizeOffAnimation,
          resizeOffPoster,
          560,
          400,
          'Animated width slider resizing the container between 600 and 360 pixels with AutoSize off: the frozen 600 by 320 viewBox scales uniformly down to 60 percent with 64-pixel letterbox gaps above and below.'
        )}
        <figcaption class="guide-prose">
          <strong>Sliding width · <code>autoSize: false</code>.</strong> Scales the frozen 600 × 320 <code>viewBox</code> down to 60% without reflowing margins or wrapping the legend.
        </figcaption>
      </figure>
    </div>
    <div class="guide-controls-row auto-size-controls">
      <label for="auto-size-chart">
        Chart <select id="auto-size-chart"></select>
      </label>
      <label for="auto-size-width">
        Width <input id="auto-size-width" type="range" min="360" max="600" step="20" value="520" />
        <span id="auto-size-width-value" aria-hidden="true" translate="no">520 px</span>
      </label>
      <label for="auto-size-height">
        Height <input id="auto-size-height" type="range" min="240" max="520" step="20" value="320" />
        <span id="auto-size-height-value" aria-hidden="true" translate="no">320 px</span>
      </label>
      <label for="auto-size-toggle">
        <input id="auto-size-toggle" type="checkbox" checked />
        autoSize
      </label>
      <label for="auto-size-legend-pos">
        Legend
        <select id="auto-size-legend-pos">
          ${LEGEND_POSITION_OPTIONS.map(({ value, label }) =>
            `<option value="${value}" ${value === 'bottom-center' ? 'selected' : ''}>${label}</option>`
          ).join('')}
          <option value="off">off</option>
        </select>
      </label>
      <label for="auto-size-legend-wrap">
        <input id="auto-size-legend-wrap" type="checkbox" checked />
        legend.wrap
      </label>
      <label for="auto-size-title-toggle">
        <input id="auto-size-title-toggle" type="checkbox" />
        title
      </label>
    </div>
    <div class="guide-example-grid">
      <div class="auto-size-preview" role="region" aria-label="Chart preview" tabindex="0">
        <div class="guide-chart-stage auto-size-stage" id="auto-size-stage"></div>
      </div>
      <div id="auto-size-editor"></div>
    </div>
    <output id="auto-size-dimensions" class="guide-prose" translate="no"
      for="auto-size-chart auto-size-width auto-size-height auto-size-toggle auto-size-legend-pos auto-size-legend-wrap auto-size-title-toggle"></output>
  `;

  const calculations = document.createElement('section');
  calculations.className = 'panel-card guide-section';
  calculations.innerHTML = `
    <h2 class="panel-title">5. Step-by-step math · margins, bars, Pretext &amp; convergence</h2>
    <div class="auto-size-split-grid">
      <div class="auto-size-copy-stack">
        <figure class="auto-size-figure auto-size-card">
          <a href="${anatomyPlotImage}" target="_blank" rel="noopener">
            <img src="${anatomyPlotImage}" width="640" height="545" loading="lazy" alt="The 360 by 320 SVG with automatic margins (top 20, right 24, bottom 94, left 52), a 284 by 206 plot at origin (52, 20), six 36.5-pixel bars, and two legend rows anchored directly at SVG y = 252." />
          </a>
          <figcaption class="guide-prose">
            Annotated 360 × 320 layout with <code>autoSize: true</code> and zero hardcoded margins.
            Coordinates for axes and bars are relative to the plot origin <code>(52, 20)</code>.
          </figcaption>
        </figure>
        <div class="guide-table-wrap" tabindex="0" role="region" aria-labelledby="auto-size-bar-table-heading">
          <table class="guide-table">
            <caption id="auto-size-bar-table-heading" class="visually-hidden">Grouped bar plot coordinates at 600 by 320 versus 360 by 320 pixels</caption>
            <thead><tr><th scope="col">Quarter &amp; series</th><th scope="col">Value</th><th scope="col">600 px plot (x, y, w × h)</th><th scope="col">360 px plot (x, y, w × h)</th></tr></thead>
            <tbody translate="no">
              <tr><th scope="row">Q1 North America</th><td>50</td><td>(26.2, 114) · 68.5 × 114</td><td>(14.2, 103) · 36.5 × 103</td></tr>
              <tr><th scope="row">Q1 Europe</th><td>25</td><td>(96.7, 171) · 68.5 × 57</td><td>(52.7, 154.5) · 36.5 × 51.5</td></tr>
              <tr><th scope="row">Q1 Asia Pacific</th><td>75</td><td>(167.3, 57) · 68.5 × 171</td><td>(91.3, 51.5) · 36.5 × 154.5</td></tr>
              <tr><th scope="row">Q2 North America</th><td>75</td><td>(288.2, 57) · 68.5 × 171</td><td>(156.2, 51.5) · 36.5 × 154.5</td></tr>
              <tr><th scope="row">Q2 Europe</th><td>50</td><td>(358.7, 114) · 68.5 × 114</td><td>(194.7, 103) · 36.5 × 103</td></tr>
              <tr><th scope="row">Q2 Asia Pacific</th><td>100</td><td>(429.3, 0) · 68.5 × 228</td><td>(233.3, 0) · 36.5 × 206</td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <div class="auto-size-copy-stack">
        <ol class="guide-prose auto-size-steps guide-instruction-steps" role="list">
          <li>${guideInstructionTitle(['Step', 1], `<strong>Measure the outer box.</strong> The chart fills its 360 × 320 host, setting
            <code>viewBox="0 0 360 320"</code>.`)}</li>
          <li>${guideInstructionTitle(['Step', 2], `<strong>Compute pass-1 4-side margins.</strong> Base defaults are symmetric
            (<code>top 20, right 24, bottom 20, left 24</code>). Active Cartesian axes add
            <code>left: 52</code> (Y axis) and <code>legendInnerClearance.bottom = 26</code> (X axis).
            Pass 1 reserves a 1-row legend baseline (<code>26 + 38 + 8 = 72</code>) and confirms
            <code>left + right = 76 ≤ 44% × 360 (158)</code> so narrow compaction does not shrink them.
            Pass-1 plot width is <code>360 − 52 − 24 = 284</code>.`)}</li>
          <li>${guideInstructionTitle(['Step', 3], `<strong>Pre-measure wrapped legend with Pretext (0 DOM writes).</strong>
            With <code>autoSize: true</code>, <code>MCBaseChart.render()</code> runs the built-in
            <code>legends</code> layer in measurement-only mode (<code>__measureLegendOnly = true</code>).
            Subtracting default horizontal legend padding (<code>12 + 12</code>) leaves
            <code>260 px</code> per row. Row 1 fits <code>127 + 14 + 89 = 230 px</code>;
            <code>Asia Pacific Sales</code> (<code>112 px</code>) wraps to Row 2.
            Pretext reports exact <code>boxHeight = 16 + 8 + 16 + 8 + 12 = 60 px</code>.`)}</li>
          <li>${guideInstructionTitle(['Step', 4], `<strong>Refine margins in 1 exact pass.</strong>
            <code>expandMarginForLegend()</code> expands <code>margin.bottom</code> from
            <code>72 → 26 + 60 + 8 = 94 px</code>. Plot height shrinks from <code>228 → 206 px</code>
            (<code>320 − 20 − 94</code>), while plot width stays <code>284 px</code>. Because changing
            <code>top</code>/<code>bottom</code> margins never alters <code>innerWidth</code> (and
            <code>left</code>/<code>right</code> never alters <code>innerHeight</code>), the layout
            converges in <strong>one refinement pass</strong> on all four sides.`)}</li>
          <li>${guideInstructionTitle(['Step', 5], `<strong>Rebuild scales &amp; bars.</strong> X bands across <code>[0, 284]</code> give
            <code>step = 142</code>, <code>band = 113.6</code>, and bar width
            <code>(113.6 − 4) ÷ 3 = 36.5 px</code> (down from 68.5 px at 600 px). Y maps
            <code>[0, 100]</code> onto <code>[206, 0]</code> so value 100 spans the full 206 px plot.`)}</li>
        </ol>
      </div>
    </div>
    <div class="auto-size-split-grid">
      <figure class="auto-size-figure auto-size-card">
        <a href="${anatomyLegendImage}" target="_blank" rel="noopener">
          <img src="${anatomyLegendImage}" width="640" height="456" loading="lazy" alt="Three core layout rules: single-pass Pretext row packing and margin refinement, direct legend track anchoring without wrap drift, and radial chart min(innerWidth, innerHeight) bottleneck." />
        </a>
        <figcaption class="guide-prose">
          1-pass Pretext convergence, direct 4-side track anchoring (zero origin shift on wrap), and the radial <code>min(innerWidth, innerHeight)</code> rule.
        </figcaption>
      </figure>
      <div class="auto-size-copy-stack">
        <ol class="guide-prose auto-size-steps guide-instruction-steps" start="6" role="list">
          <li>${guideInstructionTitle(['Step', 6], `<strong>Anchor the legend directly to its margin track.</strong>
            The legend group never centers itself using <code>(slotSize − boxSize) / 2</code>.
            Instead, it anchors directly to its dedicated track edge:
            <code>bottom</code> at <code>innerHeight + innerClearance.bottom</code> (SVG <code>y = 252</code>),
            <code>top</code> at <code>−margin.top + titleBandHeight</code>,
            <code>right</code> at <code>innerWidth + innerClearance.right</code>, and
            <code>left</code> at <code>−margin.left + 4</code>. Wrapping changes only the legend's
            own height/width — <strong>never its own anchor</strong>. Only <code>autoSize</code>
            margin reflow moves the track.`)}</li>
        </ol>
        <p class="guide-prose"><strong>Why radial charts react differently in landscape vs. portrait boxes.</strong>
            Pie, Sunburst, Radar, Chord, and Radial Bar compute radius from
            <code>Math.min(innerWidth, innerHeight)</code>. In a <strong>landscape</strong> box
            (<code>innerWidth &gt; innerHeight</code>), top/bottom legend wrapping or hiding changes
            <code>innerHeight</code> and directly grows or shrinks <code>outerRadius</code>.
            In a <strong>portrait</strong> box (<code>innerWidth &lt; innerHeight</code>), width is the
            bottleneck — changing <code>margin.bottom</code> shifts vertical center <code>cy</code>
            while <code>outerRadius</code> stays capped by <code>innerWidth</code> (whereas a
            <code>left</code>/<code>right</code> legend changes <code>innerWidth</code> and directly resizes the radius).</p>
      </div>
    </div>
  `;

  const flow = document.createElement('section');
  flow.className = 'panel-card guide-section';
  flow.innerHTML = `
    <h2 class="panel-title">6. Decision flow &amp; unified 8-step pipeline</h2>
    <p class="guide-prose">
      Every chart runs the unified 4-side layout pipeline on its first plottable render and whenever
      <code>chart.resize()</code> is called explicitly. After the final layout resolves,
      <code>MCBaseChart</code> snapshots <code>{ width, height, margin, baselineMargin, baseMargin, legendInnerClearance, explicitSides }</code>
      into <code>#frozenLayout</code>. While <code>autoSize: true</code>, user-specified <code>margin</code> is
      ignored (autoSize owns all four sides), and <code>ResizeObserver</code> or config updates run the full
      8-step pipeline — including zero-DOM Pretext pre-measurement of both wrapped legends
      (<code>__measureLegendOnly</code>) and rotated/wrapped Cartesian X-axis ticks
      (<code>__measureAxesOnly</code>), converging in at most 2 pure-JS passes when horizontal margins shift.
      While <code>autoSize: false</code>, <code>ResizeObserver</code> is disconnected and subsequent renders route
      through <code>resolveFrozenChartLayout()</code> — keeping outer size, margins, and plot origin locked unless
      an explicit <code>width</code>, <code>height</code>, <code>margin</code>, or <code>chart.resize()</code>
      override is supplied.
    </p>
    <div class="auto-size-compare-grid">
      <figure class="auto-size-figure auto-size-card">
        <a href="${flowTriggerImage}" target="_blank" rel="noopener">
          <img src="${flowTriggerImage}" width="640" height="500" loading="lazy" alt="Decision flow from initial render, container CSS resize, or setConfig update through the autoSize check to either the dynamic 8-step 4-side and Pretext pipeline (owning all 4 margins and measuring legends plus X-axis ticks) or resolveFrozenChartLayout." />
        </a>
        <figcaption class="guide-prose">
          <strong>Trigger &amp; freeze check.</strong> <code>autoSize: true</code> owns all 4 margins and runs dynamic Pretext reflow; <code>autoSize: false</code> routes through <code>resolveFrozenChartLayout()</code> where explicit <code>margin</code> applies.
        </figcaption>
      </figure>
      <figure class="auto-size-figure auto-size-card">
        <a href="${flowStepsImage}" target="_blank" rel="noopener">
          <img src="${flowStepsImage}" width="640" height="500" loading="lazy" alt="Eight-step unified layout pipeline: outer size, 4-side margins, viewBox and plot origin, model and scales, Pretext measurement-only legend and X-axis tick pass, margin refinement in up to 2 passes, frozenLayout snapshot, and track-anchored layer rendering." />
        </a>
        <figcaption class="guide-prose">
          <strong>8-step unified pipeline.</strong> Pretext measures wrapped legends and rotated/wrapped X ticks before drawing (Steps 5–6), snapshots <code>#frozenLayout</code> (Step 7), and renders direct track-anchored legends and title-cleared axes (Step 8).
        </figcaption>
      </figure>
    </div>
  `;

  const layout = document.createElement('section');
  layout.className = 'panel-card guide-section';
  layout.innerHTML = `
    <h2 class="panel-title">Sizing rules for all 18 charts</h2>
    <p class="guide-prose">
      Set <code>autoSize: true</code> in <code>chart.config</code> or add the HTML
      <code>auto-size</code> attribute, and give the host or parent a measurable CSS width and height.
      All 18 chart types share one symmetric layout engine in <code>src/core/chart-layout.ts</code>:
    </p>
    <ul class="guide-prose auto-size-steps">
      <li><strong>Independent width &amp; height priority:</strong> numeric <code>config.width</code>/<code>height</code>
        → numeric HTML attribute → measured host (<code>clientWidth</code>/<code>getBoundingClientRect</code>)
        → measured parent → fallback (width <code>640</code>; height <code>max(280, round(width × 0.56))</code>
        when <code>autoSize: true</code> or <code>380</code> when off). Final SVG dimensions round and clamp to at least
        <code>160 × 140</code> (host CSS defaults to <code>min-height: 240px</code>).</li>
      <li><strong>Unified 4-side margin ownership:</strong> when <code>autoSize: true</code>, user-specified
        <code>config.margin</code> and the HTML <code>margin</code> attribute are ignored so computed clearances own
        all four sides — stacking active Cartesian axes (including Pretext-measured rotated/wrapped X ticks and
        <code>xTitle</code>), outside marker annotations, top outer title band (<code>getChartTitleBand</code>),
        4-side legends (<code>top</code>/<code>right</code>/<code>bottom</code>/<code>left</code>, multi-series gauges,
        and heatmap color legends), and bottom floating view controls (<code>tree</code>, <code>treemap</code>,
        <code>sankey</code>, <code>funnel</code>). Turn <code>autoSize</code> off to supply explicit margins.</li>
      <li><strong>Safe caps &amp; narrow-viewport protection:</strong> measured vertical X-tick clearance caps at
        <code>48%</code> of height (<code>32%</code> per side when <code>xScale.position: 'both'</code>) and rotated
        left/right overhang caps at <code>25%</code> of width. Below <code>420 px</code> width with no explicit caller
        margin, left + right margins compact to at most <code>44%</code> of width. Plot <code>innerWidth</code> and
        <code>innerHeight</code> always keep at least a <code>40 px</code> floor.</li>
      <li><strong>Inspecting live margins:</strong> call <code>chart.resolveDimensions()</code> at any time
        to read resolved <code>width</code>, <code>height</code>, <code>innerWidth</code>, <code>innerHeight</code>,
        and all four <code>margin</code> sides. Studio's Chart Detail page disables manual margin sliders while
        <code>autoSize</code> is on and displays the live resolved margins directly.</li>
    </ul>
  `;

  const positioning = document.createElement('section');
  positioning.className = 'panel-card guide-section';
  positioning.innerHTML = `
    <h2 class="panel-title">How each of the 18 charts uses the plot</h2>
    <div class="guide-table-wrap" tabindex="0" role="region" aria-labelledby="auto-size-charts-table-heading">
      <table class="guide-table">
        <caption id="auto-size-charts-table-heading" class="visually-hidden">How each of the 18 chart types maps data into the inner plot area</caption>
        <thead><tr><th scope="col">Chart</th><th scope="col">Plot coordinate mapping</th></tr></thead>
        <tbody>
          <tr><th scope="row">Line and Scatter</th><td>X scales span <code>innerWidth</code>; Y scales map bottom-to-top across <code>innerHeight</code>. Points, curves, areas, and bubbles render in plot coordinates.</td></tr>
          <tr><th scope="row">Bar</th><td>A band scale allocates categories while a value scale maps baselines, groups, or stacks. Horizontal layout swaps category and value axes; <code>outerLabels</code> adds headroom on the value end.</td></tr>
          <tr><th scope="row">Candlestick</th><td>A band scale spaces time periods across <code>innerWidth</code> while a padded price scale maps high-low wicks and open-close candle bodies vertically.</td></tr>
          <tr><th scope="row">Heatmap</th><td>Column and row bands divide <code>innerWidth</code> and <code>innerHeight</code>; square cells use the smaller bandwidth. Color legends reserve clearance on any of the 4 sides outside axes and titles.</td></tr>
          <tr><th scope="row">Pie &amp; Donut</th><td>Centered at <code>(innerWidth / 2, innerHeight / 2)</code> with base <code>outerRadius = max(30, min(innerWidth, innerHeight) / 2 − 16)</code>.</td></tr>
          <tr><th scope="row">Radar</th><td>Spokes radiate from the plot center using <code>min(innerWidth, innerHeight)</code>, reserving radial padding for axis labels around the polygon.</td></tr>
          <tr><th scope="row">Sunburst</th><td>Partitions hierarchical arcs by angle and rings by depth around the plot midpoint, bounded by <code>min(innerWidth, innerHeight)</code>.</td></tr>
          <tr><th scope="row">Gauge</th><td>Maps values to sweep angles sized to fit both plot dimensions, arc bands, and subtitle; multi-series gauges share the same 4-side legend pipeline.</td></tr>
          <tr><th scope="row">Treemap</th><td>Tiles hierarchical rectangles across the plot below any drill-down breadcrumb, reserving bottom clearance for floating view controls when active.</td></tr>
          <tr><th scope="row">Tree</th><td>Distributes hierarchy nodes and links in horizontal, vertical, or radial layouts with branch/leaf label clearance and bottom floating-control headroom.</td></tr>
          <tr><th scope="row">Circle Packing</th><td>Packs nested circles centered in <code>min(innerWidth, innerHeight)</code>, reserving top space for drilldown breadcrumbs on zoom.</td></tr>
          <tr><th scope="row">Sankey</th><td>Spreads stages along the flow axis and stacks nodes across the cross axis with bottom clearance above floating view controls.</td></tr>
          <tr><th scope="row">Funnel</th><td>Spans ordered stages along the primary axis and scales segment widths symmetrically around the plot center (or swaps axes horizontally).</td></tr>
          <tr><th scope="row">Chord</th><td>Draws category arcs in a ring centered on the plot midpoint sized from <code>min(innerWidth, innerHeight)</code>, with ribbons spanning inside the inner radius.</td></tr>
          <tr><th scope="row">Bump</th><td>Maps ordered steps along X and ranks top-to-bottom along Y, reserving side margins for optional start and end series labels.</td></tr>
          <tr><th scope="row">Box Plot</th><td>A band scale allocates categories while a padded value scale maps whiskers, Q1–Q3 IQR boxes, medians, and outliers (swapped in horizontal layout).</td></tr>
          <tr><th scope="row">Radial Bar</th><td>Draws concentric category rings between <code>innerRadius</code> and <code>outerRadius</code> centered on the plot midpoint, with outer padding for ticks and start labels.</td></tr>
        </tbody>
      </table>
    </div>
    <p class="guide-prose">
      <a href="https://github.com/jingcai86/modern-charts/wiki/AutoSize" target="_blank" rel="noopener">AutoSize Wiki reference</a>
      · <a href="#/guide/layers">Layers guide</a>
    </p>
  `;

  const referenceGrid = document.createElement('div');
  referenceGrid.className = 'auto-size-reference-grid';
  referenceGrid.append(layout, positioning);

  container.append(comparison, configComparison, tickComparison, demo, calculations, flow, referenceGrid);

  const chartSelect = demo.querySelector<HTMLSelectElement>('#auto-size-chart')!;
  const widthInput = demo.querySelector<HTMLInputElement>('#auto-size-width')!;
  const heightInput = demo.querySelector<HTMLInputElement>('#auto-size-height')!;
  const widthValue = demo.querySelector('#auto-size-width-value')!;
  const heightValue = demo.querySelector('#auto-size-height-value')!;
  const autoSizeToggle = demo.querySelector<HTMLInputElement>('#auto-size-toggle')!;
  const legendPosSelect = demo.querySelector<HTMLSelectElement>('#auto-size-legend-pos')!;
  const legendWrapToggle = demo.querySelector<HTMLInputElement>('#auto-size-legend-wrap')!;
  const titleToggle = demo.querySelector<HTMLInputElement>('#auto-size-title-toggle')!;
  const stage = demo.querySelector<HTMLElement>('#auto-size-stage')!;
  const readout = demo.querySelector('#auto-size-dimensions')!;

  const resizeStage = () => {
    stage.style.width = widthInput.value + 'px';
    stage.style.height = heightInput.value + 'px';
    widthValue.textContent = widthInput.value + ' px';
    heightValue.textContent = heightInput.value + ' px';
    widthInput.setAttribute('aria-valuetext', widthValue.textContent);
    heightInput.setAttribute('aria-valuetext', heightValue.textContent);
  };
  widthInput.addEventListener('input', resizeStage);
  heightInput.addEventListener('input', resizeStage);
  resizeStage();

  const charts: MCBaseChart<any>[] = [];
  let entry: ChartCatalogEntry = PIE_CHART_ENTRY;
  let sizing: SizingConfig = {
    autoSize: true,
    legend: { position: 'bottom-center', wrap: true, enabled: true }
  };

  const renderPlotBounds = (ctx: ChartRenderContext) => {
    const { width, height, innerWidth, innerHeight, margin } = ctx;
    const isAuto = charts[0]?.autoSize === true;
    const modeTag = isAuto ? 'Dynamic (autoSize: true)' : 'Frozen (#frozenLayout)';
    const radialNote =
      entry.id === 'pie'
        ? ` · Donut R=${Math.max(30, Math.min(innerWidth, innerHeight) / 2 - 16)} px · Center (${Math.round(margin.left + innerWidth / 2)}, ${Math.round(margin.top + innerHeight / 2)})`
        : '';
    const measurement =
      `${modeTag} · SVG ${width} × ${height} · Plot ${innerWidth} × ${innerHeight} · ` +
      `Margins ${margin.top}/${margin.right}/${margin.bottom}/${margin.left} px${radialNote}`;
    if (readout.textContent !== measurement) readout.textContent = measurement;

    const outline = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    outline.setAttribute('width', String(innerWidth));
    outline.setAttribute('height', String(innerHeight));
    outline.setAttribute('fill', 'none');
    outline.setAttribute('stroke', isAuto ? '#187053' : '#b45309');
    outline.setAttribute('stroke-dasharray', '4 3');
    outline.setAttribute('vector-effect', 'non-scaling-stroke');
    outline.setAttribute('pointer-events', 'none');
    outline.setAttribute('aria-hidden', 'true');
    return outline;
  };

  const syncControlsFromSizing = () => {
    autoSizeToggle.checked = sizing.autoSize === true;
    const leg = typeof sizing.legend === 'object' ? sizing.legend : undefined;
    if (sizing.legend === false || leg?.enabled === false) {
      legendPosSelect.value = 'off';
    } else {
      legendPosSelect.value = getLegendPositionOption(leg?.position, entry.id === 'heatmap' ? leg?.align : undefined);
    }
    legendWrapToggle.checked = leg?.wrap !== false;
    titleToggle.checked = Boolean(sizing.title);
  };

  const applySizing = () => {
    const baseConfig =
      entry === BAR_CHART_ENTRY
        ? workedBarConfig
        : entry === PIE_CHART_ENTRY
        ? workedPieConfig
        : entry.createDefaultConfig(themeMode);
    const baseLegend =
      typeof baseConfig.legend === 'object' && baseConfig.legend !== null
        ? baseConfig.legend
        : {};
    const mergedLegend =
      sizing.legend === false
        ? { ...baseLegend, enabled: false }
        : typeof sizing.legend === 'object' && sizing.legend !== null
        ? { ...baseLegend, ...sizing.legend }
        : baseConfig.legend;

    charts[0].setConfig({
      ...baseConfig,
      width: sizing.width,
      height: sizing.height,
      margin: sizing.margin ?? baseConfig.margin,
      title: sizing.title ?? undefined,
      legend: mergedLegend,
      autoSize: sizing.autoSize === true,
      animate: false,
      isInteractive: false,
      themeMode,
      palette: getGlobalPalette()
    });
  };

  const editor = createLiveConfigEditor({
    title: 'Chart sizing & legend',
    initialConfig: sizing,
    hint: 'Toggle autoSize, legend.position, legend.wrap, legend.enabled, title, or explicit width/height/margin.',
    onConfigChange(nextSizing) {
      sizing = nextSizing;
      syncControlsFromSizing();
      applySizing();
    }
  });
  demo.querySelector('#auto-size-editor')!.append(editor.element);

  const pushSizingFromControls = (event: Event) => {
    const previousLegend = typeof sizing.legend === 'object' ? sizing.legend : undefined;
    const enabled = legendPosSelect.value !== 'off';
    const nextLegend = {
      ...previousLegend,
      ...(enabled && event.currentTarget === legendPosSelect
        ? { position: legendPosSelect.value as LegendPosition }
        : {}),
      wrap: legendWrapToggle.checked,
      enabled
    };
    const next: SizingConfig = {
      ...sizing,
      autoSize: autoSizeToggle.checked,
      legend: nextLegend
    };
    if (titleToggle.checked) {
      next.title = entry === PIE_CHART_ENTRY ? 'Regional Share' : 'Quarterly Sales';
    } else {
      delete next.title;
    }
    if (autoSizeToggle.checked) {
      delete next.margin;
    }
    sizing = next;
    editor.syncConfig(next);
    applySizing();
  };

  autoSizeToggle.addEventListener('change', pushSizingFromControls);
  legendPosSelect.addEventListener('change', pushSizingFromControls);
  legendWrapToggle.addEventListener('change', pushSizingFromControls);
  titleToggle.addEventListener('change', pushSizingFromControls);

  const mountChart = (nextEntry: ChartCatalogEntry) => {
    entry = nextEntry;
    const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
    const boundsLayer = document.createElement('mc-custom-layer') as MCCustomLayer;
    boundsLayer.setAttribute('name', 'plot-bounds');
    boundsLayer.renderer = renderPlotBounds;
    chart.append(boundsLayer);
    chart.setAttribute('data-defer-initial-render', '');
    charts[0] = chart;
    syncControlsFromSizing();
    stage.replaceChildren(chart);
    applySizing();
    chart.removeAttribute('data-defer-initial-render');
    chart.render();
  };

  for (const option of CHART_CATALOG) {
    const element = document.createElement('option');
    element.value = option.id;
    element.textContent = option.title;
    chartSelect.append(element);
  }
  chartSelect.value = entry.id;
  const loadChart = createGuideChartLoader(stage);
  chartSelect.addEventListener('change', () => {
    const nextEntry = CHART_CATALOG.find((option) => option.id === chartSelect.value);
    if (nextEntry) {
      void loadChart(nextEntry.id, () => mountChart(nextEntry), () => {
        chartSelect.value = entry.id;
      });
    }
  });

  mountChart(entry);
  return charts;
}
