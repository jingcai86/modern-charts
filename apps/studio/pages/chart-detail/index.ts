import type {
  BoxplotLayout,
  ChartConfig,
  CsvExportPayload,
  MCBaseChart,
  MCTreeChart,
  SelectionChangeDetail,
  TreeLayout,
  TreeToggleDetail
} from '../../../../src/index';
import { configureChartFeatures } from '../../../../src/core/features';
import { STUDIO_BOOTSTRAP_OPTIONS } from '../../chart-loader';
import {
  getAllAttributesForChart,
  renderChartStatusTag,
  type ChartCatalogEntry
} from '../../catalog';
import { escapeHtml, escapeHtmlAttribute } from '../../utils/html';
import {
  generateRandomDataForChart,
  SAMPLE_RADIAL_BAR_DATA,
  SAMPLE_RADIAL_BAR_SINGLE_DATA
} from '../../sample-data';
import {
  getChartVirtualState,
  getOrInitChartConfig,
  getStoredChartFeatures,
  getStoredChartConfig,
  resetChartConfig,
  setStoredChartConfig,
  setStoredChartFeatures
} from '../../state/config-store';
import type { BootstrapFeatures } from '../../utils/bootstrap-code';
import { setStudioCopyMessage } from '../../state/interface-copy';
import { getStudioLanguage } from '../../state/language';
import { getGlobalPalette, getGlobalThemeMode } from '../../state/theme';
import { getDenseDataset } from './dense-datasets';
import { createAttributePanel } from './attribute-panel';
import { createCodeEditorPanel } from './code-editor';
import { createFunnelConversionEditor } from './funnel-conversion-editor';
import { createMemoryInspector } from './memory-inspector';
import {
  renderChartActionButton,
  renderSectionInfoTooltip,
  wireSectionInfoTooltips
} from './section-info';

export { localizeFunnelConversionPercentages } from './funnel-conversion-editor';

/**
 * Renders the Dedicated Chart Playground View (`#/chart/:id`), coordinating:
 * 1. Live chart stage and progressive layer streamer
 * 2. Collapsible right-hand Attribute & Config Control Panel
 * 3. Bottom row: two-way Web Component HTML & chart.config Editor (left) + Live Unified Event Inspector (right)
 */
