import { CHART_CATALOG } from '../catalog';
import { getGlobalPalette } from '../state/theme';
import type { MCBaseChart } from '../../../src/core/base-chart';
import { configureChartFeatures } from '../../../src/core/features';
import type { ThemeModePreference } from '../../../src/core/types';
import { formatBootstrap, parseBootstrap } from '../utils/bootstrap-code';
import { escapeHtml } from '../utils/html';
import { createCodeBlock, createLiveCodeEditor } from './shared';

export { createFeatureGuideBootstrap } from './bootstrap-code';

interface BootstrapFeatureRow {
  label: string;
  optionKey: string;
  defaultValue: string;
  description: string;
  guideHref: string;
  guideKey: string;
  guideTitle: string;
}

const BOOTSTRAP_FEATURES: readonly BootstrapFeatureRow[] = [
  {
    label: 'Viewport Zoom & Pan Controls',
    optionKey: 'features.zoom',
    defaultValue: 'false',
    description:
      'Lazy-loads Zoom In, Zoom Out, and Reset controls, wheel zoom, brush, range slider, and chart.toggleZoom().',
    guideHref: '#/guide/view-zoom',
    guideKey: 'view-zoom',
    guideTitle: '🔍 Zoom Controls & Viewport Lock'
  },
  {
    label: 'Customizable CSV Data Export',
    optionKey: 'features.csvExport',
    defaultValue: 'false',
    description:
      'Lazy-loads the RFC 4180 CSV serializer & downloader (chart.toCsv(), chart.exportCsv(), custom columns/headers/serializers).',
    guideHref: '#/guide/csv-export',
    guideKey: 'csv-export',
    guideTitle: '📥 Customizable CSV Data Export'
  },
  {
    label: 'Interactive Item Selection',
    optionKey: 'features.selection',
    defaultValue: 'false',
    description:
      'Lazy-loads single-select and multi-select item selection across all 10 chart types (pointer, keyboard, chart.selectedItems, mc-selection-change).',
    guideHref: '#/guide/selection',
    guideKey: 'selection',
    guideTitle: '🎯 Interactive Item Selection'
  },
  {
    label: 'Loading & Empty State Overlay',
    optionKey: 'features.chartState',
    defaultValue: 'true',
    description:
      'Loads the overlay as a separate chunk at registration. Set the flag to false to skip the built-in visuals and continue receiving chart state events.',
    guideHref: '#/guide/chart-state',
    guideKey: 'chart-state',
    guideTitle: '⏳ Loading & Empty States'
  },
  {
    label: 'Unified Built-In Tooltips',
    optionKey: 'features.tooltip',
    defaultValue: 'true',
    description:
      'Loads the built-in item and legend <mc-tooltip> renderer as a separate chunk at registration. Set to false to skip downloading and mounting the built-in tooltip hosts and mount custom UI in slot="tooltip".',
    guideHref: '#/guide/tooltips',
    guideKey: 'tooltips',
    guideTitle: '💬 Unified Tooltips'
  }
];

