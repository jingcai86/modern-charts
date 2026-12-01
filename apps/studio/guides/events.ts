import { getGlobalPalette } from '../state/theme';
import type {
  ChartEventPayload,
  MCBaseChart,
  ThemeModePreference
} from '../../../src/index';
import {
  createEventPayloadCard,
  createEventsOverviewCard,
  createSpecialEventsApiCard,
  createStandardEventsApiCard,
  createTargetCategoriesCard
} from './events-reference';
import { createCodeBlock, createLiveConfigEditor } from './shared';

type EventsGuideTabId =
  | 'overview'
  | 'standard-api'
  | 'special-api'
  | 'config-events'
  | 'on-api'
  | 'dom-events';

interface EventsTabSpec {
  id: EventsGuideTabId;
  group: 'reference' | 'use-cases';
  label: string;
  cards: HTMLElement[];
}

const EVENTS_TAB_STORAGE_KEY = 'modern-charts-studio-events-guide-tab';
const VALID_EVENTS_TAB_IDS: readonly EventsGuideTabId[] = [
  'overview',
  'standard-api',
  'special-api',
  'config-events',
  'on-api',
  'dom-events'
];

function readStoredEventsTab(): EventsGuideTabId {
  try {
    const saved = localStorage.getItem(EVENTS_TAB_STORAGE_KEY);
    if (saved === 'playground') return 'dom-events';
    if (saved === 'wiring') return 'config-events';
    if (saved && VALID_EVENTS_TAB_IDS.includes(saved as EventsGuideTabId)) {
      return saved as EventsGuideTabId;
    }
  } catch {
    // Use default tab when storage is unavailable
  }
  return 'overview';
}

function writeStoredEventsTab(tabId: EventsGuideTabId): void {
  try {
    localStorage.setItem(EVENTS_TAB_STORAGE_KEY, tabId);
  } catch {
    // Ignore storage failures in restricted contexts
  }
}

function resizeChartsIn(container: ParentNode): void {
  const trigger = () => {
    for (const el of container.querySelectorAll<MCBaseChart<any>>(
      'mc-bar-chart, mc-line-chart, mc-pie-chart, mc-scatter-chart, mc-heatmap-chart, mc-radar-chart, mc-gauge-chart, mc-sankey-chart, mc-treemap-chart, mc-sunburst-chart'
    )) {
      if (typeof el.resize === 'function') {
        el.resize();
      }
    }
  };
  trigger();
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(trigger);
  }
}

