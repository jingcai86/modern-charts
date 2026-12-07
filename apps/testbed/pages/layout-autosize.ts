import type { MCBaseChart } from '../../../src/index';
import {
  createTestbedDefaultConfig,
  getTestbedChart,
  LEGEND_POSITIONS,
  TESTBED_CHARTS,
  VIEW_CONTROL_POSITIONS
} from '../fixtures/chart-registry';
import type { TestbedGlobalState, TestbedPageCleanup } from '../types';

/**
 * Page 3 (#/layout): AutoSize, Legend Placement, Margins & 8-Slot Zoom Controls Matrix.
 */
export function renderLayoutAutosizePage(
  root: HTMLElement,
  state: TestbedGlobalState
): TestbedPageCleanup {
  let selectedChartId = 'pie';
  let containerWidth = 420;
  let legendWrap = true;
  let controlsPadding = 10;

  const page = document.createElement('section');
  page.className = 'tb-page';
  page.innerHTML = `
    <div class="tb-toolbar">
      <div class="tb-toolbar-group">
        <label class="tb-inline-field">
          <span>Chart</span>
          <select id="tb-layout-chart">
            ${TESTBED_CHARTS.map(
              (c) => `<option value="${c.id}" ${c.id === selectedChartId ? 'selected' : ''}>${c.title}</option>`
            ).join('')}
          </select>
        </label>
        <label class="tb-inline-field">
          <span>Card width</span>
          <input id="tb-layout-width" type="range" min="260" max="640" step="20" value="${containerWidth}" />
          <output id="tb-layout-width-out">${containerWidth}px</output>
        </label>
        <label class="tb-inline-field">
          <span>Controls padding</span>
          <input id="tb-layout-pad" type="range" min="0" max="36" step="2" value="${controlsPadding}" />
          <output id="tb-layout-pad-out">${controlsPadding}px</output>
        </label>
        <label class="tb-checkbox">
          <input id="tb-layout-wrap" type="checkbox" checked />
          <span>legend.wrap</span>
        </label>
      </div>
    </div>

    <h2 class="tb-section-heading">1. autoSize: true vs. autoSize: false (${LEGEND_POSITIONS.length} Legend Positions)</h2>
    <div class="tb-matrix-grid" id="tb-layout-legend-grid"></div>

    <h2 class="tb-section-heading">2. All 8 Zoom Controls Positions &amp; Padding</h2>
    <div class="tb-matrix-grid" id="tb-layout-controls-grid"></div>
  `;
  root.replaceChildren(page);

  const chartSelect = page.querySelector<HTMLSelectElement>('#tb-layout-chart')!;
  const widthInput = page.querySelector<HTMLInputElement>('#tb-layout-width')!;
  const widthOut = page.querySelector<HTMLOutputElement>('#tb-layout-width-out')!;
  const padInput = page.querySelector<HTMLInputElement>('#tb-layout-pad')!;
  const padOut = page.querySelector<HTMLOutputElement>('#tb-layout-pad-out')!;
  const wrapInput = page.querySelector<HTMLInputElement>('#tb-layout-wrap')!;
  const legendGrid = page.querySelector<HTMLElement>('#tb-layout-legend-grid')!;
  const controlsGrid = page.querySelector<HTMLElement>('#tb-layout-controls-grid')!;

  function renderGrids(): void {
    const entry = getTestbedChart(selectedChartId);
    legendGrid.style.setProperty('--tb-card-min', `${containerWidth}px`);
    controlsGrid.style.setProperty('--tb-card-min', `${Math.min(containerWidth, 340)}px`);

    // 1. autoSize true vs false across every legend position
    const legendFrag = document.createDocumentFragment();
    for (const autoSize of [true, false]) {
      for (const pos of LEGEND_POSITIONS) {
        const card = document.createElement('article');
        card.className = 'tb-card';
        card.innerHTML = `
          <header class="tb-card-header">
            <h3 class="tb-card-title">autoSize: ${String(autoSize)} · legend: ${pos}</h3>
          </header>
          <div class="tb-chart-stage" style="height:260px;"></div>
        `;
        const stage = card.querySelector<HTMLElement>('.tb-chart-stage')!;
        const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
        const cfg = createTestbedDefaultConfig(entry, state.themeMode, state.palette);
        cfg.renderer = state.renderer;
        cfg.autoSize = autoSize;
        cfg.i18n = { ...(cfg.i18n ?? {}), locale: state.locale, direction: state.direction };
        cfg.legend = {
          ...(typeof cfg.legend === 'object' && cfg.legend ? cfg.legend : {}),
          enabled: true,
          position: pos,
          wrap: legendWrap
        };
        cfg.view = { ...(cfg.view ?? { zoomable: true, pannable: true }), showControls: false };
        chart.setConfig(cfg);
        stage.appendChild(chart);
        legendFrag.appendChild(card);
      }
    }
    legendGrid.replaceChildren(legendFrag);

    // 2. All 8 view.controlsPosition slots
    const ctrlFrag = document.createDocumentFragment();
    for (const pos of VIEW_CONTROL_POSITIONS) {
      const card = document.createElement('article');
      card.className = 'tb-card';
      card.innerHTML = `
        <header class="tb-card-header">
          <h3 class="tb-card-title">controlsPosition: ${pos}</h3>
          <code>pad: ${controlsPadding}px</code>
        </header>
        <div class="tb-chart-stage" style="height:220px;"></div>
      `;
      const stage = card.querySelector<HTMLElement>('.tb-chart-stage')!;
      const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
      const cfg = createTestbedDefaultConfig(entry, state.themeMode, state.palette);
      cfg.renderer = state.renderer;
      cfg.i18n = { ...(cfg.i18n ?? {}), locale: state.locale, direction: state.direction };
      cfg.legend = false;
      cfg.view = {
        zoomable: true,
        pannable: true,
        showControls: true,
        controlsPosition: pos,
        controlsPadding
      };
      chart.setConfig(cfg);
      stage.appendChild(chart);
      ctrlFrag.appendChild(card);
    }
    controlsGrid.replaceChildren(ctrlFrag);
  }

  chartSelect.addEventListener('change', () => {
    selectedChartId = chartSelect.value;
    renderGrids();
  });
  widthInput.addEventListener('input', () => {
    containerWidth = Number(widthInput.value);
    widthOut.textContent = `${containerWidth}px`;
    legendGrid.style.setProperty('--tb-card-min', `${containerWidth}px`);
  });
  padInput.addEventListener('input', () => {
    controlsPadding = Number(padInput.value);
    padOut.textContent = `${controlsPadding}px`;
    renderGrids();
  });
  wrapInput.addEventListener('change', () => {
    legendWrap = wrapInput.checked;
    renderGrids();
  });

  renderGrids();

  return () => {
    legendGrid.replaceChildren();
    controlsGrid.replaceChildren();
  };
}
