import { createGuideChartLoader } from './guide-chart-loader';
import { getGlobalPalette } from '../state/theme';
import {
  SAMPLE_BAR_DATA,
  SAMPLE_BOXPLOT_DATA,
  SAMPLE_BUMP_DATA,
  SAMPLE_CANDLESTICK_DATA,
  SAMPLE_CHORD_DATA,
  SAMPLE_CIRCLE_PACKING_DATA,
  SAMPLE_FUNNEL_DATA,
  SAMPLE_GAUGE_DATA,
  SAMPLE_HEATMAP_DATA,
  SAMPLE_LINE_DATA,
  SAMPLE_PIE_DATA,
  SAMPLE_RADAR_DATA,
  SAMPLE_RADIAL_BAR_DATA,
  SAMPLE_SANKEY_DATA,
  SAMPLE_SCATTER_DATA,
  SAMPLE_SUNBURST_DATA,
  SAMPLE_TREE_DATA
} from '../sample-data';
import type { MCBaseChart, ThemeModePreference } from '../../../src/index';
import type { createFeatureGuideBootstrap } from './bootstrap-code';
import { appendChartTypeExample, type ChartDemoSpec } from './chart-type-example';

export function appendChartTypesZoomExample(
  container: HTMLElement,
  themeMode: ThemeModePreference,
  mounted: MCBaseChart<any>[],
  bootstrap: ReturnType<typeof createFeatureGuideBootstrap>
): () => void {
  const ex2 = appendChartTypeExample(container, {
    idPrefix: 'vz',
    title: 'Example 2: Universal Zoom & Pan Across All 16 Chart Types',
    description: 'Switch chart types to try the default Zoom In, Zoom Out, and Reset controls on cartesian, radial, hierarchy, and flow charts.',
    controlsLabel: 'Chart type zoom presets',
    renderInspector(inspector) {
      inspector.innerHTML = `
        <div class="inspector-title">Active Chart Zoom Status</div>
        <div class="inspector-readout" id="vz-readout-2" role="status" aria-live="polite" aria-atomic="true" translate="no"></div>
      `;
    }
  });

  const chartSpecs: ChartDemoSpec[] = [
    {
      id: 'bar',
      label: 'Bar',
      tag: 'mc-bar-chart',
      config: {
        title: 'Quarterly Spend',
        indexBy: 'quarter',
        keys: ['Cloud', 'Edge'],
        data: SAMPLE_BAR_DATA.slice(0, 3),
        view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 }
      }
    },
    {
      id: 'line',
      label: 'Line',
      tag: 'mc-line-chart',
      config: {
        title: 'Throughput',
        data: SAMPLE_LINE_DATA.slice(0, 2),
        view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 }
      }
    },
    {
      id: 'pie',
      label: 'Pie',
      tag: 'mc-pie-chart',
      config: {
        title: 'Runtime Footprint',
        innerRadius: 0.52,
        data: SAMPLE_PIE_DATA.slice(0, 4),
        view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 }
      }
    },
    {
      id: 'heatmap',
      label: 'Heatmap',
      tag: 'mc-heatmap-chart',
      config: {
        title: 'CPU Load (%)',
        data: SAMPLE_HEATMAP_DATA.slice(0, 3),
        view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 }
      }
    },
    {
      id: 'radar',
      label: 'Radar',
      tag: 'mc-radar-chart',
      config: {
        title: 'Benchmark Score',
        indexBy: 'metric',
        keys: ['ModernCharts', 'TraditionalChart'],
        data: SAMPLE_RADAR_DATA.slice(0, 5),
        view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 }
      }
    },
    {
      id: 'sunburst',
      label: 'Sunburst',
      tag: 'mc-sunburst-chart',
      config: {
        title: 'Module Hierarchy',
        data: SAMPLE_SUNBURST_DATA,
        view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 }
      }
    },
    {
      id: 'sankey',
      label: 'Sankey',
      tag: 'mc-sankey-chart',
      config: {
        title: 'Pipeline Flow',
        data: SAMPLE_SANKEY_DATA,
        view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 }
      }
    },
    {
      id: 'scatter',
      label: 'Scatter',
      tag: 'mc-scatter-chart',
      config: {
        title: 'FPS vs Size',
        data: SAMPLE_SCATTER_DATA,
        view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 }
      }
    },
    {
      id: 'treemap',
      label: 'Treemap',
      tag: 'mc-treemap-chart',
      config: {
        title: 'Package Footprint',
        data: SAMPLE_SUNBURST_DATA,
        view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 }
      }
    },
    {
      id: 'gauge',
      label: 'Gauge',
      tag: 'mc-gauge-chart',
      config: {
        title: 'Layout Efficiency',
        data: { ...SAMPLE_GAUGE_DATA },
        view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 }
      }
    },
    {
      id: 'candlestick',
      label: 'Candlestick',
      tag: 'mc-candlestick-chart',
      config: {
        title: 'Daily Price Action',
        data: SAMPLE_CANDLESTICK_DATA.slice(0, 10),
        view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 }
      }
    },
    {
      id: 'tree',
      label: 'Tree',
      tag: 'mc-tree-chart',
      config: {
        title: 'Platform Tree',
        data: SAMPLE_TREE_DATA,
        view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 }
      }
    },
    {
      id: 'funnel',
      label: 'Funnel',
      tag: 'mc-funnel-chart',
      config: {
        title: 'Product Conversion',
        data: SAMPLE_FUNNEL_DATA.map((stage) => ({ ...stage })),
        view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 }
      }
    },
    {
      id: 'chord',
      label: 'Chord',
      tag: 'mc-chord-chart',
      config: {
        title: 'Cross-Region Flows',
        data: SAMPLE_CHORD_DATA,
        view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 }
      }
    },
    {
      id: 'circle-packing',
      label: 'Circle Packing',
      tag: 'mc-circle-packing-chart',
      config: {
        title: 'Package Size by Module',
        data: SAMPLE_CIRCLE_PACKING_DATA,
        view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 }
      }
    },
    {
      id: 'bump',
      label: 'Bump',
      tag: 'mc-bump-chart',
      config: {
        title: 'Language Rankings',
        data: SAMPLE_BUMP_DATA,
        view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 }
      }
    },
    {
      id: 'boxplot',
      label: 'Box Plot',
      tag: 'mc-boxplot-chart',
      config: {
        title: 'API Latency Distribution',
        data: SAMPLE_BOXPLOT_DATA,
        view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 }
      }
    },
    {
      id: 'radial-bar',
      label: 'Radial Bar',
      tag: 'mc-radial-bar-chart',
      config: {
        title: 'Channel Sales Mix',
        data: SAMPLE_RADIAL_BAR_DATA,
        view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 }
      }
    }
  ];

  const stage2 = ex2.querySelector<HTMLElement>('#vz-chart-2')!;
  const typeBtnsWrap = ex2.querySelector<HTMLElement>('#vz-type-buttons')!;
  const readoutEl2 = ex2.querySelector<HTMLElement>('#vz-readout-2')!;
  let activeSpec2 = chartSpecs[2]; // default to Pie
  let activeChart2: MCBaseChart<any> = document.createElement(
    activeSpec2.tag
  ) as MCBaseChart<any>;
  stage2.appendChild(activeChart2);
  mounted.push(activeChart2);

  const syncEx2Readout = () => {
    const viewCfg = activeChart2.resolveViewConfig();
    const pannable = activeChart2.isFeatureEnabled('zoom') && viewCfg.enabled && viewCfg.pannable;
    const vp = activeChart2.shadowRoot?.querySelector('.mc-chart-viewport');
    const transform = vp?.getAttribute('transform') || 'translate(0, 0) scale(1)';
    readoutEl2.textContent = `<${activeSpec2.tag}> | zoomable: ${activeChart2.zoomable} | pannable: ${pannable} | transform: ${transform}`;
  };

  const wireEx2ChartListeners = (chart: MCBaseChart<any>) => {
    chart.addEventListener('mc-zoom-toggle', () => {
      syncEx2Readout();
      editor2.syncConfig({
        ...chart.config,
        view: {
          ...(chart.config.view ?? {}),
          zoomable: chart.zoomable
        }
      });
    });
    chart.addEventListener('mc-zoom', (event) => {
      console.log('Viewport:', (event as CustomEvent<unknown>).detail);
      syncEx2Readout();
    });
  };

  const updateEx2Chart = (spec: ChartDemoSpec, cfg: Record<string, any>) => {
    if (activeChart2.tagName.toLowerCase() !== spec.tag) {
      const nextEl = document.createElement(spec.tag) as MCBaseChart<any>;
      stage2.replaceChildren(nextEl);
      const idx = mounted.indexOf(activeChart2);
      if (idx !== -1) mounted[idx] = nextEl;
      else mounted.push(nextEl);
      activeChart2 = nextEl;
      wireEx2ChartListeners(activeChart2);
    }
    activeChart2.setConfig({
      autoSize: true,
      themeMode,
      palette: getGlobalPalette(),
      animate: false,
      ...cfg
    });
    syncEx2Readout();
  };

  const editor2 = bootstrap.createEditor({
    title: 'Multi-Chart View Config (Live)',
    initialConfig: structuredClone(activeSpec2.config),
    chartId: () => activeSpec2.id,
    usage: `chart.addEventListener('mc-zoom', (event) => {
  console.log('Viewport:', event.detail);
});`,
    hint: 'Edit features.zoom for both examples or the active chart’s view settings. Viewport changes log to the browser console.',
    onConfigChange: (nextCfg) => {
      updateEx2Chart(activeSpec2, nextCfg);
    },
    onReset: () => {
      const fresh = structuredClone(activeSpec2.config);
      updateEx2Chart(activeSpec2, fresh);
      editor2.syncConfig(fresh);
    }
  });
  ex2.querySelector('#vz-editor-2')!.appendChild(editor2.element);

  wireEx2ChartListeners(activeChart2);

  const loadChart = createGuideChartLoader(stage2);
  chartSpecs.forEach((spec) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.vzChartType = spec.id;
    btn.textContent = spec.label;
    const isSelected = spec.id === activeSpec2.id;
    btn.setAttribute('aria-pressed', String(isSelected));
    btn.classList.toggle('btn-primary', isSelected);
    btn.addEventListener('click', () => {
      void loadChart(spec.id, () => {
        activeSpec2 = spec;
        typeBtnsWrap
          .querySelectorAll<HTMLButtonElement>('button[data-vz-chart-type]')
          .forEach((b) => {
            const active = b.dataset.vzChartType === spec.id;
            b.setAttribute('aria-pressed', String(active));
            b.classList.toggle('btn-primary', active);
          });
        const fresh = structuredClone(spec.config);
        updateEx2Chart(spec, fresh);
        editor2.syncConfig(fresh);
      });
    });
    typeBtnsWrap.appendChild(btn);
  });

  updateEx2Chart(activeSpec2, structuredClone(activeSpec2.config));

  return syncEx2Readout;
}
