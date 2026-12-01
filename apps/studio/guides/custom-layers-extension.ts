import {
  type BarChartConfig,
  type BarDatum,
  type BuiltInLayerExtensionContext,
  type ComputedBarItemModel,
  type MCBarChart,
  type ThemeModePreference
} from '../../../src/entries/bar';
import { getGlobalPalette } from '../state/theme';
import { formatGuideConfigAssignment } from './callback-config';
import { guideCallback } from './callback-source';
import { createCodeBlock, createLiveConfigEditor } from './shared';

const chartId = 'guide-extended-bars';

const initialData: BarDatum[] = [
  { quarter: 'Q1', Sales: 44 },
  { quarter: 'Q2', Sales: 82 },
  { quarter: 'Q3', Sales: 56 },
  { quarter: 'Q4', Sales: 93 }
];

const shiftedData: BarDatum[] = [
  { quarter: 'Q1', Sales: 81 },
  { quarter: 'Q2', Sales: 64 },
  { quarter: 'Q3', Sales: 79 },
  { quarter: 'Q4', Sales: 58 }
];

const outlineTargetBars = guideCallback(function outlineTargetBars(
  ctx: BuiltInLayerExtensionContext<BarDatum[], ComputedBarItemModel>
) {
  for (const { item, mark } of ctx.items) {
    if (item.value < 75) continue;
    mark.setAttribute('stroke', ctx.theme.textColor);
    mark.setAttribute('stroke-width', '2');
    mark.setAttribute('vector-effect', 'non-scaling-stroke');
  }
});

const baseChartConfig: BarChartConfig = {
  title: 'Quarterly Sales',
  autoSize: true,
  indexBy: 'quarter',
  keys: ['Sales'],
  yScale: { min: 0, max: 100 },
  data: initialData,
  layerExtensions: {
    bars: outlineTargetBars
  }
};

const standaloneScript = `import { registerBarChart } from 'modern-charts/bar';

await registerBarChart();

const chart = document.getElementById('${chartId}');
${formatGuideConfigAssignment(baseChartConfig)}

// Later updates re-run the extension automatically while keeping keyed transitions:
// chart.data = [
//   { quarter: 'Q1', Sales: 81 },
//   { quarter: 'Q2', Sales: 64 },
//   { quarter: 'Q3', Sales: 79 },
//   { quarter: 'Q4', Sales: 58 }
// ];`;

const standaloneExampleCode = `<mc-bar-chart id="${chartId}" style="height: 380px"></mc-bar-chart>

<script type="module">
${standaloneScript.split('\n').map((line) => (line ? `  ${line}` : line)).join('\n')}
</script>`;

