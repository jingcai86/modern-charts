import type { MCBaseChart } from '../../../src/index';
import {
  createTestbedDefaultConfig,
  getTestbedChart,
  TESTBED_CHARTS,
  TESTBED_LOCALES
} from '../fixtures/chart-registry';
import type { TestbedGlobalState, TestbedPageCleanup } from '../types';

/**
 * Page 6 (#/a11y-i18n): Accessibility, ARIA Roles, Data-Table Fallback, and 10-Locale / RTL Lab.
 */
export function renderA11yI18nPage(
  root: HTMLElement,
  state: TestbedGlobalState
): TestbedPageCleanup {
  let selectedChartId = 'bar';
  let activeLocaleCode: string = state.locale;
  let activeDirection: 'ltr' | 'rtl' = state.direction;
  let includeDataTable = true;
  let formatStyle: 'decimal' | 'currency' | 'percent' = 'currency';

  const page = document.createElement('section');
  page.className = 'tb-page';
  page.innerHTML = `
    <div class="tb-toolbar">
      <div class="tb-toolbar-group">
        <label class="tb-inline-field">
          <span>Chart</span>
          <select id="tb-a11y-chart">
            ${TESTBED_CHARTS.map(
              (c) => `<option value="${c.id}" ${c.id === selectedChartId ? 'selected' : ''}>${c.title}</option>`
            ).join('')}
          </select>
        </label>
        <label class="tb-inline-field">
          <span>Locale</span>
          <select id="tb-a11y-locale">
            ${TESTBED_LOCALES.map(
              (loc) => `<option value="${loc.code}" ${loc.code === activeLocaleCode ? 'selected' : ''}>${loc.label}</option>`
            ).join('')}
          </select>
        </label>
        <label class="tb-inline-field">
          <span>Direction</span>
          <select id="tb-a11y-dir">
            <option value="ltr" ${activeDirection === 'ltr' ? 'selected' : ''}>LTR</option>
            <option value="rtl" ${activeDirection === 'rtl' ? 'selected' : ''}>RTL</option>
          </select>
        </label>
        <label class="tb-inline-field">
          <span>Number Style</span>
          <select id="tb-a11y-style">
            <option value="currency" selected>Currency</option>
            <option value="decimal">Decimal</option>
            <option value="percent">Percent</option>
          </select>
        </label>
        <label class="tb-checkbox">
          <input id="tb-a11y-table-toggle" type="checkbox" checked />
          <span>aria.includeDataTable</span>
        </label>
      </div>
    </div>

    <div class="tb-features-grid">
      <article class="tb-card">
        <header class="tb-card-header">
          <h2 class="tb-card-title">Live Localized &amp; Accessible Chart</h2>
          <div class="tb-telemetry" id="tb-a11y-stats"></div>
        </header>
        <div class="tb-chart-stage" id="tb-a11y-stage" style="height:300px;"></div>
      </article>

      <article class="tb-card">
        <header class="tb-card-header">
          <h2 class="tb-card-title">Shadow DOM ARIA &amp; Data-Table Audit</h2>
        </header>
        <div class="tb-a11y-audit" id="tb-a11y-audit"></div>
      </article>
    </div>
  `;
  root.replaceChildren(page);

  const chartSelect = page.querySelector<HTMLSelectElement>('#tb-a11y-chart')!;
  const localeSelect = page.querySelector<HTMLSelectElement>('#tb-a11y-locale')!;
  const dirSelect = page.querySelector<HTMLSelectElement>('#tb-a11y-dir')!;
  const styleSelect = page.querySelector<HTMLSelectElement>('#tb-a11y-style')!;
  const tableToggle = page.querySelector<HTMLInputElement>('#tb-a11y-table-toggle')!;
  const stage = page.querySelector<HTMLElement>('#tb-a11y-stage')!;
  const stats = page.querySelector<HTMLElement>('#tb-a11y-stats')!;
  const auditEl = page.querySelector<HTMLElement>('#tb-a11y-audit')!;

  function renderView(): void {
    const entry = getTestbedChart(selectedChartId);
    const localeInfo = TESTBED_LOCALES.find((l) => l.code === activeLocaleCode) ?? TESTBED_LOCALES[0];

    const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
    const cfg = createTestbedDefaultConfig(entry, state.themeMode, state.palette);
    cfg.renderer = state.renderer;
    cfg.aria = {
      ...(cfg.aria ?? {}),
      includeDataTable,
      label: `${entry.title} (${localeInfo.code})`
    };
    cfg.i18n = {
      locale: localeInfo.code,
      direction: activeDirection,
      timeZone: localeInfo.timeZone
    };
    const formatter = new Intl.NumberFormat(
      localeInfo.code,
      formatStyle === 'currency'
        ? { style: 'currency', currency: localeInfo.currency, maximumFractionDigits: 0 }
        : formatStyle === 'percent'
          ? { style: 'percent' }
          : { maximumFractionDigits: 1 }
    );
    cfg.valueFormat = (val: number) =>
      formatter.format(formatStyle === 'percent' ? val / 100 : val);

    stage.replaceChildren(chart);
    chart.setConfig(cfg);
    chart.render();

    const shadow = chart.shadowRoot;
    const figureRole = shadow?.querySelector('[role="figure"], svg[role]')?.getAttribute('role') ?? 'none';
    const focusables = shadow?.querySelectorAll('[tabindex]').length ?? 0;
    const itemRoles = shadow?.querySelectorAll('[role="graphics-symbol"], [role="listitem"]').length ?? 0;
    const liveRegions = shadow?.querySelectorAll('[aria-live]').length ?? 0;
    const table = shadow?.querySelector<HTMLTableElement>('table.mc-aria-table');
    const rowCount = table?.querySelectorAll('tbody tr').length ?? 0;

    stats.textContent = `dir="${activeDirection}" · role="${figureRole}" · [tabindex]: ${focusables} · items: ${itemRoles} · aria-live: ${liveRegions}`;

    const auditFrag = document.createDocumentFragment();
    const summaryList = document.createElement('ul');
    summaryList.className = 'tb-audit-list';
    const rows: Array<[string, string]> = [
      ['Locale / TimeZone', `${localeInfo.code} / ${localeInfo.timeZone}`],
      ['Direction', activeDirection.toUpperCase()],
      ['Focusable Nodes ([tabindex])', String(focusables)],
      ['ARIA Item Roles', String(itemRoles)],
      ['Polite Live Regions', String(liveRegions)],
      ['Semantic Data Table Rows', table ? `${rowCount} rows` : 'disabled']
    ];
    for (const [k, v] of rows) {
      const li = document.createElement('li');
      li.innerHTML = `<span></span><strong></strong>`;
      li.firstElementChild!.textContent = k;
      li.lastElementChild!.textContent = v;
      summaryList.appendChild(li);
    }
    auditFrag.appendChild(summaryList);

    if (table) {
      const cloneWrap = document.createElement('div');
      cloneWrap.className = 'tb-table-preview';
      const clone = table.cloneNode(true) as HTMLTableElement;
      clone.removeAttribute('style');
      clone.className = 'tb-data-table';
      cloneWrap.appendChild(clone);
      auditFrag.appendChild(cloneWrap);
    }

    auditEl.replaceChildren(auditFrag);
  }

  chartSelect.addEventListener('change', () => {
    selectedChartId = chartSelect.value;
    renderView();
  });
  localeSelect.addEventListener('change', () => {
    activeLocaleCode = localeSelect.value;
    const info = TESTBED_LOCALES.find((l) => l.code === activeLocaleCode);
    if (info) {
      activeDirection = info.direction;
      dirSelect.value = activeDirection;
    }
    renderView();
  });
  dirSelect.addEventListener('change', () => {
    activeDirection = dirSelect.value as 'ltr' | 'rtl';
    renderView();
  });
  styleSelect.addEventListener('change', () => {
    formatStyle = styleSelect.value as typeof formatStyle;
    renderView();
  });
  tableToggle.addEventListener('change', () => {
    includeDataTable = tableToggle.checked;
    renderView();
  });

  renderView();

  return () => {
    stage.replaceChildren();
  };
}
