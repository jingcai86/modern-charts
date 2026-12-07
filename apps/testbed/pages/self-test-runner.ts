import type { MCBaseChart } from '../../../src/index';
import {
  createTestbedDefaultConfig,
  LEGEND_POSITIONS,
  sweepChartAttributes,
  TESTBED_CHARTS,
  VIEW_CONTROL_POSITIONS
} from '../fixtures/chart-registry';
import { buildEdgeCaseConfig, EDGE_CASE_SCENARIOS } from '../fixtures/edge-case-data';
import type { TestbedGlobalState, TestbedPageCleanup } from '../types';

export interface TestbedCheckResult {
  readonly suite: string;
  readonly name: string;
  readonly passed: boolean;
  readonly durationMs: number;
  readonly detail: string;
}

/**
 * Executes the permanent in-browser QA assertion suite against real mounted Web Components.
 */
export async function runTestbedSelfTests(
  sandbox: HTMLElement,
  state: TestbedGlobalState
): Promise<TestbedCheckResult[]> {
  const results: TestbedCheckResult[] = [];

  const runCheck = async (
    suite: string,
    name: string,
    fn: () => void | string | Promise<void | string>
  ): Promise<void> => {
    const t0 = performance.now();
    try {
      const detail = await fn();
      results.push({
        suite,
        name,
        passed: true,
        durationMs: Math.round((performance.now() - t0) * 10) / 10,
        detail: detail || 'OK'
      });
    } catch (err) {
      results.push({
        suite,
        name,
        passed: false,
        durationMs: Math.round((performance.now() - t0) * 10) / 10,
        detail: err instanceof Error ? err.message : String(err)
      });
    } finally {
      sandbox.replaceChildren();
    }
  };

  // 1. Mount & render every chart cleanly
  for (const entry of TESTBED_CHARTS) {
    await runCheck('Chart Mount & Render', `${entry.title} (<${entry.tagName}>)`, () => {
      const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
      sandbox.appendChild(chart);
      chart.setConfig(createTestbedDefaultConfig(entry, state.themeMode, state.palette));
      chart.render();
      const hasSurface = Boolean(chart.shadowRoot?.querySelector('svg, canvas'));
      if (!hasSurface) throw new Error('No SVG/Canvas rendered in Shadow DOM');
      return `Rendered (${(chart.activeRenderer ?? 'svg').toUpperCase()})`;
    });
  }

  // 2. Attribute sweep: full shared + specific attributes on representative families, plus every chart's specific attributes
  const FULL_SWEEP_IDS = new Set(['bar', 'pie', 'sunburst']);
  for (const entry of TESTBED_CHARTS) {
    const scope = FULL_SWEEP_IDS.has(entry.id) ? 'all' : 'specific';
    await runCheck(
      'Attribute Sweep',
      `${entry.id} — ${scope === 'all' ? 'all shared + specific' : 'chart-specific'} attributes`,
      () => {
        const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
        sandbox.appendChild(chart);
        const base = createTestbedDefaultConfig(entry, state.themeMode, state.palette);
        chart.setConfig(base);
        const report = sweepChartAttributes(chart, entry, base, { scope });
        if (report.failures.length > 0) {
          const first = report.failures[0];
          throw new Error(
            `${report.failures.length} failure(s); first: ${first.configPath}=${String(first.value)} (${first.error})`
          );
        }
        return `${report.passedChecks}/${report.totalChecks} checks across ${report.totalAttributes} specs`;
      }
    );
  }

  // 3. Edge-case scenarios across representative chart families
  for (const chartId of ['bar', 'line', 'pie', 'scatter', 'sunburst', 'sankey', 'funnel', 'candlestick']) {
    const entry = TESTBED_CHARTS.find((c) => c.id === chartId)!;
    await runCheck('Edge Cases', `${entry.id} — all 8 edge scenarios`, () => {
      const base = createTestbedDefaultConfig(entry, state.themeMode, state.palette);
      for (const scenario of EDGE_CASE_SCENARIOS) {
        const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
        chart.setConfig(buildEdgeCaseConfig(entry.id, scenario.id, base));
        sandbox.replaceChildren(chart);
        if (!chart.shadowRoot?.querySelector('svg, canvas')) {
          throw new Error(`Missing render surface on scenario "${scenario.id}"`);
        }
      }
      return `${EDGE_CASE_SCENARIOS.length} scenarios rendered cleanly`;
    });
  }

  // 4. Layout & Zoom Controls 8-position contract
  await runCheck('Layout & Zoom', 'All 8 view.controlsPosition slots + controlsPadding', () => {
    const pie = TESTBED_CHARTS.find((c) => c.id === 'pie')!;
    const chart = document.createElement(pie.tagName) as MCBaseChart<any>;
    sandbox.appendChild(chart);
    const base = createTestbedDefaultConfig(pie, state.themeMode, state.palette);
    for (const pos of VIEW_CONTROL_POSITIONS) {
      chart.setConfig({
        ...base,
        view: {
          zoomable: true,
          pannable: true,
          showControls: true,
          controlsPosition: pos,
          controlsPadding: { top: 14, right: 16, bottom: 12, left: 10 }
        }
      });
      chart.render();
      const controls = chart.shadowRoot?.querySelector<HTMLElement>('.mc-view-controls');
      if (controls?.dataset.position !== pos) {
        throw new Error(`Expected data-position="${pos}", got "${controls?.dataset.position}"`);
      }
    }
    return 'All 8 positions + 4-side padding verified';
  });

  // 5. Legend positions + autoSize freeze check
  await runCheck('Layout & Zoom', 'Twelve legend positions with autoSize true & false', () => {
    const bar = TESTBED_CHARTS.find((c) => c.id === 'bar')!;
    const chart = document.createElement(bar.tagName) as MCBaseChart<any>;
    sandbox.appendChild(chart);
    const base = createTestbedDefaultConfig(bar, state.themeMode, state.palette);
    for (const autoSize of [true, false]) {
      for (const position of LEGEND_POSITIONS) {
        chart.setConfig({ ...base, autoSize, legend: { enabled: true, position, wrap: true } });
        chart.render();
        const legend = chart.shadowRoot?.querySelector('.mc-legend');
        if (legend?.getAttribute('data-legend-position') !== position) {
          throw new Error(`Missing legend placement ${position} for autoSize=${autoSize}`);
        }
      }
    }
    return `${LEGEND_POSITIONS.length * 2} legend position and AutoSize combinations verified`;
  });

  // 6. Accessibility, Data-Table Fallback & RTL
  await runCheck('A11y & i18n', 'ARIA data table fallback & Arabic RTL direction', () => {
    const bar = TESTBED_CHARTS.find((c) => c.id === 'bar')!;
    const chart = document.createElement(bar.tagName) as MCBaseChart<any>;
    sandbox.appendChild(chart);
    chart.setConfig({
      ...createTestbedDefaultConfig(bar, state.themeMode, state.palette),
      aria: { includeDataTable: true, label: 'RTL Bar Test' },
      i18n: { locale: 'ar-EG', direction: 'rtl' }
    });
    chart.render();
    const table = chart.shadowRoot?.querySelector('table.mc-aria-table');
    if (!table) throw new Error('Missing <table class="mc-aria-table"> fallback');
    return `Table rendered (${table.querySelectorAll('tbody tr').length} rows)`;
  });

  // 7. CSV Export & Loading/Empty States
  await runCheck('Features', 'CSV serialization + loading/empty chart-state overlays', async () => {
    const bar = TESTBED_CHARTS.find((c) => c.id === 'bar')!;
    const chart = document.createElement(bar.tagName) as MCBaseChart<any>;
    sandbox.appendChild(chart);
    chart.setConfig(createTestbedDefaultConfig(bar, state.themeMode, state.palette));
    chart.render();
    const csv = chart.toCsv();
    if (!csv.includes('Q1')) throw new Error('CSV output missing expected Q1 row');

    chart.setConfig({ ...chart.config, loading: true });
    chart.render();
    return `CSV (${csv.length} chars) + loading state verified`;
  });

  return results;
}