function createFeatureMatrixSection(): HTMLElement {
  const rowsHtml = BOOTSTRAP_FEATURES.map(
    (item) => `
      <tr>
        <td><strong>${item.label}</strong></td>
        <td><code>${item.optionKey}</code></td>
        <td><code>${item.defaultValue}</code></td>
        <td>
          ${escapeHtml(item.description)}
          See <a href="${item.guideHref}" data-guide-link="${item.guideKey}">${item.guideTitle}</a>.
        </td>
      </tr>`
  ).join('');

  const card = document.createElement('section');
  card.className = 'panel-card guide-section';
  card.innerHTML = `
    <h2 class="panel-title">Why Bootstrap Features On Demand?</h2>
    <p class="guide-prose">
      Pass <code>features</code> to <code>registerModernCharts()</code> or a standalone chart’s registration function
      to keep browser downloads small and reduce per-chart memory usage across dashboards.
    </p>
    <div class="guide-pillars-grid">
      <div class="guide-pillar-card">
        <h3>📦 Download Only What the Browser Needs</h3>
        <p>
          Disabled features never trigger a browser network request or JavaScript parse/compile cost.
          Each enabled capability downloads once as an independent async chunk.
        </p>
      </div>
      <div class="guide-pillar-card">
        <h3>🧠 Save Runtime Memory &amp; DOM Overhead</h3>
        <p>
          Skipping unused features avoids allocating per-chart controllers, listeners, and internal Shadow DOM hosts
          (for example, <code>tooltip: false</code> skips mounting item and legend <code>&lt;mc-tooltip&gt;</code> elements on every chart).
        </p>
      </div>
      <div class="guide-pillar-card">
        <h3>⚡ Lean Defaults, Full Control</h3>
        <p>
          Zoom, CSV export, and item selection default to <code>false</code> so standard charts pay zero cost for them,
          while <code>chartState</code> and <code>tooltip</code> default to <code>true</code> and can be opted out when using custom UI.
        </p>
      </div>
    </div>
    <div class="guide-table-wrap" style="max-width:100%;overflow-x:auto;">
      <table class="guide-table">
        <thead>
          <tr>
            <th>Bootstrap Feature</th>
            <th>Option Key</th>
            <th>Default Bootstrap Included</th>
            <th>Lazy Chunk &amp; Guide Link</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
  return card;
}

function createBootstrapPlayground(
  themeMode: ThemeModePreference,
  mounted: MCBaseChart<any>[]
): HTMLElement {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.innerHTML = `
    <h2 class="panel-title">Try Feature Bootstrapping</h2>
    <p class="guide-prose">
      Edit the registration code or use the controls to try features on the chart.
    </p>
    <div class="guide-controls-row">
      <label>Registration
        <select id="bs-entrypoint">
          <option value="library">Full library</option>
          <option value="standalone">Standalone chart</option>
        </select>
      </label>
      <label>Chart <select id="bs-chart-type"></select></label>
      <div class="guide-controls-row" role="group" aria-label="Bootstrap features">
        <label><input id="bs-zoom" type="checkbox"> Zoom</label>
        <label><input id="bs-csv-export" type="checkbox"> CSV export</label>
        <label><input id="bs-selection" type="checkbox"> Item selection</label>
        <label><input id="bs-chart-state" type="checkbox" checked> Loading &amp; empty overlay</label>
        <label><input id="bs-tooltip" type="checkbox" checked> Built-in tooltip</label>
      </div>
    </div>
    <div class="guide-example-grid">
      <div>
        <div class="guide-chart-stage" id="bs-chart"></div>
      </div>
      <div class="guide-body-stack">
        <div id="bs-bootstrap-code"></div>
        <div id="bs-feature-code" hidden></div>
      </div>
    </div>
    <div class="guide-controls-row">
      <label><input id="bs-example-loading" type="checkbox"> Set chart loading</label>
      <button type="button" id="bs-download-csv" disabled>Download CSV</button>
      <span id="bs-feature-status" role="status"></span>
    </div>
    <details id="bs-csv-preview" hidden>
      <summary>CSV preview</summary>
      <pre class="guide-code-pre" id="bs-csv-output"></pre>
    </details>
  `;

  const entrypoint = section.querySelector<HTMLSelectElement>('#bs-entrypoint')!;
  const chartType = section.querySelector<HTMLSelectElement>('#bs-chart-type')!;
  const zoom = section.querySelector<HTMLInputElement>('#bs-zoom')!;
  const csvExport = section.querySelector<HTMLInputElement>('#bs-csv-export')!;
  const selection = section.querySelector<HTMLInputElement>('#bs-selection')!;
  const chartState = section.querySelector<HTMLInputElement>('#bs-chart-state')!;
  const tooltip = section.querySelector<HTMLInputElement>('#bs-tooltip')!;
  const loading = section.querySelector<HTMLInputElement>('#bs-example-loading')!;
  const stage = section.querySelector('#bs-chart')!;
  const download = section.querySelector<HTMLButtonElement>('#bs-download-csv')!;
  const csvPreview = section.querySelector<HTMLDetailsElement>('#bs-csv-preview')!;
  const csvOutput = section.querySelector('#bs-csv-output')!;
  const status = section.querySelector('#bs-feature-status')!;
  const featureCode = section.querySelector<HTMLElement>('#bs-feature-code')!;
  const featureExample = createCodeBlock('', 'Use the enabled features');
  const featureSnippet = featureExample.querySelector('code')!;
  featureCode.appendChild(featureExample);

  for (const entry of CHART_CATALOG) {
    const option = document.createElement('option');
    option.value = entry.id;
    option.textContent = entry.title;
    chartType.appendChild(option);
  }
  chartType.value = 'bar';
  const selectedChart = () => CHART_CATALOG.find(({ id }) => id === chartType.value)!;
  let chart: MCBaseChart<any>;
  const selectedFeatures = () => ({
    zoom: zoom.checked,
    csvExport: csvExport.checked,
    selection: selection.checked,
    chartState: chartState.checked,
    tooltip: tooltip.checked,
    webgl: false
  });

  const bootstrapCode = () => formatBootstrap(
    entrypoint.value === 'standalone' ? selectedChart().id : undefined,
    selectedFeatures(),
    true,
    true
  );

  const syncFeatureExample = () => {
    featureCode.hidden =
      !zoom.checked &&
      !csvExport.checked &&
      !selection.checked &&
      tooltip.checked;
    const lines = [`const chart = document.querySelector('${selectedChart().tagName}');`];
    if (zoom.checked) lines.push('chart.toggleZoom(true);');
    if (csvExport.checked) {
      lines.push('const csv = chart.toCsv();', '// Call chart.exportCsv() to download the CSV.');
    }
    if (selection.checked) {
      lines.push(
        'chart.selectable = true;',
        "chart.addEventListener('mc-selection-change', (e) => console.log(e.detail.selectedItems));"
      );
    }
    if (!tooltip.checked) {
      lines.push(
        "const customTooltip = document.createElement('dashboard-tooltip');",
        "customTooltip.slot = 'tooltip';",
        'chart.appendChild(customTooltip);'
      );
    }
    featureSnippet.textContent = lines.join('\n');
  };

  const syncCsvPreview = (available: boolean) => {
    download.disabled = !available;
    csvPreview.hidden = !available;
    csvOutput.textContent = available ? chart.toCsv() : '';
  };

  const mountChart = () => {
    const entry = selectedChart();
    if (chart?.localName === entry.tagName) return;
    chart = document.createElement(entry.tagName) as MCBaseChart<any>;
    chart.setConfig({
      ...entry.createDefaultConfig(themeMode),
      autoSize: true,
      themeMode,
      palette: getGlobalPalette(),
      animate: false,
      loading: loading.checked
    });
    stage.replaceChildren(chart);
    mounted[0] = chart;
    syncCsvPreview(!download.disabled);
  };

  let changeId = 0;
  const applyFeatures = async () => {
    const id = ++changeId;
    const features = selectedFeatures();
    syncFeatureExample();
    syncCsvPreview(false);
    status.textContent = Object.values(features).some(Boolean) ? 'Loading features…' : '';
    try {
      const ready = configureChartFeatures({ features });
      mountChart();
      await ready;
      if (id !== changeId) return;
      chart.selectable = features.selection;
      status.textContent = '';
      syncCsvPreview(features.csvExport);
    } catch {
      if (id === changeId) status.textContent = 'A feature could not load. Toggle it to retry.';
    }
  };

  const editor = createLiveCodeEditor({
    title: 'Bootstrap and use chart features',
    initialValue: bootstrapCode(),
    language: 'js',
    hint: 'Edit the Modern Charts import and registration options. Uncomment chartState: false or tooltip: false to disable those built-in visuals in the preview.',
    onApply: (source) => {
      const parsed = parseBootstrap(source);
      entrypoint.value = parsed.chartId ? 'standalone' : 'library';
      if (parsed.chartId) chartType.value = parsed.chartId;
      zoom.checked = parsed.zoom;
      csvExport.checked = parsed.csvExport;
      selection.checked = parsed.selection;
      chartState.checked = parsed.chartState;
      tooltip.checked = parsed.tooltip;
      void applyFeatures();
    },
    onReset: () => {
      chartType.value = 'bar';
      loading.checked = false;
      editor.setValue(editorDefault, { resetBaseline: false });
      editor.applyCurrent();
      chart.loading = false;
    }
  });
  const editorDefault = editor.getValue();
  section.querySelector('#bs-bootstrap-code')!.appendChild(editor.element);

  const syncSnippet = () => editor.setValue(bootstrapCode(), { resetBaseline: false });
  const updateFeaturesFromControls = () => {
    syncSnippet();
    void applyFeatures();
  };
  entrypoint.addEventListener('change', syncSnippet);
  chartType.addEventListener('change', () => {
    mountChart();
    syncSnippet();
    syncFeatureExample();
  });
  zoom.addEventListener('change', updateFeaturesFromControls);
  csvExport.addEventListener('change', updateFeaturesFromControls);
  selection.addEventListener('change', updateFeaturesFromControls);
  chartState.addEventListener('change', updateFeaturesFromControls);
  tooltip.addEventListener('change', updateFeaturesFromControls);
  loading.addEventListener('change', () => { chart.loading = loading.checked; });
  download.addEventListener('click', () => chart.exportCsv());

  void applyFeatures();
  return section;
}

export function renderBootstrappingGuide(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  const mounted: MCBaseChart<any>[] = [];
  container.append(createFeatureMatrixSection(), createBootstrapPlayground(themeMode, mounted));
  return mounted;
}
