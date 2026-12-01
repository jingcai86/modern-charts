import {
  MCBarChart,
  type BarChartModel,
  type BarDatum,
  type ChartConfig,
  type ChartRenderContext,
  type ThemeModePreference
} from '../../../src/entries/bar';
import { getGlobalPalette } from '../state/theme';
import { formatGuideConfigAssignment } from './callback-config';
import { getGuideCallbackSource, guideCallback } from './callback-source';
import { createCodeBlock } from './shared';

const chartTag = 'mc-target-bar-chart';
const chartId = 'guide-extended-bars';
const chartConfig = {
  title: 'Quarterly Sales',
  autoSize: true,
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

const outlineTargetBars = guideCallback(function outlineTargetBars(ctx: ChartRenderContext<BarDatum[]>) {
  const model = ctx.state.model as BarChartModel;
  const qualifyingBars = new Set(model.bars
    .filter(bar => bar.value >= 75)
    .map(bar => JSON.stringify([bar.indexValue, bar.key])));

  for (const mark of ctx.layerGroup.querySelectorAll('[data-item-component="mc-bar-item"]')) {
    const key = JSON.stringify([mark.getAttribute('data-index'), mark.getAttribute('data-key')]);
    if (!qualifyingBars.has(key)) continue;
    mark.setAttribute('stroke', ctx.theme.textColor);
    mark.setAttribute('stroke-width', '2');
    mark.setAttribute('vector-effect', 'non-scaling-stroke');
  }
});

class MCTargetBarChart extends MCBarChart {
  protected override getLayerRenderers() {
    const renderers = super.getLayerRenderers();
    const renderBars = renderers.bars;
    return {
      ...renderers,
      bars(ctx: ChartRenderContext<BarDatum[]>) {
        renderBars(ctx);
        outlineTargetBars(ctx);
      }
    };
  }
}

const script = `import { MCBarChart, registerBarChart } from 'modern-charts/bar';

await registerBarChart();

${getGuideCallbackSource(outlineTargetBars)}

class MCTargetBarChart extends MCBarChart {
  getLayerRenderers() {
    const renderers = super.getLayerRenderers();
    const renderBars = renderers.bars;
    return {
      ...renderers,
      bars(ctx) {
        renderBars(ctx);
        outlineTargetBars(ctx);
      }
    };
  }
}

if (!customElements.get('${chartTag}')) {
  customElements.define('${chartTag}', MCTargetBarChart);
}

const chart = document.getElementById('${chartId}');
${formatGuideConfigAssignment(chartConfig)}`;

const exampleCode = `<${chartTag} id="${chartId}" style="height: 380px"></${chartTag}>

<script type="module">
${script.split('\n').map(line => line ? `  ${line}` : line).join('\n')}
</script>`;

export function appendLayerExtensionExample(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBarChart {
  if (!customElements.get(chartTag)) {
    customElements.define(chartTag, MCTargetBarChart);
  }

  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.innerHTML = `
    <h2 class="panel-title">Extend a Built-in Layer</h2>
    <p class="guide-prose">Subclass <code>MCBarChart</code> and wrap the <code>bars</code> renderer. The example calls the original renderer first, then uses the computed values in <code>ctx.state.model.bars</code> to outline bars that reach 75.</p>
    <p class="guide-prose">The outline is applied to the existing SVG marks in <code>ctx.layerGroup</code>. The bars still handle tooltips, keyboard focus, and data transitions through the original renderer.</p>
    <p class="guide-prose">To draw a separate annotation, add a custom layer after <code>bars</code> in <code>chart.config.layers</code>. The threshold example below shows this pattern.</p>
    <div class="guide-example-grid">
      <div class="guide-chart-stage"></div>
    </div>
  `;

  const chart = document.createElement(chartTag) as MCBarChart;
  chart.id = chartId;
  chart.style.height = '100%';
  chart.setConfig({ ...chartConfig, themeMode, palette: getGlobalPalette() });
  section.querySelector('.guide-chart-stage')!.append(chart);
  section.querySelector('.guide-example-grid')!.append(createCodeBlock(exampleCode));
  container.append(section);
  return chart;
}