export function appendLayerExtensionExample(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBarChart {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">Example 2: Extend a Built-in Layer</h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          Pass <code>layerExtensions</code> in <code>chart.config</code> (or call <code>chart.extendLayer('bars', fn)</code>) to decorate a named built-in layer directly on <code>&lt;mc-bar-chart&gt;</code> without subclassing or replacing <code>chart.config.layers</code>.
        </p>
      </div>
      <div class="guide-controls-row">
        <button type="button" id="btn-layer-ext-toggle" class="btn-primary">Shift Values Across 75</button>
        <button type="button" id="btn-layer-ext-reset">Reset Values</button>
      </div>
    </div>
    <p class="guide-prose">
      <strong>When it runs:</strong> Immediately after the built-in <code>bars</code> layer paints on every render and data update, inside the same <code>ctx.layerGroup</code> and before later layers (<code>markers</code>, <code>labels</code>, <code>legends</code>) draw.
    </p>
    <p class="guide-prose">
      <strong>Callback parameters:</strong> The callback receives a <code>BuiltInLayerExtensionContext</code> containing all <code>ChartRenderContext</code> fields (<code>theme</code>, <code>xScale</code>, <code>yScale</code>, <code>layerGroup</code>, <code>data</code>) plus <code>ctx.layerName</code> and typed <code>ctx.items</code> entries of <code>{ item, mark, group, index }</code>.
    </p>
    <p class="guide-prose">
      <strong>Choosing which bars to decorate:</strong> Inspect computed fields on <code>item</code> (such as <code>item.value &gt;= 75</code>, <code>item.indexValue</code>, <code>item.key</code>, or <code>item.datum</code>) and apply attributes to <code>mark</code> (or append per-bar SVG inside <code>group</code>). Built-in rendering order, keyed transitions, tooltips, keyboard focus, and selection stay intact.
    </p>
    <p class="guide-prose">
      <strong>Extension vs. custom overlay:</strong> Use <code>layerExtensions</code> when augmenting existing marks in place. Use a separate custom layer in <code>chart.config.layers</code> when drawing standalone chart-level annotations (reference bands, peak callouts, or alert badges) that need their own z-order—Examples 3 and 4 show that pattern.
    </p>
    <div class="guide-example-grid">
      <div class="guide-chart-stage"></div>
      <div class="guide-live-config-slot"></div>
    </div>
    <div class="guide-standalone-slot" style="margin-top: 14px;"></div>
  `;

  const chart = document.createElement('mc-bar-chart') as MCBarChart;
  chart.id = chartId;
  chart.style.height = '100%';

  let currentConfig: BarChartConfig = {
    ...baseChartConfig,
    data: initialData.map((row) => ({ ...row }))
  };
  let isShifted = false;

  const applyConfig = (nextCfg: BarChartConfig) => {
    currentConfig = nextCfg;
    chart.setConfig({
      ...nextCfg,
      themeMode,
      palette: getGlobalPalette()
    });
  };
  applyConfig(currentConfig);

  const editor = createLiveConfigEditor({
    title: 'Built-in Layer Extension Config (Live)',
    initialConfig: currentConfig,
    hint: 'Edit Sales values across 75 (e.g. Q1: 80 or Q2: 60) to watch bars transition and outlines update live.',
    onConfigChange: (nextCfg) => {
      applyConfig(nextCfg as BarChartConfig);
    },
    onReset: () => {
      isShifted = false;
      const resetCfg: BarChartConfig = {
        ...baseChartConfig,
        data: initialData.map((row) => ({ ...row }))
      };
      applyConfig(resetCfg);
      editor.syncConfig(resetCfg, { resetBaseline: false });
    }
  });

  const toggleBtn = section.querySelector<HTMLButtonElement>('#btn-layer-ext-toggle')!;
  const resetBtn = section.querySelector<HTMLButtonElement>('#btn-layer-ext-reset')!;

  toggleBtn.addEventListener('click', () => {
    isShifted = !isShifted;
    const nextData = (isShifted ? shiftedData : initialData).map((row) => ({ ...row }));
    const nextCfg: BarChartConfig = {
      ...currentConfig,
      data: nextData
    };
    applyConfig(nextCfg);
    editor.syncConfig(nextCfg, { resetBaseline: false });
    toggleBtn.textContent = isShifted ? 'Restore Initial Values' : 'Shift Values Across 75';
  });

  resetBtn.addEventListener('click', () => {
    isShifted = false;
    toggleBtn.textContent = 'Shift Values Across 75';
    const resetCfg: BarChartConfig = {
      ...baseChartConfig,
      data: initialData.map((row) => ({ ...row }))
    };
    applyConfig(resetCfg);
    editor.syncConfig(resetCfg, { resetBaseline: false });
  });

  section.querySelector('.guide-chart-stage')!.append(chart);
  section.querySelector('.guide-live-config-slot')!.append(editor.element);
  section
    .querySelector('.guide-standalone-slot')!
    .append(createCodeBlock(standaloneExampleCode, 'Complete Copyable Example (HTML + ESM)'));
  container.append(section);
  return chart;
}
