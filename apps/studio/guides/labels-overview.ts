import type { BarDatum, ChartConfig, MCBaseChart, ThemeModePreference } from '../../../src/index';
import { createLiveConfigEditor } from './shared';

const barConfig: ChartConfig<BarDatum[]> = {
  autoSize: true,
  data: [{ category: 'Sales', value: 84 }],
  keys: ['value'],
  colors: ['#4338ca'],
  barMaxWidth: 144,
  enableLabels: true,
  layers: ['bars', 'labels'],
  label: {
    target: 'data',
    formatter: '{{text}} units',
    color: '#ffffff',
    fontSize: 16
  }
};

export function renderLabelsOverview(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<BarDatum[]> {
  const architecture = document.createElement('section');
  architecture.className = 'panel-card guide-section';
  architecture.innerHTML = `
    <h2 class="panel-title">Universal Label Architecture (<code>&lt;mc-label&gt;</code>)</h2>
    <div>
      <p class="guide-prose">The shared label engine formats and lays out text across chart types.</p>
      <p class="guide-prose">
        It uses <code>@chenglou/pretext</code> to measure text on a canvas and calculate line breaks before rendering,
        helping avoid forced layout reflows.
      </p>
      <p class="guide-prose">Choose an SVG label, rich HTML, or a custom renderer.</p>
    </div>
    <div class="guide-pillars-grid">
      <div class="guide-pillar-card">
        <h3>SVG Mode (<code>'svg'</code>)</h3>
        <p>Renders crisp SVG <code>&lt;text&gt;</code>/<code>&lt;tspan&gt;</code> with automatic Pretext line wrapping, custom <code>formatter</code> strings/functions, backgrounds, and padding.</p>
      </div>
      <div class="guide-pillar-card">
        <h3>Rich HTML Mode (<code>'foreignObject'</code>)</h3>
        <p>Renders Pretext-sized SVG <code>&lt;foreignObject&gt;</code> HTML pills with inline SVG icons (<code>icon</code>, <code>iconPosition</code>) and custom <code>templateHtml</code>.</p>
      </div>
      <div class="guide-pillar-card">
        <h3>Custom Renderer (<code>labelRenderer</code>)</h3>
        <p>Take complete programmatic control via <code>(descriptor, measured, defaultRender) =&gt; SVGElement | HTMLElement</code> with exact Pretext dimensions pre-computed for you.</p>
      </div>
    </div>
  `;

  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.innerHTML = `
    <h2 class="panel-title">Label inside a bar</h2>
    <div class="guide-example-grid">
      <div class="guide-chart-stage"></div>
    </div>
  `;
  const chart = document.createElement('mc-bar-chart') as MCBaseChart<BarDatum[]>;
  const applyConfig = (config: ChartConfig<BarDatum[]>) => chart.setConfig({ themeMode, ...config });
  applyConfig(barConfig);
  section.querySelector('.guide-chart-stage')!.append(chart);

  const editor = createLiveConfigEditor({
    title: 'Bar label config',
    initialConfig: barConfig,
    hint: 'Edit the formatter or color to change the label.',
    onConfigChange: applyConfig
  });
  section.querySelector('.guide-example-grid')!.append(editor.element);

  container.append(architecture, section);
  return chart;
}
