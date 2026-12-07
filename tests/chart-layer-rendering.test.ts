import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import {
  MCLineChart,
  MCBarChart,
  MCPieChart,
  MCHeatmapChart,
  MCRadarChart,
  MCSunburstChart,
  MCSankeyChart,
  MCScatterChart,
  MCTreemapChart,
  MCGaugeChart,
  registerModernCharts
} from '../src/index';
import {
  SAMPLE_BAR_DATA,
  SAMPLE_GAUGE_DATA,
  SAMPLE_HEATMAP_DATA,
  SAMPLE_LINE_DATA,
  SAMPLE_PIE_DATA,
  SAMPLE_RADAR_DATA,
  SAMPLE_SANKEY_DATA,
  SAMPLE_SCATTER_DATA,
  SAMPLE_SUNBURST_DATA
} from '../apps/testbed/fixtures/sample-data';

beforeAll(async () => {
  await registerModernCharts();
});

describe('Nivo-style Custom Layers & AI Layer-by-Layer Progressive Streaming', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('supports declarative <mc-chart-layer> and <mc-custom-layer> streaming one by one', () => {
    const chart = document.createElement('mc-line-chart') as MCLineChart;
    chart.setAttribute('width', '640');
    chart.setAttribute('height', '360');
    document.body.appendChild(chart);
    chart.data = SAMPLE_LINE_DATA;

    const gridLayer = document.createElement('mc-chart-layer');
    gridLayer.setAttribute('name', 'grid');
    chart.appendChild(gridLayer);
    chart.render();
    expect(chart.getActiveLayers()).toEqual(['grid']);

    const axesLayer = document.createElement('mc-chart-layer');
    axesLayer.setAttribute('name', 'axes');
    chart.appendChild(axesLayer);
    chart.render();
    expect(chart.getActiveLayers()).toEqual(['grid', 'axes']);

    const linesLayer = document.createElement('mc-chart-layer');
    linesLayer.setAttribute('name', 'lines');
    chart.appendChild(linesLayer);
    chart.render();
    expect(chart.getActiveLayers()).toEqual(['grid', 'axes', 'lines']);

    const customLayer = document.createElement('mc-custom-layer');
    customLayer.setAttribute('name', 'ai-annotation');
    customLayer.innerHTML = `
      <line data-y="180" stroke="#ef4444" stroke-width="2"></line>
      <mc-label text="AI Threshold" data-y="170"></mc-label>
    `;
    chart.appendChild(customLayer);
    chart.render();

    expect(chart.getActiveLayers()).toEqual([
      'grid',
      'axes',
      'lines',
      'ai-annotation'
    ]);
    const customGroup = chart.shadowRoot?.querySelector(
      '.mc-layer--ai-annotation'
    );
    expect(customGroup).not.toBeNull();
    expect(customGroup?.querySelector('line')).not.toBeNull();
    expect(customGroup?.querySelector('.mc-label')).not.toBeNull();
  });

  it('supports programmatic Nivo-style custom layer functions in chart.layers and chart.streamLayers()', async () => {
    const chart = document.createElement('mc-line-chart') as MCLineChart;
    chart.setAttribute('width', '600');
    chart.setAttribute('height', '340');
    document.body.appendChild(chart);
    chart.data = SAMPLE_LINE_DATA;

    const customBannerLayer = (ctx: any) => {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'custom-fn-banner');
      ctx.renderLabel(g, {
        text: 'Custom Layer Function Label',
        x: ctx.innerWidth / 2,
        y: 20,
        type: 'custom'
      });
      return g;
    };

    await chart.streamLayers(['grid', 'lines', customBannerLayer], 10);
    expect(
      chart.shadowRoot?.querySelector('.custom-fn-banner .mc-label')
    ).not.toBeNull();
  });
});

