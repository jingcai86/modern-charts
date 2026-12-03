import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  configureChartFeatures,
  registerModernCharts,
  type BarChartConfig,
  type BarDatum,
  type BuiltInLayerExtensionContext,
  type ComputedBarItemModel,
  type MCBarChart,
  type MCChartLayer,
  type MCGaugeChart,
  type MCHeatmapChart,
  type MCLineChart,
  type MCPieChart,
  type MCRadarChart,
  type MCSankeyChart,
  type MCScatterChart,
  type MCSunburstChart,
  type MCTreemapChart
} from '../src/index';
import { appendLayerExtensionExample } from '../apps/studio/guides/custom-layers-extension';
import { renderCustomLayersGuide } from '../apps/studio/guides/custom-layers';
import { GUIDES_CATALOG } from '../apps/studio/guides/types';
import { createLayerPicker } from '../apps/studio/pages/chart-detail/layer-picker';
import { renderChartDetailPage } from '../apps/studio/pages/chart-detail/index';
import { CHART_CATALOG } from '../apps/studio/catalog';
import { loadGuideCallbackCompiler } from '../apps/studio/guides/callback-runtime';

const SVG_NS = 'http://www.w3.org/2000/svg';

beforeAll(async () => {
  await registerModernCharts();
});

afterEach(async () => {
  document.body.replaceChildren();
  await configureChartFeatures({ features: { selection: false } });
});

function mountBar(config: Partial<BarChartConfig> = {}): MCBarChart {
  const chart = document.createElement('mc-bar-chart') as MCBarChart;
  chart.config = {
    width: 520,
    height: 320,
    indexBy: 'quarter',
    keys: ['Sales'],
    yScale: { min: 0, max: 100 },
    animation: { duration: 120, easing: 'linear', stagger: 0 },
    data: [
      { quarter: 'Q1', Sales: 44 },
      { quarter: 'Q2', Sales: 82 },
      { quarter: 'Q3', Sales: 56 },
      { quarter: 'Q4', Sales: 93 }
    ],
    ...config
  };
  document.body.append(chart);
  return chart;
}

function barMark(chart: MCBarChart, quarter: string): SVGElement {
  return chart.shadowRoot!.querySelector<SVGElement>(
    `.mc-bar-rect[data-index="${quarter}"][data-key="Sales"]`
  )!;
}