function createEventLogger(
  logEl: HTMLElement,
  clearBtn: HTMLButtonElement
): (name: string, summary: string) => void {
  const entries: string[] = [];

  clearBtn.addEventListener('click', () => {
    entries.length = 0;
    logEl.removeAttribute('translate');
    logEl.textContent = 'Log cleared. Interact with the chart to record events...';
  });

  return (name: string, summary: string) => {
    const ts = new Date().toLocaleTimeString([], {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    entries.unshift(`[${ts}] ${name} — ${summary}`);
    if (entries.length > 25) entries.pop();
    logEl.setAttribute('translate', 'no');
    logEl.textContent = entries.join('\n');
  };
}

function summarizeEventData(data: any): string {
  if (data === undefined) return 'undefined';
  return JSON.stringify(
    data.label ?? data.id ?? data.category ?? data.value ?? data.text ?? 'ok'
  );
}

/**
 * Use Case 1: Wiring events declaratively via `chart.config` (`on*` shorthands + `config.events`).
 */
function createConfigEventsPlaygroundCard(
  themeMode: ThemeModePreference
): { card: HTMLElement; chart: MCBaseChart<any> } {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">Wiring Events in <code>chart.config</code> (<code>on*</code> &amp; <code>config.events</code>)</h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          Attach camelCase handlers directly inside <code>chart.config</code> — either top-level (such as <code>onClick</code>, <code>onKeyDown</code>)
          or scoped by category under <code>config.events</code> (<code>item</code>, <code>axis</code>, <code>legend</code>, <code>canvas</code>).
          Hover bars, click bars/axes/legends/background, or Tab-focus a bar and press a key.
        </p>
      </div>
      <div class="guide-controls-row">
        <button type="button" id="btn-clear-config-event-log">Clear Log</button>
      </div>
    </div>
    <div class="guide-example-grid">
      <div class="guide-chart-stage" id="guide-events-config-chart"></div>
      <div style="display:flex;flex-direction:column;gap:10px;min-width:0;">
        <div class="inspector-box" style="flex:1;min-height:240px;max-height:360px;overflow-y:auto;">
          <p class="inspector-title">Event Stream (via <code>chart.config</code>):</p>
          <div id="guide-events-config-log" class="inspector-readout" style="display:flex;flex-direction:column;gap:6px;white-space:pre-wrap;overflow-wrap:anywhere;">
            Interact with the chart on the left to trigger config.events handlers...
          </div>
        </div>
      </div>
    </div>
  `;

  const bar = document.createElement('mc-bar-chart') as MCBaseChart<any>;
  section.querySelector('#guide-events-config-chart')!.appendChild(bar);

  const pushLog = createEventLogger(
    section.querySelector('#guide-events-config-log') as HTMLElement,
    section.querySelector('#btn-clear-config-event-log') as HTMLButtonElement
  );

  bar.setConfig({
    title: 'Quarterly Revenue (config.events)',
    autoSize: true,
    themeMode,
    palette: getGlobalPalette(),
    indexBy: 'quarter',
    keys: ['Cloud', 'Edge'],
    borderRadius: 6,
    isInteractive: true,
    isFocusable: true,
    margin: { top: 44, right: 32, bottom: 72, left: 52 },
    data: [
      { quarter: 'Q1', Cloud: 120, Edge: 85 },
      { quarter: 'Q2', Cloud: 165, Edge: 110 },
      { quarter: 'Q3', Cloud: 148, Edge: 132 },
      { quarter: 'Q4', Cloud: 210, Edge: 158 }
    ],
    onKeyDown: (ev: ChartEventPayload) => {
      const key = (ev.nativeEvent as KeyboardEvent).key;
      pushLog('config.onKeyDown', `key="${key}" target="${ev.target}"`);
    },
    events: {
      item: {
        onClick: (ev) =>
          pushLog('events.item.onClick', `target="${ev.target}" data=${summarizeEventData(ev.data)}`),
        onMouseEnter: (ev) =>
          pushLog('events.item.onMouseEnter', `target="${ev.target}" data=${summarizeEventData(ev.data)}`),
        onPointerUp: (ev) =>
          pushLog('events.item.onPointerUp', `target="${ev.target}" chart=(${Math.round(ev.chartX)}, ${Math.round(ev.chartY)})`),
        onFocus: (ev) =>
          pushLog('events.item.onFocus', `target="${ev.target}" data=${summarizeEventData(ev.data)}`)
      },
      axis: {
        onClick: (ev) =>
          pushLog('events.axis.onClick', `axis="${ev.data?.axis}" part="${ev.data?.part}" label=${JSON.stringify(ev.data?.label ?? '')}`)
      },
      legend: {
        onClick: (ev) =>
          pushLog('events.legend.onClick', `legend="${ev.data?.label ?? ''}"`)
      },
      canvas: {
        onClick: () =>
          pushLog('events.canvas.onClick', 'empty plot background (data=undefined)')
      }
    }
  });

  section.append(
    createCodeBlock(
      `import { registerBarChart } from 'modern-charts/bar';

await registerBarChart();

const chart = document.querySelector('mc-bar-chart');
chart.config = {
  title: 'Quarterly Revenue (config.events)',
  indexBy: 'quarter',
  keys: ['Cloud', 'Edge'],
  data: [
    { quarter: 'Q1', Cloud: 120, Edge: 85 },
    { quarter: 'Q2', Cloud: 165, Edge: 110 },
    { quarter: 'Q3', Cloud: 148, Edge: 132 },
    { quarter: 'Q4', Cloud: 210, Edge: 158 }
  ],
  // Top-level shorthand fires for any target
  onKeyDown: (ev) => console.log('key:', ev.nativeEvent.key, ev.target),
  // Scoped category handlers
  events: {
    item: {
      onClick: (ev) => console.log('item click:', ev.target, ev.data),
      onMouseEnter: (ev) => console.log('item enter:', ev.data),
      onPointerUp: (ev) => console.log('item pointerup:', ev.chartX, ev.chartY),
      onFocus: (ev) => console.log('item focus:', ev.data)
    },
    axis: {
      onClick: (ev) => console.log('axis click:', ev.data.axis, ev.data.label)
    },
    legend: {
      onClick: (ev) => console.log('legend click:', ev.data.label)
    },
    canvas: {
      onClick: () => console.log('canvas click (data is undefined)')
    }
  }
};`,
      'Declarative chart.config Wiring (Powers the Live Chart Above)'
    )
  );

  return { card: section, chart: bar };
}

/**
 * Use Case 2: Wiring events imperatively via `chart.on()` with target scoping & unsubscribe.
 */
function createOnApiPlaygroundCard(
  themeMode: ThemeModePreference
): { card: HTMLElement; chart: MCBaseChart<any> } {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">Wiring Events with <code>chart.on()</code></h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          Pass an event pattern (<code>'pieSlice:click'</code>, <code>'legend:click'</code>, or <code>'canvas:click'</code>) and a handler.
          <code>chart.on()</code> returns an unsubscribe function so you can detach listeners cleanly.
        </p>
      </div>
      <div class="guide-controls-row">
        <button type="button" id="btn-toggle-on-slice-click" class="btn-primary">Unsubscribe pieSlice:click</button>
        <button type="button" id="btn-clear-on-event-log">Clear Log</button>
      </div>
    </div>
    <div class="guide-example-grid">
      <div class="guide-chart-stage" id="guide-events-on-chart"></div>
      <div style="display:flex;flex-direction:column;gap:10px;min-width:0;">
        <div class="inspector-box" style="flex:1;min-height:240px;max-height:360px;overflow-y:auto;">
          <p class="inspector-title">Event Stream (via <code>chart.on()</code>):</p>
          <div id="guide-events-on-log" class="inspector-readout" style="display:flex;flex-direction:column;gap:6px;white-space:pre-wrap;overflow-wrap:anywhere;">
            Click a slice, a legend item, or the empty background...
          </div>
        </div>
      </div>
    </div>
  `;

  const pie = document.createElement('mc-pie-chart') as MCBaseChart<any>;
  section.querySelector('#guide-events-on-chart')!.appendChild(pie);

  const pushLog = createEventLogger(
    section.querySelector('#guide-events-on-log') as HTMLElement,
    section.querySelector('#btn-clear-on-event-log') as HTMLButtonElement
  );
  const toggleBtn = section.querySelector('#btn-toggle-on-slice-click') as HTMLButtonElement;

  pie.setConfig({
    title: 'Traffic Share (chart.on)',
    autoSize: true,
    themeMode,
    palette: getGlobalPalette(),
    innerRadius: 0.55,
    enableArcLabels: true,
    enableArcLinkLabels: true,
    isInteractive: true,
    isFocusable: true,
    data: [
      { id: 'Direct', value: 42 },
      { id: 'Organic', value: 28 },
      { id: 'Referral', value: 18 },
      { id: 'Social', value: 12 }
    ]
  });

  const subscribeSliceClick = () =>
    pie.on('pieSlice:click', (ev) => {
      pushLog('pieSlice:click', `${ev.data?.label ?? ev.data?.id} (${ev.data?.value})`);
    });

  let offSliceClick: (() => void) | null = subscribeSliceClick();
  toggleBtn.addEventListener('click', () => {
    if (offSliceClick) {
      offSliceClick();
      offSliceClick = null;
      toggleBtn.textContent = 'Re-subscribe pieSlice:click';
      toggleBtn.classList.remove('btn-primary');
      pushLog('offSliceClick()', 'pieSlice:click unsubscribed');
    } else {
      offSliceClick = subscribeSliceClick();
      toggleBtn.textContent = 'Unsubscribe pieSlice:click';
      toggleBtn.classList.add('btn-primary');
      pushLog('chart.on()', 'pieSlice:click subscribed');
    }
  });

  pie.on('legend:click', (ev) => {
    pushLog('legend:click', `${ev.data?.label ?? ''}`);
  });
  pie.on('canvas:click', () => {
    pushLog('canvas:click', 'background (data: undefined)');
  });

  section.append(
    createCodeBlock(
      `const chart = document.querySelector('mc-pie-chart');

const offSliceClick = chart.on('pieSlice:click', (ev) => {
  console.log('Slice:', ev.data.label, ev.data.value);
});

chart.on('legend:click', (ev) => {
  console.log('Legend:', ev.data.label);
});

chart.on('canvas:click', () => {
  console.log('Background clicked');
});

// Remove a listener when done
offSliceClick();`,
      'chart.on() Wiring'
    )
  );

  return { card: section, chart: pie };
}

/**
 * Use Case 3: Wiring composed DOM `CustomEvent`s via `chart.addEventListener()`.
 */
function createDomEventsPlaygroundCard(
  themeMode: ThemeModePreference
): { card: HTMLElement; chart: MCBaseChart<any> } {
  const ex1 = document.createElement('section');
  ex1.className = 'panel-card guide-section';
  ex1.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">Wiring Events with <code>addEventListener()</code> (DOM &amp; <code>mc-*</code> Events)</h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          Listen for standard composed DOM <code>CustomEvent</code>s directly on the element (or any ancestor, since all events set
          <code>bubbles: true, composed: true</code>). Hover bars or legends, click or double-click targets, zoom, press <strong>Tab + Enter</strong>,
          or edit <code>chart.config</code> live below.
        </p>
      </div>
      <div class="guide-controls-row">
        <button type="button" id="btn-clear-event-log">Clear Log</button>
      </div>
    </div>
    <div class="guide-example-grid">
      <div class="guide-chart-stage" id="guide-events-chart-1"></div>
      <div style="display:flex;flex-direction:column;gap:10px;min-width:0;">
        <div class="inspector-box" style="flex:1;min-height:240px;max-height:360px;overflow-y:auto;">
          <p class="inspector-title">Event Stream (via <code>addEventListener()</code>):</p>
          <div id="guide-events-log-list" class="inspector-readout" style="display:flex;flex-direction:column;gap:6px;white-space:pre-wrap;overflow-wrap:anywhere;">
            Interact with the chart on the left to record DOM CustomEvents...
          </div>
        </div>
      </div>
    </div>
    <div id="guide-events-code-1" style="margin-top:14px;"></div>
  `;

  const bar = document.createElement('mc-bar-chart') as MCBaseChart<any>;
  ex1.querySelector('#guide-events-chart-1')!.appendChild(bar);

  const pushLog = createEventLogger(
    ex1.querySelector('#guide-events-log-list') as HTMLElement,
    ex1.querySelector('#btn-clear-event-log') as HTMLButtonElement
  );

  bar.addEventListener('mc-tooltip-show', (e: Event) => {
    const d = (e as CustomEvent).detail ?? {};
    pushLog(
      'mc-tooltip-show',
      `series="${d.seriesId ?? d.label ?? ''}" category="${
        d.category ?? d.title ?? ''
      }" value=${d.formattedValue ?? d.value ?? ''} source=${d.source ?? 'pointer'}`
    );
  });
  bar.addEventListener('mc-tooltip-hide', () => {
    pushLog('mc-tooltip-hide', 'tooltip hidden');
  });
  bar.addEventListener('mc-legend-tooltip-show', (e: Event) => {
    const d = (e as CustomEvent).detail ?? {};
    pushLog('mc-legend-tooltip-show', `legend="${d.title ?? d.seriesId ?? ''}"`);
  });
  bar.addEventListener('mc-aria-focus', (e: Event) => {
    const d = (e as CustomEvent).detail ?? {};
    pushLog('mc-aria-focus', `label="${d.label ?? ''}"`);
  });
  bar.addEventListener('mc-item-activate', (e: Event) => {
    const d = (e as CustomEvent).detail ?? {};
    pushLog('mc-item-activate', `activated="${d.label ?? ''}"`);
  });
  bar.addEventListener('mc-zoom', (e: Event) => {
    const d = (e as CustomEvent).detail ?? {};
    pushLog(
      'mc-zoom',
      `k=${Number(d.k ?? 1).toFixed(2)} x=${Math.round(d.x ?? 0)} y=${Math.round(
        d.y ?? 0
      )}`
    );
  });
  bar.addEventListener('mc-event', (e: Event) => {
    const d = (e as CustomEvent).detail ?? {};
    if (
      d.type === 'click' ||
      d.type === 'dblclick' ||
      d.type === 'contextmenu' ||
      d.type === 'pointerup' ||
      d.type === 'keydown'
    ) {
      pushLog(
        `mc-event (${d.type})`,
        `target="${d.target}" category="${d.category}" data=${summarizeEventData(d.data)}`
      );
    }
  });

  const initialEventsCfg = {
    title: 'Interactive Event Playground',
    palette: getGlobalPalette(),
    indexBy: 'quarter',
    keys: ['Cloud', 'Edge'],
    isInteractive: true,
    isFocusable: true,
    borderRadius: 6,
    view: { zoomable: true, pannable: true, showControls: true },
    markers: [
      {
        id: 'target-sla',
        axis: 'y' as const,
        value: 150,
        label: 'Target 150',
        stroke: '#f43f5e',
        annotation: { text: 'SLA 150', position: 'right' as const }
      }
    ],
    data: [
      { quarter: 'Q1', Cloud: 142, Edge: 96 },
      { quarter: 'Q2', Cloud: 178, Edge: 118 },
      { quarter: 'Q3', Cloud: 196, Edge: 134 },
      { quarter: 'Q4', Cloud: 235, Edge: 162 }
    ]
  };

  const applyEventsCfg = (cfg: Record<string, any>) => {
    bar.setConfig({
      autoSize: true,
      themeMode,
      margin: { top: 44, right: 64, bottom: 72, left: 52 },
      layers: ['grid', 'axes', 'bars', 'markers', 'labels', 'legends'],
      ...cfg
    });
  };
  applyEventsCfg(initialEventsCfg);

  const editor1 = createLiveConfigEditor({
    title: 'Interactive Event Playground Config (Live)',
    initialConfig: initialEventsCfg,
    hint: 'Edit data, markers, view.zoomable, or toggle isInteractive: false and watch the live event log respond.',
    onConfigChange: applyEventsCfg
  });
  ex1.querySelector('#guide-events-code-1')!.appendChild(editor1.element);

  ex1.append(
    createCodeBlock(
      `import { registerBarChart } from 'modern-charts/bar';

await registerBarChart({ features: { zoom: true, selection: true, csvExport: true } });

const chart = document.querySelector('mc-bar-chart');

// Chart lifecycle & feature CustomEvents
chart.addEventListener('mc-tooltip-show', (e) => {
  const { seriesId, category, formattedValue, source } = e.detail;
  console.log('tooltip:', seriesId, category, formattedValue, source);
});
chart.addEventListener('mc-tooltip-hide', () => console.log('tooltip hidden'));
chart.addEventListener('mc-legend-tooltip-show', (e) => console.log('legend:', e.detail.title));
chart.addEventListener('mc-aria-focus', (e) => console.log('focus:', e.detail.label));
chart.addEventListener('mc-item-activate', (e) => console.log('activate:', e.detail.label));
chart.addEventListener('mc-zoom', (e) => console.log('zoom:', e.detail));
chart.addEventListener('mc-selection-change', (e) => console.log('selected:', e.detail.selectedIds));
chart.addEventListener('mc-state-change', (e) => console.log('state:', e.detail.state));
chart.addEventListener('mc-export', (e) => console.log('csv export:', e.detail.filename));

// Mirrored standard unified events on the DOM host
chart.addEventListener('mc-item-click', (e) => console.log('item click:', e.detail.data));
chart.addEventListener('mc-event', (e) => {
  if (e.detail.type === 'click' || e.detail.type === 'pointerup') {
    console.log(e.detail.type, e.detail.target, e.detail.data);
  }
});`,
      'DOM addEventListener() Wiring (Powers the Live Chart Above)'
    )
  );

  return { card: ex1, chart: bar };
}

