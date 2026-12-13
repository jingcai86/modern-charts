import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import pkg from '../package.json';
import { baseChartStyles } from '../src/core/chart-styles';
import {
  VERSION,
  AnimationEngine,
  MOTION_PRESETS,
  MCLineChart,
  MCBarChart,
  MCAnimationLayer,
  MCAriaLayer,
  MCMarkerLayer,
  registerModernCharts
} from '../src/index';
import { SAMPLE_BAR_DATA, SAMPLE_LINE_DATA } from '../apps/testbed/fixtures/sample-data';

beforeAll(async () => {
  await registerModernCharts();
});

describe('modern-charts architecture & dependencies', () => {
  it('exports package version matching package.json and relies only on d3 and @chenglou/pretext', () => {
    expect(pkg.name).toBe('modern-charts');
    expect(VERSION).toBe(pkg.version);
    expect(VERSION).toMatch(/^\d+\.\d+\.\d+/);
    const runtimeDeps = Object.keys(pkg.dependencies).sort();
    expect(runtimeDeps).toEqual(['@chenglou/pretext', 'd3']);
  });

  it('registers all chart, layer, animation, aria, marker, presentation item, and label Web Components in customElements', () => {
    const expectedTags = [
      'mc-label',
      'mc-legend',
      'mc-tooltip',
      'mc-theme-layer',
      'mc-scale-layer',
      'mc-view-layer',
      'mc-animation-layer',
      'mc-animation',
      'mc-aria-layer',
      'mc-aria',
      'mc-marker-layer',
      'mc-marker',
      'mc-chart-layer',
      'mc-custom-layer',
      'mc-bar-item',
      'mc-line-item',
      'mc-point-item',
      'mc-arc-item',
      'mc-cell-item',
      'mc-radar-item',
      'mc-sankey-node-item',
      'mc-sankey-link-item',
      'mc-scatter-item',
      'mc-line-chart',
      'mc-bar-chart',
      'mc-pie-chart',
      'mc-heatmap-chart',
      'mc-radar-chart',
      'mc-sunburst-chart',
      'mc-sankey-chart',
      'mc-scatter-chart',
      'mc-treemap-chart',
      'mc-gauge-chart'
    ];
    for (const tag of expectedTags) {
      expect(customElements.get(tag)).toBeDefined();
    }
  });

  it('separates pure Model Layer computation from dumb Presentation Item components', () => {
    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    document.body.appendChild(bar);
    bar.config = {
      data: SAMPLE_BAR_DATA,
      width: 600,
      height: 360,
      indexBy: 'quarter',
      keys: ['Cloud', 'Edge']
    };

    const barItems = bar.shadowRoot?.querySelectorAll(
      '[data-item-component="mc-bar-item"]'
    );
    expect(barItems?.length).toBe(8);
  });
});

describe('Nivo-style Single Unified chart.config & Underlying Sub-Components', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('configures data, layers, theme, scales, view, animation, markers, label, and aria from a single chart.config and syncs sub-components underneath', () => {
    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    document.body.appendChild(bar);

    bar.config = {
      data: SAMPLE_BAR_DATA,
      width: 720,
      height: 400,
      title: 'Unified Config Spend Chart',
      indexBy: 'quarter',
      keys: ['Cloud', 'Edge'],
      groupMode: 'stacked',
      themeMode: 'dark',
      palette: 'material',
      xScale: { type: 'band', padding: 0.3 },
      yScale: { type: 'linear', min: 0, max: 500, stacked: true },
      view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 },
      animate: true,
      motionConfig: 'wobbly',
      markers: [
        {
          id: 'target-floor',
          type: 'line',
          axis: 'y',
          value: 150,
          label: 'Floor (150)',
          condition: 'below',
          matchStyle: { color: '#ef4444' }
        }
      ],
      labels: [{ target: 'all', renderMode: 'foreignObject' }],
      ariaLabel: 'Unified Bar Chart Accessible Name',
      barAriaLabel: (d) =>
        `Custom Bar ARIA: ${d.seriesId} in ${d.category} is $${d.value}K`,
      isFocusable: true
    };

    const subs = bar.getSubComponents();
    expect(subs.themeLayer).toBeInstanceOf(HTMLElement);
    expect(subs.scaleLayer).toBeInstanceOf(HTMLElement);
    expect(subs.viewLayer).toBeInstanceOf(HTMLElement);
    expect(subs.animationLayer).toBeInstanceOf(MCAnimationLayer);
    expect(subs.ariaLayer).toBeInstanceOf(MCAriaLayer);
    expect(subs.markerLayer).toBeInstanceOf(MCMarkerLayer);

    expect(subs.themeLayer?.getAttribute('mode')).toBe('dark');
    expect(subs.themeLayer?.getAttribute('palette')).toBe('material');
    expect(subs.scaleLayer?.getAttribute('y-max')).toBe('500');
    expect(subs.viewLayer?.getAttribute('max-zoom')).toBe('6');
    expect(subs.animationLayer?.getAttribute('preset')).toBe('wobbly');
    expect(subs.ariaLayer?.getAttribute('label')).toBe(
      'Unified Bar Chart Accessible Name'
    );
    expect(subs.markerLayer?.getMarkers().length).toBe(1);

    const bars = bar.shadowRoot?.querySelectorAll('.mc-bar-rect') ?? [];
    expect(bars.length).toBe(8);
    expect(bars[0].getAttribute('aria-label')).toBe(
      'Custom Bar ARIA: Cloud in Q1 is $142K'
    );
    expect(bars[0].getAttribute('data-animated')).toBe('true');
    expect(bars[0].getAttribute('data-animation-duration')).toBe(
      String(MOTION_PRESETS.wobbly.duration)
    );
    const foLabels =
      bar.shadowRoot?.querySelectorAll('.mc-label foreignObject') ?? [];
    expect(foLabels.length).toBeGreaterThan(0);

    // Switch to light mode via setConfig and verify SVG & theme switch cleanly
    bar.setConfig({ ...bar.config, themeMode: 'light' });
    expect(bar.resolveTheme().mode).toBe('light');
    expect(bar.resolveTheme().background).toBe('#ffffff');
    expect(subs.themeLayer?.getAttribute('mode')).toBe('light');
  });
});

