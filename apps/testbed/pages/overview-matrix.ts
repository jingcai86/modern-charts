import type { LegendPosition, MCBaseChart } from '../../../src/index';
import {
  createTestbedDefaultConfig,
  LEGEND_POSITIONS,
  TESTBED_CHARTS,
  WEBGL_CAPABLE_CHART_IDS
} from '../fixtures/chart-registry';
import type { TestbedGlobalState, TestbedPageCleanup } from '../types';

/**
 * Page 1 (#/): Renders all 18 chart types simultaneously in a configurable QA grid.
 * Lets testers sweep autoSize, legend position, status filter, card width, and renderer across every chart at once.
 */
export function renderOverviewMatrixPage(
  root: HTMLElement,
  state: TestbedGlobalState
): TestbedPageCleanup {
  let statusFilter: 'all' | 'stable' | 'beta' | 'webgl' = 'all';
  let autoSizeMode: 'default' | 'true' | 'false' = 'default';
  let legendOverride: 'default' | LegendPosition | 'hidden' = 'default';
  let cardHeight = 280;
  let minCardWidth = 360;
  let showControls = true;

  const page = document.createElement('section');
  page.className = 'tb-page';
  page.innerHTML = `
    <div class="tb-toolbar">
      <div class="tb-toolbar-group">
        <span class="tb-toolbar-label">Charts:</span>
        <button type="button" class="tb-pill is-active" data-status="all">All (${TESTBED_CHARTS.length})</button>
        <button type="button" class="tb-pill" data-status="stable">Stable</button>
        <button type="button" class="tb-pill" data-status="beta">Beta</button>
        <button type="button" class="tb-pill" data-status="webgl">WebGL (${WEBGL_CAPABLE_CHART_IDS.size})</button>
      </div>
      <div class="tb-toolbar-group">
        <label class="tb-inline-field">
          <span>autoSize</span>
          <select id="tb-matrix-autosize">
            <option value="default">Chart default</option>
            <option value="true">Force true</option>
            <option value="false">Force false</option>
          </select>
        </label>
        <label class="tb-inline-field">
          <span>Legend</span>
          <select id="tb-matrix-legend">
            <option value="default">Default</option>
            ${LEGEND_POSITIONS.map((pos) => `<option value="${pos}">${pos}</option>`).join('')}
            <option value="hidden">Hidden</option>
          </select>
        </label>
        <label class="tb-inline-field">
          <span>Width</span>
          <input id="tb-matrix-width" type="range" min="240" max="620" step="20" value="${minCardWidth}" />
          <output id="tb-matrix-width-out">${minCardWidth}px</output>
        </label>
        <label class="tb-inline-field">
          <span>Height</span>
          <input id="tb-matrix-height" type="range" min="180" max="460" step="20" value="${cardHeight}" />
          <output id="tb-matrix-height-out">${cardHeight}px</output>
        </label>
        <label class="tb-checkbox">
          <input id="tb-matrix-zoom-controls" type="checkbox" checked />
          <span>Zoom controls</span>
        </label>
      </div>
    </div>
    <div class="tb-matrix-grid" id="tb-matrix-grid"></div>
  `;
  root.replaceChildren(page);

  const grid = page.querySelector<HTMLElement>('#tb-matrix-grid')!;
  const autoSizeSelect = page.querySelector<HTMLSelectElement>('#tb-matrix-autosize')!;
  const legendSelect = page.querySelector<HTMLSelectElement>('#tb-matrix-legend')!;
  const widthInput = page.querySelector<HTMLInputElement>('#tb-matrix-width')!;
  const widthOut = page.querySelector<HTMLOutputElement>('#tb-matrix-width-out')!;
  const heightInput = page.querySelector<HTMLInputElement>('#tb-matrix-height')!;
  const heightOut = page.querySelector<HTMLOutputElement>('#tb-matrix-height-out')!;
  const zoomCheckbox = page.querySelector<HTMLInputElement>('#tb-matrix-zoom-controls')!;

  function renderMatrix(): void {
    grid.style.setProperty('--tb-card-min', `${minCardWidth}px`);
    grid.style.setProperty('--tb-stage-h', `${cardHeight}px`);

    const filtered = TESTBED_CHARTS.filter((entry) => {
      if (statusFilter === 'stable') return entry.status === 'stable';
      if (statusFilter === 'beta') return entry.status === 'beta';
      if (statusFilter === 'webgl') return WEBGL_CAPABLE_CHART_IDS.has(entry.id);
      return true;
    });

    const frag = document.createDocumentFragment();
    for (const entry of filtered) {
      const card = document.createElement('article');
      card.className = 'tb-card';
      card.dataset.chartId = entry.id;

      const header = document.createElement('header');
      header.className = 'tb-card-header';

      const titleGroup = document.createElement('div');
      titleGroup.className = 'tb-card-title-group';
      const title = document.createElement('h2');
      title.className = 'tb-card-title';
      title.textContent = entry.title;
      const badge = document.createElement('span');
      badge.className = `tb-badge tb-badge--${entry.status}`;
      badge.textContent = entry.status;
      titleGroup.append(title, badge);
      if (WEBGL_CAPABLE_CHART_IDS.has(entry.id)) {
        const glBadge = document.createElement('span');
        glBadge.className = 'tb-badge tb-badge--webgl';
        glBadge.textContent = 'WebGL';
        titleGroup.appendChild(glBadge);
      }

      const actions = document.createElement('div');
      actions.className = 'tb-card-actions';
      const labLink = document.createElement('a');
      labLink.className = 'tb-link-btn';
      labLink.href = `#/attributes/${entry.id}`;
      labLink.textContent = 'Attribute Lab →';
      actions.appendChild(labLink);

      header.append(titleGroup, actions);

      const stage = document.createElement('div');
      stage.className = 'tb-chart-stage';

      const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
      const cfg = createTestbedDefaultConfig(entry, state.themeMode, state.palette);
      cfg.renderer = state.renderer;
      cfg.i18n = { ...(cfg.i18n ?? {}), locale: state.locale, direction: state.direction };
      if (autoSizeMode !== 'default') {
        cfg.autoSize = autoSizeMode === 'true';
      }
      if (legendOverride === 'hidden') {
        cfg.legend = false;
      } else if (legendOverride !== 'default') {
        cfg.legend = {
          ...(typeof cfg.legend === 'object' && cfg.legend ? cfg.legend : {}),
          enabled: true,
          position: legendOverride
        };
      }
      cfg.view = {
        ...(cfg.view ?? { zoomable: true, pannable: true }),
        showControls
      };

      const t0 = performance.now();
      chart.setConfig(cfg);
      stage.appendChild(chart);
      const elapsed = Math.round((performance.now() - t0) * 10) / 10;

      const footer = document.createElement('footer');
      footer.className = 'tb-card-footer';
      footer.innerHTML = `
        <code>&lt;${entry.tagName}&gt;</code>
        <span class="tb-meta-sep">·</span>
        <span>autoSize: <strong>${String(cfg.autoSize ?? true)}</strong></span>
        <span class="tb-meta-sep">·</span>
        <span>${elapsed} ms</span>
      `;

      card.append(header, stage, footer);
      frag.appendChild(card);
    }

    grid.replaceChildren(frag);
  }

  page.querySelectorAll<HTMLButtonElement>('[data-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      statusFilter = btn.dataset.status as typeof statusFilter;
      page.querySelectorAll<HTMLButtonElement>('[data-status]').forEach((b) =>
        b.classList.toggle('is-active', b === btn)
      );
      renderMatrix();
    });
  });

  autoSizeSelect.addEventListener('change', () => {
    autoSizeMode = autoSizeSelect.value as typeof autoSizeMode;
    renderMatrix();
  });
  legendSelect.addEventListener('change', () => {
    legendOverride = legendSelect.value as typeof legendOverride;
    renderMatrix();
  });
  widthInput.addEventListener('input', () => {
    minCardWidth = Number(widthInput.value);
    widthOut.textContent = `${minCardWidth}px`;
    grid.style.setProperty('--tb-card-min', `${minCardWidth}px`);
  });
  heightInput.addEventListener('input', () => {
    cardHeight = Number(heightInput.value);
    heightOut.textContent = `${cardHeight}px`;
    grid.style.setProperty('--tb-stage-h', `${cardHeight}px`);
  });
  zoomCheckbox.addEventListener('change', () => {
    showControls = zoomCheckbox.checked;
    renderMatrix();
  });

  renderMatrix();

  return () => {
    grid.replaceChildren();
  };
}
