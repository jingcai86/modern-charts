import type { ChartConfig, MCBaseChart } from '../../../src/index';
import { getByPath, setByPath } from '../../studio/utils/object-path';
import {
  createTestbedDefaultConfig,
  getTestbedAttributes,
  getTestbedChart,
  sweepChartAttributes,
  TESTBED_CHARTS,
  type ChartAttributeSpec
} from '../fixtures/chart-registry';
import type { TestbedGlobalState, TestbedPageCleanup } from '../types';

/**
 * Page 2 (#/attributes/:chartId): Exhaustive Attribute & Config Lab.
 * Renders every ChartAttributeSpec (chart-specific + every shared layer) with live resize handles,
 * raw JSON config editor, Shadow DOM + Event inspector, and an automated Sweep-All-Attributes verifier.
 */
export function renderAttributeLabPage(
  root: HTMLElement,
  state: TestbedGlobalState,
  initialChartId?: string
): TestbedPageCleanup {
  const entry = getTestbedChart(initialChartId ?? 'bar');
  const allSpecs = getTestbedAttributes(entry).filter(
    (spec) => !spec.configPath.startsWith('__') && spec.control !== 'markup'
  );

  let config: ChartConfig<any> = createTestbedDefaultConfig(
    entry,
    state.themeMode,
    state.palette
  );
  config.renderer = state.renderer;
  config.i18n = { ...(config.i18n ?? {}), locale: state.locale, direction: state.direction };

  let stageWidth = 720;
  let stageHeight = 380;
  let attrFilter = '';
  const eventLines: string[] = [];

  const page = document.createElement('section');
  page.className = 'tb-page tb-lab-page';
  page.innerHTML = `
    <div class="tb-toolbar">
      <div class="tb-toolbar-group">
        <label class="tb-inline-field">
          <span>Chart</span>
          <select id="tb-lab-chart-select">
            ${TESTBED_CHARTS.map(
              (c) => `<option value="${c.id}" ${c.id === entry.id ? 'selected' : ''}>${c.title} (${c.status})</option>`
            ).join('')}
          </select>
        </label>
        <label class="tb-inline-field">
          <span>W</span>
          <input id="tb-lab-width" type="range" min="240" max="1060" step="20" value="${stageWidth}" />
          <output id="tb-lab-width-out">${stageWidth}px</output>
        </label>
        <label class="tb-inline-field">
          <span>H</span>
          <input id="tb-lab-height" type="range" min="180" max="600" step="20" value="${stageHeight}" />
          <output id="tb-lab-height-out">${stageHeight}px</output>
        </label>
      </div>
      <div class="tb-toolbar-group">
        <button type="button" id="tb-lab-sweep" class="tb-btn tb-btn--primary">
          Run Attribute Sweep (${allSpecs.length} specs)
        </button>
        <button type="button" id="tb-lab-reset" class="tb-btn">Reset Config</button>
      </div>
    </div>

    <div class="tb-lab-grid">
      <div class="tb-lab-main">
        <div class="tb-card">
          <header class="tb-card-header">
            <div class="tb-card-title-group">
              <h2 class="tb-card-title">${entry.title}</h2>
              <code>&lt;${entry.tagName}&gt;</code>
              <span class="tb-badge tb-badge--${entry.status}">${entry.status}</span>
            </div>
            <div class="tb-telemetry" id="tb-lab-telemetry"></div>
          </header>
          <div class="tb-resizable-stage-wrap">
            <div class="tb-resizable-stage" id="tb-lab-stage" style="width:${stageWidth}px;height:${stageHeight}px;"></div>
          </div>
          <div class="tb-sweep-output" id="tb-lab-sweep-output" hidden></div>
        </div>

        <div class="tb-lab-bottom-grid">
          <div class="tb-card">
            <header class="tb-card-header">
              <h3 class="tb-card-title">Live JSON Config Editor</h3>
              <button type="button" id="tb-lab-apply-json" class="tb-btn">Apply JSON</button>
            </header>
            <textarea id="tb-lab-json" class="tb-code-area" spellcheck="false" aria-label="Chart JSON config"></textarea>
            <p class="tb-error-msg" id="tb-lab-json-error" hidden></p>
          </div>

          <div class="tb-card">
            <header class="tb-card-header">
              <h3 class="tb-card-title">Live Event &amp; Shadow DOM Log</h3>
              <button type="button" id="tb-lab-clear-events" class="tb-btn">Clear</button>
            </header>
            <div class="tb-event-log" id="tb-lab-event-log" role="log" aria-live="polite">
              <div class="tb-muted">Interact with the chart (click, hover, focus, zoom, select)...</div>
            </div>
          </div>
        </div>
      </div>

      <aside class="tb-card tb-lab-controls-panel">
        <header class="tb-card-header">
          <h3 class="tb-card-title">All Attributes (${allSpecs.length})</h3>
          <input
            type="search"
            id="tb-lab-attr-filter"
            class="tb-search-input"
            placeholder="Filter attributes…"
            aria-label="Filter chart attributes"
          />
        </header>
        <div class="tb-attr-groups" id="tb-lab-attr-groups"></div>
      </aside>
    </div>
  `;
  root.replaceChildren(page);

  const chartSelect = page.querySelector<HTMLSelectElement>('#tb-lab-chart-select')!;
  const widthInput = page.querySelector<HTMLInputElement>('#tb-lab-width')!;
  const widthOut = page.querySelector<HTMLOutputElement>('#tb-lab-width-out')!;
  const heightInput = page.querySelector<HTMLInputElement>('#tb-lab-height')!;
  const heightOut = page.querySelector<HTMLOutputElement>('#tb-lab-height-out')!;
  const stage = page.querySelector<HTMLElement>('#tb-lab-stage')!;
  const telemetry = page.querySelector<HTMLElement>('#tb-lab-telemetry')!;
  const sweepBtn = page.querySelector<HTMLButtonElement>('#tb-lab-sweep')!;
  const sweepOut = page.querySelector<HTMLElement>('#tb-lab-sweep-output')!;
  const resetBtn = page.querySelector<HTMLButtonElement>('#tb-lab-reset')!;
  const jsonArea = page.querySelector<HTMLTextAreaElement>('#tb-lab-json')!;
  const jsonError = page.querySelector<HTMLElement>('#tb-lab-json-error')!;
  const applyJsonBtn = page.querySelector<HTMLButtonElement>('#tb-lab-apply-json')!;
  const eventLog = page.querySelector<HTMLElement>('#tb-lab-event-log')!;
  const clearEventsBtn = page.querySelector<HTMLButtonElement>('#tb-lab-clear-events')!;
  const attrFilterInput = page.querySelector<HTMLInputElement>('#tb-lab-attr-filter')!;
  const attrGroupsEl = page.querySelector<HTMLElement>('#tb-lab-attr-groups')!;

  const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
  stage.appendChild(chart);

  function logEvent(type: string, detail: unknown): void {
    const ts = new Date().toLocaleTimeString([], { hour12: false });
    const summary =
      detail && typeof detail === 'object'
        ? JSON.stringify(detail).slice(0, 140)
        : String(detail ?? '');
    eventLines.unshift(`[${ts}] ${type}: ${summary}`);
    if (eventLines.length > 30) eventLines.pop();
    const frag = document.createDocumentFragment();
    for (const line of eventLines) {
      const row = document.createElement('div');
      row.className = 'tb-event-row';
      row.textContent = line;
      frag.appendChild(row);
    }
    eventLog.replaceChildren(frag);
  }

  const watchedEvents = [
    'mc-item-click',
    'mc-legend-click',
    'mc-selection-change',
    'mc-zoom',
    'mc-zoom-toggle',
    'mc-state-change'
  ];
  for (const evtName of watchedEvents) {
    chart.addEventListener(evtName, (evt) => {
      logEvent(evtName, (evt as CustomEvent).detail);
    });
  }

  function updateTelemetry(renderMs: number): void {
    const shadow = chart.shadowRoot;
    const svgNodes = shadow?.querySelectorAll('svg *').length ?? 0;
    const focusables = shadow?.querySelectorAll('[tabindex]').length ?? 0;
    const renderer = chart.activeRenderer ?? 'svg';
    telemetry.textContent = `Renderer: ${renderer.toUpperCase()} · SVG nodes: ${svgNodes} · Focusables: ${focusables} · ${renderMs.toFixed(1)} ms`;
  }

  function syncJsonPreview(): void {
    const { data: _omitData, ...rest } = config;
    jsonArea.value = JSON.stringify(rest, null, 2);
    jsonError.hidden = true;
  }

  function applyConfig(): void {
    const t0 = performance.now();
    chart.setConfig({ ...config });
    chart.render();
    updateTelemetry(performance.now() - t0);
    syncJsonPreview();
  }

  function renderAttributeControls(): void {
    const query = attrFilter.trim().toLowerCase();
    const byCategory = new Map<string, ChartAttributeSpec[]>();

    for (const spec of allSpecs) {
      if (spec.visibleWhen && !spec.visibleWhen(config)) continue;
      if (query) {
        const hay = `${spec.configPath} ${spec.label ?? ''} ${spec.category} ${spec.description}`.toLowerCase();
        if (!hay.includes(query)) continue;
      }
      const list = byCategory.get(spec.category) ?? [];
      list.push(spec);
      byCategory.set(spec.category, list);
    }

    const frag = document.createDocumentFragment();
    let idx = 0;
    for (const [category, specs] of byCategory) {
      const details = document.createElement('details');
      details.className = 'tb-attr-group';
      details.open = idx < 2 || query.length > 0;
      idx++;

      const summary = document.createElement('summary');
      summary.className = 'tb-attr-group-summary';
      summary.textContent = `${category} (${specs.length})`;
      details.appendChild(summary);

      const listEl = document.createElement('div');
      listEl.className = 'tb-attr-list';

      for (const spec of specs) {
        const current = getByPath(config, spec.configPath) ?? spec.defaultValue;
        const row = document.createElement('div');
        row.className = 'tb-attr-row';

        const label = document.createElement('label');
        const controlId = `tb-attr-${spec.configPath.replace(/[^a-z0-9]/gi, '-')}`;
        label.htmlFor = controlId;
        label.className = 'tb-attr-label';
        label.title = spec.description;
        label.innerHTML = `<span></span><code></code>`;
        label.firstElementChild!.textContent = spec.label ?? spec.configPath;
        label.lastElementChild!.textContent = spec.configPath;

        let control: HTMLElement;
        if (spec.control === 'boolean') {
          const input = document.createElement('input');
          input.type = 'checkbox';
          input.id = controlId;
          input.checked = Boolean(current);
          input.addEventListener('change', () => {
            setByPath(config, spec.configPath, input.checked);
            applyConfig();
            renderAttributeControls();
          });
          control = input;
        } else if (spec.control === 'select') {
          const select = document.createElement('select');
          select.id = controlId;
          for (const opt of spec.options ?? []) {
            const o = document.createElement('option');
            o.value = opt.value;
            o.textContent = opt.label;
            o.selected = String(current) === opt.value;
            select.appendChild(o);
          }
          select.addEventListener('change', () => {
            setByPath(config, spec.configPath, select.value === '' ? undefined : select.value);
            applyConfig();
            renderAttributeControls();
          });
          control = select;
        } else if (spec.control === 'range' || spec.control === 'number') {
          const wrap = document.createElement('div');
          wrap.className = 'tb-range-wrap';
          const input = document.createElement('input');
          input.type = spec.control === 'range' ? 'range' : 'number';
          input.id = controlId;
          if (spec.min !== undefined) input.min = String(spec.min);
          if (spec.max !== undefined) input.max = String(spec.max);
          if (spec.step !== undefined) input.step = String(spec.step);
          const numericVal = typeof current === 'number' ? current : Number(spec.defaultValue ?? 0);
          input.value = Number.isFinite(numericVal) ? String(numericVal) : '0';
          const out = document.createElement('output');
          out.textContent = input.value;
          input.addEventListener('input', () => {
            const parsed = Number(input.value);
            if (!Number.isNaN(parsed)) {
              out.textContent = String(parsed);
              setByPath(config, spec.configPath, parsed);
              applyConfig();
            }
          });
          wrap.append(input, out);
          control = wrap;
        } else if (spec.control === 'color') {
          const input = document.createElement('input');
          input.type = 'color';
          input.id = controlId;
          input.value = typeof current === 'string' && /^#[0-9a-f]{6}$/i.test(current) ? current : '#6366f1';
          input.addEventListener('input', () => {
            setByPath(config, spec.configPath, input.value);
            applyConfig();
          });
          control = input;
        } else {
          const input = document.createElement('input');
          input.type = 'text';
          input.id = controlId;
          input.value = current === undefined || current === null ? '' : String(current);
          input.addEventListener('change', () => {
            setByPath(config, spec.configPath, input.value);
            applyConfig();
          });
          control = input;
        }

        row.append(label, control);
        listEl.appendChild(row);
      }

      details.appendChild(listEl);
      frag.appendChild(details);
    }

    attrGroupsEl.replaceChildren(frag);
  }

  chartSelect.addEventListener('change', () => {
    window.location.hash = `#/attributes/${chartSelect.value}`;
  });

  widthInput.addEventListener('input', () => {
    stageWidth = Number(widthInput.value);
    widthOut.textContent = `${stageWidth}px`;
    stage.style.width = `${stageWidth}px`;
    chart.render();
  });

  heightInput.addEventListener('input', () => {
    stageHeight = Number(heightInput.value);
    heightOut.textContent = `${stageHeight}px`;
    stage.style.height = `${stageHeight}px`;
    chart.render();
  });

  attrFilterInput.addEventListener('input', () => {
    attrFilter = attrFilterInput.value;
    renderAttributeControls();
  });

  applyJsonBtn.addEventListener('click', () => {
    try {
      const parsed = JSON.parse(jsonArea.value);
      config = { ...parsed, data: config.data };
      jsonError.hidden = true;
      applyConfig();
      renderAttributeControls();
    } catch (err) {
      jsonError.textContent = err instanceof Error ? err.message : String(err);
      jsonError.hidden = false;
    }
  });

  resetBtn.addEventListener('click', () => {
    config = createTestbedDefaultConfig(entry, state.themeMode, state.palette);
    config.renderer = state.renderer;
    config.i18n = { ...(config.i18n ?? {}), locale: state.locale, direction: state.direction };
    sweepOut.hidden = true;
    applyConfig();
    renderAttributeControls();
  });

  clearEventsBtn.addEventListener('click', () => {
    eventLines.length = 0;
    eventLog.innerHTML = '<div class="tb-muted">Cleared.</div>';
  });

  sweepBtn.addEventListener('click', () => {
    const report = sweepChartAttributes(chart, entry, config);
    sweepOut.hidden = false;
    const statusClass = report.failures.length === 0 ? 'tb-pass' : 'tb-fail';
    sweepOut.className = `tb-sweep-output ${statusClass}`;

    const summary = document.createElement('div');
    const statusStrong = document.createElement('strong');
    statusStrong.textContent = report.failures.length === 0 ? 'PASS' : 'FAIL';
    const tagCode = document.createElement('code');
    tagCode.textContent = `<${entry.tagName}>`;
    summary.append(
      statusStrong,
      `: Swept ${report.totalChecks} value checks across ${report.totalAttributes} attributes on `,
      tagCode,
      ` in ${report.durationMs} ms (${report.passedChecks}/${report.totalChecks} passed).`
    );

    const nodes: Node[] = [summary];
    if (report.failures.length > 0) {
      const list = document.createElement('ul');
      for (const failure of report.failures) {
        const li = document.createElement('li');
        const pathCode = document.createElement('code');
        pathCode.textContent = failure.configPath;
        li.append(pathCode, ` = ${String(failure.value)}: ${failure.error}`);
        list.appendChild(li);
      }
      nodes.push(list);
    }
    sweepOut.replaceChildren(...nodes);
  });

  applyConfig();
  renderAttributeControls();

  return () => {
    stage.replaceChildren();
  };
}
