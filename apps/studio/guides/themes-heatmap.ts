import type { ChartConfig, HeatmapRow, MCHeatmapChart, ThemeModePreference } from '../../../src/index';
import { getGlobalPalette } from '../state/theme';
import { guideCallback } from './callback-source';
import { createLiveConfigEditor } from './shared';

export function appendHeatmapColorsExample(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCHeatmapChart {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.id = 'guide-heatmap-colors';
  section.innerHTML = `
    <h2 class="panel-title">Example 5: Heatmap Color Ramps</h2>
    <p class="guide-prose">
      In the <a href="#/chart/heatmap">Heatmap playground</a>, <strong>Active palette</strong>
      uses <code>colorScheme: 'theme'</code>. Choose <strong>Custom colors</strong> to edit
      the callback in <strong>Web Component HTML Markup</strong>, then select <strong>Run callback edits</strong>.
      The callback receives the color count from <code>legend.steps</code>, which defaults to 10.
    </p>
    <p class="guide-prose">Older named ramps now use the active palette. To keep a fixed ramp, return its colors from a callback.</p>
    <p class="guide-prose">
      This example returns three colors for five blocks, so Heatmap repeats the first and last colors.
      Extra colors are trimmed. Set <code>colorRampAdjust</code> to <code>'start'</code>, <code>'end'</code>,
      or <code>'both'</code> to choose where the adjustment happens. Both is the default, with any odd
      remainder handled at the end. Switch <code>legend.type</code> to <code>'continuous'</code> to use the
      fitted colors as gradient stops.
    </p>
    <div class="guide-example-grid">
      <div class="guide-chart-stage"></div>
      <div class="guide-heatmap-colors-editor"></div>
    </div>
  `;
  container.appendChild(section);

  const chart = document.createElement('mc-heatmap-chart') as MCHeatmapChart;
  section.querySelector('.guide-chart-stage')!.appendChild(chart);

  const initialConfig: ChartConfig<HeatmapRow[]> = {
    title: 'API load (%)',
    autoSize: true,
    animate: false,
    colorScheme: guideCallback(() => ['#18365c', '#207c80', '#f8d477']),
    colorRampAdjust: 'both',
    legend: { type: 'discrete', min: 0, max: 100, steps: 5 },
    data: [
      { id: 'Mon', data: [{ x: '09:00', y: 10 }, { x: '12:00', y: 50 }, { x: '15:00', y: 95 }] },
      { id: 'Tue', data: [{ x: '09:00', y: 30 }, { x: '12:00', y: 70 }, { x: '15:00', y: 85 }] }
    ]
  };
  const applyConfig = (config: ChartConfig<HeatmapRow[]>) => {
    chart.setConfig({ themeMode, palette: getGlobalPalette(), ...config });
  };
  applyConfig(initialConfig);

  const editor = createLiveConfigEditor({
    title: 'Heatmap Colors',
    initialConfig,
    hint: 'Try adding or removing colors, changing the count, or setting colorScheme to theme.',
    onConfigChange: applyConfig,
    onReset: () => {
      applyConfig(initialConfig);
      editor.syncConfig(initialConfig);
    }
  });
  section.querySelector('.guide-heatmap-colors-editor')!.appendChild(editor.element);
  return chart;
}
