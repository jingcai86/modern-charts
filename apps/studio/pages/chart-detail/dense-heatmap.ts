import type { ChartConfig, HeatmapRow, MCHeatmapChart } from '../../../../src/index';
import { createCodeBlock } from '../../guides/guide-code-block';
import { generateHeatmapDataset } from '../../heatmap-dataset';
import generatorSource from '../../heatmap-dataset.ts?raw';
import { setStudioCopyMessage } from '../../state/interface-copy';
import { getStudioLanguage } from '../../state/language';
import { formatConfigAsJsObject } from '../../utils/code-sync';

const denseConfig = {
  autoSize: true,
  renderer: 'auto',
  animate: false,
  cellPadding: 0,
  borderRadius: 0,
  enableLabels: false,
  layers: ['cells', 'legends'],
  view: { zoomable: true, pannable: true, showControls: true, maxZoom: 24 }
} satisfies ChartConfig<HeatmapRow[]>;

const exampleSource = `import { registerHeatmapChart } from 'modern-charts/heatmap';

await registerHeatmapChart({ features: { zoom: true } });

${generatorSource.replace(/^export /, '').trim()}

const options = ${formatConfigAsJsObject(denseConfig)};
const chart = document.createElement('mc-heatmap-chart');
chart.style.height = '430px';
chart.config = { ...options, data: generateHeatmapDataset() };
document.body.append(chart);`;

export function createDenseHeatmapExample(
  themeMode: ChartConfig['themeMode'],
  palette: ChartConfig['palette']
): HTMLDetailsElement {
  const example = document.createElement('details');
  example.className = 'dense-heatmap-example';
  example.innerHTML = `
    <summary>25,000-cell Heatmap preset</summary>
    <div class="dense-heatmap-content">
      <output class="dense-heatmap-count"></output>
      <p>Zoom in to enlarge cells, drag to pan, and hover or tap a cell to inspect its value.</p>
      <div class="detail-chart-stage"></div>
      <details>
        <summary>Data generator and chart configuration</summary>
      </details>
    </div>
  `;

  const stage = example.querySelector('.detail-chart-stage')!;
  const count = example.querySelector('output')!;
  const sourceDetails = example.querySelector('.dense-heatmap-content > details')!;
  sourceDetails.append(createCodeBlock(exampleSource, 'JavaScript'));

  example.addEventListener('toggle', () => {
    if (!example.open) {
      stage.replaceChildren();
      return;
    }
    if (!example.isConnected || stage.firstChild) return;

    const data = generateHeatmapDataset();
    const rows = data.length;
    const columns = data[0].data.length;
    const cells = data.reduce((total, row) => total + row.data.length, 0);
    const numbers = new Intl.NumberFormat(getStudioLanguage());
    setStudioCopyMessage(count, '{{0}} rows × {{1}} columns · {{2}} cells', [
      numbers.format(rows), numbers.format(columns), numbers.format(cells)
    ]);

    const chart = document.createElement('mc-heatmap-chart') as MCHeatmapChart;
    chart.config = { ...denseConfig, data, themeMode, palette };
    stage.append(chart);
  });
  return example;
}
