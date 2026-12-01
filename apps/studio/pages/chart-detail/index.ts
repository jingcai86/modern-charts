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
  resetChartConfig,
  setStoredChartConfig
} from '../../state/config-store';
import { createAttributePanel } from './attribute-panel';
import { createCodeEditorPanel } from './code-editor';
import {
  renderSectionInfoTooltip,
  wireSectionInfoTooltips
} from './section-info';

/**
 * Renders the Dedicated Chart Playground View (`#/chart/:id`), coordinating:
 * 1. Live chart stage, layer toggle chips, and AI progressive layer streamer
 * 2. Collapsible right-hand Attribute & Config Control Panel
 * 3. Bottom row: two-way Web Component HTML & chart.config Editor (left) + Live Unified Event Inspector (right)
 */
export function renderChartDetailPage(
  root: HTMLElement,
  entry: ChartCatalogEntry
): MCBaseChart<any> {
  root.replaceChildren();
  void configureChartFeatures(STUDIO_BOOTSTRAP_OPTIONS);

  const config = getOrInitChartConfig(entry);
  const vState = getChartVirtualState(entry.id);
  const allAttributes = getAllAttributesForChart(entry);

  const studioGrid = document.createElement('section');
  studioGrid.className = 'detail-studio-grid';

  // Left Card: Live Chart Stage
  const chartCard = document.createElement('div');
  chartCard.className = 'panel-card';
  chartCard.innerHTML = `
    <div class="panel-header">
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
        <button type="button" id="btn-detail-ai-stream" class="btn-primary">
          ▶ Stream AI Layers
        </button>
        <button type="button" id="btn-detail-replay-anim">
          ↻ Replay Animation
        </button>
      </div>
    </div>

    <div class="chart-display-actions">
      <span class="guide-copy-wrap">
        <button type="button" id="btn-copy-ai-context" title="Copy LLM-ready chart context specification">
          🤖 Copy AI Context
        </button>
        <span class="guide-copy-status" id="copy-ai-context-status" role="status"></span>
      </span>
      <button type="button" id="btn-editor-randomize-data" class="btn-primary">
        🎲 Randomize Data
      </button>
      <button type="button" id="btn-reset-config">
        ↺ Reset Default
      </button>
    </div>

    <div class="layer-chips" id="detail-layer-chips"></div>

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

  // Layer Toggle Chips
  const layerChipsContainer = chartCard.querySelector(
    '#detail-layer-chips'
  ) as HTMLElement;
  let activeLayerNames = [
    ...((config.layers as string[] | undefined) ?? entry.defaultLayers)
  ];

  function renderLayerChips(): void {
    layerChipsContainer.innerHTML = `<span style="font-size:0.76rem;color:var(--text-muted);margin-right:4px;">Active Layers:</span>`;
    entry.defaultLayers.forEach((layerName) => {
      const isOn = activeLayerNames.includes(layerName);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `layer-chip ${isOn ? 'active' : ''}`;
      chip.textContent = `${isOn ? '✓ ' : '+ '}${layerName}`;
      chip.addEventListener('click', () => {
        if (activeLayerNames.includes(layerName)) {
          activeLayerNames = activeLayerNames.filter((l) => l !== layerName);
        } else {
          activeLayerNames = entry.defaultLayers.filter(
            (l) => activeLayerNames.includes(l) || l === layerName
          );
        }
        config.layers = [...activeLayerNames];
        applyConfigUpdate(config, 'controls');
        renderLayerChips();
      });
      layerChipsContainer.appendChild(chip);
    });
  }
  renderLayerChips();

  let activeStream: symbol | undefined;
  function resetDefaultConfig(): void {
    activeStream = undefined;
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
    allAttributes,
    onMarkupEdited: (nextCfg) => {
      Object.keys(config).forEach((k) => delete (config as any)[k]);
      Object.assign(config, nextCfg);
      applyConfigUpdate(config, 'html-editor');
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
      chartEl.setConfig(nextCfg);
    }

    if (source !== 'html-editor') {
      editorPanel.syncFromConfig(nextCfg);
    }

    if (source !== 'controls') {
      attrPanel.syncAllControls();
      if (Array.isArray(nextCfg.layers)) {
        activeLayerNames = nextCfg.layers.filter(
          (l): l is string => typeof l === 'string'
        );
      } else {
        activeLayerNames = [...entry.defaultLayers];
      }
      renderLayerChips();
    }
  }

  // Chart display actions
  chartCard
    .querySelector('#btn-editor-randomize-data')
    ?.addEventListener('click', () => {
      config.data = generateRandomDataForChart(entry.id, config.data);
      applyConfigUpdate(config, 'randomize');
    });

  chartCard
    .querySelector('#btn-reset-config')
    ?.addEventListener('click', resetDefaultConfig);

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
      }, 1800);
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
      activeLayerNames = [];
      renderLayerChips();

      for (let i = 0; i < entry.defaultLayers.length; i++) {
        if (activeStream !== stream || !root.contains(chartEl)) return;
        const nextSlice = entry.defaultLayers.slice(0, i + 1);
        activeLayerNames = [...nextSlice];
        config.layers = [...nextSlice];
        chartEl.setConfig(config);
        editorPanel.syncFromConfig(config);
        renderLayerChips();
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
