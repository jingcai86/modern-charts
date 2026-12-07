import type { MCBarChart, MCBaseChart, MCLineChart } from '../../../src/index';
import { SAMPLE_BAR_DATA, SAMPLE_LINE_DATA } from '../fixtures/sample-data';
import type { TestbedGlobalState, TestbedPageCleanup } from '../types';

/**
 * Page 5 (#/features): Composable Layers, Markers, Patterns, Custom Tooltips, Selection, Export & Live Streaming.
 */
export function renderLayersFeaturesPage(
  root: HTMLElement,
  state: TestbedGlobalState
): TestbedPageCleanup {
  let streamTimer: ReturnType<typeof setInterval> | null = null;
  let tick = 0;

  const page = document.createElement('section');
  page.className = 'tb-page';
  page.innerHTML = `
    <div class="tb-features-grid">
      <!-- 1. Custom Layer Extension + Layer Order -->
      <article class="tb-card">
        <header class="tb-card-header">
          <div>
            <h2 class="tb-card-title">1. Layers, extendLayer() &amp; Threshold Markers</h2>
            <p class="tb-card-desc">Tests custom layer overlay, layerOrder reordering, and line/area markers.</p>
          </div>
          <button type="button" class="tb-btn" id="tb-feat-reverse-layers">Reverse Layer Order</button>
        </header>
        <div class="tb-chart-stage" id="tb-feat-layers-stage" style="height:260px;"></div>
      </article>

      <!-- 2. Declarative Patterns (<mc-def>) + Custom Tooltip Slot -->
      <article class="tb-card">
        <header class="tb-card-header">
          <div>
            <h2 class="tb-card-title">2. SVG Patterns (&lt;mc-def&gt;) &amp; Custom slot="tooltip"</h2>
            <p class="tb-card-desc">Tests color-blind patterns and declarative custom tooltip slot rendering.</p>
          </div>
        </header>
        <div class="tb-chart-stage" id="tb-feat-patterns-stage" style="height:260px;"></div>
      </article>

      <!-- 3. Single & Multi-Select + Selection Event Readout -->
      <article class="tb-card">
        <header class="tb-card-header">
          <div>
            <h2 class="tb-card-title">3. Item Selection (Single &amp; Multi-Select)</h2>
            <p class="tb-card-desc">Click or Tab + Enter/Space on bars to test mc-selection-change.</p>
          </div>
          <div class="tb-toolbar-group">
            <select id="tb-feat-select-mode" aria-label="Selection mode">
              <option value="multiple">multiple</option>
              <option value="single">single</option>
            </select>
            <button type="button" class="tb-btn" id="tb-feat-clear-sel">Clear Selection</button>
          </div>
        </header>
        <div class="tb-chart-stage" id="tb-feat-select-stage" style="height:240px;"></div>
        <pre class="tb-mini-log" id="tb-feat-select-log">Selected items: []</pre>
      </article>

      <!-- 4. CSV & Image Export Verification -->
      <article class="tb-card">
        <header class="tb-card-header">
          <div>
            <h2 class="tb-card-title">4. CSV &amp; Image Export (SVG / PNG)</h2>
            <p class="tb-card-desc">Verifies serializeCSV() output and toSVGString() / exportImage() rendering.</p>
          </div>
          <div class="tb-toolbar-group">
            <button type="button" class="tb-btn" id="tb-feat-gen-csv">Generate CSV</button>
            <button type="button" class="tb-btn" id="tb-feat-gen-svg">Preview SVG Export</button>
          </div>
        </header>
        <div class="tb-chart-stage" id="tb-feat-export-stage" style="height:220px;"></div>
        <pre class="tb-mini-log" id="tb-feat-export-log">Click "Generate CSV" or "Preview SVG Export" to inspect output.</pre>
      </article>

      <!-- 5. High-Frequency Live Streaming -->
      <article class="tb-card tb-card--wide">
        <header class="tb-card-header">
          <div>
            <h2 class="tb-card-title">5. Dynamic Updates &amp; Sliding-Window Streaming</h2>
            <p class="tb-card-desc">Verifies smooth keyed data updates without memory leaks or layout drift.</p>
          </div>
          <div class="tb-toolbar-group">
            <button type="button" class="tb-btn tb-btn--primary" id="tb-feat-stream-toggle">Start Streaming (500ms)</button>
            <button type="button" class="tb-btn" id="tb-feat-stream-step">Single Tick</button>
          </div>
        </header>
        <div class="tb-chart-stage" id="tb-feat-stream-stage" style="height:250px;"></div>
      </article>
    </div>
  `;
  root.replaceChildren(page);

  const sharedI18n = { locale: state.locale, direction: state.direction };

  // 1. Layers + Markers
  const layersStage = page.querySelector<HTMLElement>('#tb-feat-layers-stage')!;
  const layersChart = document.createElement('mc-bar-chart') as MCBarChart;
  let reversed = false;
  layersChart.setConfig({
    data: SAMPLE_BAR_DATA,
    indexBy: 'quarter',
    keys: ['Cloud', 'Edge', 'OnPrem'],
    title: 'Peak Callout + Markers',
    themeMode: state.themeMode,
    palette: state.palette,
    renderer: state.renderer,
    i18n: sharedI18n,
    animate: false,
    markers: [
      { id: 'target', type: 'line', axis: 'y', value: 180, label: 'Target 180', stroke: '#f59e0b' },
      { id: 'zone', type: 'area', axis: 'y', from: 0, to: 60, fill: '#ef4444', fillOpacity: 0.1 }
    ]
  });
  layersChart.extendLayer('bars', ({ d3, layerGroup, innerWidth }) => {
    d3.select(layerGroup)
      .append('text')
      .attr('x', innerWidth - 6)
      .attr('y', 14)
      .attr('text-anchor', 'end')
      .attr('fill', 'currentColor')
      .attr('font-size', 11)
      .attr('font-weight', 700)
      .text('extendLayer("bars") active');
  });
  layersStage.appendChild(layersChart);

  page.querySelector('#tb-feat-reverse-layers')!.addEventListener('click', () => {
    reversed = !reversed;
    layersChart.setConfig({
      ...layersChart.config,
      layers: reversed
        ? ['markers', 'bars', 'axes', 'grid', 'labels', 'legends']
        : ['grid', 'axes', 'bars', 'markers', 'labels', 'legends']
    });
  });

  // 2. Patterns + Custom Tooltip Slot
  const patternsStage = page.querySelector<HTMLElement>('#tb-feat-patterns-stage')!;
  const patternChart = document.createElement('mc-bar-chart') as MCBarChart;
  patternChart.innerHTML = `
    <mc-def id="tb-dots" type="dots" background="#6366f1" color="#e0e7ff" size="5"></mc-def>
    <mc-def id="tb-lines" type="lines" background="#06b6d4" color="#cffafe" spacing="6" rotation="45"></mc-def>
    <mc-def id="tb-squares" type="squares" background="#10b981" color="#d1fae5" size="6"></mc-def>
    <div slot="tooltip" class="tb-custom-tooltip">Custom slot="tooltip" active</div>
  `;
  patternChart.setConfig({
    data: SAMPLE_BAR_DATA,
    indexBy: 'quarter',
    keys: ['Cloud', 'Edge', 'OnPrem'],
    title: 'Pattern Fills',
    themeMode: state.themeMode,
    palette: state.palette,
    i18n: sharedI18n,
    animate: false,
    fill: [
      { match: { id: 'Cloud' }, id: 'tb-dots' },
      { match: { id: 'Edge' }, id: 'tb-lines' },
      { match: { id: 'OnPrem' }, id: 'tb-squares' }
    ]
  });
  patternsStage.appendChild(patternChart);

  // 3. Selection
  const selectStage = page.querySelector<HTMLElement>('#tb-feat-select-stage')!;
  const selectLog = page.querySelector<HTMLElement>('#tb-feat-select-log')!;
  const selectModeEl = page.querySelector<HTMLSelectElement>('#tb-feat-select-mode')!;
  const selectChart = document.createElement('mc-bar-chart') as MCBarChart;
  selectChart.setConfig({
    data: SAMPLE_BAR_DATA,
    indexBy: 'quarter',
    keys: ['Cloud', 'Edge', 'OnPrem'],
    themeMode: state.themeMode,
    palette: state.palette,
    renderer: state.renderer,
    i18n: sharedI18n,
    animate: false,
    selection: { enabled: true, mode: 'multiple' }
  });
  selectChart.addEventListener('mc-selection-change', (evt) => {
    const detail = (evt as CustomEvent).detail;
    selectLog.textContent = `Selected (${detail?.selected?.length ?? 0}): ${JSON.stringify(
      (detail?.selected ?? []).map((s: any) => s.key ?? s.label)
    )}`;
  });
  selectStage.appendChild(selectChart);

  selectModeEl.addEventListener('change', () => {
    selectChart.setConfig({
      ...selectChart.config,
      selection: { enabled: true, mode: selectModeEl.value as 'single' | 'multiple' }
    });
  });
  page.querySelector('#tb-feat-clear-sel')!.addEventListener('click', () => {
    (selectChart as MCBaseChart<any>).clearSelection?.();
    selectLog.textContent = 'Selected items: []';
  });

  // 4. CSV & Image Export
  const exportStage = page.querySelector<HTMLElement>('#tb-feat-export-stage')!;
  const exportLog = page.querySelector<HTMLElement>('#tb-feat-export-log')!;
  const exportChart = document.createElement('mc-line-chart') as MCLineChart;
  exportChart.setConfig({
    data: SAMPLE_LINE_DATA,
    themeMode: state.themeMode,
    palette: state.palette,
    renderer: state.renderer,
    i18n: sharedI18n,
    animate: false
  });
  exportStage.appendChild(exportChart);

  page.querySelector('#tb-feat-gen-csv')!.addEventListener('click', () => {
    try {
      const csv = exportChart.toCsv();
      exportLog.textContent = csv.split('\n').slice(0, 8).join('\n');
    } catch (err) {
      exportLog.textContent = `CSV Error: ${err instanceof Error ? err.message : String(err)}`;
    }
  });
  page.querySelector('#tb-feat-gen-svg')!.addEventListener('click', async () => {
    try {
      const svgResult = await exportChart.exportImage({ format: 'svg', download: false });
      exportLog.textContent = `SVG Export OK (${svgResult.svg.length} chars, ${svgResult.width}×${svgResult.height}px)`;
    } catch (err) {
      exportLog.textContent = `SVG Error: ${err instanceof Error ? err.message : String(err)}`;
    }
  });

  // 5. Streaming
  const streamStage = page.querySelector<HTMLElement>('#tb-feat-stream-stage')!;
  const streamToggle = page.querySelector<HTMLButtonElement>('#tb-feat-stream-toggle')!;
  const streamChart = document.createElement('mc-line-chart') as MCLineChart;
  let streamSeries = SAMPLE_LINE_DATA.map((s) => ({
    id: s.id,
    data: s.data.map((pt) => ({ ...pt }))
  }));
  streamChart.setConfig({
    data: streamSeries,
    themeMode: state.themeMode,
    palette: state.palette,
    renderer: state.renderer,
    i18n: sharedI18n,
    enableArea: true,
    animate: false
  });
  streamStage.appendChild(streamChart);

  function pushTick(): void {
    tick += 1;
    const label = `T+${tick}`;
    streamSeries = streamSeries.map((series, sIdx) => {
      const nextVal = Math.round(140 + Math.sin(tick * 0.6 + sIdx * 1.5) * 65 + sIdx * 15);
      return {
        id: series.id,
        data: [...series.data.slice(1), { x: label, y: nextVal }]
      };
    });
    streamChart.setConfig({ ...streamChart.config, data: streamSeries });
  }

  page.querySelector('#tb-feat-stream-step')!.addEventListener('click', pushTick);
  streamToggle.addEventListener('click', () => {
    if (streamTimer) {
      clearInterval(streamTimer);
      streamTimer = null;
      streamToggle.textContent = 'Start Streaming (500ms)';
    } else {
      streamTimer = setInterval(pushTick, 500);
      streamToggle.textContent = 'Stop Streaming';
    }
  });

  return () => {
    if (streamTimer) clearInterval(streamTimer);
    page.replaceChildren();
  };
}
