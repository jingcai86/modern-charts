import type {
  ChartConfig,
  CsvExportPayload,
  MCBaseChart,
  SelectionChangeDetail
} from '../../../../src/index';
import { configureChartFeatures } from '../../../../src/core/features';
import { STUDIO_BOOTSTRAP_OPTIONS } from '../../chart-loader';
import {
  getAllAttributesForChart,
  type ChartCatalogEntry
} from '../../catalog';
import { escapeHtml } from '../../utils/html';
import { generateRandomDataForChart } from '../../sample-data';
import {
  getChartVirtualState,
  getOrInitChartConfig,
  getStoredChartFeatures,
  resetChartConfig,
  setStoredChartConfig,
  setStoredChartFeatures
} from '../../state/config-store';
import type { BootstrapFeatures } from '../../utils/bootstrap-code';
import { createAttributePanel } from './attribute-panel';
import { createCodeEditorPanel } from './code-editor';
import {
  renderChartActionButton,
  renderResetDefaultButton,
  renderSectionInfoTooltip,
  wireSectionInfoTooltips
} from './section-info';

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

  const config = getOrInitChartConfig(entry);
  const vState = getChartVirtualState(entry.id);
  const allAttributes = getAllAttributesForChart(entry);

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
          <span class="comp-pill">&lt;${escapeHtml(entry.tagName)}&gt;</span>
        </h2>
        ${renderSectionInfoTooltip(
          `detail-stage-info-${entry.id}`,
          `More about ${entry.title}`,
          escapeHtml(entry.summary)
        )}
      </div>
      <div class="chart-animation-actions">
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
          id: 'btn-detail-replay-anim',
          label: 'Replay Animation',
          tooltip: 'Replay the chart’s entrance animation',
          icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="5" width="18" height="14" rx="2"/>
            <path d="M7 5v14m10-14v14M3 10h4m-4 4h4m10-4h4m-4 4h4"/>
            <path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none"/>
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
      <div class="chart-data-actions">
        ${renderChartActionButton({
          id: 'btn-detail-randomize-data',
          label: 'Randomize Data',
          tooltip: 'Replace the chart data with randomized values',
          icon: '🎲',
          primary: true
        })}
        ${renderResetDefaultButton('btn-reset-config')}
      </div>
      <div class="chart-copy-banner" id="copy-ai-context-status" role="status"></div>
    </div>

    <div class="detail-chart-stage" id="detail-chart-stage"></div>
  `;

  // Mount live chart element
  const stage = chartCard.querySelector('#detail-chart-stage') as HTMLElement;
  function mountChart(nextCfg: ChartConfig<any>): MCBaseChart<any> {
    const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
    chart.setAttribute('data-defer-initial-render', '');
    stage.replaceChildren(chart);
    chart.setConfig(nextCfg);
    chart.removeAttribute('data-defer-initial-render');
    if (chart.isConnected) chart.render();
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
      setStoredChartConfig(entry.id, config);
      attrPanel.syncAllControls();
      editorPanel.syncFromConfig(config);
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
  }
  wireChartEvents(chartEl);

  let activeStream: symbol | undefined;
  function updateFeatures(next: BootstrapFeatures): void {
    const changed = Object.entries(next).some(([feature, enabled]) =>
      features[feature as keyof BootstrapFeatures] !== enabled
    );
    if (!changed) return;
    features = next;
    setStoredChartFeatures(entry.id, features);
    void configureChartFeatures({ features });
  }

  function resetDefaultConfig(): void {
    activeStream = undefined;
    updateFeatures(STUDIO_BOOTSTRAP_OPTIONS.features);
    const fresh = resetChartConfig(entry);
    Object.keys(config).forEach((key) => delete config[key as keyof ChartConfig]);
    Object.assign(config, fresh);
    applyConfigUpdate(config, 'reset');
  }

  // Right Card: Attribute Controls
  const attrPanel = createAttributePanel({
    entry,
    config,
    vState,
    allAttributes,
    onConfigChanged: () => applyConfigUpdate(config, 'controls'),
    onResetDefault: resetDefaultConfig,
    onClearSelection: () => {
      chartEl.clearSelection();
    }
  });

  // Bottom Card: Two-Way HTML & chart.config Code Editor
  const editorPanel = createCodeEditorPanel({
    entry,
    config,
    features,
    allAttributes,
    defaultLayers,
    onMarkupEdited: (nextCfg, nextFeatures) => {
      activeStream = undefined;
      if (nextFeatures) updateFeatures(nextFeatures);
      Object.keys(config).forEach((k) => delete (config as any)[k]);
      Object.assign(config, nextCfg);
      applyConfigUpdate(config, 'html-editor');
    },
    onLayersChanged: (layers) => {
      activeStream = undefined;
      config.layers = layers;
      applyConfigUpdate(config, 'controls');
    },
    onFeaturesChanged: (nextFeatures) => {
      updateFeatures(nextFeatures);
      editorPanel.syncFromConfig(config, features);
    }
  });

  function applyConfigUpdate(
    nextCfg: ChartConfig<any>,
    source: 'controls' | 'html-editor' | 'randomize' | 'reset'
  ): void {
    setStoredChartConfig(entry.id, nextCfg);
    if (source === 'reset') {
      // A new chart starts with fresh layer, marker, and view state.
      chartEl = mountChart(nextCfg);
      wireChartEvents(chartEl);
    } else {
      // An explicit empty array hides every layer. An omitted list restores the defaults.
      const restoreLayers = nextCfg.layers === undefined && chartEl.config.layers !== undefined;
      chartEl.setConfig(restoreLayers ? { ...nextCfg, layers: defaultLayers } : nextCfg);
    }

    if (source !== 'html-editor') {
      editorPanel.syncFromConfig(nextCfg, features);
    }

    if (source !== 'controls') {
      attrPanel.syncAllControls();
    }
  }

  // Chart display actions
  chartCard.querySelector('#btn-detail-randomize-data')!.addEventListener('click', () => {
    config.data = generateRandomDataForChart(entry.id, config.data);
    applyConfigUpdate(config, 'randomize');
  });
  chartCard.querySelector('#btn-reset-config')!.addEventListener('click', resetDefaultConfig);

  const copyAiContextBtn = chartCard.querySelector(
    '#btn-copy-ai-context'
  ) as HTMLButtonElement | null;
  const copyAiContextStatus = chartCard.querySelector(
    '#copy-ai-context-status'
  ) as HTMLElement | null;
  let copyAiContextTimer: ReturnType<typeof setTimeout> | null = null;
  copyAiContextBtn?.addEventListener('click', async () => {
    try {
      const res = await fetch(`./charts/${entry.id}.md`);
      const text = res.ok
        ? await res.text()
        : `# <${entry.tagName}>\n\nSubpath: modern-charts/${entry.id}\nDefault Layers: ${JSON.stringify(
            entry.defaultLayers
          )}`;
      await navigator.clipboard.writeText(text);
      if (copyAiContextTimer) clearTimeout(copyAiContextTimer);
      copyAiContextBtn.setAttribute('data-copied', '');
      if (copyAiContextStatus) {
        copyAiContextStatus.textContent = '✓ Copied AI Context';
      }
      copyAiContextTimer = setTimeout(() => {
        copyAiContextBtn.removeAttribute('data-copied');
        if (copyAiContextStatus) {
          copyAiContextStatus.textContent = '';
        }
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
        chartEl.setConfig(config);
        editorPanel.syncFromConfig(config);
        await new Promise((r) => setTimeout(r, 240));
      }
      if (activeStream === stream) activeStream = undefined;
    });

  chartCard
    .querySelector('#btn-detail-replay-anim')
    ?.addEventListener('click', () => {
      chartEl.replayAnimation();
    });

  const bottomGrid = document.createElement('section');
  bottomGrid.className = 'detail-bottom-grid';
  bottomGrid.appendChild(editorPanel.element);
  bottomGrid.appendChild(inspectorCard);

  studioGrid.appendChild(chartCard);
  studioGrid.appendChild(attrPanel.element);
  root.appendChild(studioGrid);
  root.appendChild(bottomGrid);

  wireSectionInfoTooltips(root);

  return chartEl;
}