describe('Built-in layer extensions on MCBarChart', () => {
  it('decorates qualifying bars via config.layerExtensions while preserving default layer order', () => {
    const seen: Array<{ quarter: string; value: number; index: number; layerName: string }> = [];
    const chart = mountBar({
      animate: false,
      layerExtensions: {
        bars: (ctx) => {
          for (const { item, mark, group, index } of ctx.items) {
            seen.push({
              quarter: item.indexValue,
              value: item.value,
              index,
              layerName: ctx.layerName
            });
            expect(group.contains(mark)).toBe(true);
            if (item.value < 75) continue;
            mark.setAttribute('stroke', ctx.theme.textColor);
            mark.setAttribute('stroke-width', '2');
            mark.setAttribute('vector-effect', 'non-scaling-stroke');
          }
        }
      }
    });

    expect(chart.getActiveLayers()).toEqual([
      'grid',
      'axes',
      'bars',
      'markers',
      'labels',
      'legends'
    ]);
    const domLayerOrder = Array.from(
      chart.shadowRoot!.querySelectorAll<SVGGElement>('.mc-layer[data-layer-name]')
    ).map((el) => el.getAttribute('data-layer-name'));
    expect(domLayerOrder).toEqual([
      'grid',
      'axes',
      'bars',
      'markers',
      'labels',
      'legends'
    ]);

    expect(seen).toEqual([
      { quarter: 'Q1', value: 44, index: 0, layerName: 'bars' },
      { quarter: 'Q2', value: 82, index: 1, layerName: 'bars' },
      { quarter: 'Q3', value: 56, index: 2, layerName: 'bars' },
      { quarter: 'Q4', value: 93, index: 3, layerName: 'bars' }
    ]);

    expect(barMark(chart, 'Q1').hasAttribute('stroke')).toBe(false);
    expect(barMark(chart, 'Q2').getAttribute('stroke-width')).toBe('2');
    expect(barMark(chart, 'Q2').getAttribute('vector-effect')).toBe('non-scaling-stroke');
    expect(barMark(chart, 'Q3').hasAttribute('stroke')).toBe(false);
    expect(barMark(chart, 'Q4').getAttribute('stroke-width')).toBe('2');
  });

  it('preserves keyed transitions, excludes exiting ghosts, and updates outlines when values cross 75', async () => {
    const activeQuartersPerRender: string[][] = [];
    const chart = mountBar({
      layerExtensions: {
        bars: (ctx) => {
          activeQuartersPerRender.push(ctx.items.map(({ item }) => item.indexValue));
          for (const { item, mark, group } of ctx.items) {
            if (item.value < 75) continue;
            mark.setAttribute('stroke', ctx.theme.textColor);
            mark.setAttribute('stroke-width', '2');
            // Append a sibling decoration inside the item's wrapper group to verify exit safety
            const dot = document.createElementNS(SVG_NS, 'circle');
            dot.setAttribute('class', 'test-target-dot');
            dot.setAttribute('cx', String(item.x + item.width / 2));
            dot.setAttribute('cy', String(item.y + 6));
            dot.setAttribute('r', '3');
            dot.setAttribute('pointer-events', 'none');
            group.appendChild(dot);
          }
        }
      }
    });

    const q1Wrapper = barMark(chart, 'Q1').parentElement!;
    const q2Wrapper = barMark(chart, 'Q2').parentElement!;
    const q4Wrapper = barMark(chart, 'Q4').parentElement!;

    // Update Q1 above 75, Q2 below 75, and remove Q4 so Q4 animates out as an exiting ghost
    chart.data = [
      { quarter: 'Q1', Sales: 85 },
      { quarter: 'Q2', Sales: 60 },
      { quarter: 'Q3', Sales: 56 }
    ];

    // Keyed item wrappers are retained and transition transform is applied
    expect(barMark(chart, 'Q1').parentElement).toBe(q1Wrapper);
    expect(barMark(chart, 'Q2').parentElement).toBe(q2Wrapper);
    expect(q1Wrapper.hasAttribute('transform')).toBe(true);
    expect(q4Wrapper.getAttribute('data-item-transition')).toBe('exit');

    // Extension only saw active items (Q4 exiting ghost excluded)
    expect(activeQuartersPerRender.at(-1)).toEqual(['Q1', 'Q2', 'Q3']);

    // Outlines and sibling badges updated cleanly across the 75 threshold
    expect(barMark(chart, 'Q1').getAttribute('stroke-width')).toBe('2');
    expect(q1Wrapper.querySelector('.test-target-dot')).not.toBeNull();
    expect(barMark(chart, 'Q2').hasAttribute('stroke')).toBe(false);
    expect(q2Wrapper.querySelector('.test-target-dot')).toBeNull();

    await vi.waitFor(() => expect(q4Wrapper.isConnected).toBe(false));
    await vi.waitFor(() => expect(q1Wrapper.hasAttribute('transform')).toBe(false));
  });

  it('preserves tooltips, keyboard ARIA attributes, unified events, and interactive selection', async () => {
    await configureChartFeatures({ features: { selection: true } });

    const clickedIds: string[] = [];
    const tooltipShows: any[] = [];
    const chart = mountBar({
      animate: false,
      selection: { enabled: true, mode: 'multiple' },
      layerExtensions: {
        bars: (ctx) => {
          for (const { item, mark } of ctx.items) {
            if (item.value >= 75) {
              mark.setAttribute('stroke', ctx.theme.textColor);
              mark.setAttribute('stroke-width', '2');
            }
          }
        }
      }
    });

    chart.on('barItem:click', (ev) => clickedIds.push(String(ev.data.id)));
    chart.addEventListener('mc-tooltip-show', (e) => {
      tooltipShows.push((e as CustomEvent).detail);
    });

    const q2 = barMark(chart, 'Q2');
    expect(q2.getAttribute('stroke-width')).toBe('2');
    expect(q2.getAttribute('tabindex')).toBe('0');
    expect(q2.getAttribute('role')).toBe('graphics-symbol');
    expect(q2.getAttribute('aria-label')).toContain('Q2');

    // Hover triggers built-in tooltip
    q2.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true, clientX: 120, clientY: 90 }));
    expect(tooltipShows.length).toBeGreaterThan(0);
    expect(tooltipShows.at(-1).value).toBe(82);
    q2.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));

    // Click triggers unified event and selection
    q2.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(clickedIds).toEqual(['Sales-Q2']);
    expect(chart.selectedIds).toEqual(['Sales-Q2']);
    expect(q2.getAttribute('data-selected')).toBe('true');
    expect(q2.getAttribute('aria-selected')).toBe('true');

    // Keyboard activation on Q4 selects Q4 too
    const q4 = barMark(chart, 'Q4');
    q4.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(chart.selectedIds).toEqual(['Sales-Q2', 'Sales-Q4']);
  });

  it('supports extension arrays, chart.layerExtensions, chart.extendLayer(), clearLayerExtensions(), and <mc-chart-layer>.extension', () => {
    const order: string[] = [];
    const chart = mountBar({
      animate: false,
      layerExtensions: {
        bars: [
          () => order.push('config-1'),
          () => order.push('config-2')
        ]
      }
    });
    expect(order).toEqual(['config-1', 'config-2']);

    order.length = 0;
    const dispose = chart.extendLayer('bars', (ctx) => {
      order.push(`imperative:${ctx.items.length}`);
    });
    expect(order).toEqual(['config-1', 'config-2', 'imperative:4']);

    // Imperative extensions survive data updates
    order.length = 0;
    chart.data = [
      { quarter: 'Q1', Sales: 90 },
      { quarter: 'Q2', Sales: 30 }
    ];
    expect(order).toEqual(['config-1', 'config-2', 'imperative:2']);

    // Disposer removes only that imperative extension
    order.length = 0;
    dispose();
    expect(order).toEqual(['config-1', 'config-2']);

    // clearLayerExtensions clears remaining imperative extensions
    chart.extendLayer('bars', () => order.push('imp-a'));
    chart.extendLayer('labels', () => order.push('imp-b'));
    order.length = 0;
    chart.clearLayerExtensions('bars');
    expect(order).toEqual(['config-1', 'config-2', 'imp-b']);
    order.length = 0;
    chart.clearLayerExtensions();
    expect(order).toEqual(['config-1', 'config-2']);

    // Property setter chart.layerExtensions re-renders
    order.length = 0;
    chart.layerExtensions = {
      bars: () => order.push('prop-setter')
    };
    expect(order).toEqual(['prop-setter']);

    // Declarative <mc-chart-layer name="bars"> .extension hook
    const declarativeChart = document.createElement('mc-bar-chart') as MCBarChart;
    const barsLayerEl = document.createElement('mc-chart-layer') as MCChartLayer;
    barsLayerEl.setAttribute('name', 'bars');
    const declarativeMarks: number[] = [];
    barsLayerEl.extension = (ctx: BuiltInLayerExtensionContext<BarDatum[], ComputedBarItemModel>) => {
      declarativeMarks.push(ctx.items.length);
      for (const { item, mark } of ctx.items) {
        if (item.value >= 75) mark.setAttribute('data-extended-declarative', 'true');
      }
    };
    declarativeChart.append(barsLayerEl);
    declarativeChart.config = {
      width: 400,
      height: 260,
      animate: false,
      indexBy: 'quarter',
      keys: ['Sales'],
      data: [
        { quarter: 'Q1', Sales: 40 },
        { quarter: 'Q2', Sales: 88 }
      ]
    };
    document.body.append(declarativeChart);

    expect(declarativeMarks.at(-1)).toBe(2);
    expect(barMark(declarativeChart, 'Q2').getAttribute('data-extended-declarative')).toBe('true');
    expect(barMark(declarativeChart, 'Q1').hasAttribute('data-extended-declarative')).toBe(false);
  });
});

