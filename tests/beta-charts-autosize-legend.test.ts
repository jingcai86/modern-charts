import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  MCBarChart,
  MCBaseChart,
  MCHeatmapChart,
  MCPieChart,
  MCTreeChart,
  registerModernCharts,
  type LegendPosition
} from '../src/index';
import { CHART_CATALOG } from '../apps/studio/catalog';
import { renderChartDetailPage } from '../apps/studio/pages/chart-detail/index';

const CATEGORICAL_LEGEND_CHART_IDS = [
  'bar',
  'line',
  'scatter',
  'candlestick',
  'tree',
  'funnel',
  'chord',
  'circle-packing',
  'bump',
  'boxplot',
  'radial-bar',
  'pie',
  'radar',
  'sunburst',
  'sankey',
  'treemap'
] as const;

const EDGE_FILLING_CONTROL_CHART_IDS = [
  'tree',
  'treemap',
  'sankey',
  'funnel'
] as const;

const ALL_LEGEND_POSITIONS: readonly LegendPosition[] = [
  'top',
  'right',
  'bottom',
  'left'
];

class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  readonly callback: ResizeObserverCallback;
  readonly observed = new Set<Element>();

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
    FakeResizeObserver.instances.push(this);
  }

  observe(target: Element): void {
    this.observed.add(target);
  }

  unobserve(target: Element): void {
    this.observed.delete(target);
  }

  disconnect(): void {
    this.observed.clear();
  }

  trigger(): void {
    this.callback([], this as unknown as ResizeObserver);
  }
}

function setBoxSize(element: HTMLElement, width: number, height: number): void {
  Object.defineProperty(element, 'clientWidth', {
    configurable: true,
    value: width
  });
  Object.defineProperty(element, 'clientHeight', {
    configurable: true,
    value: height
  });
  element.getBoundingClientRect = () =>
    ({
      width,
      height,
      top: 0,
      left: 0,
      right: width,
      bottom: height,
      x: 0,
      y: 0,
      toJSON: () => ({})
    }) as DOMRect;
}

function parseTranslate(transform: string | null): { x: number; y: number } {
  const match = transform?.match(/translate\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/);
  if (!match) return { x: Number.NaN, y: Number.NaN };
  return { x: Number(match[1]), y: Number(match[2]) };
}

beforeAll(async () => {
  await registerModernCharts({ features: { zoom: true } });
});

afterEach(() => {
  document.body.replaceChildren();
  FakeResizeObserver.instances = [];
  vi.unstubAllGlobals();
});

