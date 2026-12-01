import { getGlobalPalette } from '../state/theme';
import type {
  ChartRenderContext,
  MCBaseChart,
  ThemeModePreference
} from '../../../src/index';
import { guideCallback } from './callback-source';
import {
  createLayerExtensionApiDetailsContent,
  createLayerExtensionCopyableContent,
  createLayerExtensionLiveContent
} from './custom-layers-extension';
import {
  createBuiltInLayerKeysTableContent,
  createCustomOverlayModesContent,
  createDeclarativeHtmlReferenceContent,
  createExtensionContextReferenceContent,
  createPipelineConceptContent,
  createRenderContextReferenceContent,
  createReplacementTradeoffsContent,
  createRuntimeLayerControlContent
} from './custom-layers-reference';
import { appendLayerReplacementExample } from './custom-layers-replacement';
import { appendHtmlLayerExample } from './custom-layers-stream';
import { createLiveConfigEditor } from './shared';

type LayersGuideTabId =
  | 'overview'
  | 'extend'
  | 'replace'
  | 'overlays'
  | 'html-stream'
  | 'reference';

interface AccordionItemSpec {
  title: string;
  subtitle?: string;
  open?: boolean;
  content: HTMLElement;
}

interface LayersTabSpec {
  id: LayersGuideTabId;
  label: string;
  intro: string;
  items: AccordionItemSpec[];
}

const LAYERS_TAB_STORAGE_KEY = 'modern-charts-studio-layers-guide-tab';
const VALID_LAYERS_TAB_IDS: readonly LayersGuideTabId[] = [
  'overview',
  'extend',
  'replace',
  'overlays',
  'html-stream',
  'reference'
];

let exclusiveDetailsFallbackInstalled = false;

function ensureExclusiveDetailsFallback(): void {
  if (
    exclusiveDetailsFallbackInstalled ||
    typeof HTMLDetailsElement === 'undefined' ||
    Object.hasOwn(HTMLDetailsElement.prototype, 'name')
  ) {
    return;
  }
  exclusiveDetailsFallbackInstalled = true;
  document.addEventListener(
    'toggle',
    (event) => {
      const target = event.target;
      if (
        !(target instanceof HTMLDetailsElement) ||
        !target.open ||
        !target.hasAttribute('name')
      ) {
        return;
      }
      const groupName = target.getAttribute('name');
      if (!groupName) return;
      const selector = `details[name="${CSS.escape(groupName)}"]`;
      for (const other of document.querySelectorAll<HTMLDetailsElement>(selector)) {
        if (other !== target) other.open = false;
      }
    },
    { capture: true }
  );
}

function readStoredLayersTab(): LayersGuideTabId {
  try {
    const saved = localStorage.getItem(LAYERS_TAB_STORAGE_KEY) as LayersGuideTabId | null;
    if (saved && VALID_LAYERS_TAB_IDS.includes(saved)) return saved;
  } catch {
    // Use default tab when storage is unavailable
  }
  return 'overview';
}

