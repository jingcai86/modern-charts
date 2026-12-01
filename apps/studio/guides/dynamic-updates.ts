import type { MCBaseChart, ThemeModePreference } from '../../../src/index';
import { appendBatchedConfigExample } from './dynamic-updates-batch';
import { appendStreamingLineExample } from './dynamic-updates-stream';
import { appendDynamicTabsExample } from './dynamic-updates-tabs';
import { createCodeBlock } from './shared';

export function renderDynamicUpdatesGuide(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  // Intro
  const intro = document.createElement('section');
  intro.className = 'panel-card guide-section';
  intro.innerHTML = `
    <h2 class="panel-title">Dynamic Data Updates &amp; Runtime Chart Updates</h2>
    <p class="guide-prose">
      Every <code>&lt;mc-*-chart&gt;</code> element supports live post-render updates without unmounting or recreating
      the Web Component. Understanding how property assignments, <code>setConfig()</code>, attributes, and animations
      interact ensures silky-smooth dashboards and real-time streams.
    </p>
    <div class="guide-pillars-grid">
      <div class="guide-pillar-card">
        <h3>1. Immutable Assignment vs. In-Place Mutation</h3>
        <p>Assigning <code>chart.data = newData</code> or <code>chart.config = { ... }</code> triggers an immediate re-render. In-place array mutations (like <code>arr.push(...)</code>) are <strong>not</strong> auto-observed — assign a new reference or call <code>chart.render()</code>.</p>
      </div>
      <div class="guide-pillar-card">
        <h3>2. Batching Runtime Changes</h3>
        <p>When updating multiple options (data, palette, legend, layout) together, pass a single object to <code>chart.setConfig({ ... })</code> so the chart computes layout and renders strictly <strong>once</strong>.</p>
      </div>
      <div class="guide-pillar-card">
        <h3>3. High-Frequency Feeds &amp; State</h3>
        <p>For 1s+ dashboards keep animations on; for rapid sub-second feeds set <code>animate: false</code> to skip transition timers. Active tooltips dismiss cleanly and <code>chart.data = null</code> switches to <code>:state(empty)</code>.</p>
      </div>
    </div>
  `;
  container.appendChild(intro);

  const streamChart = appendStreamingLineExample(container, themeMode);
  const tabCharts = appendDynamicTabsExample(container, themeMode);
  const batchChart = appendBatchedConfigExample(container, themeMode);

  // Section 4: Framework Integration (React & Vue 3) + Performance & State Behavior
  const fwCard = document.createElement('section');
  fwCard.className = 'panel-card guide-section';
  fwCard.innerHTML = `
    <h2 class="panel-title">Attributes vs. Properties, Performance Tips &amp; Framework Snippets</h2>
    <div class="guide-table-wrap" style="margin-bottom:14px;">
      <table class="guide-table">
        <thead>
          <tr>
            <th>Topic</th>
            <th>Recommended Pattern</th>
          </tr>
        </thead>
        <tbody>
          <tr><td><strong>HTML Attributes vs. JS Properties</strong></td><td>Simple strings/booleans work via HTML attributes (<code>palette="bootstrap"</code>, <code>tooltip-position="item"</code>). Arrays, objects, and callbacks (<code>data</code>, <code>config</code>, <code>tooltip.formatter</code>) should always be passed via JS properties or <code>setConfig()</code> to avoid JSON serialization overhead.</td></tr>
          <tr><td><strong>Batching Multiple Changes</strong></td><td>Prefer one <code>chart.setConfig({ ...prev, data, palette, groupMode })</code> call over setting 4 separate attributes/properties sequentially (each attribute mutation triggers its own <code>render()</code>).</td></tr>
          <tr><td><strong>High-Frequency Feeds</strong></td><td>Set <code>animate: false</code> and pass sliced immutable arrays (<code>[...pts, next].slice(-N)</code>) for smooth 10–60fps updates.</td></tr>
          <tr><td><strong>Tooltips, Focus &amp; Empty States</strong></td><td>Re-rendering rebuilds SVG layers cleanly. Setting <code>chart.data = null</code> clears the plot and toggles CSS custom state <code>:state(empty)</code> (ideal for loading skeletons or empty placeholders).</td></tr>
        </tbody>
      </table>
    </div>
    <div class="guide-example-grid" id="guide-dyn-fw-snippets"></div>
  `;
  container.appendChild(fwCard);

  const fwGrid = fwCard.querySelector('#guide-dyn-fw-snippets') as HTMLElement;
  fwGrid.appendChild(
    createCodeBlock(
      `
// React 18 / 19 reactive wrapper
import { useEffect, useRef } from 'react';
import 'modern-charts/bar';

export function RevenueBarChart({ data, groupMode }: { data: any[]; groupMode: 'grouped' | 'stacked' }) {
  const ref = useRef<any>(null);

  useEffect(() => {
    if (!ref.current) return;
    // Batched into a single render pass whenever props change
    ref.current.setConfig({
      data,
      indexBy: 'quarter',
      keys: ['Cloud', 'Edge'],
      groupMode,
      autoSize: true
    });
  }, [data, groupMode]);

  return <mc-bar-chart ref={ref} style={{ height: 340, display: 'block' }} />;
}
      `,
      'React Reactive Integration'
    )
  );
  fwGrid.appendChild(
    createCodeBlock(
      `
<!-- Vue 3 Composition API reactive wrapper -->
<script setup lang="ts">
import { ref, watchEffect } from 'vue';
import 'modern-charts/line';

const props = defineProps<{ series: any[]; animate?: boolean }>();
const chartEl = ref<any>(null);

watchEffect(() => {
  if (!chartEl.value) return;
  chartEl.value.setConfig({
    data: props.series,
    animate: props.animate ?? false,
    autoSize: true
  });
});
</script>

<template>
  <mc-line-chart ref="chartEl" style="display: block; height: 340px" />
</template>
      `,
      'Vue 3 Reactive Integration'
    )
  );

  return [streamChart, ...tabCharts, batchChart];
}
