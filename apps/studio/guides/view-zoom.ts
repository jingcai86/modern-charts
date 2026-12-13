import { getGlobalPalette } from '../state/theme';
import { SAMPLE_RADAR_DATA } from '../sample-data';
import type { MCBaseChart, ThemeModePreference } from '../../../src/index';
import { parseConfigObjectLiteral } from '../utils/code-sync';
import { createFeatureGuideBootstrap } from './bootstrap-code';
import { sanitizeChartChildren } from './shared';
import { appendChartTypesZoomExample } from './view-zoom-chart-types';

const CUSTOM_ZOOM_CONTROLS = `<svg slot="zoom-in-icon" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
  <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor"/>
  <path d="M5 8h6m-3-3v6" fill="none" stroke="currentColor" stroke-linecap="round"/>
</svg>
<svg slot="zoom-out-icon" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
  <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor"/>
  <path d="M5 8h6" fill="none" stroke="currentColor" stroke-linecap="round"/>
</svg>
<svg slot="zoom-reset-icon" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
  <path d="M12.5 5.5A5 5 0 1 0 13 9m-.5-7v3.5H9" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
<button type="button" slot="zoom-controls-extra" aria-label="Zoom in by 2×">2×</button>`;

const CUSTOM_ZOOM_STYLES = `.vz-custom-zoom::part(zoom-button) {
  background: #efe7ff;
  border-color: #ab94e1;
  border-radius: 6px;
  color: #422485;
  font-weight: 700;
}
.vz-custom-zoom [slot="zoom-controls-extra"] {
  background: #6542bf;
  border: 1px solid #6542bf;
  border-radius: 6px;
  color: white;
  cursor: pointer;
  font-weight: 700;
  padding-inline: 8px;
}
.vz-custom-zoom [slot="zoom-controls-extra"]:disabled {
  cursor: default;
  opacity: 0.55;
}`;

const ZOOM_MARKUP_START = `chart.classList.add('vz-custom-zoom');
chart.insertAdjacentHTML('beforeend', `;

const ZOOM_MARKUP_END = `);

const style = document.createElement('style');
style.textContent = \`
${CUSTOM_ZOOM_STYLES}
\`;
document.head.appendChild(style);

const zoomDouble = chart.querySelector('[slot="zoom-controls-extra"]');
const syncZoomDouble = () => {
  if (zoomDouble) zoomDouble.disabled = !chart.zoomable;
};
zoomDouble?.addEventListener('click', () => chart.zoomIn(2));
chart.addEventListener('mc-zoom-toggle', (event) => {
  console.log('Zoom enabled:', event.detail.zoomable);
  syncZoomDouble();
});
syncZoomDouble();`;

const DEFAULT_ZOOM_USAGE = `${ZOOM_MARKUP_START}\`\n${CUSTOM_ZOOM_CONTROLS}\n\`${ZOOM_MARKUP_END}`;
const ZOOM_SLOTS = new Set(['zoom-in-icon', 'zoom-out-icon', 'zoom-reset-icon', 'zoom-controls-extra']);

function parseZoomControlMarkup(usage: string): string {
  if (!usage) return '';
  if (!usage.startsWith(ZOOM_MARKUP_START) || !usage.endsWith(ZOOM_MARKUP_END)) {
    throw new SyntaxError('Edit the HTML passed to insertAdjacentHTML or remove the custom setup to use the default controls.');
  }
  const literal = usage.slice(ZOOM_MARKUP_START.length, -ZOOM_MARKUP_END.length);
  const { markup } = parseConfigObjectLiteral(`{ markup: ${literal} }`);
  if (typeof markup !== 'string') throw new SyntaxError('Use an HTML string for the custom controls.');
  return markup;
}

