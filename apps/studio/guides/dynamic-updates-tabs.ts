import type { MCBaseChart, ThemeModePreference } from '../../../src/index';
import {
  createDynamicChartTabSpecs,
  type DynamicChartTabId,
  type DynamicChartTabSpec
} from './dynamic-updates-tab-specs';
import { createLiveConfigEditor } from './shared';

const DYNAMIC_CHART_TAB_STORAGE_KEY = 'modern-charts-studio-dynamic-chart-tab';

function readStoredDynamicChartTab(validIds: readonly DynamicChartTabId[]): DynamicChartTabId {
  try {
    const saved = localStorage.getItem(DYNAMIC_CHART_TAB_STORAGE_KEY) as DynamicChartTabId | null;
    if (saved && validIds.includes(saved)) return saved;
  } catch {
    // Use default when storage is unavailable
  }
  return 'bar';
}

function writeStoredDynamicChartTab(tabId: DynamicChartTabId): void {
  try {
    localStorage.setItem(DYNAMIC_CHART_TAB_STORAGE_KEY, tabId);
  } catch {
    // Ignore storage failures in restricted contexts
  }
}

export function appendDynamicTabsExample(container: HTMLElement, themeMode: ThemeModePreference): MCBaseChart<any>[] {
  const tabSpecs = createDynamicChartTabSpecs(themeMode);
  const validTabIds = tabSpecs.map((s) => s.id);
  let activeTabId: DynamicChartTabId = readStoredDynamicChartTab(validTabIds);

  const ex2 = document.createElement('section');
  ex2.className = 'panel-card guide-section';
  ex2.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">Example 2: Dynamic Add, Remove, Randomize &amp; Empty State Across All 10 Charts</h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          Pick any chart type tab below and use the action buttons or live config editor to add items, remove items, randomize values, or toggle the empty state.
        </p>
      </div>
      <div class="guide-controls-row" style="flex-wrap:wrap;gap:8px;">
        <button type="button" id="btn-dyn-add">+ Add Quarter</button>
        <button type="button" id="btn-dyn-remove">− Remove Last Quarter</button>
        <button type="button" id="btn-dyn-randomize" class="btn-primary">🎲 Randomize Data</button>
        <button type="button" id="btn-dyn-empty">Toggle Empty (null)</button>
      </div>
    </div>
    <div class="overview-tablist" id="guide-dyn-tablist" role="tablist" focusgroup="tablist nomemory" aria-label="Dynamic dataset chart types"></div>
    <div class="guide-example-grid">
      <div class="overview-tabpanels" id="guide-dyn-tabpanels"></div>
      <div id="guide-dyn-ex2-code"></div>
    </div>
  `;
  container.appendChild(ex2);

  const tablistEl = ex2.querySelector<HTMLElement>('#guide-dyn-tablist')!;
  const tabpanelsEl = ex2.querySelector<HTMLElement>('#guide-dyn-tabpanels')!;
  const btnAdd = ex2.querySelector<HTMLButtonElement>('#btn-dyn-add')!;
  const btnRemove = ex2.querySelector<HTMLButtonElement>('#btn-dyn-remove')!;
  const btnRandomize = ex2.querySelector<HTMLButtonElement>('#btn-dyn-randomize')!;
  const btnEmpty = ex2.querySelector<HTMLButtonElement>('#btn-dyn-empty')!;

  interface MountedTabState {
    spec: DynamicChartTabSpec;
    btn: HTMLButtonElement;
    panel: HTMLElement;
    chart: MCBaseChart<any>;
    savedData: any;
  }

  const tabStates = new Map<DynamicChartTabId, MountedTabState>();

  for (const spec of tabSpecs) {
    const isSelected = spec.id === activeTabId;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = `dyn-tab-${spec.id}`;
    btn.className = 'overview-tab';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(isSelected));
    btn.tabIndex = isSelected ? 0 : -1;
    btn.toggleAttribute('focusgroupstart', isSelected);
    btn.dataset.chartTab = spec.id;
    btn.textContent = spec.label;
    tablistEl.appendChild(btn);

    const panel = document.createElement('div');
    panel.className = 'overview-tabpanel';
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', btn.id);
    if (!isSelected) {
      (panel as any).hidden = 'until-found';
    }

    const stage = document.createElement('div');
    stage.className = 'guide-chart-stage';
    stage.id = `guide-dyn-${spec.id}-chart`;
    panel.appendChild(stage);
    tabpanelsEl.appendChild(panel);

    const chart = document.createElement(spec.tag) as MCBaseChart<any>;
    const savedData = spec.createDefaultData();
    chart.setConfig(spec.createConfig(savedData));
    stage.appendChild(chart);

    tabStates.set(spec.id, { spec, btn, panel, chart, savedData });
  }

  const getActiveState = (): MountedTabState => tabStates.get(activeTabId)!;

  const syncActionButtons = () => {
    const state = getActiveState();
    btnAdd.textContent = `+ Add ${state.spec.itemSingular}`;
    btnRemove.textContent = `− Remove Last ${state.spec.itemSingular}`;
    btnRemove.disabled = state.chart.data === null || !state.spec.canRemove(state.savedData);
  };

  const editor2 = createLiveConfigEditor({
    title: `${getActiveState().spec.label} Live Dataset (Live)`,
    assignPrefix: 'chart.config =',
    initialConfig: { data: getActiveState().chart.data },
    hint: 'Edit data items or set data: null / [] to preview empty state transitions on the active chart tab.',
    onConfigChange: ({ data }) => {
      const state = getActiveState();
      const previous = state.chart.data;
      if (data === undefined || data === previous) return;
      if (JSON.stringify(data) === JSON.stringify(previous)) return;
      state.chart.data = data;
      if (data !== null) {
        state.savedData = data;
      }
      syncActionButtons();
    },
    onReset: () => {
      const state = getActiveState();
      state.savedData = state.spec.createDefaultData();
      state.chart.data = state.savedData;
      syncActionButtons();
      editor2.syncConfig({ data: state.chart.data });
    }
  });
  ex2.querySelector('#guide-dyn-ex2-code')!.appendChild(editor2.element);
  syncActionButtons();

  const updateActiveChartData = (nextData: any) => {
    const state = getActiveState();
    if (nextData !== null && nextData !== undefined) {
      state.savedData = nextData;
    }
    state.chart.data = nextData;
    syncActionButtons();
    editor2.syncConfig(
      { data: state.chart.data },
      { title: `${state.spec.label} Live Dataset (Live)` }
    );
  };

  const selectDynamicTab = (nextId: DynamicChartTabId) => {
    if (!tabStates.has(nextId)) return;
    activeTabId = nextId;
    writeStoredDynamicChartTab(nextId);
    for (const [id, item] of tabStates.entries()) {
      const isSelected = id === nextId;
      item.btn.setAttribute('aria-selected', String(isSelected));
      item.btn.tabIndex = isSelected ? 0 : -1;
      item.btn.toggleAttribute('focusgroupstart', isSelected);
      if (isSelected) {
        item.panel.hidden = false;
      } else {
        (item.panel as any).hidden = 'until-found';
      }
    }
    const state = getActiveState();
    state.btn.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    syncActionButtons();
    editor2.syncConfig(
      { data: state.chart.data },
      { title: `${state.spec.label} Live Dataset (Live)` }
    );
  };

  const tabListArray = Array.from(tabStates.values());
  tabListArray.forEach((item, idx) => {
    item.btn.addEventListener('click', () => {
      selectDynamicTab(item.spec.id);
    });
    item.btn.addEventListener('keydown', (e) => {
      let targetIdx: number | null = null;
      if (e.key === 'ArrowRight') {
        targetIdx = (idx + 1) % tabListArray.length;
      } else if (e.key === 'ArrowLeft') {
        targetIdx = (idx - 1 + tabListArray.length) % tabListArray.length;
      } else if (e.key === 'Home') {
        targetIdx = 0;
      } else if (e.key === 'End') {
        targetIdx = tabListArray.length - 1;
      }
      if (targetIdx !== null) {
        e.preventDefault();
        const target = tabListArray[targetIdx];
        target.btn.focus();
        selectDynamicTab(target.spec.id);
      }
    });
    item.panel.addEventListener('beforematch', () => {
      selectDynamicTab(item.spec.id);
    });
  });

  btnRandomize.addEventListener('click', () => {
    const state = getActiveState();
    updateActiveChartData(state.spec.randomize(state.savedData));
  });

  btnAdd.addEventListener('click', () => {
    const state = getActiveState();
    updateActiveChartData(state.spec.addItem(state.savedData));
  });

  btnRemove.addEventListener('click', () => {
    const state = getActiveState();
    if (state.spec.canRemove(state.savedData)) {
      updateActiveChartData(state.spec.removeItem(state.savedData));
    }
  });

  btnEmpty.addEventListener('click', () => {
    const state = getActiveState();
    updateActiveChartData(state.chart.data === null ? state.savedData : null);
  });

  return Array.from(tabStates.values(), state => state.chart);
}
