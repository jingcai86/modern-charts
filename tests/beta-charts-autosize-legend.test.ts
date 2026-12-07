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
});
