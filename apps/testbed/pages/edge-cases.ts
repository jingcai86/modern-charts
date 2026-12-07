import type { MCBaseChart } from '../../../src/index';
import {
  createTestbedDefaultConfig,
  getTestbedChart,
  TESTBED_CHARTS
} from '../fixtures/chart-registry';
import {
  buildEdgeCaseConfig,
  EDGE_CASE_SCENARIOS
} from '../fixtures/edge-case-data';
import type { TestbedGlobalState, TestbedPageCleanup } from '../types';

/**
 * Page 4 (#/edge-cases): Data edge cases, Chart States (loading/empty), Static/Focusable flags, and Stress benchmarks.
 */
export function renderEdgeCasesPage(
  root: HTMLElement,
  state: TestbedGlobalState
): TestbedPageCleanup {
  let selectedChartId = 'bar';

  const page = document.createElement('section');
  page.className = 'tb-page';
  page.innerHTML = `
    <div class="tb-toolbar">
      <div class="tb-toolbar-group">
        <label class="tb-inline-field">
          <span>Chart</span>
          <select id="tb-edge-chart">
            ${TESTBED_CHARTS.map(
              (c) => `<option value="${c.id}" ${c.id === selectedChartId ? 'selected' : ''}>${c.title} (${c.status})</option>`
            ).join('')}
          </select>
        </label>
      </div>
    </div>

    <h2 class="tb-section-heading">1. Data &amp; Scale Edge Cases</h2>
    <div class="tb-matrix-grid" id="tb-edge-data-grid"></div>

    <h2 class="tb-section-heading">2. Lifecycle, State Overlays &amp; Interaction Modes</h2>
    <div class="tb-matrix-grid" id="tb-edge-modes-grid"></div>
  `;
  root.replaceChildren(page);

  const chartSelect = page.querySelector<HTMLSelectElement>('#tb-edge-chart')!;
  const dataGrid = page.querySelector<HTMLElement>('#tb-edge-data-grid')!;
  const modesGrid = page.querySelector<HTMLElement>('#tb-edge-modes-grid')!;

  function renderCases(): void {
    const entry = getTestbedChart(selectedChartId);
    const baseConfig = createTestbedDefaultConfig(entry, state.themeMode, state.palette);
    baseConfig.renderer = state.renderer;
    baseConfig.i18n = { ...(baseConfig.i18n ?? {}), locale: state.locale, direction: state.direction };

    // 1. All 8 data edge cases
    const dataFrag = document.createDocumentFragment();
    for (const scenario of EDGE_CASE_SCENARIOS) {
      const card = document.createElement('article');
      card.className = 'tb-card';
      card.dataset.scenario = scenario.id;

      const cfg = buildEdgeCaseConfig(entry.id, scenario.id, baseConfig);
      const stage = document.createElement('div');
      stage.className = 'tb-chart-stage';
      stage.style.height = '240px';

      let statusText = 'OK';
      let isErr = false;
      const t0 = performance.now();
      try {
        const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
        chart.setConfig(cfg);
        stage.appendChild(chart);
        statusText = `${(performance.now() - t0).toFixed(1)} ms · ${(chart.activeRenderer ?? 'svg').toUpperCase()}`;
      } catch (err) {
        isErr = true;
        statusText = err instanceof Error ? err.message : String(err);
      }

      const header = document.createElement('header');
      header.className = 'tb-card-header';

      const headingWrap = document.createElement('div');
      const titleEl = document.createElement('h3');
      titleEl.className = 'tb-card-title';
      titleEl.textContent = scenario.label;
      const descEl = document.createElement('p');
      descEl.className = 'tb-card-desc';
      descEl.textContent = scenario.description;
      headingWrap.append(titleEl, descEl);

      const badge = document.createElement('span');
      badge.className = `tb-badge ${isErr ? 'tb-badge--fail' : 'tb-badge--stable'}`;
      badge.textContent = statusText;

      header.append(headingWrap, badge);
      card.append(header, stage);
      dataFrag.appendChild(card);
    }
    dataGrid.replaceChildren(dataFrag);

    // 2. State overlays & interaction mode variants
    const modeVariants: Array<{
      id: string;
      title: string;
      desc: string;
      patch: Record<string, unknown>;
    }> = [
      {
        id: 'loading-state',
        title: 'Loading Overlay (loading: true)',
        desc: 'Displays built-in <mc-chart-state> spinner overlay.',
        patch: { loading: true }
      },
      {
        id: 'empty-state',
        title: 'Empty State Overlay (data: [])',
        desc: 'Displays built-in <mc-chart-state> empty-state overlay.',
        patch: {
          data: entry.id === 'sankey'
            ? { nodes: [], links: [] }
            : entry.id === 'chord'
              ? { keys: [], matrix: [] }
              : entry.id === 'sunburst' || entry.id === 'treemap' || entry.id === 'circle-packing' || entry.id === 'tree'
                ? { name: 'Empty', children: [] }
                : []
        }
      },
      {
        id: 'static-chart',
        title: 'Static Chart (isInteractive: false)',
        desc: 'Disables pointer hover/tooltip listeners while keeping focusable ARIA structure.',
        patch: { isInteractive: false, isFocusable: true }
      },
      {
        id: 'non-focusable',
        title: 'Non-Focusable (isFocusable: false)',
        desc: 'Removes item tabindex attributes for decorative/preview embeds.',
        patch: { isInteractive: false, isFocusable: false }
      }
    ];

    const modeFrag = document.createDocumentFragment();
    for (const variant of modeVariants) {
      const card = document.createElement('article');
      card.className = 'tb-card';
      card.innerHTML = `
        <header class="tb-card-header">
          <div>
            <h3 class="tb-card-title">${variant.title}</h3>
            <p class="tb-card-desc">${variant.desc}</p>
          </div>
        </header>
        <div class="tb-chart-stage" style="height:240px;"></div>
      `;
      const stage = card.querySelector<HTMLElement>('.tb-chart-stage')!;
      const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
      chart.setConfig({ ...baseConfig, ...variant.patch });
      stage.appendChild(chart);
      modeFrag.appendChild(card);
    }
    modesGrid.replaceChildren(modeFrag);
  }

  chartSelect.addEventListener('change', () => {
    selectedChartId = chartSelect.value;
    renderCases();
  });

  renderCases();

  return () => {
    dataGrid.replaceChildren();
    modesGrid.replaceChildren();
  };
}
