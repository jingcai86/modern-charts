import type { MCBaseChart, ThemeModePreference } from '../../../src/index';
import { getGlobalPalette } from '../state/theme';
import { createCodeBlock } from './shared';

const streamDelay = 450;

const chartMarkup = `
<mc-bar-chart
  id="html-stream-chart"
  auto-size
  style="height: 380px"
  chart-title="Quarterly Sales"
  index-by="quarter"
  keys="Sales"
  data='[
    {"quarter": "Q1", "Sales": 44},
    {"quarter": "Q2", "Sales": 82},
    {"quarter": "Q3", "Sales": 56},
    {"quarter": "Q4", "Sales": 93}
  ]'
>
  <mc-chart-layer name="grid"></mc-chart-layer>
</mc-bar-chart>`;

const layerMarkup = `
  <mc-chart-layer name="axes"></mc-chart-layer>
  <mc-chart-layer name="bars"></mc-chart-layer>
  <mc-custom-layer name="sales-target">
    <template>
      <line data-y="60" stroke="#e11d48" stroke-dasharray="5 4"></line>
      <mc-label text="Sales target: 60" data-x="98%" data-y="64"
        anchor="end" color="#fff" bg-color="#be123c" padding="4"
        border-radius="4"></mc-label>
    </template>
  </mc-custom-layer>`;

const exampleCode = `${chartMarkup}
<button type="button" id="stream-html-layers">Stream HTML Layers</button>

<!-- Three complete layer fragments, in the order they arrive. -->
<template id="html-layer-fragments">${layerMarkup}
</template>

<script type="module">
  import { registerBarChart } from 'modern-charts/bar';

  await registerBarChart();

  const chart = document.getElementById('html-stream-chart');
  const fragments = document.getElementById('html-layer-fragments');
  const button = document.getElementById('stream-html-layers');
  const grid = chart.firstElementChild;

  chart.append(document.importNode(fragments.content, true));

  button.addEventListener('click', async () => {
    button.disabled = true;
    chart.replaceChildren(grid);
    try {
      for (const layer of fragments.content.children) {
        await new Promise(resolve => setTimeout(resolve, ${streamDelay}));
        if (!chart.isConnected) return;
        chart.append(document.importNode(layer, true));
      }
    } finally {
      button.disabled = false;
    }
  });
</script>`;

export function appendHtmlLayerExample(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any> {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">Stream Layers from HTML</h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          Start with a direct <code>&lt;mc-chart-layer&gt;</code> child and leave <code>chart.config.layers</code> unset.
          Append complete, trusted layer elements as they arrive from a server or AI tool. The mounted chart draws them in child order.
        </p>
        <p class="guide-prose" style="margin:4px 0 0;">
          The preview starts with all layers visible. Click Stream HTML Layers to replay their arrival from a template.
          The replay starts with the grid, then adds the axes, bars, and sales target.
          When the layer list is already available in JavaScript, call <code>chart.streamLayers(layers, 300)</code> to reveal it one layer at a time.
        </p>
      </div>
      <div class="guide-controls-row">
        <button type="button" id="stream-html-layers" class="btn-primary">Stream HTML Layers</button>
      </div>
    </div>
    <div class="guide-example-grid">
      <div class="guide-chart-stage">${chartMarkup}</div>
    </div>
    <template>${layerMarkup}</template>
  `;
  const chart = section.querySelector<MCBaseChart<any>>('mc-bar-chart')!;
  chart.style.height = '100%';
  chart.setConfig({ themeMode, palette: getGlobalPalette() });

  const fragments = section.querySelector('template')!;
  const button = section.querySelector<HTMLButtonElement>('#stream-html-layers')!;
  const grid = chart.firstElementChild!;
  chart.append(document.importNode(fragments.content, true));

  button.addEventListener('click', async () => {
    button.disabled = true;
    chart.replaceChildren(grid);
    try {
      for (const layer of fragments.content.children) {
        await new Promise(resolve => setTimeout(resolve, streamDelay));
        if (!chart.isConnected) return;
        chart.append(document.importNode(layer, true));
      }
    } finally {
      button.disabled = false;
    }
  });

  section.querySelector('.guide-example-grid')!.append(
    createCodeBlock(exampleCode, 'HTML Layers and Streaming Code')
  );
  container.append(section);
  return chart;
}