describe('Unified 4-side margin, legend, title, controls, and autoSize system', () => {
  it.each(CHART_CATALOG.map((item) => item.id))(
    '%s has symmetric vertical base margins (top === bottom) without title, axes, legend, or view controls',
    (chartId) => {
      const entry = CHART_CATALOG.find((item) => item.id === chartId)!;
      const container = document.createElement('div');
      setBoxSize(container, 680, 420);
      document.body.appendChild(container);

      const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
      setBoxSize(chart, 680, 420);
      container.appendChild(chart);

      const baseCfg = entry.createDefaultConfig('light');
      const hasCartesianAxes =
        entry.defaultLayers.includes('axes') && chartId !== 'radar';
      chart.setConfig({
        ...baseCfg,
        title: undefined,
        outerLabels: false,
        autoSize: true,
        animate: false,
        legend: false,
        view: { zoomable: false, pannable: false, showControls: false },
        layers: hasCartesianAxes
          ? entry.defaultLayers.filter((layer) => layer !== 'axes' && layer !== 'legends')
          : entry.defaultLayers.filter((layer) => layer !== 'legends')
      });

      const dims = chart.resolveDimensions();
      expect(dims.margin.top).toBe(dims.margin.bottom);
    }
  );

  it.each(CATEGORICAL_LEGEND_CHART_IDS)(
    '%s dynamically reserves and releases margin on all 4 legend sides (top, right, bottom, left) without disturbing the other 3 sides',
    (chartId) => {
      const entry = CHART_CATALOG.find((item) => item.id === chartId)!;
      expect(entry).toBeDefined();

      const container = document.createElement('div');
      setBoxSize(container, 720, 440);
      document.body.appendChild(container);

      const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
      setBoxSize(chart, 720, 440);
      container.appendChild(chart);

      const baseCfg = {
        ...entry.createDefaultConfig('light'),
        autoSize: true,
        animate: false
      };

      // 1. Initial load (implicit default bottom legend)
      chart.setConfig({ ...baseCfg });
      const initialDims = chart.resolveDimensions();
      expect(chart.shadowRoot?.querySelector('.mc-legend')).not.toBeNull();

      // 2. Disable legend via legend: { enabled: false }, legend: false, and layer removal
      chart.setConfig({ ...baseCfg, legend: { enabled: false } });
      const legendOffDims = chart.resolveDimensions();
      expect(chart.shadowRoot?.querySelector('.mc-legend')).toBeNull();
      expect(legendOffDims.margin.bottom).toBeLessThan(initialDims.margin.bottom);
      expect(legendOffDims.innerHeight).toBeGreaterThan(initialDims.innerHeight);

      chart.setConfig({ ...baseCfg, legend: false });
      expect(chart.resolveDimensions().margin).toEqual(legendOffDims.margin);

      chart.setConfig({
        ...baseCfg,
        layers: entry.defaultLayers.filter((layer) => layer !== 'legends')
      });
      expect(chart.resolveDimensions().margin).toEqual(legendOffDims.margin);

      // 3. Re-enable default legend explicitly -> matches initial implicit legend exactly
      chart.setConfig({ ...baseCfg, legend: { enabled: true } });
      expect(chart.resolveDimensions().margin).toEqual(initialDims.margin);

      // 4. Test all 4 legend positions symmetrically
      for (const pos of ALL_LEGEND_POSITIONS) {
        chart.setConfig({
          ...baseCfg,
          legend: { enabled: true, position: pos }
        });
        const dims = chart.resolveDimensions();
        const legendG = chart.shadowRoot?.querySelector('.mc-legend');
        expect(legendG).not.toBeNull();
        expect(legendG?.getAttribute('data-legend-position')).toBe(pos);

        // Only `pos` expands; the other 3 sides stay identical to legendOffDims
        expect(dims.margin[pos]).toBeGreaterThan(legendOffDims.margin[pos]);
        for (const other of ALL_LEGEND_POSITIONS) {
          if (other !== pos) {
            expect(dims.margin[other]).toBe(legendOffDims.margin[other]);
          }
        }

        // Verify rendered legend coordinates sit cleanly inside that side's track
        const { x: originX, y: originY } = parseTranslate(
          legendG?.getAttribute('transform') ?? null
        );
        const titleEl = chart.shadowRoot?.querySelector(
          '.mc-layer--title [data-label-id="chart-title"]'
        );
        if (pos === 'top') {
          expect(originY).toBeLessThan(0);
          expect(originY).toBeGreaterThanOrEqual(-dims.margin.top);
          if (titleEl) {
            const titleY = parseTranslate(titleEl.getAttribute('transform')).y;
            expect(Number.isFinite(titleY)).toBe(true);
            expect(titleY).toBeLessThan(originY);
          }
        } else if (pos === 'bottom') {
          expect(originY).toBeGreaterThanOrEqual(dims.innerHeight);
          expect(originY).toBeLessThan(dims.innerHeight + dims.margin.bottom);
        } else if (pos === 'left') {
          expect(originX).toBeLessThan(0);
          expect(originX).toBeGreaterThanOrEqual(-dims.margin.left);
        } else {
          expect(originX).toBeGreaterThanOrEqual(dims.innerWidth);
          expect(originX).toBeLessThan(dims.innerWidth + dims.margin.right);
        }

        // Disabling legend at `pos` restores all 4 sides cleanly
        chart.setConfig({
          ...baseCfg,
          legend: { enabled: false, position: pos }
        });
        expect(chart.resolveDimensions().margin).toEqual(legendOffDims.margin);
      }
    }
  );

  it('stacks left and right legends cleanly outside Y-axes, outer labels, and clamps long labels inside the side slot', () => {
    const container = document.createElement('div');
    setBoxSize(container, 760, 420);
    document.body.appendChild(container);

    // 1. Bar chart: left legend stacks outside left Y-axis (52px clearance)
    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    setBoxSize(bar, 760, 420);
    container.appendChild(bar);
    bar.setConfig({
      data: [
        {
          quarter: 'Q1',
          'North America Enterprise Cloud': 42,
          'Europe Commercial Operations': 31
        },
        {
          quarter: 'Q2',
          'North America Enterprise Cloud': 55,
          'Europe Commercial Operations': 39
        }
      ],
      indexBy: 'quarter',
      keys: ['North America Enterprise Cloud', 'Europe Commercial Operations'],
      title: 'Regional Revenue',
      autoSize: true,
      animate: false,
      legend: { enabled: true, position: 'left' }
    });

    const leftDims = bar.resolveDimensions();
    const leftLegend = bar.shadowRoot?.querySelector('.mc-legend');
    const leftPos = parseTranslate(leftLegend?.getAttribute('transform') ?? null);
    expect(leftDims.margin.left).toBeGreaterThanOrEqual(52 + 104);
    expect(leftPos.x).toBeGreaterThanOrEqual(-leftDims.margin.left);
    expect(leftPos.x).toBeLessThan(-52);

    // 2. Bar chart with right Y-axis + right legend: stacks outside right Y-axis (52px)
    bar.setConfig({
      ...bar.config,
      scales: { y: { type: 'linear', position: 'right' } },
      legend: { enabled: true, position: 'right' }
    });
    const rightDims = bar.resolveDimensions();
    const rightLegend = bar.shadowRoot?.querySelector('.mc-legend');
    const rightPos = parseTranslate(rightLegend?.getAttribute('transform') ?? null);
    expect(rightDims.margin.right).toBeGreaterThanOrEqual(52 + 104);
    expect(rightPos.x).toBeGreaterThanOrEqual(rightDims.innerWidth + 52);

    // 3. Pie chart with outer arc-link labels (left: 80, right: 80) + left/right legends
    const pie = document.createElement('mc-pie-chart') as MCPieChart;
    setBoxSize(pie, 760, 420);
    container.appendChild(pie);
    pie.setConfig({
      data: [
        { id: 'Cloud', label: 'Cloud', value: 45 },
        { id: 'Edge', label: 'Edge', value: 30 },
        { id: 'AI', label: 'AI', value: 25 }
      ],
      title: 'Mix',
      autoSize: true,
      animate: false,
      legend: { enabled: true, position: 'right' }
    });
    const pieRightDims = pie.resolveDimensions();
    const pieRightPos = parseTranslate(
      pie.shadowRoot?.querySelector('.mc-legend')?.getAttribute('transform') ?? null
    );
    expect(pieRightDims.margin.right).toBeGreaterThanOrEqual(80 + 104);
    expect(pieRightPos.x).toBeGreaterThanOrEqual(pieRightDims.innerWidth + 80);

    // 4. Heatmap top color legend with title stays below chart-title without doubling margin
    const heatmap = document.createElement('mc-heatmap-chart') as MCHeatmapChart;
    setBoxSize(heatmap, 700, 400);
    container.appendChild(heatmap);
    const heatmapEntry = CHART_CATALOG.find((item) => item.id === 'heatmap')!;
    heatmap.setConfig({
      ...heatmapEntry.createDefaultConfig('light'),
      title: 'Latency Matrix',
      autoSize: true,
      animate: false,
      legend: { enabled: true, position: 'top', type: 'continuous' }
    });
    const hmTitleEl = heatmap.shadowRoot?.querySelector(
      '.mc-layer--title [data-label-id="chart-title"]'
    );
    expect(hmTitleEl).not.toBeNull();
    const hmTitleY = parseTranslate(hmTitleEl?.getAttribute('transform') ?? null).y;
    const hmLegendPos = parseTranslate(
      heatmap.shadowRoot?.querySelector('.mc-heatmap-color-legend')?.getAttribute('transform') ?? null
    );
    expect(Number.isFinite(hmTitleY)).toBe(true);
    expect(hmTitleY).toBeLessThan(hmLegendPos.y);
    expect(hmLegendPos.y).toBeLessThan(0);
  });

  it.each(CATEGORICAL_LEGEND_CHART_IDS)(
    '%s auto-resizes with ResizeObserver when legend is disabled and honors auto-size="false" attribute',
    (chartId) => {
      vi.stubGlobal('ResizeObserver', FakeResizeObserver);

      const entry = CHART_CATALOG.find((item) => item.id === chartId)!;
      const container = document.createElement('div');
      setBoxSize(container, 700, 420);
      document.body.appendChild(container);

      const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
      setBoxSize(chart, 700, 420);
      container.appendChild(chart);

      chart.setConfig({
        ...entry.createDefaultConfig('light'),
        autoSize: true,
        animate: false,
        legend: { enabled: false }
      });

      const svg = chart.shadowRoot?.querySelector('.mc-chart-svg');
      expect(svg?.getAttribute('viewBox')).toBe('0 0 700 420');
      expect(FakeResizeObserver.instances.length).toBeGreaterThan(0);

      // Resize container to narrow mobile width (< 420 px) while legend is disabled -> auto-sizes cleanly
      setBoxSize(container, 360, 300);
      setBoxSize(chart, 360, 300);
      FakeResizeObserver.instances[FakeResizeObserver.instances.length - 1].trigger();
      expect(svg?.getAttribute('viewBox')).toBe('0 0 360 300');
      const narrowDims = chart.resolveDimensions();
      expect(narrowDims.innerWidth).toBeGreaterThanOrEqual(40);
      expect(narrowDims.innerHeight).toBeGreaterThanOrEqual(40);

      // Setting auto-size="false" attribute overrides prior config.autoSize = true and disconnects observer
      chart.setAttribute('auto-size', 'false');
      expect(chart.autoSize).toBe(false);
      expect(
        FakeResizeObserver.instances[FakeResizeObserver.instances.length - 1].observed.size
      ).toBe(0);
    }
  );

  it.each(EDGE_FILLING_CONTROL_CHART_IDS)(
    '%s centrally reserves bottom clearance for active floating view controls when legend is off and releases it when showControls is false',
    (chartId) => {
      const entry = CHART_CATALOG.find((item) => item.id === chartId)!;
      const container = document.createElement('div');
      setBoxSize(container, 680, 420);
      document.body.appendChild(container);

      const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
      setBoxSize(chart, 680, 420);
      container.appendChild(chart);

      const baseCfg = {
        ...entry.createDefaultConfig('light'),
        title: undefined,
        autoSize: true,
        animate: false,
        legend: false
      };

      chart.setConfig({
        ...baseCfg,
        view: { zoomable: true, pannable: true, showControls: true }
      });
      const withControls = chart.resolveDimensions();
      expect(withControls.margin.bottom).toBe(38);

      chart.setConfig({
        ...baseCfg,
        view: { zoomable: true, pannable: true, showControls: false }
      });
      const withoutControls = chart.resolveDimensions();
      expect(withoutControls.margin.bottom).toBe(withoutControls.margin.top);
      expect(withoutControls.innerHeight).toBeGreaterThan(withControls.innerHeight);
    }
  );

  it('expands tree node layout vertically when legend is disabled and fits desktop leaf labels without truncation', () => {
    const entry = CHART_CATALOG.find((item) => item.id === 'tree')!;
    const container = document.createElement('div');
    setBoxSize(container, 680, 428);
    document.body.appendChild(container);

    const chart = document.createElement('mc-tree-chart') as MCTreeChart;
    setBoxSize(chart, 680, 428);
    container.appendChild(chart);

    const baseCfg = {
      ...entry.createDefaultConfig('light'),
      autoSize: true,
      animate: false
    };

    const getVerticalNodeSpan = (): number => {
      const ys = Array.from(
        chart.shadowRoot?.querySelectorAll('.mc-tree-node') ?? []
      ).map((el) => Number(el.getAttribute('cy')));
      return Math.max(...ys) - Math.min(...ys);
    };

    chart.setConfig({ ...baseCfg });
    const spanWithLegend = getVerticalNodeSpan();

    chart.setConfig({ ...baseCfg, legend: { enabled: false } });
    const spanWithoutLegend = getVerticalNodeSpan();

    // Expands vertically while reserving clearance above the bottom-right zoom controls
    expect(spanWithoutLegend).toBeGreaterThan(spanWithLegend + 10);

    // Without zoom controls, reclaims the full bottom area
    chart.setConfig({
      ...baseCfg,
      legend: { enabled: false },
      view: { ...baseCfg.view, showControls: false }
    });
    const spanWithoutLegendOrControls = getVerticalNodeSpan();
    expect(spanWithoutLegendOrControls).toBeGreaterThan(spanWithoutLegend + 15);

    // Leaf label "Core Runtime (+3)" should not be truncated on desktop widths
    const labelTexts = Array.from(
      chart.shadowRoot?.querySelectorAll('.mc-layer--labels text') ?? []
    ).map((el) => el.textContent?.trim() ?? '');
    expect(labelTexts).toContain('Core Runtime (+3)');
    expect(labelTexts).toContain('Platform');
  });

  it('reflows pie radius and plot dimensions across all 4 sides when legend.wrap or container width changes legend rows/columns', () => {
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);

    const pieEntry = CHART_CATALOG.find((item) => item.id === 'pie')!;
    const container = document.createElement('div');
    setBoxSize(container, 620, 420);
    document.body.appendChild(container);

    const pie = document.createElement('mc-pie-chart') as MCPieChart;
    setBoxSize(pie, 620, 420);
    container.appendChild(pie);

    const getPieOuterRadius = (): number => {
      const model = (pie as unknown as { _chartState?: { model?: { outerRadius?: number } } })
        ._chartState?.model;
      return model?.outerRadius ?? 0;
    };

    const baseCfg = {
      ...pieEntry.createDefaultConfig('light'),
      data: [
        { id: 'D3 Scales & Layout', value: 420 },
        { id: 'Pretext Text Engine', value: 310 },
        { id: 'Shadow DOM Layers', value: 245 },
        { id: 'AI Stream Controller', value: 185 },
        { id: 'View Zoom Roam', value: 140 }
      ],
      autoSize: true,
      animate: false
    };

    // 1. Bottom legend: wrap: true wraps multi-word slices onto 2+ rows -> toggling wrap: false reclaims height and grows pie radius
    pie.setConfig({ ...baseCfg, legend: { enabled: true, position: 'bottom', wrap: true } });
    const bottomWrappedRows = Number(
      pie.shadowRoot?.querySelector('.mc-legend')?.getAttribute('data-legend-rows')
    );
    const bottomWrappedDims = pie.resolveDimensions();
    const bottomWrappedRadius = getPieOuterRadius();
    expect(bottomWrappedRows).toBeGreaterThan(1);

    pie.setConfig({ ...baseCfg, legend: { enabled: true, position: 'bottom', wrap: false } });
    const bottomSingleRows = Number(
      pie.shadowRoot?.querySelector('.mc-legend')?.getAttribute('data-legend-rows')
    );
    const bottomSingleDims = pie.resolveDimensions();
    const bottomSingleRadius = getPieOuterRadius();
    expect(bottomSingleRows).toBe(1);
    expect(bottomSingleDims.margin.bottom).toBeLessThan(bottomWrappedDims.margin.bottom);
    expect(bottomSingleDims.innerHeight).toBeGreaterThan(bottomWrappedDims.innerHeight);
    expect(bottomSingleRadius).toBeGreaterThan(bottomWrappedRadius);

    // 2. Top legend with title: wrap: true expands margin.top below title -> wrap: false shrinks margin.top and grows pie radius
    pie.setConfig({ ...baseCfg, legend: { enabled: true, position: 'top', wrap: true } });
    const topWrappedRows = Number(
      pie.shadowRoot?.querySelector('.mc-legend')?.getAttribute('data-legend-rows')
    );
    const topWrappedDims = pie.resolveDimensions();
    const topWrappedRadius = getPieOuterRadius();
    const topTitleY = parseTranslate(
      pie.shadowRoot
        ?.querySelector('.mc-layer--title [data-label-id="chart-title"]')
        ?.getAttribute('transform') ?? null
    ).y;
    const topLegendY = parseTranslate(
      pie.shadowRoot?.querySelector('.mc-legend')?.getAttribute('transform') ?? null
    ).y;
    expect(topWrappedRows).toBeGreaterThan(1);
    expect(topTitleY).toBeLessThan(topLegendY);
    expect(topLegendY).toBeLessThan(0);

    pie.setConfig({ ...baseCfg, legend: { enabled: true, position: 'top', wrap: false } });
    const topSingleDims = pie.resolveDimensions();
    const topSingleRadius = getPieOuterRadius();
    expect(topSingleDims.margin.top).toBeLessThan(topWrappedDims.margin.top);
    expect(topSingleDims.innerHeight).toBeGreaterThan(topWrappedDims.innerHeight);
    expect(topSingleRadius).toBeGreaterThan(topWrappedRadius);

    // 3. AutoSize width increase unwraps legend from 2+ rows -> 1 row and grows pie radius automatically
    pie.setConfig({ ...baseCfg, legend: { enabled: true, position: 'bottom', wrap: true } });
    const narrowBottomMargin = pie.resolveDimensions().margin.bottom;
    const narrowRadius = getPieOuterRadius();

    setBoxSize(container, 1100, 420);
    setBoxSize(pie, 1100, 420);
    FakeResizeObserver.instances[FakeResizeObserver.instances.length - 1].trigger();
    const wideRows = Number(
      pie.shadowRoot?.querySelector('.mc-legend')?.getAttribute('data-legend-rows')
    );
    const wideDims = pie.resolveDimensions();
    const wideRadius = getPieOuterRadius();
    expect(wideRows).toBe(1);
    expect(wideDims.margin.bottom).toBeLessThan(narrowBottomMargin);
    expect(wideRadius).toBeGreaterThan(narrowRadius);

    // 4. Left & right vertical legends: wrapping into 2+ columns on short height expands side margin; wrap: false reclaims width
    const manySlices = Array.from({ length: 10 }, (_, i) => ({
      id: `Segment ${i + 1}`,
      value: 20 + i * 5
    }));
    setBoxSize(container, 760, 220);
    setBoxSize(pie, 760, 220);

    for (const side of ['left', 'right'] as const) {
      pie.setConfig({
        ...baseCfg,
        data: manySlices,
        title: undefined,
        legend: { enabled: true, position: side, wrap: true }
      });
      const wrappedCols = Number(
        pie.shadowRoot?.querySelector('.mc-legend')?.getAttribute('data-legend-columns')
      );
      const wrappedDims = pie.resolveDimensions();
      expect(wrappedCols).toBeGreaterThan(1);

      pie.setConfig({
        ...baseCfg,
        data: manySlices,
        title: undefined,
        legend: { enabled: true, position: side, wrap: false }
      });
      const singleCols = Number(
        pie.shadowRoot?.querySelector('.mc-legend')?.getAttribute('data-legend-columns')
      );
      const singleDims = pie.resolveDimensions();
      expect(singleCols).toBe(1);
      expect(singleDims.margin[side]).toBeLessThan(wrappedDims.margin[side]);
      expect(singleDims.innerWidth).toBeGreaterThan(wrappedDims.innerWidth);
    }
  });

  it('keeps pie size, margins, and legend position fixed across legend.enabled, legend.wrap, and layer toggles on all 4 sides when autoSize is false', () => {
    const pieEntry = CHART_CATALOG.find((item) => item.id === 'pie')!;
    const container = document.createElement('div');
    setBoxSize(container, 620, 420);
    document.body.appendChild(container);

    const pie = document.createElement('mc-pie-chart') as MCPieChart;
    setBoxSize(pie, 620, 420);
    container.appendChild(pie);

    const getPieOuterRadius = (): number => {
      const model = (pie as unknown as { _chartState?: { model?: { outerRadius?: number } } })
        ._chartState?.model;
      return model?.outerRadius ?? 0;
    };

    const manySlices = Array.from({ length: 10 }, (_, i) => ({
      id: `Segment ${i + 1}`,
      value: 20 + i * 5
    }));

    for (const pos of ALL_LEGEND_POSITIONS) {
      const isSide = pos === 'left' || pos === 'right';
      setBoxSize(container, isSide ? 760 : 620, isSide ? 220 : 420);
      setBoxSize(pie, isSide ? 760 : 620, isSide ? 220 : 420);

      const baseCfg = {
        ...pieEntry.createDefaultConfig('light'),
        ...(isSide ? { data: manySlices, title: undefined } : {}),
        autoSize: false,
        animate: false
      };

      // 1. Enabled + wrap: true
      pie.setConfig({ ...baseCfg, legend: { enabled: true, position: pos, wrap: true } });
      const wrappedDims = pie.resolveDimensions();
      const wrappedRadius = getPieOuterRadius();
      const wrappedTransform = pie.shadowRoot
        ?.querySelector('.mc-legend')
        ?.getAttribute('transform');

      // 2. Enabled + wrap: false -> pie size, margins, and legend anchor stay fixed
      pie.setConfig({ ...baseCfg, legend: { enabled: true, position: pos, wrap: false } });
      const singleDims = pie.resolveDimensions();
      const singleRadius = getPieOuterRadius();
      const singleTransform = pie.shadowRoot
        ?.querySelector('.mc-legend')
        ?.getAttribute('transform');

      expect(singleDims.margin).toEqual(wrappedDims.margin);
      expect(singleDims.innerWidth).toBe(wrappedDims.innerWidth);
      expect(singleDims.innerHeight).toBe(wrappedDims.innerHeight);
      expect(singleRadius).toBe(wrappedRadius);
      expect(singleTransform).toBe(wrappedTransform);

      // 3. Disabled (legend.enabled: false) -> legend hides, pie size and margins stay fixed
      pie.setConfig({ ...baseCfg, legend: { enabled: false, position: pos, wrap: true } });
      expect(pie.shadowRoot?.querySelector('.mc-legend')).toBeNull();
      const disabledDims = pie.resolveDimensions();
      expect(disabledDims.margin).toEqual(wrappedDims.margin);
      expect(disabledDims.innerWidth).toBe(wrappedDims.innerWidth);
      expect(disabledDims.innerHeight).toBe(wrappedDims.innerHeight);
      expect(getPieOuterRadius()).toBe(wrappedRadius);

      // 4. Removing 'legends' layer -> legend hides, pie size and margins stay fixed
      pie.setConfig({
        ...baseCfg,
        legend: { enabled: true, position: pos },
        layers: pieEntry.defaultLayers.filter((layer) => layer !== 'legends')
      });
      expect(pie.shadowRoot?.querySelector('.mc-legend')).toBeNull();
      expect(pie.resolveDimensions().margin).toEqual(wrappedDims.margin);
      expect(getPieOuterRadius()).toBe(wrappedRadius);
    }

    // Also verify boolean shorthand legend: false with autoSize: false keeps default bottom slot fixed
    setBoxSize(container, 620, 420);
    setBoxSize(pie, 620, 420);
    const defaultOffBase = {
      ...pieEntry.createDefaultConfig('light'),
      autoSize: false,
      animate: false
    };
    pie.setConfig({ ...defaultOffBase });
    const defaultDims = pie.resolveDimensions();
    const defaultRadius = getPieOuterRadius();
    pie.setConfig({ ...defaultOffBase, legend: false });
    expect(pie.shadowRoot?.querySelector('.mc-legend')).toBeNull();
    expect(pie.resolveDimensions().margin).toEqual(defaultDims.margin);
    expect(getPieOuterRadius()).toBe(defaultRadius);

    // Even with a large explicit custom margin, toggling wrap with autoSize: false keeps legend origin fixed
    setBoxSize(container, 620, 420);
    setBoxSize(pie, 620, 420);
    const customMarginCfg = {
      ...pieEntry.createDefaultConfig('light'),
      margin: { top: 64, right: 80, bottom: 112, left: 80 },
      autoSize: false,
      animate: false
    };
    pie.setConfig({ ...customMarginCfg, legend: { enabled: true, position: 'bottom', wrap: true } });
    const customWrappedTransform = pie.shadowRoot
      ?.querySelector('.mc-legend')
      ?.getAttribute('transform');
    pie.setConfig({ ...customMarginCfg, legend: { enabled: true, position: 'bottom', wrap: false } });
    const customSingleTransform = pie.shadowRoot
      ?.querySelector('.mc-legend')
      ?.getAttribute('transform');
    expect(customSingleTransform).toBe(customWrappedTransform);
  });

  it('freezes pie size, center, root transform, and outer dimensions across ALL legend/title/control/container mutations when autoSize is turned off', () => {
    const pieEntry = CHART_CATALOG.find((item) => item.id === 'pie')!;
    const container = document.createElement('div');
    setBoxSize(container, 680, 420);
    document.body.appendChild(container);

    const pie = document.createElement('mc-pie-chart') as MCPieChart;
    setBoxSize(pie, 680, 420);
    container.appendChild(pie);

    const getPieGeometry = () => {
      const model = (
        pie as unknown as {
          _chartState?: {
            model?: { outerRadius?: number; cx?: number; cy?: number };
          };
        }
      )._chartState?.model;
      const dims = pie.resolveDimensions();
      const rootTransform = pie.shadowRoot
        ?.querySelector('.mc-chart-root')
        ?.getAttribute('transform');
      return {
        dims,
        rootTransform,
        outerRadius: model?.outerRadius ?? 0,
        svgCenterX: dims.margin.left + (model?.cx ?? 0),
        svgCenterY: dims.margin.top + (model?.cy ?? 0)
      };
    };

    const baseCfg = {
      ...pieEntry.createDefaultConfig('light'),
      autoSize: true,
      animate: false
    };

    // 1. Initial autoSize: true render (wrapped bottom legend)
    pie.setConfig({ ...baseCfg });
    const locked = getPieGeometry();

    // 2. Turn autoSize OFF: pie must not jolt or change size/position at all
    pie.setConfig({ ...baseCfg, autoSize: false });
    expect(getPieGeometry()).toEqual(locked);

    // 3. Move legend across ALL 4 sides (left, right, top, bottom) while autoSize is false:
    //    pie stays at the EXACT same SVG center and radius, and legend remains inside SVG bounds
    for (const pos of ['left', 'right', 'top', 'bottom'] as const) {
      pie.setConfig({
        ...baseCfg,
        autoSize: false,
        legend: { enabled: true, position: pos, wrap: true }
      });
      expect(getPieGeometry()).toEqual(locked);

      const legendEl = pie.shadowRoot?.querySelector('.mc-legend');
      expect(legendEl).not.toBeNull();
      const { x: lx, y: ly } = parseTranslate(legendEl?.getAttribute('transform') ?? null);
      const svgX = locked.dims.margin.left + lx;
      const svgY = locked.dims.margin.top + ly;
      expect(svgX).toBeGreaterThanOrEqual(0);
      expect(svgX).toBeLessThan(locked.dims.width);
      expect(svgY).toBeGreaterThanOrEqual(0);
      expect(svgY).toBeLessThan(locked.dims.height);

      // Toggling wrap on that side keeps BOTH pie AND legend anchor completely fixed
      const wrappedTransform = legendEl?.getAttribute('transform');
      pie.setConfig({
        ...baseCfg,
        autoSize: false,
        legend: { enabled: true, position: pos, wrap: false }
      });
      expect(getPieGeometry()).toEqual(locked);
      expect(pie.shadowRoot?.querySelector('.mc-legend')?.getAttribute('transform')).toBe(
        wrappedTransform
      );
    }

    // 4. Disable legend, change legend padding/fontSize, remove title, toggle view controls,
    //    and resize container CSS while autoSize is false -> NOTHING moves or resizes the pie
    setBoxSize(container, 440, 300);
    setBoxSize(pie, 440, 300);

    const staticMutations = [
      { ...baseCfg, autoSize: false, legend: { enabled: false } },
      { ...baseCfg, autoSize: false, legend: false },
      {
        ...baseCfg,
        autoSize: false,
        legend: { enabled: true, position: 'left' as const, padding: 24, fontSize: 14 }
      },
      { ...baseCfg, autoSize: false, title: undefined },
      {
        ...baseCfg,
        autoSize: false,
        view: { zoomable: true, pannable: true, showControls: false }
      },
      {
        ...baseCfg,
        autoSize: false,
        layers: pieEntry.defaultLayers.filter((l) => l !== 'legends')
      }
    ];
    for (const cfg of staticMutations) {
      pie.setConfig(cfg);
      expect(getPieGeometry()).toEqual(locked);
    }

    // 5. Turn autoSize back ON -> immediately adapts to the resized 440x300 container
    pie.setConfig({ ...baseCfg, autoSize: true, legend: { enabled: false } });
    const resumed = getPieGeometry();
    expect(resumed.dims.width).toBe(440);
    expect(resumed.dims.height).toBe(300);
  });

  it('syncs resolved margins into Studio Attributes & Config sliders and chart.config markup when re-enabling autoSize', () => {
    const root = document.createElement('div');
    document.body.appendChild(root);
    const pieEntry = CHART_CATALOG.find((item) => item.id === 'pie')!;
    renderChartDetailPage(root, pieEntry);

    const chart = root.querySelector('mc-pie-chart') as MCPieChart;
    const htmlEditor = root.querySelector<HTMLTextAreaElement>('#detail-html-preview')!;
    const autoSizeToggle = root.querySelector<HTMLInputElement>(
      '.attr-row[data-config-path="autoSize"] input[type="checkbox"]'
    )!;
    const legendPosSelect = root.querySelector<HTMLSelectElement>(
      '.attr-row[data-config-path="legend.position"] select'
    )!;
    const getMarginSlider = (side: 'top' | 'right' | 'bottom' | 'left') =>
      root.querySelector<HTMLInputElement>(
        `.attr-row[data-config-path="margin.${side}"] input[type="range"]`
      )!;
    const getMarginBadge = (side: 'top' | 'right' | 'bottom' | 'left') =>
      root.querySelector<HTMLElement>(
        `.attr-row[data-config-path="margin.${side}"] .attr-range-val`
      )!;

    // 1. Initial load reflects Pie's real resolved margin (not hardcoded 36/28/76/56)
    const initialMargin = chart.resolveDimensions().margin;
    expect(Number(getMarginSlider('left').value)).toBe(initialMargin.left);
    expect(Number(getMarginSlider('right').value)).toBe(initialMargin.right);
    expect(Number(getMarginSlider('bottom').value)).toBe(initialMargin.bottom);
    expect(htmlEditor.value).toContain(`left: ${initialMargin.left}`);

    // 2. Turn autoSize OFF, drag margin.left manually to 40, and move legend to 'left'
    autoSizeToggle.checked = false;
    autoSizeToggle.dispatchEvent(new Event('change'));

    const leftSlider = getMarginSlider('left');
    leftSlider.value = '40';
    leftSlider.dispatchEvent(new Event('input'));
    expect(chart.resolveDimensions().margin.left).toBe(40);
    expect(htmlEditor.value).toContain('left: 40');

    legendPosSelect.value = 'left';
    legendPosSelect.dispatchEvent(new Event('change'));
    // While autoSize is off, margin stays frozen at 40
    expect(chart.resolveDimensions().margin.left).toBe(40);

    // 3. Re-enable autoSize ON -> chart auto-expands margin.left for the left legend
    //    AND both Attributes & Config sliders + chart.config markup reflect the exact new margins
    autoSizeToggle.checked = true;
    autoSizeToggle.dispatchEvent(new Event('change'));

    const autoMargin = chart.resolveDimensions().margin;
    expect(autoMargin.left).toBeGreaterThanOrEqual(80 + 104);
    expect(autoMargin.bottom).toBe(20);
    for (const side of ['top', 'right', 'bottom', 'left'] as const) {
      expect(Number(getMarginSlider(side).value)).toBe(autoMargin[side]);
      expect(getMarginBadge(side).textContent).toBe(String(autoMargin[side]));
      expect(htmlEditor.value).toContain(`${side}: ${autoMargin[side]}`);
    }

    // 4. Editing an unrelated field in chart.config markup does not lock the previewed auto-margin
    htmlEditor.value = htmlEditor.value.replace(
      "title: 'Runtime Footprint'",
      "title: 'Updated Footprint'"
    );
    htmlEditor.dispatchEvent(new Event('input'));
    legendPosSelect.value = 'bottom';
    legendPosSelect.dispatchEvent(new Event('change'));
    const bottomAutoMargin = chart.resolveDimensions().margin;
    expect(bottomAutoMargin.left).toBe(80);
    expect(bottomAutoMargin.bottom).toBeGreaterThan(20);
    expect(Number(getMarginSlider('left').value)).toBe(80);
    expect(Number(getMarginSlider('bottom').value)).toBe(bottomAutoMargin.bottom);
    expect(htmlEditor.value).toContain(`left: 80`);
    expect(htmlEditor.value).toContain(`bottom: ${bottomAutoMargin.bottom}`);
  });
});
