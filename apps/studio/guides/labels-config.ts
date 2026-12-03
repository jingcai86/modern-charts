import type {
  ChartConfig,
  LabelDescriptor,
  MCBaseChart,
  PieDatum,
  ThemeModePreference
} from '../../../src/index';
import { getGlobalPalette } from '../state/theme';
import { guideCallback } from './callback-source';
import { appendLabelConfigReference } from './labels-config-reference';
import { createCodeBlock, createLiveConfigEditor } from './shared';

const chartSetup = `import { registerPieChart } from 'modern-charts/pie';

await registerPieChart();

const chart = document.createElement('mc-pie-chart');
chart.style.height = '380px';
document.body.appendChild(chart);`;

const initialConfig: ChartConfig<PieDatum[]> = {
  autoSize: true,
  innerRadius: 0.56,
  padAngle: 0.03,
  enableArcLinkLabels: false,
  legend: false,
  data: [
    { id: 'Design', value: 280 },
    { id: 'Build', value: 460 },
    { id: 'Test', value: 260 }
  ],
  labels: [
    {
      target: 'arc',
      formatter: '{{label}} · {{text}}',
      fontSize: 12,
      color: '#ffffff',
      background: '#1e293b',
      borderRadius: 5,
      padding: { top: 3, right: 7, bottom: 3, left: 7 }
    },
    {
      target: 'center',
      formatter: guideCallback((_text: string, { datum }: LabelDescriptor) => {
        const { totalLabel, formattedTotal } = datum as { totalLabel: string; formattedTotal: string };
        return `${totalLabel}\n${formattedTotal}`;
      }, undefined, '(_text, { datum }) => `${datum.totalLabel}\\n${datum.formattedTotal}`'),
      fontSize: 20,
      fontWeight: 700,
      color: '#075985',
      background: '#e0f2fe',
      borderRadius: 8,
      padding: { top: 6, right: 12, bottom: 6, left: 12 }
    }
  ]
};

export function renderLabelsConfigGuide(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  const card = document.createElement('section');
  card.className = 'panel-card guide-section';
  card.innerHTML = `
    <h2 class="panel-title">Edit donut labels with config</h2>
    <p class="guide-prose">
      Give each label target its own entry in <code>chart.config.labels</code>.
      The <code>arc</code> formatter combines the slice name and percentage. The <code>center</code>
      callback reads the formatted total from the label's data.
    </p>
    <div class="guide-example-grid">
      <div class="guide-chart-stage" data-config-labels-chart></div>
      <div data-config-labels-editor></div>
    </div>
    <details>
      <summary>Run outside Studio</summary>
      <p class="guide-prose">Copy this setup, then append the config from the editor.</p>
    </details>
  `;

  const chart = document.createElement('mc-pie-chart') as MCBaseChart<PieDatum[]>;
  const applyConfig = (config: ChartConfig<PieDatum[]>) => chart.setConfig({
    data: [],
    themeMode,
    palette: getGlobalPalette(),
    ...config
  });
  applyConfig(initialConfig);
  card.querySelector('[data-config-labels-chart]')!.append(chart);

  const editor = createLiveConfigEditor({
    title: 'Donut label config',
    initialConfig,
    hint: 'Change a slice value to update the total and percentages. Edit a formatter, font size, or padding to change the labels.',
    onConfigChange: applyConfig,
    onReset: () => {
      applyConfig(initialConfig);
      editor.syncConfig(initialConfig);
    }
  });
  card.querySelector('[data-config-labels-editor]')!.append(editor.element);
  card.querySelector('details')!.append(createCodeBlock(chartSetup, 'Chart setup'));
  container.append(card);
  appendLabelConfigReference(container);
  return [chart];
}