describe('Dedicated <mc-animation-layer> & AnimationEngine', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('supports Nivo motionConfig presets and animates individual items across charts with stagger', () => {
    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    bar.innerHTML = `
      <mc-animation-layer preset="elastic" duration="820" stagger="45"></mc-animation-layer>
    `;
    document.body.appendChild(bar);
    bar.config = {
      data: SAMPLE_BAR_DATA,
      width: 600,
      height: 350,
      indexBy: 'quarter',
      keys: ['Cloud', 'Edge']
    };

    const rects = bar.shadowRoot?.querySelectorAll('.mc-bar-rect') ?? [];
    expect(rects.length).toBe(8);
    expect(rects[0].getAttribute('data-animated')).toBe('true');
    expect(rects[0].getAttribute('data-animation-type')).toBe('bar-vertical');
    expect(rects[0].getAttribute('data-animation-duration')).toBe('820');
    expect(rects[0].getAttribute('data-animation-delay')).toBe('0');
    expect(rects[1].getAttribute('data-animation-delay')).toBe('45');
    expect(rects[2].getAttribute('data-animation-delay')).toBe('90');

    bar.setConfig({ ...bar.config, animate: false });
    const staticRects = bar.shadowRoot?.querySelectorAll('.mc-bar-rect') ?? [];
    expect(staticRects[0].getAttribute('data-animated')).toBe('false');
  });

  it('syncs .mc-layer--entering reveal duration and easing CSS custom properties with AnimationConfig (Issue #319)', () => {
    expect(baseChartStyles).toContain('var(--mc-layer-reveal-duration, var(--_mc-layer-reveal-duration, 320ms))');
    expect(baseChartStyles).toContain('var(--mc-layer-reveal-easing, var(--_mc-layer-reveal-easing, cubic-bezier(0.22, 1, 0.36, 1)))');

    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    document.body.appendChild(bar);
    bar.config = {
      data: SAMPLE_BAR_DATA,
      width: 600,
      height: 350,
      indexBy: 'quarter',
      keys: ['Cloud', 'Edge'],
      motionConfig: { duration: 1200, easing: 'linear' }
    };

    const container = bar.shadowRoot?.querySelector('.mc-chart-container') as HTMLElement | null;
    expect(container).not.toBeNull();
    expect(container!.style.getPropertyValue('--_mc-layer-reveal-duration')).toBe('1200ms');
    expect(container!.style.getPropertyValue('--_mc-layer-reveal-easing')).toBe('linear');

    bar.setConfig({ ...bar.config, motionConfig: 'elastic' });
    expect(container!.style.getPropertyValue('--_mc-layer-reveal-duration')).toBe('820ms');
    expect(container!.style.getPropertyValue('--_mc-layer-reveal-easing')).toBe('cubic-bezier(0.22, 1.35, 0.36, 1)');

    bar.setConfig({ ...bar.config, animate: false });
    expect(container!.style.getPropertyValue('--_mc-layer-reveal-duration')).toBe('0ms');
  });
});

describe('autoSize explicit flag vs Container/Parent sizing', () => {
  it('uses container/parent dimensions when autoSize is false and responds to explicit autoSize flag', () => {
    const parent = document.createElement('div');
    Object.defineProperty(parent, 'clientWidth', {
      value: 780,
      configurable: true
    });
    Object.defineProperty(parent, 'clientHeight', {
      value: 420,
      configurable: true
    });
    document.body.appendChild(parent);

    const chart = document.createElement('mc-line-chart') as MCLineChart;
    parent.appendChild(chart);
    chart.data = SAMPLE_LINE_DATA;

    expect(chart.autoSize).toBe(false);
    const dims = chart.resolveDimensions();
    expect(dims.width).toBe(780);
    expect(dims.height).toBe(420);

    chart.autoSize = true;
    expect(chart.hasAttribute('auto-size')).toBe(true);

    chart.resize(900, 480);
    const resizedDims = chart.resolveDimensions();
    expect(resizedDims.width).toBe(900);
    expect(resizedDims.height).toBe(480);

    parent.remove();
  });
});
