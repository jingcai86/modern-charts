import { getGlobalPalette } from '../state/theme';
import type {
  ChartRenderContext,
  MCBaseChart,
  ThemeModePreference
} from '../../../src/index';
import { guideCallback } from './callback-source';
import {
  createLayerExtensionApiDetailsCard,
  createLayerExtensionLiveCard
} from './custom-layers-extension';
import {
  createBuiltInLayerKeysCard,
  createContextApiReferenceCard,
  createCustomOverlayModesCard,
  createDeclarativeHtmlReferenceCard,
  createPipelineConceptCard,
  createReplacementTradeoffsCard,
  createRuntimeLayerControlCard
} from './custom-layers-reference';
import { appendLayerReplacementExample } from './custom-layers-replacement';
import { appendHtmlLayerExample } from './custom-layers-stream';
import { createLiveConfigEditor } from './shared';

type LayersGuideTabId =
  | 'overview'
  | 'api'
  | 'extend'
  | 'replace'
  | 'overlays'
  | 'html-stream';

interface LayersTabSpec {
  id: LayersGuideTabId;
  group: 'reference' | 'use-cases';
  label: string;
  cards: HTMLElement[];
}

const LAYERS_TAB_STORAGE_KEY = 'modern-charts-studio-layers-guide-tab';
const VALID_LAYERS_TAB_IDS: readonly LayersGuideTabId[] = [
  'overview',
  'api',
  'extend',
  'replace',
  'overlays',
  'html-stream'
];

function readStoredLayersTab(): LayersGuideTabId {
  try {
    const saved = localStorage.getItem(LAYERS_TAB_STORAGE_KEY);
    if (saved === 'reference') return 'overview';
    if (saved && VALID_LAYERS_TAB_IDS.includes(saved as LayersGuideTabId)) {
      return saved as LayersGuideTabId;
    }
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

function createOrderOverlayCard(
  themeMode: ThemeModePreference
): { card: HTMLElement; chart: MCBaseChart<any> } {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">Control Layer Z-Order: Reference Band &amp; Peak Callout</h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          Put a named custom layer before or after a built-in key in <code>chart.config.layers</code> to control what draws on top.
          Use the position buttons to move the reference band and peak callout above or behind the line.
        </p>
        <p class="guide-prose" style="margin:4px 0 0;">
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
  section.querySelector('#guide-custom-layer-chart-1')!.appendChild(chart1);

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
  section.querySelector('#guide-custom-layer-code-1')!.appendChild(editor1.element);

  const btnFront = section.querySelector<HTMLButtonElement>('#btn-layer-pos-front')!;
  const btnBack = section.querySelector<HTMLButtonElement>('#btn-layer-pos-back')!;
  const btnToggle = section.querySelector<HTMLButtonElement>('#btn-layer-toggle')!;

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

  return { card: section, chart: chart1 };
}

function createThresholdOverlayCard(
  themeMode: ThemeModePreference
): { card: HTMLElement; chart: MCBaseChart<any> } {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.innerHTML = `
    <h2 class="panel-title">Threshold-Aware Custom Layer: SLA Breach Badges</h2>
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
  section.querySelector('#guide-custom-layer-chart-2')!.appendChild(chart2);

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
  section.querySelector('#guide-custom-layer-code-2')!.appendChild(editor2.element);

  return { card: section, chart: chart2 };
}

export function renderCustomLayersGuide(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  const mounted: MCBaseChart<any>[] = [];

  const extendLive = createLayerExtensionLiveCard(themeMode);
  mounted.push(extendLive.chart);

  const replaceHost = document.createElement('div');
  mounted.push(...appendLayerReplacementExample(replaceHost, themeMode));
  const replaceCard = replaceHost.firstElementChild as HTMLElement;

  const orderOverlay = createOrderOverlayCard(themeMode);
  mounted.push(orderOverlay.chart);

  const thresholdOverlay = createThresholdOverlayCard(themeMode);
  mounted.push(thresholdOverlay.chart);

  const htmlStreamHost = document.createElement('div');
  mounted.push(appendHtmlLayerExample(htmlStreamHost, themeMode));
  const htmlStreamCard = htmlStreamHost.firstElementChild as HTMLElement;

  const tabSpecs: LayersTabSpec[] = [
    {
      id: 'overview',
      group: 'reference',
      label: 'Overview',
      cards: [
        createPipelineConceptCard(),
        createRuntimeLayerControlCard()
      ]
    },
    {
      id: 'api',
      group: 'reference',
      label: 'API Reference',
      cards: [
        createBuiltInLayerKeysCard(),
        createContextApiReferenceCard()
      ]
    },
    {
      id: 'extend',
      group: 'use-cases',
      label: 'Extend Built-in Layers',
      cards: [
        extendLive.card,
        createLayerExtensionApiDetailsCard()
      ]
    },
    {
      id: 'replace',
      group: 'use-cases',
      label: 'Replace Built-in Layers',
      cards: [
        replaceCard,
        createReplacementTradeoffsCard()
      ]
    },
    {
      id: 'overlays',
      group: 'use-cases',
      label: 'Add Custom Layers',
      cards: [
        orderOverlay.card,
        thresholdOverlay.card,
        createCustomOverlayModesCard()
      ]
    },
    {
      id: 'html-stream',
      group: 'use-cases',
      label: 'HTML & Streaming',
      cards: [
        htmlStreamCard,
        createDeclarativeHtmlReferenceCard()
      ]
    }
  ];

  const layout = document.createElement('div');
  layout.className = 'layers-guide-layout';

  const sidebar = document.createElement('aside');
  sidebar.className = 'layers-sidebar';
  sidebar.setAttribute('aria-label', 'Layers topics');

  const tablist = document.createElement('div');
  tablist.className = 'layers-vtablist';
  tablist.id = 'guide-layers-tablist';
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-orientation', 'vertical');
  tablist.setAttribute('focusgroup', 'tablist block nomemory');
  tablist.setAttribute('aria-label', 'Layers guide sections');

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

  let lastGroup: LayersTabSpec['group'] | null = null;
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
    btn.id = `layers-tab-${spec.id}`;
    btn.className = 'layers-vtab';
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
    body.append(...spec.cards);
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