export function renderChartDetailPage(
  root: HTMLElement,
  entry: ChartCatalogEntry
): MCBaseChart<any> {
  root.replaceChildren();
  let features = getStoredChartFeatures(entry.id);
  void configureChartFeatures({ features });

  const normalConfig = getOrInitChartConfig(entry);
  const vState = getChartVirtualState(entry.id);
  const denseDataset = getDenseDataset(entry.id);
  const largeConfigKey = `${entry.id}:large`;
  const isLargeDataset = () => Boolean(denseDataset && vState.datasetMode === 'large');
  const largeDatasetDefaults = () => denseDataset!.createConfig({
    ...entry.createDefaultConfig(getGlobalThemeMode()),
    palette: getGlobalPalette()
  });
  const config = denseDataset
    ? { ...(isLargeDataset() ? getStoredChartConfig(largeConfigKey) ?? largeDatasetDefaults() : normalConfig) }
    : normalConfig;

  const storeConfig = (nextCfg: ChartConfig<any>) => {
    setStoredChartConfig(isLargeDataset() ? largeConfigKey : entry.id, denseDataset ? { ...nextCfg } : nextCfg);
  };
  const replaceConfig = (nextCfg: ChartConfig<any>) => {
    for (const key of Object.keys(config)) delete config[key as keyof ChartConfig];
    Object.assign(config, nextCfg);
  };
  const allAttributes = getAllAttributesForChart(entry);
  const isTree = entry.id === 'tree';
  const isBoxplot = entry.id === 'boxplot';
  const isRadialBar = entry.id === 'radial-bar';
  const showFunnelConversionEditor = entry.id === 'funnel';

  const studioGrid = document.createElement('section');
  studioGrid.className = 'detail-studio-grid';

  // Left Card: Live Chart Stage
  const chartCard = document.createElement('div');
  chartCard.className = 'panel-card';
  chartCard.innerHTML = `
    <div class="panel-header chart-display-header">
      <div class="panel-title-group">
        <h2 class="panel-title">
          <span>${escapeHtml(entry.title)}</span>
          ${renderChartStatusTag(entry.status)}
        </h2>
        ${renderSectionInfoTooltip(
          `detail-stage-info-${entry.id}`,
          `More about ${entry.title}`,
          escapeHtml(entry.summary)
        )}
      </div>
      <div class="chart-display-actions">
        <div class="chart-action-group" role="group" aria-label="AI actions">
          ${renderChartActionButton({
            id: 'btn-detail-ai-stream',
            label: 'Stream AI Layers',
            tooltip: 'Stream HTML layers for AI',
            primary: true,
            icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 12h16m-6-6 6 6-6 6"/>
            </svg>`
          })}
          ${renderChartActionButton({
            id: 'btn-copy-ai-context',
            label: 'Copy AI Context',
            tooltip: 'Copy this chart’s AI context to the clipboard',
            icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3M8 12h8m-8 4h8"/>
              <rect x="9" y="3" width="6" height="4" rx="1"/>
            </svg>`
          })}
        </div>
        <div class="chart-action-group" role="group" aria-label="Chart state and export actions">
          ${renderChartActionButton({
            id: 'btn-detail-toggle-loading',
            label: 'Toggle loading state',
            tooltip: 'Toggle loading state overlay',
            icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 12a9 9 0 1 1-6.22-8.56"/>
            </svg>`
          })}
          ${renderChartActionButton({
            id: 'btn-detail-toggle-empty',
            label: 'Toggle empty state',
            tooltip: 'Toggle empty state overlay',
            icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 13l2-7h14l2 7"/>
              <path d="M3 13v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5h-5l-2 3h-4l-2-3H3z"/>
            </svg>`
          })}
          ${renderChartActionButton({
            id: 'btn-detail-toggle-selectable',
            label: 'Toggle selectable items',
            tooltip: 'Toggle selectable items',
            icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="3"/>
              <path d="m8.5 12.5 2.5 2.5 5-5.5"/>
            </svg>`
          })}
          ${renderChartActionButton({
            id: 'btn-detail-download-csv',
            label: 'Download CSV',
            tooltip: 'Download chart data as CSV',
            icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 3v12m0 0-4-4m4 4 4-4"/>
              <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>
            </svg>`
          })}
          ${renderChartActionButton({
            id: 'btn-detail-export-image',
            label: 'Export Image',
            tooltip: 'Download chart as SVG',
            icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2"/>
              <circle cx="8.5" cy="8.5" r="1.5"/>
              <path d="m3 17 5-5 4 4 3-3 6 6"/>
            </svg>`
          })}
        </div>
      </div>
      <div class="chart-copy-banner" id="detail-action-status" role="status"></div>
      ${denseDataset ? `
        <div class="heatmap-dataset-toolbar">
          <div class="heatmap-dataset-switch" role="group" aria-label="${escapeHtmlAttribute(denseDataset.label)}">
            <button type="button" data-chart-dataset="normal" aria-controls="detail-chart-stage">Normal</button>
            <button type="button" data-chart-dataset="large" aria-controls="detail-chart-stage">Large dataset</button>
          </div>
          <output class="heatmap-dataset-count" hidden></output>
        </div>
      ` : ''}
      ${isTree ? `
        <div class="heatmap-dataset-toolbar">
          <div class="heatmap-dataset-switch" role="group" aria-label="Tree layout">
            <button type="button" data-tree-layout="horizontal" aria-controls="detail-chart-stage" aria-pressed="true">Horizontal</button>
            <button type="button" data-tree-layout="vertical" aria-controls="detail-chart-stage" aria-pressed="false">Vertical</button>
            <button type="button" data-tree-layout="radial" aria-controls="detail-chart-stage" aria-pressed="false">Radial</button>
          </div>
          <div class="heatmap-dataset-switch" role="group" aria-label="Tree branches">
            <button type="button" id="btn-tree-expand-branch" aria-controls="detail-chart-stage">Expand branch</button>
            <button type="button" id="btn-tree-expand-all" aria-controls="detail-chart-stage">Expand all</button>
            <button type="button" id="btn-tree-collapse-all" aria-controls="detail-chart-stage">Collapse all</button>
            <button type="button" id="btn-tree-reset-depth" aria-controls="detail-chart-stage">Reset depth</button>
          </div>
        </div>
      ` : ''}
      ${isBoxplot ? `
        <div class="heatmap-dataset-toolbar">
          <div class="heatmap-dataset-switch" role="group" aria-label="${escapeHtmlAttribute('Box plot orientation')}">
            <button type="button" data-boxplot-layout="vertical" aria-controls="detail-chart-stage" aria-pressed="true">Vertical</button>
            <button type="button" data-boxplot-layout="horizontal" aria-controls="detail-chart-stage" aria-pressed="false">Horizontal</button>
          </div>
        </div>
      ` : ''}
      ${isRadialBar ? `
        <div class="heatmap-dataset-toolbar">
          <div class="heatmap-dataset-switch" role="group" aria-label="${escapeHtmlAttribute('Radial Bar layout')}">
            <button type="button" data-radial-bar-preset="${escapeHtmlAttribute('single')}" aria-controls="detail-chart-stage" aria-pressed="false">Single-Series</button>
            <button type="button" data-radial-bar-preset="${escapeHtmlAttribute('stacked')}" aria-controls="detail-chart-stage" aria-pressed="true">Stacked</button>
            <button type="button" data-radial-bar-preset="${escapeHtmlAttribute('grouped')}" aria-controls="detail-chart-stage" aria-pressed="false">Grouped</button>
          </div>
        </div>
      ` : ''}
    </div>

    <div class="detail-chart-stage" id="detail-chart-stage"></div>
  `;

  // Mount live chart element & live memory/footprint inspector
  const stage = chartCard.querySelector('#detail-chart-stage') as HTMLElement;
  const funnelConversionEditor = showFunnelConversionEditor
    ? createFunnelConversionEditor((mutator) => {
        activeStream = undefined;
        stashedData = undefined;
        delete config.loading;
        chartEl.removeAttribute('loading');
        mutator(config);
        applyConfigUpdate(config, 'controls');
        attrPanel.syncAllControls();
      })
    : null;
  if (funnelConversionEditor) {
    stage.before(funnelConversionEditor.element);
    funnelConversionEditor.sync(config);
  }
  const memoryInspector = createMemoryInspector(
    entry.id,
    entry.tagName,
    async (nextRenderer) => {
      if (nextRenderer === 'webgl') {
        const currentChart = chartEl;
        await import('../../../../src/entries/webgl');
        if (chartEl !== currentChart) return;
        if (!features.webgl) {
          updateFeatures({ ...features, webgl: true });
        }
      }
      config.renderer = nextRenderer;
      applyConfigUpdate(config, 'controls');
      attrPanel.syncAllControls();
      requestAnimationFrame(() => {
        memoryInspector.update(chartEl, features);
      });
    }
  );
  chartCard.appendChild(memoryInspector.element);

  let lastMountRenderMs = 0;
  function mountChart(nextCfg: ChartConfig<any>): MCBaseChart<any> {
    const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
    chart.setAttribute('data-defer-initial-render', '');
    stage.replaceChildren(chart);
    const t0 = performance.now();
    chart.setConfig(nextCfg);
    chart.removeAttribute('data-defer-initial-render');
    if (chart.isConnected) chart.render();
    lastMountRenderMs = performance.now() - t0;
    return chart;
  }
  let chartEl = mountChart(config);
  const defaultLayers = chartEl.defaultLayers;

  // Bottom-Right Card: Live Unified Event Inspector (beside Web Component HTML Markup)
  const inspectorCard = document.createElement('section');
  inspectorCard.className = 'panel-card event-inspector-card';
  inspectorCard.innerHTML = `
    <div class="panel-header">
      <div>
        <div class="panel-title-group">
          <h2 class="panel-title">Live Unified Event Inspector</h2>
          ${renderSectionInfoTooltip(
            `detail-events-info-${entry.id}`,
            'More about Live Unified Event Inspector',
            `Click, hover, or Tab-focus anywhere on <code>&lt;${escapeHtml(entry.tagName)}&gt;</code> — items, axes, legends, titles, or empty canvas.`
          )}
        </div>
        <p class="panel-subtitle" style="margin:4px 0 0;font-size:0.78rem;color:var(--text-muted);">
          Only 3 event types are registered here: <code>click</code>, <code>mouseenter</code>, and <code>focus</code>.
        </p>
      </div>
      <button type="button" id="btn-detail-clear-events">Clear</button>
    </div>
    <div class="inspector-box">
      <div class="inspector-title">Latest Event</div>
      <div class="inspector-readout" id="detail-aria-readout">
        Click, hover, or Tab-focus any part of &lt;${escapeHtml(entry.tagName)}&gt; to inspect its unified event type, target, category, and data payload...
      </div>
    </div>
    <div class="event-inspector-log-wrap">
      <div class="inspector-title">Recent Event Stream</div>
      <div class="event-inspector-history" id="detail-event-history" role="log" aria-live="polite">
        <div class="event-inspector-empty">Waiting for chart interaction...</div>
      </div>
    </div>
  `;

  const ariaReadout = inspectorCard.querySelector(
    '#detail-aria-readout'
  ) as HTMLElement;
  const eventHistoryEl = inspectorCard.querySelector(
    '#detail-event-history'
  ) as HTMLElement;
  const clearEventsBtn = inspectorCard.querySelector(
    '#btn-detail-clear-events'
  ) as HTMLButtonElement;
  const defaultReadoutText = ariaReadout.textContent?.trim() ?? '';
  const eventLogLines: string[] = [];

  const recordInspectorEvent = (summary: string): void => {
    ariaReadout.textContent = summary;
    const ts = new Date().toLocaleTimeString([], {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    eventLogLines.unshift(`[${ts}] ${summary}`);
    if (eventLogLines.length > 20) eventLogLines.pop();
    const frag = document.createDocumentFragment();
    for (const line of eventLogLines) {
      const row = document.createElement('div');
      row.className = 'event-inspector-row';
      row.textContent = line;
      frag.appendChild(row);
    }
    eventHistoryEl.replaceChildren(frag);
  };

  clearEventsBtn.addEventListener('click', () => {
    lastClickSummary = '';
    eventLogLines.length = 0;
    ariaReadout.textContent = defaultReadoutText;
    const empty = document.createElement('div');
    empty.className = 'event-inspector-empty';
    empty.textContent = 'Log cleared. Interact with the chart to record events...';
    eventHistoryEl.replaceChildren(empty);
  });

  const formatEventSummary = (ev: {
    type: string;
    target: string;
    category: string;
    targetId?: string;
    data?: Record<string, any>;
  }): string => {
    const header = `${ev.type} → target="${ev.target}" (category="${ev.category}"${
      ev.targetId ? `, id="${ev.targetId}"` : ''
    })`;
    if (ev.data === undefined) {
      return `${header} | data: undefined (empty area)`;
    }
    const preview: Record<string, unknown> = {};
    for (const key of [
      'label',
      'key',
      'seriesId',
      'category',
      'axis',
      'part',
      'value',
      'index',
      'count',
      'percentage',
      'stackTotal',
      'text'
    ]) {
      if (ev.data[key] !== undefined) {
        preview[key] =
          typeof ev.data[key] === 'number' && !Number.isInteger(ev.data[key])
            ? Number(ev.data[key].toFixed(2))
            : ev.data[key];
      }
    }
    return `${header} | data: ${JSON.stringify(preview)}`;
  };

  let lastClickSummary = '';
  function wireChartEvents(chart: MCBaseChart<any>): void {
    chart.on('click', (ev) => {
      lastClickSummary = formatEventSummary(ev);
      recordInspectorEvent(lastClickSummary);
    });
    chart.on('mouseenter', (ev) => {
      if (ev.target === 'canvas' && lastClickSummary) return;
      recordInspectorEvent(formatEventSummary(ev));
    });
    chart.on('focus', (ev) => {
      recordInspectorEvent(formatEventSummary(ev));
    });
    chart.addEventListener('mc-zoom-toggle', (e: Event) => {
      const detail = (
        e as CustomEvent<{ zoomable: boolean; chartType: string }>
      ).detail;
      recordInspectorEvent(
        `mc-zoom-toggle → chartType="${detail.chartType}" | zoomable: ${detail.zoomable}`
      );
      config.view = {
        ...(config.view ?? { pannable: true, showControls: true, maxZoom: 6 }),
        zoomable: detail.zoomable
      };
      storeConfig(config);
      attrPanel.syncAllControls();
      editorPanel.syncFromConfig(config, features, getResolvedMargin());
    });
    chart.addEventListener('mc-export', (e: Event) => {
      const detail = (e as CustomEvent<CsvExportPayload>).detail;
      recordInspectorEvent(
        `mc-export → filename="${detail.filename}" | rows: ${detail.rows.length}, columns: ${JSON.stringify(detail.columns)}`
      );
    });
    chart.addEventListener('mc-selection-change', (e: Event) => {
      const detail = (e as CustomEvent<SelectionChangeDetail>).detail;
      recordInspectorEvent(
        `mc-selection-change → action="${detail.action}" (mode="${detail.mode}") | selectedIds: ${JSON.stringify(detail.selectedIds)}`
      );
    });
    if (isTree) {
      chart.addEventListener('mc-tree-toggle', (e: Event) => {
        const detail = (e as CustomEvent<TreeToggleDetail>).detail;
        recordInspectorEvent(
          `mc-tree-toggle → "${detail.name}" ${detail.collapsed ? 'collapsed' : 'expanded'} (depth=${detail.depth}, children=${detail.childCount})`
        );
        treeHasOverrides = true;
        queueMicrotask(() => {
          syncTreeBranchButtons?.();
          memoryInspector.update(chartEl, features);
        });
      });
    }
  }
  wireChartEvents(chartEl);

  let activeStream: symbol | undefined;
  let stashedData: any;

  function emptyDataForChart(chartId: string): any {
    if (chartId === 'sankey') return { nodes: [], links: [] };
    if (chartId === 'tree') return { name: '', children: [] };
    if (chartId === 'chord') return { keys: [], matrix: [] };
    if (
      chartId === 'treemap' ||
      chartId === 'sunburst' ||
      chartId === 'circle-packing'
    ) {
      return { name: 'Root', children: [] };
    }
    return [];
  }

  function isSelectionEnabledInConfig(cfg: ChartConfig<any>): boolean {
    if (typeof cfg.selection === 'boolean') return cfg.selection;
    if (typeof cfg.selection === 'object' && cfg.selection?.enabled !== undefined) {
      return Boolean(cfg.selection.enabled);
    }
    return Boolean(cfg.selectable);
  }

  function getQuickActionsState() {
    const loading = Boolean(config.loading || chartEl.loading);
    const empty = !loading && chartEl.chartState === 'empty';
    const selectable = isSelectionEnabledInConfig(config);
    return {
      loading,
      empty,
      selectable,
      chartStateEnabled: Boolean(features.chartState),
      selectionEnabled: Boolean(features.selection),
      csvExportEnabled: Boolean(features.csvExport)
    };
  }

  const loadingBtn = chartCard.querySelector(
    '#btn-detail-toggle-loading'
  ) as HTMLButtonElement;
  const emptyBtn = chartCard.querySelector(
    '#btn-detail-toggle-empty'
  ) as HTMLButtonElement;
  const selectableBtn = chartCard.querySelector(
    '#btn-detail-toggle-selectable'
  ) as HTMLButtonElement;
  const csvBtn = chartCard.querySelector(
    '#btn-detail-download-csv'
  ) as HTMLButtonElement;
  const imageBtn = chartCard.querySelector<HTMLButtonElement>('#btn-detail-export-image')!;
  const loadingTooltip = chartCard.querySelector(
    '#btn-detail-toggle-loading-tooltip'
  ) as HTMLElement | null;
  const emptyTooltip = chartCard.querySelector(
    '#btn-detail-toggle-empty-tooltip'
  ) as HTMLElement | null;
  const selectableTooltip = chartCard.querySelector(
    '#btn-detail-toggle-selectable-tooltip'
  ) as HTMLElement | null;
  const csvTooltip = chartCard.querySelector(
    '#btn-detail-download-csv-tooltip'
  ) as HTMLElement | null;
  const imageTooltip = chartCard.querySelector<HTMLElement>('#btn-detail-export-image-tooltip')!;
  const actionStatus = chartCard.querySelector<HTMLElement>('#detail-action-status')!;
  let actionStatusTimer: ReturnType<typeof setTimeout> | undefined;
  loadingBtn.dataset.quickAction = 'loading';
  emptyBtn.dataset.quickAction = 'empty';
  selectableBtn.dataset.quickAction = 'selectable';
  csvBtn.dataset.quickAction = 'download-csv';
  loadingBtn.setAttribute('aria-pressed', 'false');
  emptyBtn.setAttribute('aria-pressed', 'false');
  selectableBtn.setAttribute('aria-pressed', 'false');

  function showChartActionStatus(message: string): void {
    clearTimeout(actionStatusTimer);
    actionStatus.textContent = message;
    actionStatusTimer = setTimeout(() => {
      actionStatus.textContent = '';
    }, 3000);
  }

  function syncQuickActions(): void {
    const state = getQuickActionsState();
    const loadingText = state.chartStateEnabled
      ? (state.loading ? 'Exit loading state' : 'Toggle loading state overlay')
      : 'Enable "Loading & empty overlay" in Optional Features to preview loading state';
    loadingBtn.disabled = !state.chartStateEnabled;
    loadingBtn.setAttribute('aria-pressed', String(state.chartStateEnabled && state.loading));
    loadingBtn.title = loadingText;
    if (loadingTooltip) loadingTooltip.textContent = loadingText;

    const emptyText = state.chartStateEnabled
      ? (state.empty ? 'Restore chart data' : 'Toggle empty state overlay')
      : 'Enable "Loading & empty overlay" in Optional Features to preview empty state';
    emptyBtn.disabled = !state.chartStateEnabled;
    emptyBtn.setAttribute('aria-pressed', String(state.chartStateEnabled && state.empty));
    emptyBtn.title = emptyText;
    if (emptyTooltip) emptyTooltip.textContent = emptyText;

    const interactive = config.isInteractive !== false;
    const selectableText = !state.selectionEnabled
      ? 'Enable "Item selection" in Optional Features to toggle selectable items'
      : !interactive
      ? 'Disabled when isInteractive is false'
      : state.selectable
      ? 'Disable selectable items'
      : 'Enable selectable items';
    selectableBtn.disabled = !state.selectionEnabled || !interactive;
    selectableBtn.setAttribute('aria-pressed', String(state.selectionEnabled && interactive && state.selectable));
    selectableBtn.title = selectableText;
    if (selectableTooltip) selectableTooltip.textContent = selectableText;

    const csvText = state.csvExportEnabled
      ? 'Download chart data as CSV'
      : 'Enable "CSV export" in Optional Features to download CSV';
    csvBtn.disabled = !state.csvExportEnabled;
    csvBtn.title = csvText;
    if (csvTooltip) csvTooltip.textContent = csvText;

    const imageText = features.imageExport
      ? 'Download chart as SVG'
      : 'Enable "Image export" in Optional Features to export images';
    imageBtn.disabled = !features.imageExport;
    imageBtn.title = imageText;
    imageTooltip.textContent = imageText;
  }

  function updateFeatures(next: BootstrapFeatures): void {
    const changed = Object.entries(next).some(([feature, enabled]) =>
      features[feature as keyof BootstrapFeatures] !== enabled
    );
    if (!changed) return;
    const disabledChartState = features.chartState && !next.chartState;
    const disabledSelection = features.selection && !next.selection;
    features = next;
    setStoredChartFeatures(entry.id, features);
    void configureChartFeatures({ features });
    let needsConfigSync = false;
    if (disabledChartState) {
      if (config.loading || chartEl.loading) {
        delete config.loading;
        chartEl.removeAttribute('loading');
        needsConfigSync = true;
      }
      if (stashedData !== undefined) {
        config.data = stashedData;
        stashedData = undefined;
        needsConfigSync = true;
      }
    }
    if (disabledSelection && isSelectionEnabledInConfig(config)) {
      chartEl.clearSelection();
      if (typeof config.selection === 'object' && config.selection !== null) {
        config.selection = { ...config.selection, enabled: false };
      } else {
        delete config.selection;
      }
      delete config.selectable;
      needsConfigSync = true;
    }
    if (needsConfigSync) {
      applyConfigUpdate(config, 'controls');
      attrPanel.syncAllControls();
      return;
    }
    attrPanel.syncDependentStates();
    syncQuickActions();
    memoryInspector.update(chartEl, features);
  }

  function resetDefaultConfig(): void {
    activeStream = undefined;
    stashedData = undefined;
    updateFeatures(STUDIO_BOOTSTRAP_OPTIONS.features);
    replaceConfig(isLargeDataset() ? largeDatasetDefaults() : resetChartConfig(entry));
    applyConfigUpdate(config, 'reset');
  }

  const getResolvedMargin = () => chartEl.resolveDimensions().margin;

  // Right Card: Attribute Controls
  const attrPanel = createAttributePanel({
    entry,
    config,
    vState,
    allAttributes,
    getFeatures: () => features,
    getActiveLayers: () => chartEl.getActiveLayers(),
    getResolvedMargin,
    onConfigChanged: () => {
      if (Array.isArray(config.layers) && defaultLayers.includes('legends')) {
        const legendDisabled =
          config.legend === false ||
          (typeof config.legend === 'object' && config.legend?.enabled === false);
        const legendExplicitlyEnabled =
          typeof config.legend === 'object' && config.legend?.enabled === true;
        if (legendDisabled && config.layers.includes('legends')) {
          config.layers = config.layers.filter((layer) => layer !== 'legends');
        } else if (legendExplicitlyEnabled && !config.layers.includes('legends')) {
          config.layers = [...config.layers, 'legends'];
        }
      }
      applyConfigUpdate(config, 'controls');
    },
    onResetDefault: resetDefaultConfig,
    onRandomize: () => {
      const baseData = stashedData !== undefined ? stashedData : config.data;
      stashedData = undefined;
      delete config.loading;
      chartEl.removeAttribute('loading');
      config.data = isLargeDataset()
        ? denseDataset!.createData(Math.random() * 2 * Math.PI)
        : generateRandomDataForChart(entry.id, baseData);
      applyConfigUpdate(config, 'randomize');
    },
    onClearSelection: () => {
      chartEl.clearSelection();
    }
  });

  let syncTreeLayoutButtons: (() => void) | undefined;
  let syncTreeBranchButtons: (() => void) | undefined;
  let treeHasOverrides = false;
  let lastTreeInitialDepth = isTree ? (chartEl as unknown as MCTreeChart).initialTreeDepth : undefined;
  if (isTree) {
    const layoutButtons = Array.from(
      chartCard.querySelectorAll<HTMLButtonElement>('[data-tree-layout]')
    );
    syncTreeLayoutButtons = () => {
      const activeLayout =
        config.layout === 'vertical' || config.layout === 'radial'
          ? config.layout
          : 'horizontal';
      for (const btn of layoutButtons) {
        btn.setAttribute(
          'aria-pressed',
          String(btn.dataset.treeLayout === activeLayout)
        );
      }
    };
    syncTreeLayoutButtons();

    for (const btn of layoutButtons) {
      btn.addEventListener('click', () => {
        const nextLayout = btn.dataset.treeLayout as TreeLayout;
        config.layout = nextLayout;
        applyConfigUpdate(config, 'controls');
        attrPanel.syncAllControls();
      });
    }

    const expandBranchBtn = chartCard.querySelector<HTMLButtonElement>('#btn-tree-expand-branch');
    const expandAllBtn = chartCard.querySelector<HTMLButtonElement>('#btn-tree-expand-all');
    const collapseAllBtn = chartCard.querySelector<HTMLButtonElement>('#btn-tree-collapse-all');
    const resetDepthBtn = chartCard.querySelector<HTMLButtonElement>('#btn-tree-reset-depth');

    syncTreeBranchButtons = () => {
      const tree = chartEl as unknown as MCTreeChart;
      const collapsed = tree.getCollapsedPaths();
      const expanded = tree.getExpandedPaths();
      const hasCollapsed = collapsed.length > 0;
      const canCollapse = expanded.length > 1;
      const canReset =
        treeHasOverrides &&
        !(tree.initialTreeDepth < 0 && !hasCollapsed);

      if (expandBranchBtn) {
        expandBranchBtn.disabled = !hasCollapsed;
        expandBranchBtn.title = hasCollapsed
          ? 'Expand the next collapsed branch'
          : 'All branches are already expanded';
      }
      if (expandAllBtn) {
        expandAllBtn.disabled = !hasCollapsed;
        expandAllBtn.title = hasCollapsed
          ? 'Expand all branches'
          : 'All branches are already expanded';
      }
      if (collapseAllBtn) {
        collapseAllBtn.disabled = !canCollapse;
        collapseAllBtn.title = canCollapse
          ? 'Collapse branches below the root'
          : 'All branches are already collapsed';
      }
      if (resetDepthBtn) {
        resetDepthBtn.disabled = !canReset;
        resetDepthBtn.title = canReset
          ? 'Restore initialTreeDepth'
          : 'Already at initial depth';
      }
    };
    syncTreeBranchButtons();

    const runTreeBranchAction = (
      action: (tree: MCTreeChart) => void,
      overridesActive: boolean
    ) => {
      const tree = chartEl as unknown as MCTreeChart;
      const t0 = performance.now();
      action(tree);
      const renderMs = performance.now() - t0;
      treeHasOverrides = overridesActive;
      syncTreeBranchButtons?.();
      memoryInspector.update(chartEl, features, renderMs);
    };

    expandBranchBtn?.addEventListener('click', () => {
      runTreeBranchAction((tree) => {
        const collapsed = tree.getCollapsedPaths();
        if (collapsed.length === 0) return;
        const nextBranch = collapsed.reduce(
          (best, key) => (key.split('/').length < best.split('/').length ? key : best),
          collapsed[0]
        );
        tree.expandNode(nextBranch);
      }, true);
    });

    expandAllBtn?.addEventListener('click', () => {
      runTreeBranchAction((tree) => tree.expandAll(), true);
    });

    collapseAllBtn?.addEventListener('click', () => {
      runTreeBranchAction((tree) => tree.collapseAll(), true);
    });

    resetDepthBtn?.addEventListener('click', () => {
      runTreeBranchAction((tree) => tree.resetExpansion(), false);
    });
  }

  let syncBoxplotLayoutButtons: (() => void) | undefined;
  if (isBoxplot) {
    const boxplotLayoutButtons = Array.from(
      chartCard.querySelectorAll<HTMLButtonElement>('[data-boxplot-layout]')
    );
    syncBoxplotLayoutButtons = () => {
      const activeLayout: BoxplotLayout =
        config.layout === 'horizontal' ? 'horizontal' : 'vertical';
      for (const btn of boxplotLayoutButtons) {
        btn.setAttribute(
          'aria-pressed',
          String(btn.dataset.boxplotLayout === activeLayout)
        );
      }
    };
    syncBoxplotLayoutButtons();

    for (const btn of boxplotLayoutButtons) {
      btn.addEventListener('click', () => {
        const nextLayout: BoxplotLayout =
          btn.dataset.boxplotLayout === 'horizontal' ? 'horizontal' : 'vertical';
        const prevLayout: BoxplotLayout =
          config.layout === 'horizontal' ? 'horizontal' : 'vertical';
        if (nextLayout === prevLayout) return;
        config.layout = nextLayout;
        applyConfigUpdate(config, 'controls');
      });
    }
  }

  const radialBarPresetButtons = isRadialBar
    ? Array.from(
        chartCard.querySelectorAll<HTMLButtonElement>('[data-radial-bar-preset]')
      )
    : [];

  function syncRadialBarPresetButtons(): void {
    if (!isRadialBar || radialBarPresetButtons.length === 0) return;
    const groups = Array.isArray(config.data) ? config.data : [];
    const isSingleSeries =
      groups.length > 0 &&
      groups.every((g: { data?: unknown[] }) => (g?.data?.length ?? 0) <= 1);
    const activePreset = isSingleSeries
      ? 'single'
      : config.groupMode === 'grouped'
      ? 'grouped'
      : 'stacked';
    for (const btn of radialBarPresetButtons) {
      btn.setAttribute(
        'aria-pressed',
        String(btn.dataset.radialBarPreset === activePreset)
      );
    }
  }

  if (isRadialBar) {
    syncRadialBarPresetButtons();
    for (const btn of radialBarPresetButtons) {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.radialBarPreset;
        activeStream = undefined;
        stashedData = undefined;
        delete config.loading;
        chartEl.removeAttribute('loading');
        if (preset === 'single') {
          config.data = structuredClone(SAMPLE_RADIAL_BAR_SINGLE_DATA);
          config.groupMode = 'stacked';
          config.maxValue = 100;
          config.title = 'Release Readiness by Discipline (%)';
        } else if (preset === 'grouped') {
          config.data = structuredClone(SAMPLE_RADIAL_BAR_DATA);
          config.groupMode = 'grouped';
          delete config.maxValue;
          config.title = 'Channel Sales by Product Mix (Grouped)';
        } else {
          config.data = structuredClone(SAMPLE_RADIAL_BAR_DATA);
          config.groupMode = 'stacked';
          delete config.maxValue;
          config.title = 'Channel Sales by Product Mix';
        }
        applyConfigUpdate(config, 'controls');
        attrPanel.syncAllControls();
      });
    }
  }

  loadingBtn.addEventListener('click', () => {
    if (loadingBtn.disabled || !features.chartState) return;
    const isLoading = Boolean(config.loading || chartEl.loading);
    if (isLoading) {
      delete config.loading;
      chartEl.removeAttribute('loading');
    } else {
      if (stashedData !== undefined) {
        config.data = stashedData;
        stashedData = undefined;
      }
      config.loading = true;
    }
    applyConfigUpdate(config, 'controls');
  });

  emptyBtn.addEventListener('click', () => {
    if (emptyBtn.disabled || !features.chartState) return;
    const isEmpty = !config.loading && !chartEl.loading && chartEl.chartState === 'empty';
    if (isEmpty) {
      config.data = stashedData !== undefined
        ? stashedData
        : isLargeDataset() ? denseDataset!.createData() : entry.createDefaultConfig('light').data;
      stashedData = undefined;
      delete config.loading;
      chartEl.removeAttribute('loading');
    } else {
      if (stashedData === undefined && chartEl.chartState !== 'empty') {
        stashedData = config.data;
      }
      delete config.loading;
      chartEl.removeAttribute('loading');
      config.data = emptyDataForChart(entry.id);
    }
    applyConfigUpdate(config, 'controls');
  });

  selectableBtn.addEventListener('click', () => {
    if (selectableBtn.disabled || !features.selection) return;
    const next = !isSelectionEnabledInConfig(config);
    if (typeof config.selection === 'object' && config.selection !== null) {
      config.selection = { ...config.selection, enabled: next };
    } else {
      config.selection = { enabled: next };
    }
    delete config.selectable;
    if (!next) {
      chartEl.clearSelection();
    }
    applyConfigUpdate(config, 'controls');
    attrPanel.syncAllControls();
  });

  csvBtn.addEventListener('click', () => {
    if (csvBtn.disabled || !features.csvExport) return;
    void configureChartFeatures({ features }).then(() => {
      if (!features.csvExport || !chartEl.isConnected) return;
      chartEl.exportCsv();
    });
  });

  imageBtn.addEventListener('click', async () => {
    if (imageBtn.disabled) return;
    const chart = chartEl;
    try {
      await configureChartFeatures({ features });
      if (!features.imageExport || !chart.isConnected) return;
      await chart.exportSvg({ download: true });
    } catch {
      if (chart.isConnected) showChartActionStatus('Unable to export chart image.');
    }
  });

  syncQuickActions();

  // Bottom Card: Two-Way HTML & chart.config Code Editor
  const editorPanel = createCodeEditorPanel({
    entry,
    config,
    features,
    allAttributes,
    defaultLayers,
    resolvedMargin: getResolvedMargin(),
    onMarkupEdited: (nextCfg, nextFeatures) => {
      activeStream = undefined;
      if (nextFeatures) updateFeatures(nextFeatures);
      if (nextCfg.autoSize === true && config.autoSize === false && nextCfg.margin) {
        delete nextCfg.margin;
      }
      replaceConfig(nextCfg);
      applyConfigUpdate(config, 'html-editor');
      if (chartEl.chartState !== 'empty') {
        stashedData = undefined;
      }
    },
    onLayersChanged: (layers) => {
      activeStream = undefined;
      config.layers = layers;
      if (defaultLayers.includes('legends')) {
        const includesLegends = layers.includes('legends');
        if (includesLegends) {
          if (config.legend === false) {
            config.legend = { enabled: true };
          } else if (typeof config.legend === 'object' && config.legend !== null && config.legend.enabled === false) {
            config.legend = { ...config.legend, enabled: true };
          } else if (entry.id === 'gauge' && config.legend === undefined) {
            config.legend = { enabled: true };
          }
        } else {
          config.legend =
            typeof config.legend === 'object' && config.legend !== null
              ? { ...config.legend, enabled: false }
              : { enabled: false };
        }
      }
      applyConfigUpdate(config, 'controls');
      attrPanel.syncAllControls();
    },
    onFeaturesChanged: (nextFeatures) => {
      updateFeatures(nextFeatures);
      editorPanel.syncFromConfig(config, features, getResolvedMargin());
    }
  });

  function applyConfigUpdate(
    nextCfg: ChartConfig<any>,
    source: 'controls' | 'html-editor' | 'randomize' | 'reset'
  ): void {
    const boxplotLayoutChanged = isBoxplot && source === 'controls' &&
      (chartEl.config.layout === 'horizontal') !== (nextCfg.layout === 'horizontal');
    if (boxplotLayoutChanged) {
      [nextCfg.xTitle, nextCfg.yTitle] = [nextCfg.yTitle, nextCfg.xTitle];
    }
    storeConfig(nextCfg);
    let renderMs = 0;
    if (source === 'reset') {
      // A new chart starts with fresh layer, marker, and view state.
      chartEl = mountChart(nextCfg);
      renderMs = lastMountRenderMs;
      wireChartEvents(chartEl);
    } else {
      // An explicit empty array hides every layer. An omitted list restores the defaults.
      const t0 = performance.now();
      chartEl.setConfig(nextCfg);
      renderMs = performance.now() - t0;
    }

    const resolvedMargin = getResolvedMargin();
    if (source !== 'html-editor') {
      editorPanel.syncFromConfig(nextCfg, features, resolvedMargin);
    }

    if (source !== 'controls' || boxplotLayoutChanged) {
      attrPanel.syncAllControls();
    } else {
      attrPanel.syncMarginControls();
      attrPanel.syncDependentStates();
    }
    syncQuickActions();
    syncDatasetToolbar();
    if (isTree) {
      const nextDepth = (chartEl as unknown as MCTreeChart).initialTreeDepth;
      if (source === 'reset' || nextDepth !== lastTreeInitialDepth) {
        treeHasOverrides = false;
      }
      lastTreeInitialDepth = nextDepth;
    }
    syncTreeLayoutButtons?.();
    syncTreeBranchButtons?.();
    syncBoxplotLayoutButtons?.();
    syncRadialBarPresetButtons();
    funnelConversionEditor?.sync(nextCfg);
    memoryInspector.update(chartEl, features, renderMs);
  }

  const datasetButtons = chartCard.querySelectorAll<HTMLButtonElement>('[data-chart-dataset]');
  const datasetCount = chartCard.querySelector<HTMLOutputElement>('.heatmap-dataset-count');

  function syncDatasetToolbar(): void {
    if (!datasetCount) return;
    const large = isLargeDataset();
    for (const button of datasetButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.chartDataset === (large ? 'large' : 'normal')));
    }
    datasetCount.hidden = !large;
    if (!large) return;

    const [message, values] = denseDataset!.countMessage(config.data, new Intl.NumberFormat(getStudioLanguage()));
    setStudioCopyMessage(datasetCount, message, values);
  }

  for (const button of datasetButtons) {
    button.addEventListener('click', () => {
      const mode = button.dataset.chartDataset === 'large' ? 'large' : 'normal';
      if ((mode === 'large') === isLargeDataset()) return;
      activeStream = undefined;
      if (stashedData !== undefined) config.data = stashedData;
      stashedData = undefined;
      storeConfig(config);
      vState.datasetMode = mode;
      replaceConfig(mode === 'large'
        ? getStoredChartConfig(largeConfigKey) ?? largeDatasetDefaults()
        : getOrInitChartConfig(entry));
      if (mode === 'large') config.renderer = 'webgl';
      applyConfigUpdate(config, 'reset');
    });
  }
  syncDatasetToolbar();

  const copyAiContextBtn = chartCard.querySelector(
    '#btn-copy-ai-context'
  ) as HTMLButtonElement | null;
  let copyAiContextTimer: ReturnType<typeof setTimeout> | undefined;
  copyAiContextBtn?.addEventListener('click', async () => {
    try {
      const res = await fetch(`./charts/${entry.id}.md`);
      const text = res.ok
        ? await res.text()
        : `# <${entry.tagName}>\n\nSubpath: modern-charts/${entry.id}\nDefault Layers: ${JSON.stringify(
            entry.defaultLayers
          )}`;
      await navigator.clipboard.writeText(text);
      clearTimeout(copyAiContextTimer);
      copyAiContextBtn.setAttribute('data-copied', '');
      showChartActionStatus('✓ Copied AI Context');
      copyAiContextTimer = setTimeout(() => {
        copyAiContextBtn.removeAttribute('data-copied');
      }, 3000);
    } catch {
      window.open(`./charts/${entry.id}.md`, '_blank', 'noopener,noreferrer');
    }
  });

  chartCard
    .querySelector('#btn-detail-ai-stream')
    ?.addEventListener('click', async () => {
      if (activeStream) return;
      const stream = Symbol();
      activeStream = stream;

      for (let i = 0; i < defaultLayers.length; i++) {
        if (activeStream !== stream || !root.contains(chartEl)) return;
        config.layers = defaultLayers.slice(0, i + 1);
        const t0 = performance.now();
        chartEl.setConfig(config);
        memoryInspector.update(chartEl, features, performance.now() - t0);
        editorPanel.syncFromConfig(config, features, getResolvedMargin());
        attrPanel.syncMarginControls();
        await new Promise((r) => setTimeout(r, 240));
      }
      if (activeStream === stream) activeStream = undefined;
    });

  const bottomGrid = document.createElement('section');
  bottomGrid.className = 'detail-bottom-grid';
  bottomGrid.appendChild(editorPanel.element);
  bottomGrid.appendChild(inspectorCard);

  studioGrid.appendChild(chartCard);
  studioGrid.appendChild(attrPanel.element);
  root.appendChild(studioGrid);

  // Sync resolved margins after studioGrid enters the DOM (initial render + wrapped legend).
  let lastMargin = getResolvedMargin();
  const syncLiveMargins = (syncEditor = true) => {
    lastMargin = getResolvedMargin();
    attrPanel.syncMarginControls();
    if (syncEditor) editorPanel.syncFromConfig(config, features, lastMargin);
  };
  syncLiveMargins();

  if (typeof ResizeObserver !== 'undefined') {
    const stageObserver = new ResizeObserver(() => {
      if (!stage.isConnected) {
        stageObserver.disconnect();
        return;
      }
      queueMicrotask(() => {
        if (!stage.isConnected) return;
        const m = getResolvedMargin();
        if (
          m.top === lastMargin.top &&
          m.right === lastMargin.right &&
          m.bottom === lastMargin.bottom &&
          m.left === lastMargin.left
        ) {
          return;
        }
        syncLiveMargins(!editorPanel.isEditorFocused());
      });
    });
    stageObserver.observe(stage);
  }
  root.appendChild(bottomGrid);

  wireSectionInfoTooltips(root);
  // Sample live memory & DOM footprint once attached to the DOM
  requestAnimationFrame(() => {
    memoryInspector.update(chartEl, features, lastMountRenderMs);
  });

  return chartEl;
}