export function renderEventsGuide(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  const configPlayground = createConfigEventsPlaygroundCard(themeMode);
  const onPlayground = createOnApiPlaygroundCard(themeMode);
  const domPlayground = createDomEventsPlaygroundCard(themeMode);
  const mounted: MCBaseChart<any>[] = [
    configPlayground.chart,
    onPlayground.chart,
    domPlayground.chart
  ];

  const tabSpecs: EventsTabSpec[] = [
    {
      id: 'overview',
      group: 'reference',
      label: 'Overview',
      cards: [
        createEventsOverviewCard(),
        createEventPayloadCard()
      ]
    },
    {
      id: 'standard-api',
      group: 'reference',
      label: 'Standard Events',
      cards: [
        createStandardEventsApiCard(),
        createTargetCategoriesCard()
      ]
    },
    {
      id: 'special-api',
      group: 'reference',
      label: 'Chart & Feature Events',
      cards: [
        createSpecialEventsApiCard()
      ]
    },
    {
      id: 'config-events',
      group: 'use-cases',
      label: 'Wire in config',
      cards: [
        configPlayground.card
      ]
    },
    {
      id: 'on-api',
      group: 'use-cases',
      label: 'Wire with chart.on()',
      cards: [
        onPlayground.card
      ]
    },
    {
      id: 'dom-events',
      group: 'use-cases',
      label: 'Wire with addEventListener',
      cards: [
        domPlayground.card
      ]
    }
  ];

  const layout = document.createElement('div');
  layout.className = 'layers-guide-layout';

  const sidebar = document.createElement('aside');
  sidebar.className = 'layers-sidebar';
  sidebar.setAttribute('aria-label', 'Events topics');

  const tablist = document.createElement('div');
  tablist.className = 'layers-vtablist';
  tablist.id = 'guide-events-tablist';
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-orientation', 'vertical');
  tablist.setAttribute('focusgroup', 'tablist block nomemory');
  tablist.setAttribute('aria-label', 'Events guide sections');

  const tabpanels = document.createElement('div');
  tabpanels.className = 'overview-tabpanels';
  tabpanels.id = 'guide-events-tabpanels';

  let activeTabId = readStoredEventsTab();

  interface MountedEventsTab {
    spec: EventsTabSpec;
    btn: HTMLButtonElement;
    panel: HTMLElement;
  }
  const tabEntries = new Map<EventsGuideTabId, MountedEventsTab>();

  let lastGroup: EventsTabSpec['group'] | null = null;
  for (const spec of tabSpecs) {
    if (spec.group !== lastGroup) {
      const groupLabel = document.createElement('span');
      groupLabel.className =
        lastGroup === null
          ? 'layers-vtab-group-label'
          : 'layers-vtab-group-label layers-vtab-group-label--spaced';
      groupLabel.setAttribute('role', 'presentation');
      groupLabel.textContent = spec.group === 'reference' ? 'Reference' : 'Use Cases';
      tablist.append(groupLabel);
      lastGroup = spec.group;
    }

    const isSelected = spec.id === activeTabId;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = `events-tab-${spec.id}`;
    btn.className = 'layers-vtab';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(isSelected));
    btn.tabIndex = isSelected ? 0 : -1;
    btn.toggleAttribute('focusgroupstart', isSelected);
    btn.dataset.eventsTab = spec.id;
    btn.textContent = spec.label;
    tablist.append(btn);

    const panel = document.createElement('div');
    panel.className = 'overview-tabpanel';
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', btn.id);
    if (!isSelected) {
      panel.setAttribute('hidden', 'until-found');
    }

    const body = document.createElement('div');
    body.className = 'layers-tab-body';
    body.append(...spec.cards);
    panel.append(body);
    tabpanels.append(panel);

    tabEntries.set(spec.id, { spec, btn, panel });
  }

  const selectTab = (nextId: EventsGuideTabId) => {
    if (!tabEntries.has(nextId)) return;
    activeTabId = nextId;
    writeStoredEventsTab(nextId);
    for (const [id, entry] of tabEntries.entries()) {
      const selected = id === nextId;
      entry.btn.setAttribute('aria-selected', String(selected));
      entry.btn.tabIndex = selected ? 0 : -1;
      entry.btn.toggleAttribute('focusgroupstart', selected);
      if (selected) {
        entry.panel.removeAttribute('hidden');
      } else {
        entry.panel.setAttribute('hidden', 'until-found');
      }
    }
    const active = tabEntries.get(nextId)!;
    active.btn.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    resizeChartsIn(active.panel);
  };

  const orderedEntries = Array.from(tabEntries.values());
  orderedEntries.forEach((entry, idx) => {
    entry.btn.addEventListener('click', () => selectTab(entry.spec.id));
    entry.btn.addEventListener('keydown', (e) => {
      let targetIdx: number | null = null;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        targetIdx = (idx + 1) % orderedEntries.length;
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        targetIdx = (idx - 1 + orderedEntries.length) % orderedEntries.length;
      } else if (e.key === 'Home') {
        targetIdx = 0;
      } else if (e.key === 'End') {
        targetIdx = orderedEntries.length - 1;
      }
      if (targetIdx !== null) {
        e.preventDefault();
        const target = orderedEntries[targetIdx];
        target.btn.focus();
        selectTab(target.spec.id);
      }
    });
    entry.panel.addEventListener('beforematch', () => {
      selectTab(entry.spec.id);
    });
  });

  sidebar.append(tablist);
  layout.append(sidebar, tabpanels);
  container.append(layout);

  return mounted;
}