describe('Built-in layer extensions across all 10 charts and all built-in layers', () => {
  it('covers every built-in layer on Bar, Line, Pie, Scatter, and Heatmap (including auto-inserted markers)', () => {
    // 1. Bar (including optional outerLabels)
    const barCounts: Record<string, number> = {};
    const bar = mountBar({
      animate: false,
      outerLabels: { enabled: true },
      markers: [{ id: 'target', axis: 'y', value: 75, label: 'Target' }],
      layers: ['grid', 'axes', 'bars', 'markers', 'labels', 'outerLabels', 'legends'],
      layerExtensions: {
        grid: (ctx) => { barCounts.grid = ctx.items.length; },
        axes: (ctx) => { barCounts.axes = ctx.items.length; },
        bars: (ctx) => { barCounts.bars = ctx.items.length; },
        markers: (ctx) => { barCounts.markers = ctx.items.length; },
        labels: (ctx) => { barCounts.labels = ctx.items.length; },
        outerLabels: (ctx) => { barCounts.outerLabels = ctx.items.length; },
        legends: (ctx) => { barCounts.legends = ctx.items.length; }
      }
    });
    expect(bar.shadowRoot).not.toBeNull();
    expect(barCounts.grid).toBeGreaterThan(0);
    expect(barCounts.axes).toBeGreaterThan(0);
    expect(barCounts.bars).toBe(4);
    expect(barCounts.markers).toBe(1);
    expect(barCounts.labels).toBe(4);
    expect(barCounts.outerLabels).toBe(4);
    expect(barCounts.legends).toBe(1);

    // 2. Line
    const lineCounts: Record<string, number> = {};
    const line = document.createElement('mc-line-chart') as MCLineChart;
    line.config = {
      width: 520,
      height: 320,
      animate: false,
      enableArea: true,
      enablePointLabels: true,
      enableSlices: true,
      markers: [{ id: 'goal', axis: 'y', value: 50 }],
      data: [
        {
          id: 'Revenue',
          data: [
            { x: 'Jan', y: 30 },
            { x: 'Feb', y: 65 },
            { x: 'Mar', y: 80 }
          ]
        }
      ],
      layerExtensions: {
        grid: (ctx) => { lineCounts.grid = ctx.items.length; },
        markers: (ctx) => { lineCounts.markers = ctx.items.length; },
        axes: (ctx) => { lineCounts.axes = ctx.items.length; },
        areas: (ctx) => { lineCounts.areas = ctx.items.length; },
        lines: (ctx) => { lineCounts.lines = ctx.items.length; },
        points: (ctx) => { lineCounts.points = ctx.items.length; },
        pointLabels: (ctx) => { lineCounts.pointLabels = ctx.items.length; },
        slices: (ctx) => { lineCounts.slices = ctx.items.length; },
        legends: (ctx) => { lineCounts.legends = ctx.items.length; }
      }
    };
    document.body.append(line);
    expect(lineCounts.grid).toBeGreaterThan(0);
    expect(lineCounts.markers).toBe(1);
    expect(lineCounts.axes).toBeGreaterThan(0);
    expect(lineCounts.areas).toBe(1);
    expect(lineCounts.lines).toBe(1);
    expect(lineCounts.points).toBe(3);
    expect(lineCounts.pointLabels).toBe(3);
    expect(lineCounts.slices).toBe(3);
    expect(lineCounts.legends).toBe(1);

    // 3. Pie (non-Cartesian: does NOT auto-insert a markers layer even if markers is configured)
    const pieCounts: Record<string, number> = {};
    const pie = document.createElement('mc-pie-chart') as MCPieChart;
    pie.config = {
      width: 520,
      height: 340,
      animate: false,
      innerRadius: 0.5,
      enableArcLabels: true,
      enableArcLinkLabels: true,
      markers: [{ id: 'm1', axis: 'y', value: 50 }],
      data: [
        { id: 'A', value: 40 },
        { id: 'B', value: 60 }
      ],
      layerExtensions: {
        arcs: (ctx) => { pieCounts.arcs = ctx.items.length; },
        arcLabels: (ctx) => { pieCounts.arcLabels = ctx.items.length; },
        arcLinkLabels: (ctx) => {
          pieCounts.arcLinkLabels = ctx.items.length;
          expect(ctx.items[0].item.connector.localName).toBe('polyline');
        },
        center: (ctx) => { pieCounts.center = ctx.items.length; },
        legends: (ctx) => { pieCounts.legends = ctx.items.length; }
      }
    };
    document.body.append(pie);
    expect(pieCounts.arcs).toBe(2);
    expect(pieCounts.arcLabels).toBe(2);
    expect(pieCounts.arcLinkLabels).toBe(2);
    expect(pieCounts.center).toBe(1);
    expect(pie.shadowRoot!.querySelector('.mc-layer--markers')).toBeNull();
    expect(pieCounts.legends).toBe(2);

    // 4. Scatter
    const scatterCounts: Record<string, number> = {};
    const scatter = document.createElement('mc-scatter-chart') as MCScatterChart;
    scatter.config = {
      width: 520,
      height: 320,
      animate: false,
      enableLabels: true,
      enableTrendline: true,
      markers: [{ id: 'm1', axis: 'y', value: 50 }],
      data: [
        {
          id: 'Group A',
          data: [
            { x: 10, y: 20, label: 'P1' },
            { x: 30, y: 60, label: 'P2' },
            { x: 50, y: 85, label: 'P3' }
          ]
        }
      ],
      layerExtensions: {
        grid: (ctx) => { scatterCounts.grid = ctx.items.length; },
        markers: (ctx) => { scatterCounts.markers = ctx.items.length; },
        axes: (ctx) => { scatterCounts.axes = ctx.items.length; },
        trendline: (ctx) => { scatterCounts.trendline = ctx.items.length; },
        nodes: (ctx) => { scatterCounts.nodes = ctx.items.length; },
        labels: (ctx) => { scatterCounts.labels = ctx.items.length; },
        legends: (ctx) => { scatterCounts.legends = ctx.items.length; }
      }
    };
    document.body.append(scatter);
    expect(scatterCounts.grid).toBeGreaterThan(0);
    expect(scatterCounts.markers).toBe(1);
    expect(scatterCounts.axes).toBeGreaterThan(0);
    expect(scatterCounts.trendline).toBe(1);
    expect(scatterCounts.nodes).toBe(3);
    expect(scatterCounts.labels).toBe(3);
    expect(scatterCounts.legends).toBe(1);

    // 5. Heatmap (discrete + continuous legend)
    const heatmapCounts: Record<string, number> = {};
    const heatmap = document.createElement('mc-heatmap-chart') as MCHeatmapChart;
    heatmap.config = {
      width: 520,
      height: 320,
      animate: false,
      enableLabels: true,
      legend: { enabled: true, type: 'discrete' },
      markers: [{ id: 'm1', axis: 'y', value: 'Row1' }],
      data: [
        { id: 'Row1', data: [{ x: 'C1', y: 10 }, { x: 'C2', y: 80 }] },
        { id: 'Row2', data: [{ x: 'C1', y: 40 }, { x: 'C2', y: 95 }] }
      ],
      layerExtensions: {
        axes: (ctx) => { heatmapCounts.axes = ctx.items.length; },
        cells: (ctx) => { heatmapCounts.cells = ctx.items.length; },
        labels: (ctx) => { heatmapCounts.labels = ctx.items.length; },
        markers: (ctx) => { heatmapCounts.markers = ctx.items.length; },
        legends: (ctx) => { heatmapCounts.legends = ctx.items.length; }
      }
    };
    document.body.append(heatmap);
    expect(heatmapCounts.axes).toBeGreaterThan(0);
    expect(heatmapCounts.cells).toBe(4);
    expect(heatmapCounts.labels).toBe(4);
    expect(heatmapCounts.markers).toBe(1);
    expect(heatmapCounts.legends).toBeGreaterThan(0);
  });

  it('covers every built-in layer on Radar, Gauge, Sankey, Treemap, and Sunburst', () => {
    // 6. Radar (polygon layer is named 'layers')
    const radarCounts: Record<string, number> = {};
    const radar = document.createElement('mc-radar-chart') as MCRadarChart;
    radar.config = {
      width: 520,
      height: 340,
      animate: false,
      indexBy: 'metric',
      keys: ['Team A', 'Team B'],
      splitArea: true,
      enableDots: true,
      enableDotLabels: true,
      data: [
        { metric: 'Speed', 'Team A': 80, 'Team B': 65 },
        { metric: 'Quality', 'Team A': 90, 'Team B': 75 },
        { metric: 'Cost', 'Team A': 60, 'Team B': 85 }
      ],
      layerExtensions: {
        grid: (ctx) => { radarCounts.grid = ctx.items.length; },
        axes: (ctx) => { radarCounts.axes = ctx.items.length; },
        layers: (ctx) => { radarCounts.layers = ctx.items.length; },
        dots: (ctx) => { radarCounts.dots = ctx.items.length; },
        labels: (ctx) => { radarCounts.labels = ctx.items.length; },
        legends: (ctx) => { radarCounts.legends = ctx.items.length; }
      }
    };
    document.body.append(radar);
    expect(radarCounts.grid).toBeGreaterThan(0);
    expect(radarCounts.axes).toBe(3);
    expect(radarCounts.layers).toBe(2);
    expect(radarCounts.dots).toBe(6);
    expect(radarCounts.labels).toBe(6);
    expect(radarCounts.legends).toBe(2);

    // 7. Gauge
    const gaugeCounts: Record<string, number> = {};
    const gauge = document.createElement('mc-gauge-chart') as MCGaugeChart;
    gauge.config = {
      width: 420,
      height: 320,
      animate: false,
      legend: { enabled: true },
      data: {
        value: 76,
        min: 0,
        max: 100,
        unit: '%',
        label: 'CPU',
        bands: [
          { from: 0, to: 50, color: '#22c55e' },
          { from: 50, to: 100, color: '#ef4444' }
        ]
      },
      layerExtensions: {
        track: (ctx) => { gaugeCounts.track = ctx.items.length; },
        bands: (ctx) => { gaugeCounts.bands = ctx.items.length; },
        valueArc: (ctx) => { gaugeCounts.valueArc = ctx.items.length; },
        ticks: (ctx) => { gaugeCounts.ticks = ctx.items.length; },
        needle: (ctx) => { gaugeCounts.needle = ctx.items.length; },
        center: (ctx) => { gaugeCounts.center = ctx.items.length; },
        legends: (ctx) => { gaugeCounts.legends = ctx.items.length; }
      }
    };
    document.body.append(gauge);
    expect(gaugeCounts.track).toBe(1);
    expect(gaugeCounts.bands).toBe(2);
    expect(gaugeCounts.valueArc).toBe(1);
    expect(gaugeCounts.ticks).toBeGreaterThan(0);
    expect(gaugeCounts.needle).toBe(1);
    expect(gaugeCounts.center).toBe(2);
    expect(gaugeCounts.legends).toBe(1);

    // 8. Sankey
    const sankeyCounts: Record<string, number> = {};
    const sankey = document.createElement('mc-sankey-chart') as MCSankeyChart;
    sankey.config = {
      width: 520,
      height: 320,
      animate: false,
      enableLabels: true,
      data: {
        nodes: [{ id: 'A', name: 'Source' }, { id: 'B', name: 'Middle' }, { id: 'C', name: 'Sink' }],
        links: [
          { source: 'A', target: 'B', value: 50 },
          { source: 'B', target: 'C', value: 50 }
        ]
      },
      layerExtensions: {
        links: (ctx) => { sankeyCounts.links = ctx.items.length; },
        nodes: (ctx) => { sankeyCounts.nodes = ctx.items.length; },
        labels: (ctx) => { sankeyCounts.labels = ctx.items.length; },
        legends: (ctx) => { sankeyCounts.legends = ctx.items.length; }
      }
    };
    document.body.append(sankey);
    expect(sankeyCounts.links).toBe(2);
    expect(sankeyCounts.nodes).toBe(3);
    expect(sankeyCounts.labels).toBe(3);
    expect(sankeyCounts.legends).toBe(3);

    // 9. Treemap
    const treemapCounts: Record<string, number> = {};
    const treemapKinds = new Set<string>();
    const treemap = document.createElement('mc-treemap-chart') as MCTreemapChart;
    treemap.config = {
      width: 520,
      height: 340,
      animate: false,
      leavesOnly: false,
      enableLabels: true,
      data: {
        name: 'Root',
        children: [
          { name: 'Cloud', children: [{ name: 'Compute', value: 60 }, { name: 'Storage', value: 40 }] },
          { name: 'AI', children: [{ name: 'Training', value: 70 }] }
        ]
      },
      layerExtensions: {
        tiles: (ctx) => {
          treemapCounts.tiles = ctx.items.length;
          for (const { item } of ctx.items) treemapKinds.add(item.kind);
        },
        labels: (ctx) => { treemapCounts.labels = ctx.items.length; },
        legends: (ctx) => { treemapCounts.legends = ctx.items.length; }
      }
    };
    document.body.append(treemap);
    expect(treemapCounts.tiles).toBe(5); // 2 parents + 3 leaves
    expect(treemapKinds).toEqual(new Set(['parent', 'leaf']));
    expect(treemapCounts.labels).toBeGreaterThan(0);
    expect(treemapCounts.legends).toBe(2);

    // 10. Sunburst
    const sunburstCounts: Record<string, number> = {};
    const sunburst = document.createElement('mc-sunburst-chart') as MCSunburstChart;
    sunburst.config = {
      width: 460,
      height: 360,
      animate: false,
      enableLabels: true,
      data: {
        name: 'Total',
        children: [
          { name: 'North', value: 50 },
          { name: 'South', value: 50 }
        ]
      },
      layerExtensions: {
        arcs: (ctx) => { sunburstCounts.arcs = ctx.items.length; },
        labels: (ctx) => { sunburstCounts.labels = ctx.items.length; },
        center: (ctx) => { sunburstCounts.center = ctx.items.length; },
        legends: (ctx) => { sunburstCounts.legends = ctx.items.length; }
      }
    };
    document.body.append(sunburst);
    expect(sunburstCounts.arcs).toBe(2);
    expect(sunburstCounts.labels).toBe(2);
    expect(sunburstCounts.center).toBe(1);
    expect(sunburstCounts.legends).toBe(2);
  });
});