export function renderViewZoomGuide(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  const mounted: MCBaseChart<any>[] = [];
  const bootstrap = createFeatureGuideBootstrap({ zoom: true, csvExport: false });

  // Intro & API Reference Table
  const intro = document.createElement('section');
  intro.className = 'panel-card guide-section';
  intro.innerHTML = `
    <h2 class="panel-title">Viewport Zoom Controls &amp; Customization</h2>
    <p class="guide-prose">
      Every chart component supports shared viewport zoom and pan via <code>&lt;mc-view-layer&gt;</code>,
      <code>config.view</code>, and <code>chart.toggleZoom()</code>. To keep standalone chart downloads small,
      the zoom feature defaults to <code>false</code> at bootstrap and is enabled via
      <code>registerModernCharts({ features: { zoom: true } })</code> or per-chart
      <code>registerBarChart({ features: { zoom: true } })</code> (see the
      <a href="#/guide/bootstrapping">🚀 Feature Bootstrapping &amp; Lazy Loading guide</a>).
      The examples start with zoom enabled. Edit <code>features.zoom</code> in either example to
      change its availability for both charts.
    </p>
    <div class="guide-table-wrap" style="max-width:100%;overflow-x:auto;">
      <table class="guide-table">
        <thead>
          <tr>
            <th>Surface</th>
            <th>API / Option</th>
            <th>Behavior</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>On-Chart Controls</strong></td>
            <td><code>::part(zoom-controls)</code>, <code>::part(zoom-button)</code>, <code>::part(zoom-in)</code>, <code>::part(zoom-out)</code>, <code>::part(zoom-reset)</code></td>
            <td>Style the control group and the Zoom In, Zoom Out, and Reset buttons.</td>
          </tr>
          <tr>
            <td><strong>Zoom Slots</strong></td>
            <td><code>zoom-in-icon</code>, <code>zoom-out-icon</code>, <code>zoom-reset-icon</code>, <code>zoom-controls-extra</code></td>
            <td>Supply SVG or image icons, or add an action to the control group.</td>
          </tr>
          <tr>
            <td><strong>Programmatic Viewport Lock</strong></td>
            <td><code>chart.toggleZoom(force?)</code>, <code>chart.setZoomEnabled(bool)</code>, <code>chart.zoomable</code></td>
            <td>Enables or disables zoom gestures (wheel, brush) and disables <code>+</code>, <code>−</code>, and <code>Reset</code> buttons without resetting the current pan/zoom transform.</td>
          </tr>
          <tr>
            <td><strong>Programmatic Scale &amp; Reset</strong></td>
            <td><code>chart.zoomIn(factor?)</code>, <code>chart.zoomOut(factor?)</code>, <code>chart.resetZoom()</code></td>
            <td>Scales or resets the chart viewport programmatically when <code>chart.zoomable</code> is <code>true</code>.</td>
          </tr>
          <tr>
            <td><strong>View Configuration</strong></td>
            <td><code>config.view</code> / <code>&lt;mc-view-layer&gt;</code></td>
            <td>Configure <code>zoomable</code>, <code>pannable</code>, <code>showControls</code>, <code>controlsPosition</code> (8 perimeter slots), <code>controlsPadding</code> (number or <code>{ top, right, bottom, left }</code>), <code>brush</code>, <code>direction</code> (<code>'x' | 'y' | 'xy'</code>), <code>minZoom</code>, and <code>maxZoom</code> across all 18 chart types. Style controls via CSS <code>::part(controls)</code> / <code>::part(zoom-button)</code> or <code>--mc-vc-*</code> custom properties.</td>
          </tr>
          <tr>
            <td><strong>Lifecycle Events</strong></td>
            <td><code>mc-zoom-toggle</code>, <code>mc-zoom</code>, <code>mc-brush</code></td>
            <td>Composed custom events emitted when zoom is toggled (<code>{ zoomable, chartType }</code>) or when the viewport transform changes (<code>{ k, x, y }</code>).</td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
  container.appendChild(intro);

  // ============================================================================
  // Example 1: Custom controls and viewport lock
  // ============================================================================
  const ex1 = document.createElement('section');
  ex1.className = 'panel-card guide-section';
  ex1.id = 'vz-custom-controls';
  ex1.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">Example 1: Custom Icons &amp; a 2× Zoom Action</h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          Try the custom icons and <strong>2×</strong> action on the chart. Edit <code>view.zoomable</code> to disable zoom or call <code>chart.setZoomEnabled(false)</code> to lock the current zoom level.
        </p>
      </div>
    </div>
    <div class="guide-example-grid">
      <div class="guide-chart-stage" id="vz-chart-1"></div>
      <div id="vz-editor-1"></div>
    </div>
    <div class="inspector-box" style="margin-top:12px;">
      <div class="inspector-title">Live Zoom &amp; Viewport State</div>
      <div class="inspector-readout" id="vz-readout-1" role="status" aria-live="polite" aria-atomic="true" translate="no"></div>
    </div>
  `;
  container.appendChild(ex1);

  const radar1 = document.createElement('mc-radar-chart') as MCBaseChart<any>;
  const style = document.createElement('style');
  style.textContent = CUSTOM_ZOOM_STYLES;
  ex1.querySelector('#vz-chart-1')!.appendChild(radar1);
  mounted.push(radar1);

  let zoomDouble: HTMLButtonElement | null;
  const applyZoomControls = (usage: string) => {
    const template = document.createElement('template');
    template.innerHTML = parseZoomControlMarkup(usage);
    const controls = sanitizeChartChildren(template.content).filter((node) =>
      node instanceof Element && ZOOM_SLOTS.has(node.getAttribute('slot') ?? '')
    );
    radar1.classList.toggle('vz-custom-zoom', Boolean(usage));
    radar1.replaceChildren(...controls);
    if (usage) ex1.prepend(style);
    else style.remove();
    zoomDouble = radar1.querySelector<HTMLButtonElement>('button[slot="zoom-controls-extra"]');
    zoomDouble?.addEventListener('click', () => radar1.zoomIn(2));
  };
  applyZoomControls(DEFAULT_ZOOM_USAGE);
  const readoutEl1 = ex1.querySelector<HTMLElement>('#vz-readout-1')!;

  const initialCfg1: Record<string, any> = {
    title: 'Benchmark Score (Zoomable Radar)',
    indexBy: 'metric',
    keys: ['ModernCharts', 'TraditionalChart'],
    data: structuredClone(SAMPLE_RADAR_DATA),
    view: {
      zoomable: true,
      pannable: true,
      showControls: true,
      controlsPosition: 'top-right',
      controlsPadding: { top: 10, right: 12 },
      minZoom: 0.5,
      maxZoom: 6
    }
  };

  const syncEx1Readout = () => {
    const zoomable = radar1.zoomable;
    const viewport = radar1.shadowRoot?.querySelector('.mc-chart-viewport');
    const transform =
      viewport?.getAttribute('transform') || 'translate(0, 0) scale(1)';
    if (zoomDouble) zoomDouble.disabled = !zoomable;
    readoutEl1.textContent = `zoomable: ${zoomable} | transform: ${transform}`;
  };

  const applyEx1Config = (cfg: Record<string, any>) => {
    radar1.setConfig({
      autoSize: true,
      themeMode,
      palette: getGlobalPalette(),
      animate: false,
      ...cfg
    });
    syncEx1Readout();
  };

  applyEx1Config(initialCfg1);

  const editor1 = bootstrap.createEditor({
    title: 'Custom Zoom Controls',
    initialConfig: initialCfg1,
    chartId: () => 'radar',
    usage: DEFAULT_ZOOM_USAGE,
    onUsageChange: applyZoomControls,
    hint: 'Edit the bootstrap flags, chart config, or HTML inside insertAdjacentHTML. Remove the custom setup to preview the default buttons.',
    onConfigChange: (nextCfg) => {
      applyEx1Config(nextCfg);
    },
    onReset: () => {
      const fresh = structuredClone(initialCfg1);
      applyEx1Config(fresh);
      editor1.syncConfig(fresh);
    }
  });
  ex1.querySelector('#vz-editor-1')!.appendChild(editor1.element);

  radar1.addEventListener('mc-zoom-toggle', (event) => {
    const { zoomable } = (event as CustomEvent<{ zoomable: boolean }>).detail;
    if (radar1.classList.contains('vz-custom-zoom')) console.log('Zoom enabled:', zoomable);
    syncEx1Readout();
    editor1.syncConfig({
      ...radar1.config,
      view: {
        ...(radar1.config.view ?? {}),
        zoomable
      }
    });
  });

  radar1.addEventListener('mc-zoom', syncEx1Readout);

  const syncEx2Readout = appendChartTypesZoomExample(container, themeMode, mounted, bootstrap);

  bootstrap.onFeaturesChanged(() => {
    syncEx1Readout();
    syncEx2Readout();
  });

  return mounted;
}