describe('Default chart layers and animated items', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('renders <mc-line-chart> with animated lines and ARIA points', () => {
    void registerModernCharts({ features: { zoom: true } });
    const el = document.createElement('mc-line-chart') as MCLineChart;
    document.body.appendChild(el);
    el.config = {
      data: SAMPLE_LINE_DATA,
      width: 640,
      height: 360,
      enableArea: true,
      themeMode: 'dark',
      palette: 'material',
      view: { zoomable: true, pannable: true, showControls: true }
    };

    expect(
      el.shadowRoot?.querySelectorAll('.mc-line-path[data-animated="true"]')
        .length
    ).toBe(3);
    expect(
      el.shadowRoot?.querySelectorAll('.mc-line-point.mc-aria-item').length
    ).toBe(21);
    const controls = el.shadowRoot?.querySelector(
      '.mc-view-controls'
    ) as HTMLElement;
    expect(controls.hidden).toBe(false);
  });

  it('renders <mc-bar-chart> in both grouped and stacked modes with ARIA bars', () => {
    const el = document.createElement('mc-bar-chart') as MCBarChart;
    document.body.appendChild(el);
    el.config = {
      data: SAMPLE_BAR_DATA,
      width: 640,
      height: 360,
      indexBy: 'quarter',
      keys: ['Cloud', 'Edge', 'OnPrem']
    };

    expect(
      el.shadowRoot?.querySelectorAll('.mc-bar-rect.mc-aria-item').length
    ).toBe(12);
    el.groupMode = 'stacked';
    expect(
      el.shadowRoot?.querySelectorAll('.mc-bar-rect.mc-aria-item').length
    ).toBe(12);
  });

  it('renders <mc-pie-chart> with animated ARIA arcs, radial link labels, and center label', () => {
    const el = document.createElement('mc-pie-chart') as MCPieChart;
    document.body.appendChild(el);
    el.config = { data: SAMPLE_PIE_DATA, width: 540, height: 360, centerLabel: 'Runtime' };

    expect(
      el.shadowRoot?.querySelectorAll('.mc-pie-arc.mc-aria-item').length
    ).toBe(5);
    expect(el.shadowRoot?.querySelectorAll('.mc-pie-link-line').length).toBe(5);
    expect(el.shadowRoot?.querySelector('.mc-label--center')?.textContent).toBe('Runtime');
  });

  it('renders <mc-heatmap-chart> with animated ARIA matrix cells and Pretext cell labels', () => {
    const el = document.createElement('mc-heatmap-chart') as MCHeatmapChart;
    document.body.appendChild(el);
    el.config = { data: SAMPLE_HEATMAP_DATA, width: 600, height: 360 };

    expect(
      el.shadowRoot?.querySelectorAll('.mc-heatmap-cell.mc-aria-item').length
    ).toBe(20);
    expect(el.shadowRoot?.querySelectorAll('.mc-label--cell').length).toBe(20);
  });

  it('renders <mc-radar-chart> with animated polygons and ARIA radar dots', () => {
    const el = document.createElement('mc-radar-chart') as MCRadarChart;
    document.body.appendChild(el);
    el.config = {
      data: SAMPLE_RADAR_DATA,
      width: 540,
      height: 380,
      indexBy: 'metric',
      keys: ['ModernCharts', 'TraditionalChart']
    };

    expect(
      el.shadowRoot?.querySelectorAll('.mc-radar-polygon[data-animated="true"]')
        .length
    ).toBe(2);
    expect(
      el.shadowRoot?.querySelectorAll('.mc-radar-dot.mc-aria-item').length
    ).toBe(12);
    expect(
      el.shadowRoot?.querySelectorAll('.mc-label--radar-axis').length
    ).toBe(6);
  });

  it('renders <mc-sunburst-chart> with animated ARIA partition arcs and click drilldown', () => {
    const el = document.createElement('mc-sunburst-chart') as MCSunburstChart;
    document.body.appendChild(el);
    el.config = { data: SAMPLE_SUNBURST_DATA, width: 540, height: 380 };

    const initialArcs =
      el.shadowRoot?.querySelectorAll('.mc-sunburst-arc.mc-aria-item') ?? [];
    expect(initialArcs.length).toBeGreaterThan(6);

    const firstArc = initialArcs[0] as SVGPathElement;
    firstArc.dispatchEvent(new MouseEvent('click'));
    const drilledArcs =
      el.shadowRoot?.querySelectorAll('.mc-sunburst-arc.mc-aria-item') ?? [];
    expect(drilledArcs.length).toBeGreaterThan(0);

    el.resetDrilldown();
    expect(
      el.shadowRoot?.querySelectorAll('.mc-sunburst-arc.mc-aria-item').length
    ).toBe(initialArcs.length);
  });

  it('renders <mc-sankey-chart> with animated ARIA flow links and ARIA nodes', () => {
    const el = document.createElement('mc-sankey-chart') as MCSankeyChart;
    document.body.appendChild(el);
    el.config = { data: SAMPLE_SANKEY_DATA, width: 640, height: 360 };

    expect(
      el.shadowRoot?.querySelectorAll('.mc-sankey-node.mc-aria-item').length
    ).toBe(7);
    expect(
      el.shadowRoot?.querySelectorAll('.mc-sankey-link.mc-aria-item').length
    ).toBe(8);
    expect(el.shadowRoot?.querySelectorAll('.mc-label--node').length).toBe(7);
  });

  it('renders <mc-scatter-chart>, <mc-treemap-chart>, and <mc-gauge-chart> with ARIA items', () => {
    const scatter = document.createElement(
      'mc-scatter-chart'
    ) as MCScatterChart;
    document.body.appendChild(scatter);
    scatter.config = {
      data: SAMPLE_SCATTER_DATA,
      width: 560,
      height: 340,
      enableTrendline: true
    };
    expect(
      scatter.shadowRoot?.querySelectorAll('.mc-scatter-node.mc-aria-item')
        .length
    ).toBe(7);
    expect(
      scatter.shadowRoot?.querySelector('.mc-scatter-trendline')
    ).not.toBeNull();

    const treemap = document.createElement(
      'mc-treemap-chart'
    ) as MCTreemapChart;
    document.body.appendChild(treemap);
    treemap.config = { data: SAMPLE_SUNBURST_DATA, width: 560, height: 340 };
    expect(
      treemap.shadowRoot?.querySelectorAll('.mc-treemap-tile.mc-aria-item')
        .length
    ).toBeGreaterThan(5);

    const gauge = document.createElement('mc-gauge-chart') as MCGaugeChart;
    document.body.appendChild(gauge);
    gauge.config = { data: SAMPLE_GAUGE_DATA, width: 460, height: 320 };
    expect(
      gauge.shadowRoot?.querySelector('.mc-gauge-value-arc.mc-aria-item')
    ).not.toBeNull();
    expect(
      gauge.shadowRoot?.querySelector('.mc-gauge-needle[data-animated="true"]')
    ).not.toBeNull();
  });
});