describe('Studio Layers Guide Example 2 & QuickJS callback sandbox', () => {
  it('renders a standard <mc-bar-chart> with live value shifts and copyable standalone snippet', () => {
    const container = document.createElement('div');
    document.body.append(container);
    const chart = appendLayerExtensionExample(container, 'light');

    expect(chart.tagName.toLowerCase()).toBe('mc-bar-chart');
    expect(chart.id).toBe('guide-extended-bars');
    expect(barMark(chart, 'Q1').hasAttribute('stroke')).toBe(false);
    expect(barMark(chart, 'Q2').getAttribute('stroke-width')).toBe('2');
    expect(barMark(chart, 'Q3').hasAttribute('stroke')).toBe(false);
    expect(barMark(chart, 'Q4').getAttribute('stroke-width')).toBe('2');

    // Toggle shifts values so Q1 (81) and Q3 (79) qualify while Q2 (64) and Q4 (58) drop below 75
    const toggleBtn = container.querySelector<HTMLButtonElement>('#btn-layer-ext-toggle')!;
    toggleBtn.click();
    expect(barMark(chart, 'Q1').getAttribute('stroke-width')).toBe('2');
    expect(barMark(chart, 'Q2').hasAttribute('stroke')).toBe(false);
    expect(barMark(chart, 'Q3').getAttribute('stroke-width')).toBe('2');
    expect(barMark(chart, 'Q4').hasAttribute('stroke')).toBe(false);

    // Reset restores original values
    const resetBtn = container.querySelector<HTMLButtonElement>('#btn-layer-ext-reset')!;
    resetBtn.click();
    expect(barMark(chart, 'Q1').hasAttribute('stroke')).toBe(false);
    expect(barMark(chart, 'Q2').getAttribute('stroke-width')).toBe('2');

    // Copyable snippet uses layerExtensions without subclassing MCBarChart
    const codeText = container.querySelector('pre code')?.textContent ?? '';
    expect(codeText).toContain('<mc-bar-chart id="guide-extended-bars"');
    expect(codeText).toContain('layerExtensions');
    expect(codeText).not.toContain('getLayerRenderers');
  });

  it('executes edited layerExtensions callbacks safely inside QuickJS sandbox', async () => {
    const compiler = await loadGuideCallbackCompiler();
    const compiled = compiler(
      `(ctx) => {
        for (const { item, mark } of ctx.items) {
          if (item.value >= 50) {
            mark.setAttribute('stroke', ctx.theme.textColor);
            mark.setAttribute('stroke-width', '3');
            mark.setAttribute('vector-effect', 'non-scaling-stroke');
          }
        }
      }`,
      undefined,
      ['layerExtensions', 'bars']
    );

    const chart = mountBar({
      animate: false,
      layerExtensions: {
        bars: compiled as any
      }
    });

    // Q1=44 (below 50), Q2=82, Q3=56, Q4=93 (at/above 50)
    expect(barMark(chart, 'Q1').hasAttribute('stroke')).toBe(false);
    expect(barMark(chart, 'Q2').getAttribute('stroke-width')).toBe('3');
    expect(barMark(chart, 'Q3').getAttribute('stroke-width')).toBe('3');
    expect(barMark(chart, 'Q3').getAttribute('vector-effect')).toBe('non-scaling-stroke');
    expect(barMark(chart, 'Q4').getAttribute('stroke-width')).toBe('3');
    // Built-in ARIA attributes remain intact
    expect(barMark(chart, 'Q3').getAttribute('tabindex')).toBe('0');
  });

  it('registers the Layers guide under id "layers" with left-rail vertical tabs (Reference: Overview + API Reference, Use Cases), and no nested accordions', () => {
    expect(GUIDES_CATALOG.some((g) => g.id === 'layers')).toBe(true);
    expect(GUIDES_CATALOG.some((g) => (g.id as string) === 'custom-layers')).toBe(false);

    localStorage.removeItem('modern-charts-studio-layers-guide-tab');
    const container = document.createElement('div');
    document.body.append(container);
    const mounted = renderCustomLayersGuide(container, 'light');
    expect(mounted.length).toBeGreaterThanOrEqual(6);

    const tablist = container.querySelector<HTMLElement>('[role="tablist"]')!;
    expect(tablist.getAttribute('aria-orientation')).toBe('vertical');

    const groupLabels = Array.from(
      tablist.querySelectorAll<HTMLElement>('.layers-vtab-group-label')
    ).map((el) => el.textContent);
    expect(groupLabels).toEqual(['Reference', 'Use Cases']);

    const tabs = Array.from(container.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const panels = Array.from(container.querySelectorAll<HTMLElement>('[role="tabpanel"]'));
    expect(tabs.map((t) => t.dataset.layersTab)).toEqual([
      'overview',
      'api',
      'extend',
      'replace',
      'overlays',
      'html-stream'
    ]);
    expect(panels.length).toBe(6);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect(panels[0].hidden).toBe(false);
    expect(panels[1].getAttribute('hidden')).toBe('until-found');

    // No nested accordions inside tabs
    expect(container.querySelectorAll('details').length).toBe(0);

    // Overview tab contains the pipeline overview and runtime inspection/mutation controls
    const overviewText = panels[0].textContent ?? '';
    expect(overviewText).toContain('How the Layer Pipeline Works');
    expect(overviewText).toContain('chart.getActiveLayers()');
    expect(overviewText).not.toContain('Context API Reference');

    // API Reference tab contains Built-in Layer Keys (all 10 charts) and Context API tables
    const apiText = panels[1].textContent ?? '';
    for (const tag of [
      'mc-bar-chart',
      'mc-line-chart',
      'mc-pie-chart',
      'mc-scatter-chart',
      'mc-heatmap-chart',
      'mc-radar-chart',
      'mc-gauge-chart',
      'mc-sankey-chart',
      'mc-treemap-chart',
      'mc-sunburst-chart'
    ]) {
      expect(apiText).toContain(tag);
    }
    for (const key of ['outerLabels', 'arcLinkLabels', 'pointLabels', 'valueArc', 'trendline', 'tiles']) {
      expect(apiText).toContain(key);
    }
    expect(apiText).toContain('Context API Reference');
    expect(apiText).toContain('ctx.layerName');
    expect(apiText).toContain('ctx.items');

    // Switching tabs with click & ArrowDown updates aria-selected and reveals the selected panel
    tabs[1].click();
    expect(tabs[0].getAttribute('aria-selected')).toBe('false');
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(panels[1].hidden).toBe(false);
    expect(panels[0].getAttribute('hidden')).toBe('until-found');

    tabs[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(tabs[2].getAttribute('aria-selected')).toBe('true');
    expect(panels[2].hidden).toBe(false);

    // Find-in-page beforematch switches to matching panel
    panels[5].dispatchEvent(new Event('beforematch', { bubbles: true }));
    expect(tabs[5].getAttribute('aria-selected')).toBe('true');
    expect(panels[5].hidden).toBe(false);
  });

  it('includes starred optional layers in Active Layers dropdown (unchecked by default on Bar and non-marker charts)', () => {
    // Bar: outerLabels* appears after labels; unchecked when outerLabels is disabled, checked when enabled
    let barNext: any[] = [];
    const barPicker = createLayerPicker(
      ['grid', 'axes', 'bars', 'markers', 'labels', 'legends'],
      (layers) => { barNext = layers; },
      'bar'
    );
    barPicker.sync(undefined, { hasOuterLabels: false });
    const barLabels = Array.from(barPicker.element.querySelectorAll('label code')).map((el) => el.textContent);
    expect(barLabels).toEqual(['grid', 'axes', 'bars', 'markers', 'labels', 'outerLabels*', 'legends']);
    const outerCheckbox = barPicker.element.querySelector<HTMLInputElement>('input[value="outerLabels"]')!;
    expect(outerCheckbox.checked).toBe(false);
    barPicker.sync(undefined, { hasOuterLabels: true });
    expect(outerCheckbox.checked).toBe(true);
    outerCheckbox.checked = false;
    outerCheckbox.dispatchEvent(new Event('change'));
    expect(barNext).toEqual(['grid', 'axes', 'bars', 'markers', 'labels', 'legends']);

    // Verify MCBarChart actually hides outer labels when explicit config.layers omits 'outerLabels'
    const barChart = mountBar({
      animate: false,
      outerLabels: { enabled: true },
      layers: ['grid', 'axes', 'bars', 'markers', 'labels', 'legends']
    });
    expect(barChart.shadowRoot!.querySelectorAll('.mc-label--bar-outer').length).toBe(0);
    barChart.layers = ['grid', 'axes', 'bars', 'markers', 'labels', 'outerLabels', 'legends'];
    expect(barChart.shadowRoot!.querySelectorAll('.mc-label--bar-outer').length).toBe(4);
    const barData = barChart.config.data;
    barChart.setConfig({
      data: barData,
      animate: false,
      outerLabels: { enabled: true },
      layers: ['grid', 'axes', 'bars', 'markers', 'labels', 'legends']
    });
    expect(barChart.shadowRoot!.querySelectorAll('.mc-label--bar-outer').length).toBe(0);
    barChart.setConfig({
      data: barData,
      animate: false,
      outerLabels: { enabled: true }
    });
    expect(barChart.shadowRoot!.querySelectorAll('.mc-label--bar-outer').length).toBe(4);

    // Heatmap: markers* defaults to unchecked, checks when markers are configured
    let heatmapNext: any[] = [];
    const heatmapPicker = createLayerPicker(
      ['axes', 'cells', 'labels', 'legends'],
      (layers) => { heatmapNext = layers; },
      'heatmap'
    );
    heatmapPicker.sync(undefined, false);
    const heatmapLabels = Array.from(heatmapPicker.element.querySelectorAll('label code')).map((el) => el.textContent);
    expect(heatmapLabels).toEqual(['axes', 'cells', 'markers*', 'labels', 'legends']);
    const heatmapMarkersBox = heatmapPicker.element.querySelector<HTMLInputElement>('input[value="markers"]')!;
    expect(heatmapMarkersBox.checked).toBe(false);
    heatmapPicker.sync(undefined, true);
    expect(heatmapMarkersBox.checked).toBe(true);
    heatmapMarkersBox.checked = false;
    heatmapMarkersBox.dispatchEvent(new Event('change'));
    expect(heatmapNext).toEqual(['axes', 'cells', 'labels', 'legends']);

    // Non-Cartesian charts (Pie, Radar, Gauge, Sankey, Treemap, Sunburst) have no markers* entry
    const piePicker = createLayerPicker(
      ['arcs', 'arcLabels', 'arcLinkLabels', 'center', 'legends'],
      () => {},
      'pie'
    );
    piePicker.sync(undefined, true);
    const pieLabels = Array.from(piePicker.element.querySelectorAll('label code')).map((el) => el.textContent);
    expect(pieLabels).toEqual(['arcs', 'arcLabels', 'arcLinkLabels', 'center', 'legends']);

    // Scatter & Line already include markers in defaultLayers (no starred entries)
    const scatterPicker = createLayerPicker(
      ['grid', 'markers', 'axes', 'trendline', 'nodes', 'labels', 'legends'],
      () => {},
      'scatter'
    );
    const scatterLabels = Array.from(scatterPicker.element.querySelectorAll('label code')).map((el) => el.textContent);
    expect(scatterLabels.some((text) => text?.endsWith('*'))).toBe(false);
  });

  it('gates chart header actions through Optional Features', async () => {
    const barEntry = CHART_CATALOG.find((c) => c.id === 'bar')!;
    const root = document.createElement('div');
    document.body.append(root);
    const chart = renderChartDetailPage(root, barEntry);
    await configureChartFeatures({
      features: { chartState: true, csvExport: true, zoom: true, selection: true, tooltip: true }
    });

    // Old scope filter buttons are removed
    expect(root.querySelector('.attributes-scope-filter')).toBeNull();
    expect(root.querySelector('.attr-scope-filter-button')).toBeNull();

    // Chart header actions group AI and copy separately from chart state and exports.
    const actionGroups = Array.from(
      root.querySelectorAll<HTMLElement>('.chart-display-actions .chart-action-group')
    );
    expect(actionGroups.map((g) => g.querySelectorAll('button').length)).toEqual([2, 5]);
    expect(root.querySelector('#btn-reset-config')).toBeNull();

    // Randomize & Reset live in Attributes & Config
    const attrsHeader = root.querySelector<HTMLElement>('.attributes-header-actions')!;
    const randomizeBtn = attrsHeader.querySelector<HTMLButtonElement>('#btn-detail-randomize-data')!;
    const resetAttrsBtn = attrsHeader.querySelector<HTMLButtonElement>('#btn-reset-default-attrs')!;
    expect(randomizeBtn).not.toBeNull();
    expect(resetAttrsBtn).not.toBeNull();

    const loadingBtn = root.querySelector<HTMLButtonElement>('#btn-detail-toggle-loading')!;
    const emptyBtn = root.querySelector<HTMLButtonElement>('#btn-detail-toggle-empty')!;
    const selectableBtn = root.querySelector<HTMLButtonElement>('#btn-detail-toggle-selectable')!;
    const csvBtn = root.querySelector<HTMLButtonElement>('#btn-detail-download-csv')!;
    const imageBtn = root.querySelector<HTMLButtonElement>('#btn-detail-export-image')!;
    expect(loadingBtn).not.toBeNull();
    expect(emptyBtn).not.toBeNull();
    expect(selectableBtn).not.toBeNull();
    expect(csvBtn).not.toBeNull();
    expect(loadingBtn.disabled).toBe(false);
    expect(emptyBtn.disabled).toBe(false);
    expect(selectableBtn.disabled).toBe(false);
    expect(csvBtn.disabled).toBe(false);
    expect(imageBtn.disabled).toBe(false);

    // Toggle loading state on and off
    loadingBtn.click();
    expect(chart.chartState).toBe('loading');
    expect(loadingBtn.getAttribute('aria-pressed')).toBe('true');
    loadingBtn.click();
    expect(chart.chartState).toBe('ready');
    expect(loadingBtn.getAttribute('aria-pressed')).toBe('false');

    // Toggle empty state on and off (restores data)
    emptyBtn.click();
    expect(chart.chartState).toBe('empty');
    expect(emptyBtn.getAttribute('aria-pressed')).toBe('true');
    emptyBtn.click();
    expect(chart.chartState).toBe('ready');
    expect(emptyBtn.getAttribute('aria-pressed')).toBe('false');

    // Toggle selectable on and off
    expect(selectableBtn.getAttribute('aria-pressed')).toBe('false');
    selectableBtn.click();
    expect(selectableBtn.getAttribute('aria-pressed')).toBe('true');
    expect((chart.config.selection as any)?.enabled).toBe(true);
    selectableBtn.click();
    expect(selectableBtn.getAttribute('aria-pressed')).toBe('false');
    expect((chart.config.selection as any)?.enabled).toBe(false);

    // Download CSV fires mc-export when CSV export is enabled
    let exportCount = 0;
    chart.addEventListener('mc-export', (e) => {
      e.preventDefault();
      exportCount++;
    });
    csvBtn.click();
    await new Promise((r) => setTimeout(r, 20));
    expect(exportCount).toBe(1);

    // Unchecking Loading & empty overlay disables Loading & Empty buttons and blocks toggling
    const chartStateCheckbox = root.querySelector<HTMLInputElement>(
      '.feature-picker input[value="chartState"]'
    )!;
    loadingBtn.click();
    expect(chart.chartState).toBe('loading');
    chartStateCheckbox.checked = false;
    chartStateCheckbox.dispatchEvent(new Event('change'));
    expect(loadingBtn.disabled).toBe(true);
    expect(emptyBtn.disabled).toBe(true);
    expect(chart.chartState).toBe('ready');
    loadingBtn.click();
    emptyBtn.click();
    expect(chart.chartState).toBe('ready');

    // Unchecking Item selection disables Selectable button and turns selection off
    const selectionCheckbox = root.querySelector<HTMLInputElement>(
      '.feature-picker input[value="selection"]'
    )!;
    selectableBtn.click();
    expect(selectableBtn.getAttribute('aria-pressed')).toBe('true');
    selectionCheckbox.checked = false;
    selectionCheckbox.dispatchEvent(new Event('change'));
    expect(selectableBtn.disabled).toBe(true);
    expect(selectableBtn.getAttribute('aria-pressed')).toBe('false');
    selectableBtn.click();
    expect((chart.config.selection as any)?.enabled).toBe(false);

    // Unchecking CSV export disables Download CSV button and blocks export
    const csvCheckbox = root.querySelector<HTMLInputElement>(
      '.feature-picker input[value="csvExport"]'
    )!;
    csvCheckbox.checked = false;
    csvCheckbox.dispatchEvent(new Event('change'));
    expect(csvBtn.disabled).toBe(true);
    csvBtn.click();
    await new Promise((r) => setTimeout(r, 20));
    expect(exportCount).toBe(1);

    // Re-enabling restores all controls
    chartStateCheckbox.checked = true;
    chartStateCheckbox.dispatchEvent(new Event('change'));
    selectionCheckbox.checked = true;
    selectionCheckbox.dispatchEvent(new Event('change'));
    csvCheckbox.checked = true;
    csvCheckbox.dispatchEvent(new Event('change'));
    expect(loadingBtn.disabled).toBe(false);
    expect(emptyBtn.disabled).toBe(false);
    expect(selectableBtn.disabled).toBe(false);
    expect(csvBtn.disabled).toBe(false);

    const htmlEditor = root.querySelector<HTMLTextAreaElement>('#detail-html-preview')!;
    const imageExportCheckbox = root.querySelector<HTMLInputElement>(
      '.feature-picker input[value="imageExport"]'
    )!;
    expect(htmlEditor.value).toContain('imageExport: true');
    expect(htmlEditor.value).toContain('chart.exportSvg(');
    imageExportCheckbox.checked = false;
    imageExportCheckbox.dispatchEvent(new Event('change'));
    expect(imageBtn.disabled).toBe(true);
    expect(htmlEditor.value).toContain('imageExport: false');
    expect(htmlEditor.value).not.toContain('chart.exportSvg(');
    htmlEditor.value = htmlEditor.value.replace('imageExport: false', 'imageExport: true');
    htmlEditor.dispatchEvent(new Event('input'));
    expect(imageBtn.disabled).toBe(false);
    expect(imageExportCheckbox.checked).toBe(true);

    // Editing loading="true" on the chart tag triggers loading state.
    const originalMarkup = htmlEditor.value;
    htmlEditor.value = originalMarkup.replace(
      'is-focusable="true"',
      'is-focusable="true"\n  loading="true"'
    );
    htmlEditor.dispatchEvent(new Event('input'));
    expect(chart.chartState).toBe('loading');
    expect(loadingBtn.getAttribute('aria-pressed')).toBe('true');
    htmlEditor.value = originalMarkup;
    htmlEditor.dispatchEvent(new Event('input'));
    expect(chart.chartState).toBe('ready');
    expect(loadingBtn.getAttribute('aria-pressed')).toBe('false');

    // Randomize button in Attributes & Config randomizes chart data only (leaving attributes unchanged)
    const beforeData = JSON.stringify(chart.config.data);
    const beforePalette = chart.config.palette;
    randomizeBtn.click();
    expect(JSON.stringify(chart.config.data)).not.toBe(beforeData);
    expect(chart.config.palette).toBe(beforePalette);
    resetAttrsBtn.click();
  });
});
