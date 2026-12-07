import { guideInstructionTitle } from './guide-instructions';
import type {
  BarDatum,
  ChartConfig,
  ChartRenderContext,
  MCBaseChart,
  ThemeModePreference
} from '../../../src/index';
import { getGlobalPalette } from '../state/theme';
import { formatGuideConfigAssignment } from './callback-config';
import { guideCallback } from './callback-source';
import { createCodeBlock } from './shared';

const gridValues = [25, 50, 75];
const gridColor = '#818cf8';
const gridDash = '5 4';

const chartConfig = {
  title: 'Quarterly Sales',
  autoSize: true,
  animate: false,
  indexBy: 'quarter',
  keys: ['Sales'],
  yScale: { min: 0, max: 100 },
  data: [
    { quarter: 'Q1', Sales: 44 },
    { quarter: 'Q2', Sales: 82 },
    { quarter: 'Q3', Sales: 56 },
    { quarter: 'Q4', Sales: 93 }
  ]
} satisfies ChartConfig<BarDatum[]>;

const renderGrid = guideCallback(function renderGrid(ctx: ChartRenderContext<BarDatum[]>) {
  if (!ctx.yScale) return;

  for (const value of gridValues) {
    const y = ctx.yScale(value);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', '0');
    line.setAttribute('x2', String(ctx.innerWidth));
    line.setAttribute('y1', String(y));
    line.setAttribute('y2', String(y));
    line.setAttribute('stroke', gridColor);
    line.setAttribute('stroke-dasharray', gridDash);
    ctx.layerGroup.append(line);
  }
});

const callbackConfig: ChartConfig<BarDatum[]> = {
  ...chartConfig,
  layers: [{ name: 'custom-grid', render: renderGrid }, 'axes', 'bars']
};

const registrationCode = `import { registerBarChart } from 'modern-charts/bar';

await registerBarChart();`;

const callbackCode = `${registrationCode}

const gridValues = [${gridValues.join(', ')}];
const gridColor = '${gridColor}';
const gridDash = '${gridDash}';

const chart = document.createElement('mc-bar-chart');
chart.style.height = '380px';
${formatGuideConfigAssignment(callbackConfig)}
document.body.append(chart);`;

const gridLines = gridValues.map(value => `
      <line data-y="${value}" data-x1="0%" data-x2="100%"
        stroke="${gridColor}" stroke-dasharray="${gridDash}"></line>`).join('');

const markup = `<mc-bar-chart
  id="guide-grid-markup"
  style="height: 380px"
  config='${JSON.stringify(chartConfig, null, 2).replaceAll('\n', '\n  ')}'
>
  <mc-custom-layer name="custom-grid">
    <template>${gridLines}
    </template>
  </mc-custom-layer>
  <mc-chart-layer name="axes"></mc-chart-layer>
  <mc-chart-layer name="bars"></mc-chart-layer>
</mc-bar-chart>`;

const markupCode = `${markup}

<script type="module">
${registrationCode.split('\n').map(line => line ? `  ${line}` : line).join('\n')}
</script>`;

export function appendLayerReplacementExample(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<BarDatum[]>[] {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  const columnStyle = 'display: grid; grid-template-rows: subgrid; grid-row: span 3; min-inline-size: 0;';
  section.innerHTML = `
    <h2 class="panel-title">Replace a Built-in Layer in Paint Order</h2>
    <p class="guide-prose">Layers paint back to front in the exact order listed—put your custom renderer in the built-in layer’s slot in <code>chart.config.layers</code>, or place <code>&lt;mc-custom-layer&gt;</code> in that child position in HTML. Both charts place a custom dashed grid first (at 25, 50, and 75) so it stays behind <code>axes</code> and <code>bars</code>.</p>
    <div class="guide-pillars-grid" style="grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));">
      <div style="${columnStyle}">
        <header>
          <h3 class="panel-title">${guideInstructionTitle(['Way', 1], "JavaScript Callback")}</h3>
          <p class="guide-prose">The callback maps each value with <code>ctx.yScale(value)</code> and spans the plot with <code>ctx.innerWidth</code>.</p>
        </header>
        <div class="guide-chart-stage"><mc-bar-chart id="guide-grid-callback"></mc-bar-chart></div>
      </div>
      <div style="${columnStyle}">
        <header>
          <h3 class="panel-title">${guideInstructionTitle(['Way', 2], "Declarative HTML")}</h3>
          <p class="guide-prose">HTML maps <code>data-y</code> to the same scale. Percentages in <code>data-x1</code> and <code>data-x2</code> span the plot.</p>
        </header>
        <div class="guide-chart-stage">${markup}</div>
      </div>
    </div>
  `;

  const callbackChart = section.querySelector<MCBaseChart<BarDatum[]>>('#guide-grid-callback')!;
  const markupChart = section.querySelector<MCBaseChart<BarDatum[]>>('#guide-grid-markup')!;
  const theme = { themeMode, palette: getGlobalPalette() };
  callbackChart.setConfig({ ...callbackConfig, ...theme });
  markupChart.setConfig({ ...chartConfig, ...theme });
  callbackChart.style.height = '100%';
  markupChart.style.height = '100%';
  callbackChart.parentElement!.after(createCodeBlock(callbackCode));
  markupChart.parentElement!.after(createCodeBlock(markupCode));

  container.append(section);
  return [callbackChart, markupChart];
}