describe('Compact gauge label layout', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('positions Radial Gauge subtitle strictly below arc tips and value label without overlap at compact preview sizes', () => {
    const gauge = document.createElement('mc-gauge-chart') as MCGaugeChart;
    document.body.appendChild(gauge);

    gauge.config = {
      width: 360,
      height: 270,
      title: 'Layout Efficiency',
      data: {
        value: 94,
        min: 0,
        max: 100,
        unit: '%',
        label: 'Zero-Reflow Layout Score',
        bands: [
          { from: 0, to: 50, color: '#ef4444' },
          { from: 50, to: 80, color: '#f59e0b' },
          { from: 80, to: 100, color: '#10b981' }
        ]
      }
    };

    const valueLabelG = gauge.shadowRoot?.querySelector(
      '[data-label-id="gauge-value-label"]'
    );
    const subtitleLabelG = gauge.shadowRoot?.querySelector(
      '[data-label-id="gauge-subtitle-label"]'
    );
    const centerGroup = gauge.shadowRoot?.querySelector(
      '[data-layer-name="center"] > g'
    );

    expect(valueLabelG).not.toBeNull();
    expect(subtitleLabelG).not.toBeNull();
    expect(centerGroup).not.toBeNull();

    const extractTranslateY = (el: Element | null | undefined): number => {
      const m = /translate\([^,]+,\s*([-\d.]+)\)/.exec(
        el?.getAttribute('transform') ?? ''
      );
      return Number(m?.[1] ?? 0);
    };

    const valueY = extractTranslateY(valueLabelG);
    const subtitleY = extractTranslateY(subtitleLabelG);
    const cy = extractTranslateY(centerGroup);

    // Inner height for 270px gauge with 32px top/bottom default margins is 206px
    const innerHeight = 206;
    // Subtitle sits strictly below the value label and fits inside innerHeight
    expect(subtitleY).toBeGreaterThan(valueY + 24);
    expect(cy + subtitleY).toBeLessThanOrEqual(innerHeight);
    // Top of outer band does not clip above y=0
    expect(cy).toBeGreaterThan(90);
    // Subtitle clears bottom tips of the outer band (approx 0.707 * (outerRadius + 8))
    const outerArcClearance = subtitleY - (cy - 4) * Math.SQRT1_2;
    expect(outerArcClearance).toBeGreaterThan(8);
  });
});
