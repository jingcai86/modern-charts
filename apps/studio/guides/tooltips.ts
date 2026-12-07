import type { MCBaseChart, ThemeModePreference } from '../../../src/index';
import { createFeatureGuideBootstrap } from './bootstrap-code';
import { appendBuiltInTooltipExamples } from './tooltips-built-in-examples';
import { appendCustomTooltipSlot } from './tooltips-custom-slot';

export { DashboardTooltipElement } from './tooltips-custom-slot';

export function renderTooltipsGuide(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  const bootstrap = createFeatureGuideBootstrap({ tooltip: true });

  // Architecture & CSS ::part() Reference Card
  const intro = document.createElement('section');
  intro.className = 'panel-card guide-section';
  intro.innerHTML = `
    <h2 class="guide-section-title">How Unified <code>&lt;mc-tooltip&gt;</code> Works</h2>
    <p class="guide-prose">
      Every chart in <code>modern-charts</code> (all 18 chart components) shares a unified
      <code>&lt;mc-tooltip&gt;</code> Web Component. By default (<code>features.tooltip: true</code>),
      registration lazy-loads the built-in tooltip renderer as a separate chunk, and each interactive chart mounts
      one item <code>&lt;mc-tooltip&gt;</code> and one dedicated legend <code>&lt;mc-tooltip&gt;</code> inside its Shadow DOM —
      reusing them in-place on pointer hover and keyboard focus.
    </p>
    <p class="guide-prose">
      Pass <code>registerModernCharts({ features: { tooltip: false } })</code> (or a per-chart registrar such as
      <code>registerBarChart({ features: { tooltip: false } })</code>) to skip downloading and mounting the chart-owned
      <code>&lt;mc-tooltip&gt;</code> elements while keeping chart interactions and tooltip events active. Mount caller-owned
      tooltip markup or a custom element in <code>slot="tooltip"</code> (for example
      <code>&lt;dashboard-tooltip slot="tooltip"&gt;&lt;/dashboard-tooltip&gt;</code>) to render your own tooltip UI.
      Item and legend requests are distinguished via <code>payload.target</code> (<code>'item' | 'legend'</code>),
      the <code>target</code> argument passed to custom <code>hide(target)</code> methods, and separate
      <code>mc-tooltip-show</code> / <code>mc-tooltip-hide</code> vs.
      <code>mc-legend-tooltip-show</code> / <code>mc-legend-tooltip-hide</code> events.
      See the <a href="#/guide/bootstrapping">Feature Bootstrapping &amp; Lazy Loading guide</a>.
    </p>
    <div class="guide-table-wrap">
      <table class="guide-table">
        <thead>
          <tr>
            <th>CSS Shadow Part</th>
            <th>Target Element</th>
            <th>Common Customizations</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>::part(tooltip)</code></td>
            <td>Outer tooltip surface container</td>
            <td><code>background</code>, <code>border</code>, <code>border-radius</code>, <code>box-shadow</code>, <code>padding</code>, <code>backdrop-filter</code></td>
          </tr>
          <tr>
            <td><code>::part(tooltip-header)</code></td>
            <td>Header / category / title line</td>
            <td><code>color</code>, <code>font-size</code>, <code>text-transform</code>, <code>border-bottom</code></td>
          </tr>
          <tr>
            <td><code>::part(tooltip-body)</code></td>
            <td>Body stack holding metric rows</td>
            <td><code>gap</code>, <code>font-family</code></td>
          </tr>
          <tr>
            <td><code>::part(tooltip-row)</code></td>
            <td>Single metric row (flex container)</td>
            <td><code>justify-content</code>, <code>padding</code>, <code>border-bottom</code></td>
          </tr>
          <tr>
            <td><code>::part(tooltip-swatch)</code></td>
            <td>Series color dot indicator</td>
            <td><code>width</code>, <code>height</code>, <code>border-radius</code> (e.g. square badge)</td>
          </tr>
          <tr>
            <td><code>::part(tooltip-label)</code></td>
            <td>Metric / series label text</td>
            <td><code>color</code>, <code>opacity</code>, <code>font-weight</code></td>
          </tr>
          <tr>
            <td><code>::part(tooltip-value)</code></td>
            <td>Formatted numeric value</td>
            <td><code>color</code>, <code>font-size</code>, <code>font-variant-numeric</code></td>
          </tr>
          <tr>
            <td><code>::part(tooltip-badge)</code></td>
            <td>Threshold / warning callout badge</td>
            <td><code>background</code>, <code>color</code>, <code>border-radius</code>, <code>padding</code></td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
  container.appendChild(intro);

  const builtInCharts = appendBuiltInTooltipExamples(container, themeMode);
  const slotChart = appendCustomTooltipSlot(container, themeMode, bootstrap);

  // Section 6: TooltipConfig & TooltipPayload Reference Table
  const apiRef = document.createElement('section');
  apiRef.className = 'panel-card guide-section';
  apiRef.innerHTML = `
    <h2 class="guide-section-title">API Reference: <code>TooltipConfig</code> &amp; <code>TooltipPayload</code></h2>
    <div class="guide-table-wrap">
      <table class="guide-table">
        <thead>
          <tr>
            <th>Option / Field</th>
            <th>Type</th>
            <th>Default</th>
            <th>Description</th>
          </tr>
        </thead>
        <tbody>
          <tr><td><code>features.tooltip</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Bootstrap flag on <code>registerModernCharts()</code> / <code>register*Chart()</code>. Set <code>false</code> to skip downloading and mounting the built-in <code>&lt;mc-tooltip&gt;</code> implementation.</td></tr>
          <tr><td><code>slot="tooltip"</code></td><td><code>HTML slot</code></td><td>—</td><td>Public named slot inside every chart container for caller-owned tooltip markup or a custom element receiving <code>show(payload, ...)</code> / <code>hide(target)</code> and tooltip events.</td></tr>
          <tr><td><code>payload.target</code></td><td><code>'item' | 'legend'</code></td><td>—</td><td>Distinguishes chart item tooltip requests (<code>'item'</code>) from legend tooltip requests (<code>'legend'</code>). Also passed to custom <code>hide(target)</code> and <code>mc-*-tooltip-hide</code> event <code>detail.target</code>.</td></tr>
          <tr><td><code>tooltip.enabled</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Show or hide the unified chart tooltip singleton.</td></tr>
          <tr><td><code>tooltip.position</code></td><td><code>'item' | 'follow'</code></td><td>Per-chart default</td><td>Anchor cleanly above/below active items (<code>'item'</code>) or follow the pointer (<code>'follow'</code>). Keyboard focus always uses <code>'item'</code>.</td></tr>
          <tr><td><code>tooltip.anchorGap</code></td><td><code>number</code></td><td><code>10</code></td><td>Pixel gap between the anchored item and tooltip surface in <code>'item'</code> mode (overridden when <code>tooltip.offsetY</code> is set).</td></tr>
          <tr><td><code>tooltip.offsetX / offsetY</code></td><td><code>number</code></td><td><code>0 / anchorGap</code> (<code>'item'</code>), <code>14</code> (<code>'follow'</code>)</td><td>In <code>'item'</code> mode, <code>offsetX</code> shifts horizontally from the item center (positive right, negative left) and <code>offsetY</code> overrides <code>anchorGap</code>. In <code>'follow'</code> mode, sets horizontal and vertical pixel offsets from the cursor.</td></tr>
          <tr><td><code>tooltip.className</code></td><td><code>string</code></td><td>—</td><td>Extra CSS class name(s) applied to the internal <code>&lt;mc-tooltip&gt;</code> host.</td></tr>
          <tr><td><code>tooltip.formatter</code></td><td><code>(payload) =&gt; string | null</code></td><td>—</td><td>Returns custom HTML/text string (or <code>null</code> to suppress).</td></tr>
          <tr><td><code>tooltip.renderer</code></td><td><code>(payload, defaultRender) =&gt; Node | string | null</code></td><td>—</td><td>Full DOM renderer; call <code>defaultRender()</code> to extend default structured markup.</td></tr>
          <tr><td><code>TooltipPayload</code></td><td><code>object</code></td><td>—</td><td>Provides <code>chartType</code>, <code>target</code> (<code>'item' | 'legend'</code>), <code>title</code>, <code>label</code>, <code>seriesId</code>, <code>category</code>, <code>value</code>, <code>formattedValue</code>, <code>color</code>, <code>percentage</code>, <code>badge</code>, <code>items[]</code>, <code>threshold</code>, <code>datum</code>, <code>data</code>, <code>positionMode</code>, <code>source</code>, <code>clientX</code>, <code>clientY</code>, and <code>anchor</code>.</td></tr>
        </tbody>
      </table>
    </div>
  `;
  container.appendChild(apiRef);

  return [...builtInCharts, slotChart];
}
