import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  computeRadialBarChartModel,
  configureChartFeatures,
  MCRadialBarChart,
  registerModernCharts,
  type ChartRenderContext,
  type RadialBarGroup
} from '../src/index';
import { createDefaultTheme } from '../src/core/theme';
import { createChartI18n } from '../src/core/i18n';
import { RADIAL_BAR_CHART_ENTRY } from '../apps/studio/catalog/charts/radial-bar';
import {
  SAMPLE_RADIAL_BAR_DATA,
  SAMPLE_RADIAL_BAR_SINGLE_DATA
} from '../apps/testbed/fixtures/sample-data';
import { renderChartDetailPage } from '../apps/studio/pages/chart-detail';

const STACKED_DATA: RadialBarGroup[] = [
  {
    id: 'Supermarket',
    data: [
      { x: 'Vegetables', y: 100 },
      { x: 'Fruits', y: 50 },
      { x: 'Meat', y: 50 }
    ]
  },
  {
    id: 'Online',
    data: [
      { x: 'Vegetables', y: 200 },
      { x: 'Fruits', y: 100 },
      { x: 'Meat', y: 100 }
    ]
  }
];

function createStubContext(data: RadialBarGroup[]): ChartRenderContext<RadialBarGroup[]> {
  const theme = createDefaultTheme('light');
  return {
    chartType: 'radial-bar',
    data,
    width: 520,
    height: 400,
    innerWidth: 420,
    innerHeight: 300,
    margin: { top: 36, right: 48, bottom: 58, left: 48 },
    theme,
    i18n: createChartI18n(),
    config: { data }
  } as unknown as ChartRenderContext<RadialBarGroup[]>;
}

function mountRadialBar(config: Record<string, any>): MCRadialBarChart {
  const chart = document.createElement('mc-radial-bar-chart') as MCRadialBarChart;
  chart.config = {
    width: 540,
    height: 420,
    animate: false,
    data: STACKED_DATA,
    ...config
  };
  document.body.appendChild(chart);
  return chart;
}

beforeAll(async () => {
  await registerModernCharts({
    features: {
      tooltip: true,
      chartState: true,
      csvExport: true,
      selection: true,
      zoom: true
    }
  });
});

afterEach(() => {
  document.body.replaceChildren();
});

