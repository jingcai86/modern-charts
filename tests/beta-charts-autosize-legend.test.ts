import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  MCBaseChart,
  MCTreeChart,
  registerModernCharts
} from '../src/index';
import { CHART_CATALOG } from '../apps/studio/catalog';

const DYNAMIC_LEGEND_MARGIN_CHART_IDS = [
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

beforeAll(async () => {
  await registerModernCharts();
});

afterEach(() => {
  document.body.replaceChildren();
  FakeResizeObserver.instances = [];
  vi.unstubAllGlobals();
});

describe('Charts autoSize & legend layout reflow', () => {
  it.each(DYNAMIC_LEGEND_MARGIN_CHART_IDS)(
    '%s reclaims plot height when legend is disabled and keeps consistent margins when toggled back on',
    (chartId) => {
      const entry = CHART_CATALOG.find((item) => item.id === chartId)!;
      expect(entry).toBeDefined();

      const container = document.createElement('div');
      setBoxSize(container, 680, 420);
      document.body.appendChild(container);

      const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
      setBoxSize(chart, 680, 420);
      container.appendChild(chart);

      const baseCfg = {
        ...entry.createDefaultConfig('light'),
        autoSize: true,
        animate: false
      };

      // 1. Initial load (implicit default legend)
      chart.setConfig({ ...baseCfg });
      const initialDims = chart.resolveDimensions();
      expect(chart.shadowRoot?.querySelector('.mc-legend')).not.toBeNull();

      // 2. Disable legend via legend: { enabled: false }
      chart.setConfig({ ...baseCfg, legend: { enabled: false } });
      const legendOffDims = chart.resolveDimensions();
      expect(chart.shadowRoot?.querySelector('.mc-legend')).toBeNull();
      expect(legendOffDims.margin.bottom).toBeLessThan(initialDims.margin.bottom);
      expect(legendOffDims.innerHeight).toBeGreaterThan(initialDims.innerHeight);

      // 3. Disable legend via legend: false
      chart.setConfig({ ...baseCfg, legend: false });
      const legendBoolFalseDims = chart.resolveDimensions();
      expect(legendBoolFalseDims.margin.bottom).toBe(legendOffDims.margin.bottom);
      expect(legendBoolFalseDims.innerHeight).toBe(legendOffDims.innerHeight);

      // 4. Disable legend by removing 'legends' from active layers
      chart.setConfig({
        ...baseCfg,
        layers: entry.defaultLayers.filter((layer) => layer !== 'legends')
      });
      const layersNoLegendDims = chart.resolveDimensions();
      expect(layersNoLegendDims.margin.bottom).toBe(legendOffDims.margin.bottom);
      expect(layersNoLegendDims.innerHeight).toBe(legendOffDims.innerHeight);

      // 5. Re-enable legend explicitly: must match initial implicit legend exactly (no extra shrink)
      chart.setConfig({ ...baseCfg, legend: { enabled: true } });
      const reEnabledDims = chart.resolveDimensions();
      expect(reEnabledDims.margin).toEqual(initialDims.margin);
      expect(reEnabledDims.innerHeight).toBe(initialDims.innerHeight);

      // 6. Move legend to top: bottom margin must stay compact while top expands
      chart.setConfig({ ...baseCfg, legend: { enabled: true, position: 'top' } });
      const topLegendDims = chart.resolveDimensions();
      expect(topLegendDims.margin.bottom).toBe(legendOffDims.margin.bottom);
      expect(topLegendDims.margin.top).toBeGreaterThan(initialDims.margin.top);

      // Disabling a top legend reclaims the top margin too
      chart.setConfig({ ...baseCfg, legend: { enabled: false, position: 'top' } });
      const topLegendOffDims = chart.resolveDimensions();
      expect(topLegendOffDims.margin.top).toBe(initialDims.margin.top);
      expect(topLegendOffDims.innerHeight).toBe(legendOffDims.innerHeight);
    }
  );

  it.each(DYNAMIC_LEGEND_MARGIN_CHART_IDS)(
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

      // Resize container while legend is disabled -> chart auto-sizes cleanly
      setBoxSize(container, 460, 340);
      setBoxSize(chart, 460, 340);
      FakeResizeObserver.instances[FakeResizeObserver.instances.length - 1].trigger();
      expect(svg?.getAttribute('viewBox')).toBe('0 0 460 340');

      // Setting auto-size="false" attribute overrides prior config.autoSize = true and disconnects observer
      chart.setAttribute('auto-size', 'false');
      expect(chart.autoSize).toBe(false);
      expect(
        FakeResizeObserver.instances[FakeResizeObserver.instances.length - 1].observed.size
      ).toBe(0);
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
    expect(spanWithoutLegendOrControls).toBeGreaterThan(spanWithoutLegend + 18);

    // Leaf label "Core Runtime (+3)" should not be truncated on desktop widths
    const labelTexts = Array.from(
      chart.shadowRoot?.querySelectorAll('.mc-layer--labels text') ?? []
    ).map((el) => el.textContent?.trim() ?? '');
    expect(labelTexts).toContain('Core Runtime (+3)');
    expect(labelTexts).toContain('Platform');
  });
});