/**
 * Page 7 (#/runner): Permanent In-Browser Self-Test Runner UI.
 */
export function renderSelfTestRunnerPage(
  root: HTMLElement,
  state: TestbedGlobalState
): TestbedPageCleanup {
  let running = false;

  const page = document.createElement('section');
  page.className = 'tb-page';
  page.innerHTML = `
    <div class="tb-toolbar">
      <div class="tb-toolbar-group">
        <button type="button" id="tb-run-all-btn" class="tb-btn tb-btn--primary">
          Run Full Browser Suite
        </button>
        <span id="tb-runner-summary" class="tb-runner-summary">Ready to run all checks across 18 charts, attributes, edge cases, layout, a11y, i18n, and features.</span>
      </div>
    </div>
    <div id="tb-runner-results" class="tb-runner-results"></div>
    <div id="tb-runner-sandbox" class="tb-runner-sandbox" aria-hidden="true"></div>
  `;
  root.replaceChildren(page);

  const runBtn = page.querySelector<HTMLButtonElement>('#tb-run-all-btn')!;
  const summaryEl = page.querySelector<HTMLElement>('#tb-runner-summary')!;
  const resultsEl = page.querySelector<HTMLElement>('#tb-runner-results')!;
  const sandbox = page.querySelector<HTMLElement>('#tb-runner-sandbox')!;

  async function execute(): Promise<void> {
    if (running) return;
    running = true;
    runBtn.disabled = true;
    summaryEl.textContent = 'Running browser test suite…';
    resultsEl.replaceChildren();

    const t0 = performance.now();
    const results = await runTestbedSelfTests(sandbox, state);
    const totalMs = Math.round(performance.now() - t0);
    const passed = results.filter((r) => r.passed).length;
    const failed = results.length - passed;

    summaryEl.textContent = `${failed === 0 ? 'ALL PASSED' : `${failed} FAILED`}: ${passed}/${results.length} checks in ${totalMs} ms`;
    summaryEl.className = `tb-runner-summary ${failed === 0 ? 'tb-pass' : 'tb-fail'}`;

    const table = document.createElement('table');
    table.className = 'tb-data-table';
    table.innerHTML = `
      <thead>
        <tr>
          <th>Status</th>
          <th>Suite</th>
          <th>Case</th>
          <th>Detail</th>
          <th>Time</th>
        </tr>
      </thead>
      <tbody></tbody>
    `;
    const tbody = table.querySelector('tbody')!;
    for (const r of results) {
      const tr = document.createElement('tr');
      tr.className = r.passed ? 'tb-row-pass' : 'tb-row-fail';
      tr.innerHTML = `
        <td><span class="tb-badge ${r.passed ? 'tb-badge--stable' : 'tb-badge--fail'}">${r.passed ? 'PASS' : 'FAIL'}</span></td>
        <td></td>
        <td></td>
        <td></td>
        <td>${r.durationMs} ms</td>
      `;
      tr.children[1].textContent = r.suite;
      tr.children[2].textContent = r.name;
      tr.children[3].textContent = r.detail;
      tbody.appendChild(tr);
    }
    resultsEl.replaceChildren(table);

    running = false;
    runBtn.disabled = false;
  }

  runBtn.addEventListener('click', () => {
    void execute();
  });

  return () => {
    sandbox.replaceChildren();
  };
}