describe('<mc-radial-bar-chart> Nivo-style Radial Bar chart (Issue #209)', () => {
  it('computes exact common value scale math for stacked, grouped, and single-series modes', () => {
    // 1. Stacked mode with explicit maxValue: 400 over 0..270°
    const stackedModel = computeRadialBarChartModel(
      createStubContext(STACKED_DATA),
      {
        startAngle: 0,
        endAngle: 270,
        innerRadius: 0.3,
        padding: 0.28,
        padAngle: 0,
        groupMode: 'stacked',
        maxValue: 400
      }
    );

    expect(stackedModel.maxValue).toBe(400);
    expect(stackedModel.rings).toHaveLength(2);
    expect(stackedModel.arcs).toHaveLength(6);

    const fullSweepRad = (270 * Math.PI) / 180;
    const superVeg = stackedModel.arcs.find((a) => a.id === 'Supermarket.Vegetables')!;
    const superFruit = stackedModel.arcs.find((a) => a.id === 'Supermarket.Fruits')!;
    const onlineMeat = stackedModel.arcs.find((a) => a.id === 'Online.Meat')!;

    // Supermarket Vegetables: 0..100 of 400 -> 0..25% of 270°
    expect(superVeg.startAngle).toBeCloseTo(0, 6);
    expect(superVeg.endAngle).toBeCloseTo(fullSweepRad * 0.25, 6);
    expect(superVeg.percentage).toBeCloseTo(50, 4);

    // Supermarket Fruits continues where Vegetables ended: 100..150 of 400
    expect(superFruit.startAngle).toBeCloseTo(fullSweepRad * 0.25, 6);
    expect(superFruit.endAngle).toBeCloseTo(fullSweepRad * 0.375, 6);
    expect(superFruit.percentage).toBeCloseTo(25, 4);

    // Online total = 400 -> reaches exact endAngle (270°)
    expect(onlineMeat.endAngle).toBeCloseTo(fullSweepRad, 6);

    // Concentric rings: ring 0 sits inside ring 1 without overlap
    expect(stackedModel.rings[0].outerRadius).toBeLessThan(
      stackedModel.rings[1].innerRadius
    );

    // 2. Grouped mode subdivides each category ring into parallel sub-rings starting at startAngle
    const groupedModel = computeRadialBarChartModel(
      createStubContext(STACKED_DATA),
      {
        startAngle: 0,
        endAngle: 270,
        groupMode: 'grouped',
        maxValue: 200
      }
    );

    expect(groupedModel.maxValue).toBe(200);
    const superArcs = groupedModel.arcs.filter((a) => a.category === 'Supermarket');
    expect(superArcs).toHaveLength(3);
    for (const a of superArcs) {
      expect(a.startAngle).toBeCloseTo(0, 6);
    }
    // Parallel sub-rings sit at distinct radial intervals inside ring 0
    expect(superArcs[0].outerRadius).toBeLessThan(superArcs[1].innerRadius);
    expect(superArcs[1].outerRadius).toBeLessThan(superArcs[2].innerRadius);
    expect(superArcs[0].endAngle).toBeCloseTo(fullSweepRad * 0.5, 6); // 100 / 200

    // 3. Single-series data with auto maxValue ceiling >= max datum
    const singleModel = computeRadialBarChartModel(
      createStubContext(SAMPLE_RADIAL_BAR_SINGLE_DATA),
      {
        startAngle: 0,
        endAngle: 270,
        maxValue: 'auto'
      }
    );
    expect(singleModel.rings).toHaveLength(SAMPLE_RADIAL_BAR_SINGLE_DATA.length);
    expect(singleModel.arcs).toHaveLength(SAMPLE_RADIAL_BAR_SINGLE_DATA.length);
    expect(singleModel.maxValue).toBeGreaterThanOrEqual(95);
  });

  it('keeps rings and grouped arcs inside their assigned bands in compact plots', () => {
    const data = Array.from({ length: 12 }, (_, ring) => ({
      id: `Ring ${ring}`,
      data: Array.from({ length: 6 }, (_, series) => ({ x: `Series ${series}`, y: 10 }))
    }));
    const ctx = { ...createStubContext(data), innerWidth: 40, innerHeight: 40 };
    const model = computeRadialBarChartModel(ctx, { groupMode: 'grouped', innerRadius: 0.6 });
    expect(model.outerRadius).toBeLessThanOrEqual(20);
    for (const [index, ring] of model.rings.entries()) {
      const next = model.rings[index + 1];
      expect(ring.outerRadius).toBeLessThanOrEqual(next?.innerRadius ?? model.outerRadius + 1e-6);
      const arcs = model.arcs.filter((arc) => arc.ringIndex === index);
      expect(arcs).toHaveLength(6);
      arcs.forEach((arc, seriesIndex) => {
        expect(arc.outerRadius).toBeLessThanOrEqual(arcs[seriesIndex + 1]?.innerRadius ?? ring.outerRadius + 1e-6);
      });
    }
  });

  it('does not register fully clipped stacked segments as interactive items', () => {
    const chart = mountRadialBar({ maxValue: 120, endAngle: -270, padAngle: 5 });
    const arcs = Array.from(chart.shadowRoot!.querySelectorAll('.mc-radial-bar-arc'));
    expect(arcs.map((arc) => arc.getAttribute('data-id'))).toEqual([
      'Supermarket.Vegetables', 'Supermarket.Fruits', 'Online.Vegetables'
    ]);
    const model = computeRadialBarChartModel(createStubContext(STACKED_DATA), {
      maxValue: 120, endAngle: -270, padAngle: 5
    });
    expect(model.arcs[1].endAngle).toBeCloseTo(-1.5 * Math.PI);
    expect(model.arcs[1].value).toBe(50);
    expect(model.arcs[1].ringTotal).toBe(200);
  });

  it.each(['stacked', 'grouped'] as const)('omits unpaintable %s arcs when the sweep is zero', (groupMode) => {
    const chart = mountRadialBar({ groupMode, startAngle: 90, endAngle: 90 });
    expect(chart.shadowRoot!.querySelector('.mc-radial-bar-arc')).toBeNull();
  });

  it('respects startAngle, endAngle, padAngle, and full-circle 360° sweeps', () => {
    const padded = computeRadialBarChartModel(createStubContext(STACKED_DATA), {
      startAngle: -90,
      endAngle: 180,
      padAngle: 4,
      maxValue: 400
    });

    const superVeg = padded.arcs.find((a) => a.id === 'Supermarket.Vegetables')!;
    const superFruit = padded.arcs.find((a) => a.id === 'Supermarket.Fruits')!;
    const startRad = (-90 * Math.PI) / 180;
    const gapRad = (4 * Math.PI) / 180;

    // First segment starts flush with startAngle; gap between adjacent segments matches padAngle
    expect(superVeg.startAngle).toBeCloseTo(startRad, 6);
    expect(superFruit.startAngle - superVeg.endAngle).toBeCloseTo(gapRad, 4);

    // Full 360° circle uses <circle> for radial grid lines
    const fullChart = mountRadialBar({
      startAngle: 0,
      endAngle: 360,
      enableRadialGrid: true
    });
    const circles = fullChart.shadowRoot!.querySelectorAll('.mc-radial-bar-grid-ring');
    expect(circles.length).toBeGreaterThan(0);
    expect(circles[0].tagName.toLowerCase()).toBe('circle');
  });

  it('toggles tracks, radial grid, circular grid, value ticks, and labels cleanly', () => {
    const chart = mountRadialBar({
      enableTracks: true,
      trackColor: '#94a3b8',
      trackOpacity: 0.3,
      enableRadialGrid: true,
      enableCircularGrid: true,
      enableValueTicks: true,
      enableLabels: true
    });

    expect(chart.defaultLayers).toEqual([
      'grid',
      'tracks',
      'bars',
      'labels',
      'legends'
    ]);

    const root = chart.shadowRoot!;
    const tracks = root.querySelectorAll('.mc-radial-bar-track');
    expect(tracks).toHaveLength(2);
    expect(tracks[0].getAttribute('fill')).toBe('#94a3b8');
    expect(tracks[0].getAttribute('fill-opacity')).toBe('0.3');

    expect(root.querySelectorAll('.mc-radial-bar-grid-ring').length).toBeGreaterThan(0);
    expect(root.querySelectorAll('.mc-radial-bar-grid-spoke').length).toBeGreaterThan(0);
    expect(root.querySelectorAll('.mc-radial-bar-value-tick').length).toBeGreaterThan(0);
    expect(root.querySelectorAll('.mc-radial-bar-value-tick-label').length).toBeGreaterThan(0);
    expect(root.querySelectorAll('.mc-radial-bar-category-label')).toHaveLength(2);

    // Disable tracks, grids, ticks, and labels
    chart.config = {
      ...chart.config,
      enableTracks: false,
      enableRadialGrid: false,
      enableCircularGrid: false,
      enableValueTicks: false,
      enableLabels: false
    };

    expect(root.querySelectorAll('.mc-radial-bar-track')).toHaveLength(0);
    expect(root.querySelectorAll('.mc-radial-bar-grid-ring')).toHaveLength(0);
    expect(root.querySelectorAll('.mc-radial-bar-grid-spoke')).toHaveLength(0);
    expect(root.querySelectorAll('.mc-radial-bar-value-tick')).toHaveLength(0);
    expect(root.querySelectorAll('.mc-radial-bar-category-label')).toHaveLength(0);
  });

  it('renders interactive legends with series hover highlight and click/API visibility toggling', () => {
    const chart = mountRadialBar({ data: STACKED_DATA });
    const root = chart.shadowRoot!;

    const legendItems = Array.from(
      root.querySelectorAll<SVGGElement>('.mc-legend-item[data-legend-kind="series"]')
    );
    expect(legendItems.map((el) => el.getAttribute('data-legend-id'))).toEqual([
      'Vegetables',
      'Fruits',
      'Meat'
    ]);

    // Hovering 'Vegetables' highlights its arcs and dims other series
    legendItems[0].dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    const vegArcs = Array.from(
      root.querySelectorAll<SVGPathElement>('.mc-radial-bar-arc[data-series-id="Vegetables"]')
    );
    const fruitArcs = Array.from(
      root.querySelectorAll<SVGPathElement>('.mc-radial-bar-arc[data-series-id="Fruits"]')
    );
    expect(vegArcs.every((el) => el.getAttribute('data-focus-state') === 'active')).toBe(true);
    expect(fruitArcs.every((el) => el.getAttribute('data-focus-state') === 'dimmed')).toBe(true);

    legendItems[0].dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
    expect(fruitArcs.every((el) => !el.hasAttribute('data-focus-state'))).toBe(true);

    // Clicking 'Fruits' hides Fruits arcs while keeping legend entry toggleable
    legendItems[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(chart.hiddenSeries).toEqual(['Fruits']);
    expect(
      root.querySelectorAll('.mc-radial-bar-arc[data-series-id="Fruits"]')
    ).toHaveLength(0);
    expect(root.querySelectorAll('.mc-radial-bar-arc')).toHaveLength(4);
    const hiddenLegend = root.querySelector(
      '.mc-legend-item[data-legend-id="Fruits"]'
    )!;
    expect(hiddenLegend.getAttribute('data-hidden')).toBe('true');
    expect(hiddenLegend.getAttribute('aria-pressed')).toBe('false');

    // Clicking again restores Fruits
    hiddenLegend.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(chart.hiddenSeries).toEqual([]);
    expect(root.querySelectorAll('.mc-radial-bar-arc')).toHaveLength(6);

    // Programmatic toggleSeries / showAllSeries
    chart.toggleSeries('Meat');
    expect(chart.hiddenSeries).toEqual(['Meat']);
    chart.showAllSeries();
    expect(chart.hiddenSeries).toEqual([]);
  });

  it('shows tooltips with category, series, value, and ring share percentage', () => {
    const chart = mountRadialBar({ data: STACKED_DATA });
    const tooltipEvents: any[] = [];
    chart.addEventListener('mc-tooltip-show', (e: Event) => {
      tooltipEvents.push((e as CustomEvent).detail);
    });

    const arc = chart.shadowRoot!.querySelector<SVGPathElement>(
      '.mc-radial-bar-arc[data-id="Supermarket.Vegetables"]'
    )!;
    expect(arc).not.toBeNull();
    arc.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 180, clientY: 140 })
    );

    expect(tooltipEvents).toHaveLength(1);
    expect(tooltipEvents[0].title).toBe('Supermarket');
    expect(tooltipEvents[0].label).toBe('Vegetables');
    expect(tooltipEvents[0].category).toBe('Supermarket');
    expect(tooltipEvents[0].seriesId).toBe('Vegetables');
    expect(tooltipEvents[0].value).toBe(100);
    expect(tooltipEvents[0].percentage).toBeCloseTo(50, 2);
    expect(tooltipEvents[0].formattedValue).toContain('100');
    expect(tooltipEvents[0].formattedValue).toContain('50.0%');

    const hideSpy = vi.fn();
    chart.addEventListener('mc-tooltip-hide', hideSpy);
    arc.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
    expect(hideSpy).toHaveBeenCalledOnce();
  });

  it('decorates ARIA radial-bar-arc items with keyboard navigation and supports item selection', async () => {
    await configureChartFeatures({ features: { selection: true } });
    const chart = mountRadialBar({
      data: STACKED_DATA,
      selection: { enabled: true, mode: 'multiple' }
    });

    const arcs = Array.from(
      chart.shadowRoot!.querySelectorAll<SVGPathElement>('.mc-radial-bar-arc')
    );
    expect(arcs).toHaveLength(6);

    const first = arcs[0];
    expect(first.getAttribute('data-aria-item-type')).toBe('radial-bar-arc');
    expect(first.getAttribute('role')).toBe('graphics-symbol');
    expect(first.getAttribute('aria-roledescription')).toBe('radial bar');
    expect(first.getAttribute('aria-label')).toContain('Vegetables');
    expect(first.getAttribute('aria-label')).toContain('Supermarket');
    expect(first.getAttribute('tabindex')).toBe('0');

    // Keyboard navigation & focus
    const focusSpy = vi.fn();
    chart.addEventListener('mc-aria-focus', focusSpy);
    first.focus();
    first.dispatchEvent(new FocusEvent('focus', { bubbles: false }));
    expect(focusSpy).toHaveBeenCalled();

    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(chart.shadowRoot!.activeElement).toBe(arcs[1]);

    // Item selection via pointer click
    first.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    arcs[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(chart.selectedIds).toEqual([
      'Supermarket.Vegetables',
      'Supermarket.Fruits'
    ]);
  });

  it('exports RFC 4180 CSV with category,series,value columns', async () => {
    await configureChartFeatures({ features: { csvExport: true } });
    const chart = mountRadialBar({ data: STACKED_DATA });
    const csv = chart.toCsv();
    const lines = csv.trim().split('\n');
    expect(lines[0]).toBe('category,series,value');
    expect(lines[1]).toBe('Supermarket,Vegetables,100');
    expect(lines[2]).toBe('Supermarket,Fruits,50');
    expect(lines[lines.length - 1]).toBe('Online,Meat,100');
  });

  it('reuses keyed bar wrapper groups during data transitions (joinChartItems)', () => {
    const chart = mountRadialBar({
      data: STACKED_DATA,
      animate: false
    });
    const firstArcBefore = chart.shadowRoot!.querySelector<SVGPathElement>(
      '.mc-radial-bar-arc[data-id="Supermarket.Vegetables"]'
    )!;
    const wrapperBefore = firstArcBefore.parentElement;
    const dBefore = firstArcBefore.getAttribute('d');

    const updatedData: RadialBarGroup[] = [
      {
        id: 'Supermarket',
        data: [
          { x: 'Vegetables', y: 240 },
          { x: 'Fruits', y: 60 },
          { x: 'Meat', y: 40 }
        ]
      },
      {
        id: 'Online',
        data: [
          { x: 'Vegetables', y: 120 },
          { x: 'Fruits', y: 80 },
          { x: 'Meat', y: 60 }
        ]
      }
    ];
    chart.data = updatedData;

    const firstArcAfter = chart.shadowRoot!.querySelector<SVGPathElement>(
      '.mc-radial-bar-arc[data-id="Supermarket.Vegetables"]'
    )!;
    expect(firstArcAfter.parentElement).toBe(wrapperBefore);
    expect(firstArcAfter.getAttribute('d')).not.toBe(dBefore);
  });

  it('supports Studio Single-Series, Stacked, and Grouped preset toolbar switching', () => {
    const root = document.createElement('main');
    document.body.appendChild(root);

    const chart = renderChartDetailPage(root, RADIAL_BAR_CHART_ENTRY) as MCRadialBarChart;
    expect(chart.tagName.toLowerCase()).toBe('mc-radial-bar-chart');

    const singleBtn = root.querySelector<HTMLButtonElement>(
      '[data-radial-bar-preset="single"]'
    )!;
    const stackedBtn = root.querySelector<HTMLButtonElement>(
      '[data-radial-bar-preset="stacked"]'
    )!;
    const groupedBtn = root.querySelector<HTMLButtonElement>(
      '[data-radial-bar-preset="grouped"]'
    )!;

    expect(singleBtn).not.toBeNull();
    expect(stackedBtn).not.toBeNull();
    expect(groupedBtn).not.toBeNull();
    expect(stackedBtn.getAttribute('aria-pressed')).toBe('true');

    // Switch to Single-Series
    singleBtn.click();
    expect(singleBtn.getAttribute('aria-pressed')).toBe('true');
    expect(stackedBtn.getAttribute('aria-pressed')).toBe('false');
    expect(
      chart.shadowRoot!.querySelectorAll('[data-item-component="mc-radial-bar-item"]')
    ).toHaveLength(SAMPLE_RADIAL_BAR_SINGLE_DATA.length);
    expect(chart.data).toEqual(SAMPLE_RADIAL_BAR_SINGLE_DATA);

    // Switch to Grouped
    groupedBtn.click();
    expect(groupedBtn.getAttribute('aria-pressed')).toBe('true');
    expect(chart.groupMode).toBe('grouped');
    expect(
      chart.shadowRoot!.querySelectorAll('[data-item-component="mc-radial-bar-item"]')
    ).toHaveLength(
      SAMPLE_RADIAL_BAR_DATA.reduce((sum, g) => sum + g.data.length, 0)
    );

    // Switch back to Stacked
    stackedBtn.click();
    expect(stackedBtn.getAttribute('aria-pressed')).toBe('true');
    expect(chart.groupMode).toBe('stacked');
  });
});