function writeStoredLayersTab(tabId: LayersGuideTabId): void {
  try {
    localStorage.setItem(LAYERS_TAB_STORAGE_KEY, tabId);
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

function createAccordionGroup(
  tabId: LayersGuideTabId,
  items: readonly AccordionItemSpec[]
): HTMLElement {
  const group = document.createElement('div');
  group.className = 'layers-accordion';
  const groupName = `layers-accordion-${tabId}`;

  items.forEach((item, index) => {
    const details = document.createElement('details');
    details.className = 'layers-accordion-item';
    details.setAttribute('name', groupName);
    if (item.open ?? index === 0) {
      details.open = true;
    }

    const summary = document.createElement('summary');
    summary.className = 'layers-accordion-summary';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'layers-accordion-title';
    titleSpan.textContent = item.title;
    summary.append(titleSpan);

    if (item.subtitle) {
      const subSpan = document.createElement('span');
      subSpan.className = 'layers-accordion-subtitle';
      subSpan.textContent = item.subtitle;
      summary.append(subSpan);
    }

    details.append(summary, item.content);
    details.addEventListener('toggle', () => {
      if (details.open) {
        resizeChartsIn(details);
      }
    });
    group.append(details);
  });

  return group;
}

function createOrderOverlayContent(
  themeMode: ThemeModePreference
): { content: HTMLElement; chart: MCBaseChart<any> } {
  const wrap = document.createElement('div');
  wrap.className = 'layers-accordion-body';
  wrap.innerHTML = `
    <div class="panel-header">
      <div>
        <p class="guide-prose" style="margin:0;">
          Put a named custom layer before or after a built-in key in <code>chart.config.layers</code> to control what draws on top.
          Use the position buttons to move the reference band and peak callout above or behind the line.
        </p>
        <p class="guide-prose" style="margin:6px 0 0;">
          The callback reads <code>ctx.data</code> to find the series mean and peak, positions both with <code>ctx.xScale</code> / <code>ctx.yScale</code>, and renders the callout with <code>ctx.renderLabel()</code>.
        </p>
      </div>
      <div class="guide-controls-row">
        <button type="button" id="btn-layer-pos-front" class="btn-primary">Place Above Lines</button>
        <button type="button" id="btn-layer-pos-back">Place Behind Lines</button>
        <button type="button" id="btn-layer-toggle">Hide Custom Layer</button>
      </div>
    </div>
    <div class="guide-example-grid">
      <div class="guide-chart-stage" id="guide-custom-layer-chart-1"></div>
      <div id="guide-custom-layer-code-1"></div>
    </div>
  `;

  const lineData = [
    {
      id: 'Requests (K)',
      data: [
        { x: 'Mon', y: 42 },
        { x: 'Tue', y: 58 },
        { x: 'Wed', y: 51 },
        { x: 'Thu', y: 94 },
        { x: 'Fri', y: 78 },
        { x: 'Sat', y: 63 },
        { x: 'Sun', y: 71 }
      ]
    }
  ];

  const peakAndMeanLayer = {
    name: 'peak-and-mean',
    render: guideCallback(function renderPeakAndMean(ctx: ChartRenderContext<typeof lineData>) {
      const points = ctx.data?.[0]?.data ?? [];
      if (!points.length || !ctx.xScale || !ctx.yScale) return;

      const avg = points.reduce((sum, p) => sum + Number(p.y), 0) / points.length;
      const peak = points.reduce(
        (best, p) => (Number(p.y) > Number(best.y) ? p : best),
        points[0]
      );

      const avgY = ctx.yScale(avg);
      const peakX = ctx.xScale(peak.x);
      const peakY = ctx.yScale(peak.y);

      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');

      const bandTop = ctx.yScale(avg * 1.12);
      const bandBot = ctx.yScale(avg * 0.88);
      const band = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      band.setAttribute('x', '0');
      band.setAttribute('y', String(bandTop));
      band.setAttribute('width', String(ctx.innerWidth));
      band.setAttribute('height', String(Math.max(2, bandBot - bandTop)));
      band.setAttribute('fill', '#6366f1');
      band.setAttribute('fill-opacity', '0.12');
      band.setAttribute('pointer-events', 'none');
      g.appendChild(band);

      const avgLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      avgLine.setAttribute('x1', '0');
      avgLine.setAttribute('x2', String(ctx.innerWidth));
      avgLine.setAttribute('y1', String(avgY));
      avgLine.setAttribute('y2', String(avgY));
      avgLine.setAttribute('stroke', '#818cf8');
      avgLine.setAttribute('stroke-width', '1.5');
      avgLine.setAttribute('stroke-dasharray', '5 4');
      avgLine.setAttribute('pointer-events', 'none');
      g.appendChild(avgLine);

      ctx.renderLabel(g, {
        text: `Mean: ${avg.toFixed(1)}K`,
        x: ctx.innerWidth - 6,
        y: avgY - 8,
        type: 'custom',
        anchor: 'end',
        fontSize: 11,
        fontWeight: 700,
        color: '#818cf8'
      });

      const halo = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      halo.setAttribute('cx', String(peakX));
      halo.setAttribute('cy', String(peakY));
      halo.setAttribute('r', '14');
      halo.setAttribute('fill', 'rgba(244, 63, 94, 0.18)');
      halo.setAttribute('stroke', '#f43f5e');
      halo.setAttribute('stroke-width', '2');
      halo.setAttribute('pointer-events', 'none');
      g.appendChild(halo);

      ctx.renderLabel(g, {
        text: `★ Peak: ${peak.y}K (${peak.x})`,
        x: peakX + 18,
        y: peakY - 4,
        type: 'custom',
        anchor: 'start',
        fontSize: 11,
        fontWeight: 700,
        color: '#ffffff',
        background: '#f43f5e',
        borderRadius: 6,
        padding: { top: 3, right: 8, bottom: 3, left: 8 }
      });

      return g;
    })
  };

  const chart1 = document.createElement('mc-line-chart') as MCBaseChart<any>;
  wrap.querySelector('#guide-custom-layer-chart-1')!.appendChild(chart1);

  let customPosition: 'front' | 'back' | 'hidden' = 'front';
  const buildLayers1 = (pos: 'front' | 'back' | 'hidden') => {
    if (pos === 'hidden') return ['grid', 'axes', 'areas', 'lines', 'points', 'slices'];
    if (pos === 'back') return ['grid', 'axes', peakAndMeanLayer, 'areas', 'lines', 'points', 'slices'];
    return ['grid', 'axes', 'areas', 'lines', 'points', peakAndMeanLayer, 'slices'];
  };

  let currentCfg1: Record<string, any> = {
    data: lineData,
    title: 'Weekly Traffic + Custom Peak/Mean Layer',
    palette: getGlobalPalette(),
    curve: 'monotoneX',
    enableArea: true,
    areaOpacity: 0.16,
    yScale: { type: 'linear', min: 20, max: 110 },
    layers: buildLayers1('front')
  };

  const applyChart1Config = (cfg: Record<string, any>) => {
    currentCfg1 = cfg;
    chart1.setConfig({
      autoSize: true,
      themeMode,
      margin: { top: 44, right: 24, bottom: 48, left: 50 },
      ...cfg
    });
  };
  applyChart1Config(currentCfg1);

  const editor1 = createLiveConfigEditor({
    title: 'Custom Layer Config (Live — Edit data or reorder layers[])',
    initialConfig: currentCfg1,
    layerRegistry: { 'peak-and-mean': peakAndMeanLayer },
    hint: 'Edit data y-values, curve, or move the peak-and-mean layer in layers[] to see live updates.',
    onConfigChange: (nextCfg) => {
      applyChart1Config(nextCfg);
    }
  });
  wrap.querySelector('#guide-custom-layer-code-1')!.appendChild(editor1.element);

  const btnFront = wrap.querySelector<HTMLButtonElement>('#btn-layer-pos-front')!;
  const btnBack = wrap.querySelector<HTMLButtonElement>('#btn-layer-pos-back')!;
  const btnToggle = wrap.querySelector<HTMLButtonElement>('#btn-layer-toggle')!;

  const syncButtons = () => {
    btnFront.className = customPosition === 'front' ? 'btn-primary' : '';
    btnBack.className = customPosition === 'back' ? 'btn-primary' : '';
    btnToggle.textContent = customPosition === 'hidden' ? 'Show Custom Layer' : 'Hide Custom Layer';
  };

  const updateOrder1 = (pos: 'front' | 'back' | 'hidden') => {
    customPosition = pos;
    const nextCfg = { ...currentCfg1, layers: buildLayers1(pos) };
    applyChart1Config(nextCfg);
    editor1.syncConfig(nextCfg, { resetBaseline: false });
    syncButtons();
  };

  btnFront.addEventListener('click', () => updateOrder1('front'));
  btnBack.addEventListener('click', () => updateOrder1('back'));
  btnToggle.addEventListener('click', () => {
    updateOrder1(customPosition === 'hidden' ? 'front' : 'hidden');
  });

  return { content: wrap, chart: chart1 };
}

function createThresholdOverlayContent(
  themeMode: ThemeModePreference
): { content: HTMLElement; chart: MCBaseChart<any> } {
  const wrap = document.createElement('div');
  wrap.className = 'layers-accordion-body';
  wrap.innerHTML = `
    <p class="guide-prose">
      When a chart configures <code>markers</code> with a threshold <code>condition</code>, any custom layer placed after <code>'bars'</code> can read <code>ctx.thresholds.matchedItems</code> to draw floating alerts directly above every matched bar.
    </p>
    <div class="guide-example-grid">
      <div class="guide-chart-stage" id="guide-custom-layer-chart-2"></div>
      <div id="guide-custom-layer-code-2"></div>
    </div>
  `;

  const barData = [
    { region: 'US-East', Uptime: 99.9 },
    { region: 'US-West', Uptime: 97.4 },
    { region: 'EU-Central', Uptime: 99.6 },
    { region: 'AP-South', Uptime: 96.2 },
    { region: 'SA-East', Uptime: 99.1 }
  ];

  const slaAlertLayer = {
    name: 'sla-alerts',
    render: guideCallback(function renderSlaAlerts(ctx: ChartRenderContext<any>) {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      for (const item of ctx.thresholds.matchedItems) {
        if (item.px == null || item.py == null) continue;
        const cx = item.px + (item.width ?? 0) / 2;
        ctx.renderLabel(g, {
          text: `⚠ SLA Breach (${item.value}%)`,
          x: cx,
          y: Math.max(18, item.py - 14),
          type: 'custom',
          anchor: 'middle',
          fontSize: 10,
          fontWeight: 700,
          color: '#ffffff',
          background: '#dc2626',
          borderRadius: 5,
          padding: { top: 2, right: 6, bottom: 2, left: 6 }
        });
      }
      return g;
    })
  };

  const chart2 = document.createElement('mc-bar-chart') as MCBaseChart<any>;
  wrap.querySelector('#guide-custom-layer-chart-2')!.appendChild(chart2);

  const initialCfg2 = {
    data: barData,
    title: 'Regional SLA Uptime (%) — Threshold-Aware Layer',
    palette: getGlobalPalette(),
    indexBy: 'region',
    keys: ['Uptime'],
    borderRadius: 6,
    yScale: { type: 'linear', min: 94, max: 101 },
    markers: [
      {
        id: 'sla-floor',
        axis: 'y',
        value: 98.5,
        label: 'SLA 98.5%',
        stroke: '#ef4444',
        strokeDasharray: '6 4',
        condition: 'below',
        matchStyle: { fill: '#ef4444', stroke: '#fca5a5' }
      }
    ],
    layers: ['grid', 'axes', 'bars', 'markers', slaAlertLayer]
  };

  const applyChart2Config = (cfg: Record<string, any>) => {
    chart2.setConfig({
      autoSize: true,
      themeMode,
      margin: { top: 44, right: 24, bottom: 52, left: 52 },
      ...cfg
    });
  };
  applyChart2Config(initialCfg2);

  const editor2 = createLiveConfigEditor({
    title: 'Threshold-Aware Custom Layer Config (Live)',
    initialConfig: initialCfg2,
    layerRegistry: { 'sla-alerts': slaAlertLayer },
    hint: 'Change markers[0].value (e.g. 99.5) or Uptime numbers to trigger SLA breach badges live.',
    onConfigChange: (nextCfg) => {
      applyChart2Config(nextCfg);
    }
  });
  wrap.querySelector('#guide-custom-layer-code-2')!.appendChild(editor2.element);

  return { content: wrap, chart: chart2 };
}

export function renderCustomLayersGuide(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  ensureExclusiveDetailsFallback();
  const mounted: MCBaseChart<any>[] = [];

  // Build live example content for each concept tab
  const extendLive = createLayerExtensionLiveContent(themeMode);
  mounted.push(extendLive.chart);

  const replaceHost = document.createElement('div');
  replaceHost.className = 'layers-accordion-body';
  mounted.push(...appendLayerReplacementExample(replaceHost, themeMode));

  const orderOverlay = createOrderOverlayContent(themeMode);
  mounted.push(orderOverlay.chart);

  const thresholdOverlay = createThresholdOverlayContent(themeMode);
  mounted.push(thresholdOverlay.chart);

  const htmlStreamHost = document.createElement('div');
  htmlStreamHost.className = 'layers-accordion-body';
  mounted.push(appendHtmlLayerExample(htmlStreamHost, themeMode));

  const tabSpecs: LayersTabSpec[] = [
    {
      id: 'overview',
      label: 'Overview & Keys',
      intro:
        'Start here to see how the back-to-front layer pipeline works and browse every built-in layer key across all 10 charts. Expand one section at a time below.',
      items: [
        {
          title: 'How the Layer Pipeline Works',
          subtitle: 'Extend vs. replace vs. overlay vs. HTML',
          open: true,
          content: createPipelineConceptContent()
        },
        {
          title: 'Built-in Layer Keys by Chart',
          subtitle: 'All 10 charts in default paint order + ctx.items types',
          content: createBuiltInLayerKeysTableContent()
        },
        {
          title: 'Inspecting & Mutating Active Layers at Runtime',
          subtitle: 'defaultLayers, getActiveLayers(), appendLayer(), removeLayer()',
          content: createRuntimeLayerControlContent()
        }
      ]
    },
    {
      id: 'extend',
      label: 'Extend Layers',
      intro:
        'Use <code>config.layerExtensions</code> or <code>chart.extendLayer()</code> to augment a named built-in layer with typed computed items and marks while keeping keyed transitions, tooltips, keyboard focus, and selection.',
      items: [
        {
          title: 'Live Example: Outline Bars at or Above 75',
          subtitle: 'Interactive preview + live config editor',
          open: true,
          content: extendLive.content
        },
        {
          title: 'Complete Copyable Example (HTML + ESM)',
          subtitle: 'Standalone <mc-bar-chart> module snippet',
          content: createLayerExtensionCopyableContent()
        },
        {
          title: 'Extension APIs, Chaining & Lifecycle Details',
          subtitle: 'Array chaining, extendLayer(), <mc-chart-layer>.extension, mark vs. group',
          content: createLayerExtensionApiDetailsContent()
        }
      ]
    },
    {
      id: 'replace',
      label: 'Replace Layers',
      intro:
        'Swap a built-in layer key for your own JavaScript renderer or <code>&lt;mc-custom-layer&gt;</code> when you want to draw that entire layer from scratch.',
      items: [
        {
          title: 'Live Example: Replace the Grid (JavaScript vs. Declarative HTML)',
          subtitle: 'Side-by-side comparison using shared plot scales',
          open: true,
          content: replaceHost
        },
        {
          title: 'Replacement Rules & Trade-offs',
          subtitle: 'When replacing fits vs. when layerExtensions is safer',
          content: createReplacementTradeoffsContent()
        }
      ]
    },
    {
      id: 'overlays',
      label: 'Custom Overlays',
      intro:
        'Insert standalone custom layers before or after built-in keys for chart-level annotations like reference bands, peak callouts, and threshold alerts.',
      items: [
        {
          title: 'Control Layer Z-Order: Reference Band & Peak Callout',
          subtitle: 'Move a custom layer above, behind, or out of the stack',
          open: true,
          content: orderOverlay.content
        },
        {
          title: 'Threshold-Aware Overlay: SLA Breach Badges',
          subtitle: 'Read ctx.thresholds.matchedItems above built-in bars',
          content: thresholdOverlay.content
        },
        {
          title: 'Custom Layer Return Modes & Relative Ordering',
          subtitle: 'layerGroup mutation, SVGElement return, order="before:|after:"',
          content: createCustomOverlayModesContent()
        }
      ]
    },
    {
      id: 'html-stream',
      label: 'HTML & Streaming',
      intro:
        'Compose layers declaratively with <code>&lt;mc-chart-layer&gt;</code> and <code>&lt;mc-custom-layer&gt;</code>, or stream layer fragments progressively as they arrive.',
      items: [
        {
          title: 'Live Example: Stream Layers from HTML',
          subtitle: 'Append complete layer fragments into a mounted chart',
          open: true,
          content: htmlStreamHost
        },
        {
          title: 'Declarative Coordinate Attributes & chart.streamLayers()',
          subtitle: 'data-x, data-y, percentages, <mc-label>, programmatic streaming',
          content: createDeclarativeHtmlReferenceContent()
        }
      ]
    },
    {
      id: 'reference',
      label: 'Context API',
      intro:
        'Complete reference of properties and helper methods passed to custom layer renderers and built-in layer extension callbacks.',
      items: [
        {
          title: 'ChartRenderContext Reference',
          subtitle: 'Scales, dimensions, theme, i18n, D3, labels, events, tooltips',
          open: true,
          content: createRenderContextReferenceContent()
        },
        {
          title: 'BuiltInLayerExtensionContext & RenderedLayerItem Reference',
          subtitle: 'ctx.layerName, ctx.items, item, mark, group, index',
          content: createExtensionContextReferenceContent()
        }
      ]
    }
  ];

  const shell = document.createElement('section');
  shell.className = 'layers-guide-shell';
  shell.setAttribute('aria-label', 'Layers documentation');

  const tablist = document.createElement('div');
  tablist.className = 'overview-tablist';
  tablist.id = 'guide-layers-tablist';
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('focusgroup', 'tablist nomemory');
  tablist.setAttribute('aria-label', 'Layers guide topics');

  const tabpanels = document.createElement('div');
  tabpanels.className = 'overview-tabpanels';
  tabpanels.id = 'guide-layers-tabpanels';

  let activeTabId = readStoredLayersTab();

  interface MountedLayersTab {
    spec: LayersTabSpec;
    btn: HTMLButtonElement;
    panel: HTMLElement;
  }
  const tabEntries = new Map<LayersGuideTabId, MountedLayersTab>();

  for (const spec of tabSpecs) {
    const isSelected = spec.id === activeTabId;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = `layers-tab-${spec.id}`;
    btn.className = 'overview-tab';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(isSelected));
    btn.tabIndex = isSelected ? 0 : -1;
    btn.toggleAttribute('focusgroupstart', isSelected);
    btn.dataset.layersTab = spec.id;
    btn.textContent = spec.label;
    tablist.append(btn);

    // Keep zero padding/margin/border on [role="tabpanel"] so hidden="until-found" leaves no empty strip.
    const panel = document.createElement('div');
    panel.className = 'overview-tabpanel';
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', btn.id);
    if (!isSelected) {
      panel.setAttribute('hidden', 'until-found');
    }

    const body = document.createElement('div');
    body.className = 'layers-tab-body';

    const intro = document.createElement('p');
    intro.className = 'layers-tab-intro';
    intro.innerHTML = spec.intro;

    const accordion = createAccordionGroup(spec.id, spec.items);
    body.append(intro, accordion);
    panel.append(body);
    tabpanels.append(panel);

    tabEntries.set(spec.id, { spec, btn, panel });
  }

  const selectTab = (nextId: LayersGuideTabId) => {
    if (!tabEntries.has(nextId)) return;
    activeTabId = nextId;
    writeStoredLayersTab(nextId);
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
      if (e.key === 'ArrowRight') {
        targetIdx = (idx + 1) % orderedEntries.length;
      } else if (e.key === 'ArrowLeft') {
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

  shell.append(tablist, tabpanels);
  container.append(shell);

  return mounted;
}
