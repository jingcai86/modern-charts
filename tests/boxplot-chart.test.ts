import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MCBoxplotChart,
  configureChartFeatures,
  extractChartCsvData,
  registerModernCharts,
  type BoxplotDatum,
  type ChartEventPayload,
  type TooltipPayload
} from '../src/index';
import {
  SAMPLE_BOXPLOT_DATA,
  generateRandomDataForChart
} from '../apps/testbed/fixtures/sample-data';

registerModernCharts();

const DISTRIBUTION_DATA: BoxplotDatum[] = [
  {
    category: 'Gateway',
    min: 18,
    q1: 32,
    median: 46,
    q3: 64,
    max: 92,
    outliers: [118, 134]
  },
  {
    category: 'Auth',
    min: 12,
    q1: 24,
    median: 35,
    q3: 51,
    max: 76,
    outliers: [104]
  },
  {
    category: 'Search',
    min: 28,
    q1: 48,
    median: 68,
    q3: 94,
    max: 128,
    outliers: [12, 156]
  },
  {
    category: 'Checkout',
    min: 22,
    q1: 38,
    median: 54,
    q3: 75,
    max: 108
  }
];

function createBoxplotChart(config: Record<string, any> = {}): MCBoxplotChart {
  const el = document.createElement('mc-boxplot-chart') as MCBoxplotChart;
  document.body.appendChild(el);
  el.config = {
    data: DISTRIBUTION_DATA,
    width: 680,
    height: 380,
    animate: false,
    ...config
  };
  return el;
}

describe('<mc-boxplot-chart> Box Plot chart (Issue #217)', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    configureChartFeatures({
      selection: true,
      tooltip: true,
      chartState: true,
      csvExport: true,
      zoom: true
    });
  });

  it('renders vertical box plots with whiskers, end caps, IQR boxes, median lines, and outliers', () => {
    const chart = createBoxplotChart();
    const items = chart.shadowRoot?.querySelectorAll<SVGGElement>('.mc-boxplot-item');
    const boxes = chart.shadowRoot?.querySelectorAll<SVGRectElement>('.mc-boxplot-box');
    const medians = chart.shadowRoot?.querySelectorAll<SVGLineElement>('.mc-boxplot-median');
    const lowerStems = chart.shadowRoot?.querySelectorAll<SVGLineElement>('.mc-boxplot-whisker-lower');
    const upperStems = chart.shadowRoot?.querySelectorAll<SVGLineElement>('.mc-boxplot-whisker-upper');
    const lowerCaps = chart.shadowRoot?.querySelectorAll<SVGLineElement>('.mc-boxplot-cap-lower');
    const upperCaps = chart.shadowRoot?.querySelectorAll<SVGLineElement>('.mc-boxplot-cap-upper');
    const outliers = chart.shadowRoot?.querySelectorAll<SVGCircleElement>('.mc-boxplot-outlier');
    const legends = chart.shadowRoot?.querySelectorAll('.mc-legend-item');

    expect(chart.defaultLayers).toEqual([
      'grid',
      'axes',
      'boxes',
      'outliers',
      'markers',
      'labels',
      'legends'
    ]);
    expect(items?.length).toBe(4);
    expect(boxes?.length).toBe(4);
    expect(medians?.length).toBe(4);
    expect(lowerStems?.length).toBe(4);
    expect(upperStems?.length).toBe(4);
    expect(lowerCaps?.length).toBe(4);
    expect(upperCaps?.length).toBe(4);
    expect(outliers?.length).toBe(5);
    expect(legends?.length).toBe(4);

    // Verify vertical geometry: upper cap <= box top <= median <= box bottom <= lower cap (SVG Y grows downward)
    items?.forEach((item) => {
      expect(item.getAttribute('data-layout')).toBe('vertical');
      const box = item.querySelector<SVGRectElement>('.mc-boxplot-box')!;
      const median = item.querySelector<SVGLineElement>('.mc-boxplot-median')!;
      const upCap = item.querySelector<SVGLineElement>('.mc-boxplot-cap-upper')!;
      const lowCap = item.querySelector<SVGLineElement>('.mc-boxplot-cap-lower')!;

      const boxY = Number(box.getAttribute('y'));
      const boxH = Number(box.getAttribute('height'));
      const medY = Number(median.getAttribute('y1'));
      const upY = Number(upCap.getAttribute('y1'));
      const lowY = Number(lowCap.getAttribute('y1'));

      expect(upY).toBeLessThanOrEqual(boxY + 0.01);
      expect(medY).toBeGreaterThanOrEqual(boxY - 0.01);
      expect(medY).toBeLessThanOrEqual(boxY + boxH + 0.01);
      expect(lowY).toBeGreaterThanOrEqual(boxY + boxH - 0.01);
      expect(Number(median.getAttribute('y2'))).toBeCloseTo(medY, 3);
    });
  });

  it('renders horizontal layout with swapped axes and horizontal whisker/box/median geometry', () => {
    const chart = createBoxplotChart({ layout: 'horizontal' });
    const items = chart.shadowRoot?.querySelectorAll<SVGGElement>('.mc-boxplot-item');
    const xGridLines = chart.shadowRoot?.querySelectorAll('.mc-grid-line--x');
    const yGridLines = chart.shadowRoot?.querySelectorAll('.mc-grid-line--y');

    expect(items?.length).toBe(4);
    expect(xGridLines?.length).toBeGreaterThan(0);
    expect(yGridLines?.length).toBe(0);

    items?.forEach((item) => {
      expect(item.getAttribute('data-layout')).toBe('horizontal');
      const box = item.querySelector<SVGRectElement>('.mc-boxplot-box')!;
      const median = item.querySelector<SVGLineElement>('.mc-boxplot-median')!;
      const lowCap = item.querySelector<SVGLineElement>('.mc-boxplot-cap-lower')!;
      const upCap = item.querySelector<SVGLineElement>('.mc-boxplot-cap-upper')!;

      const boxX = Number(box.getAttribute('x'));
      const boxW = Number(box.getAttribute('width'));
      const medX = Number(median.getAttribute('x1'));
      const lowX = Number(lowCap.getAttribute('x1'));
      const upX = Number(upCap.getAttribute('x1'));

      // Horizontal value axis increases left-to-right: lower cap <= boxX <= median <= boxX + boxW <= upper cap
      expect(lowX).toBeLessThanOrEqual(boxX + 0.01);
      expect(medX).toBeGreaterThanOrEqual(boxX - 0.01);
      expect(medX).toBeLessThanOrEqual(boxX + boxW + 0.01);
      expect(upX).toBeGreaterThanOrEqual(boxX + boxW - 0.01);
      expect(Number(median.getAttribute('x2'))).toBeCloseTo(medX, 3);
    });
  });

  it('toggles outlier visibility and configures outlier radius, box opacity, border, and median labels', () => {
    const chart = createBoxplotChart({
      showOutliers: true,
      outlierRadius: 6,
      boxFillOpacity: 0.5,
      boxBorderWidth: 2.5,
      borderRadius: 6,
      enableLabels: true
    });

    const outlierCircles = chart.shadowRoot?.querySelectorAll<SVGCircleElement>('.mc-boxplot-outlier');
    expect(outlierCircles?.length).toBe(5);
    expect(outlierCircles?.[0].getAttribute('r')).toBe('6');

    const firstBox = chart.shadowRoot?.querySelector<SVGRectElement>('.mc-boxplot-box')!;
    expect(firstBox.getAttribute('fill-opacity')).toBe('0.5');
    expect(firstBox.getAttribute('stroke-width')).toBe('2.5');
    expect(firstBox.getAttribute('rx')).toBe('6');

    const valueLabels = chart.shadowRoot?.querySelectorAll(
      'g[data-layer-name="labels"] .mc-label'
    );
    expect(valueLabels?.length).toBe(4);

    // Disable outliers
    chart.showOutliers = false;
    expect(chart.shadowRoot?.querySelectorAll('.mc-boxplot-outlier').length).toBe(0);
  });

  it('shows full distribution summary tooltip on boxes and dedicated outlier tooltip on outlier points', () => {
    const tooltips: TooltipPayload[] = [];
    const boxEvents: ChartEventPayload[] = [];
    const outlierEvents: ChartEventPayload[] = [];
    const chart = createBoxplotChart();

    chart.addEventListener('mc-tooltip-show', (e) => {
      tooltips.push((e as CustomEvent<TooltipPayload>).detail);
    });
    chart.on('boxplotBox:click', (ev) => boxEvents.push(ev));
    chart.on('boxplotOutlier:click', (ev) => outlierEvents.push(ev));

    const firstBox = chart.shadowRoot?.querySelector<SVGGElement>('.mc-boxplot-item')!;
    firstBox.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 160, clientY: 140 })
    );

    expect(tooltips).toHaveLength(1);
    expect(tooltips[0].title).toBe('Gateway');
    expect(tooltips[0].items?.map((i) => i.id)).toEqual([
      'max',
      'q3',
      'median',
      'q1',
      'min',
      'iqr',
      'outliers'
    ]);
    expect(tooltips[0].items?.map((i) => i.value)).toEqual([92, 64, 46, 32, 18, 32, 2]);
    expect(tooltips[0].datum).toMatchObject({
      category: 'Gateway',
      min: 18,
      q1: 32,
      median: 46,
      q3: 64,
      max: 92,
      iqr: 32,
      outlierCount: 2
    });

    firstBox.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(boxEvents).toHaveLength(1);
    expect(boxEvents[0].target).toBe('boxplotBox');

    // Hover and click an individual outlier point
    const firstOutlier = chart.shadowRoot?.querySelector<SVGCircleElement>('.mc-boxplot-outlier')!;
    firstOutlier.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 160, clientY: 80 })
    );

    expect(tooltips).toHaveLength(2);
    expect(tooltips[1].title).toBe('Gateway — Outlier');
    expect(tooltips[1].value).toBe(118);
    expect(tooltips[1].badge).toBe('Above Upper Whisker');

    firstOutlier.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(outlierEvents).toHaveLength(1);
    expect(outlierEvents[0].target).toBe('boxplotOutlier');
    expect(outlierEvents[0].data).toMatchObject({
      category: 'Gateway',
      value: 118,
      isAbove: true
    });
  });

  it('supports ARIA distribution labels, keyboard focus, markers/thresholds, item selection, and CSV export', () => {
    const onSelect = vi.fn();
    const chart = createBoxplotChart({
      selectable: true,
      selectionMode: 'multiple',
      onSelectionChange: onSelect,
      markers: [
        {
          id: 'slo-p50',
          type: 'line',
          axis: 'y',
          value: 60,
          label: 'SLO 60ms',
          condition: 'above'
        }
      ]
    });

    const boxes = chart.shadowRoot?.querySelectorAll<SVGGElement>('.mc-boxplot-item')!;
    const firstBox = boxes[0];
    expect(firstBox.getAttribute('aria-roledescription')).toBe('box plot');
    expect(firstBox.getAttribute('aria-label')).toContain('Min 18');
    expect(firstBox.getAttribute('aria-label')).toContain('Q1 32');
    expect(firstBox.getAttribute('aria-label')).toContain('Median 46');
    expect(firstBox.getAttribute('aria-label')).toContain('Q3 64');
    expect(firstBox.getAttribute('aria-label')).toContain('Max 92');
    expect(firstBox.getAttribute('aria-label')).toContain('2 outliers');
    expect(firstBox.getAttribute('tabindex')).toBe('0');

    const firstOutlier = chart.shadowRoot?.querySelector<SVGCircleElement>('.mc-boxplot-outlier')!;
    expect(firstOutlier.getAttribute('aria-roledescription')).toBe('box plot outlier');
    expect(firstOutlier.getAttribute('tabindex')).toBe('0');

    // Search median is 68 (above 60ms SLO threshold)
    expect(boxes[2].getAttribute('data-threshold-matched')).toBe('true');

    // Select both a box and an outlier
    firstBox.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    firstOutlier.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(chart.selectedIds).toEqual(['Gateway', 'Gateway::outlier-0']);

    // CSV export includes category,min,q1,median,q3,max,outliers
    const csvExtracted = extractChartCsvData('boxplot', DISTRIBUTION_DATA);
    expect(csvExtracted.defaultColumns).toEqual([
      'category',
      'min',
      'q1',
      'median',
      'q3',
      'max',
      'outliers'
    ]);
    expect(csvExtracted.rows).toHaveLength(4);
    expect(csvExtracted.rows[0].outliers).toBe('118; 134');
    expect(csvExtracted.rows[3].outliers).toBe('');

    const csvText = chart.toCsv();
    expect(csvText).toContain('category,min,q1,median,q3,max,outliers');
    expect(csvText).toContain('Gateway,18,32,46,64,92,118; 134');
  });

  it('supports keyed data transitions, empty state, and static non-interactive mode', () => {
    const chart = createBoxplotChart({
      animate: true,
      motionConfig: { enabled: true, duration: 150 }
    });
    expect(chart.shadowRoot?.querySelectorAll('.mc-boxplot-item').length).toBe(4);

    // Removing categories triggers exit transitions
    chart.data = DISTRIBUTION_DATA.slice(0, 2);
    expect(
      chart.shadowRoot?.querySelectorAll('[data-item-transition="exit"]').length
    ).toBeGreaterThan(0);

    // Empty data triggers empty state
    chart.config = { ...chart.config, data: [] };
    expect(chart.chartState).toBe('empty');

    // Static non-interactive mode removes tabindex from boxes & outliers
    chart.config = { ...chart.config, data: DISTRIBUTION_DATA, isInteractive: false };
    expect(chart.chartState).toBe('ready');
    const firstBox = chart.shadowRoot?.querySelector<SVGGElement>('.mc-boxplot-item');
    const firstOutlier = chart.shadowRoot?.querySelector<SVGCircleElement>('.mc-boxplot-outlier');
    expect(firstBox?.hasAttribute('tabindex')).toBe(false);
    expect(firstOutlier?.hasAttribute('tabindex')).toBe(false);
  });

  it('keeps repeated category names and suffixed category names in separate bands', () => {
    const chart = createBoxplotChart({
      data: [
        { ...DISTRIBUTION_DATA[0], category: 'Service' },
        { ...DISTRIBUTION_DATA[1], category: 'Service' },
        { ...DISTRIBUTION_DATA[2], category: 'Service#2' },
        { ...DISTRIBUTION_DATA[3], category: 'Service::outlier-0' }
      ]
    });
    const items = [...chart.shadowRoot!.querySelectorAll('.mc-boxplot-item')];
    const ids = items.map((item) => item.getAttribute('data-box-id'));
    const positions = items.map((item) =>
      item.querySelector('.mc-boxplot-box')?.getAttribute('x')
    );
    const outlierIds = [...chart.shadowRoot!.querySelectorAll('.mc-boxplot-outlier')]
      .map((item) => item.getAttribute('data-outlier-id'));

    expect(new Set(ids).size).toBe(4);
    expect(new Set(positions).size).toBe(4);
    expect(new Set([...ids, ...outlierIds]).size).toBe(ids.length + outlierIds.length);
  });

  it.each(['vertical', 'horizontal'])(
    'fits small positive values in the %s automatic log scale',
    (layout) => {
      const chart = createBoxplotChart({
        data: [{
          category: 'Microseconds',
          min: 1e-7,
          q1: 2e-7,
          median: 4e-7,
          q3: 7e-7,
          max: 2e-6
        }],
        layout,
        ...(layout === 'horizontal'
          ? { xScale: { type: 'log' } }
          : { yScale: { type: 'log' } })
      });
      const cap = chart.shadowRoot!.querySelector('.mc-boxplot-cap-lower')!;
      const { innerWidth, innerHeight } = chart.resolveDimensions();
      const position = Number(cap.getAttribute(layout === 'horizontal' ? 'x1' : 'y1'));

      expect(position).toBeGreaterThanOrEqual(-0.01);
      expect(position).toBeLessThanOrEqual(
        (layout === 'horizontal' ? innerWidth : innerHeight) + 0.01
      );
    }
  );

  it('switches between vertical and horizontal orientations using the exact same sample dataset and validates randomizer output', () => {
    const chart = document.createElement('mc-boxplot-chart') as MCBoxplotChart;
    chart.config = {
      data: structuredClone(SAMPLE_BOXPLOT_DATA),
      layout: 'vertical',
      width: 640,
      height: 400,
      animate: false
    };
    document.body.appendChild(chart);

    expect(chart.layout).toBe('vertical');
    const initialDataSnapshot = structuredClone(chart.data);
    expect(chart.shadowRoot?.querySelectorAll('.mc-boxplot-item').length).toBe(
      SAMPLE_BOXPLOT_DATA.length
    );

    chart.config = { ...chart.config, layout: 'horizontal' };
    expect(chart.layout).toBe('horizontal');
    expect(chart.data).toEqual(initialDataSnapshot);
    expect(
      chart.shadowRoot?.querySelector('.mc-boxplot-item')?.getAttribute('data-layout')
    ).toBe('horizontal');

    chart.config = { ...chart.config, layout: 'vertical' };
    expect(chart.layout).toBe('vertical');
    expect(chart.data).toEqual(initialDataSnapshot);
    expect(
      chart.shadowRoot?.querySelector('.mc-boxplot-item')?.getAttribute('data-layout')
    ).toBe('vertical');

    // Randomizer produces valid ordered five-number summaries
    const randomized = generateRandomDataForChart(
      'boxplot',
      SAMPLE_BOXPLOT_DATA
    ) as BoxplotDatum[];
    expect(randomized).toHaveLength(SAMPLE_BOXPLOT_DATA.length);
    for (const row of randomized) {
      expect(row.min).toBeLessThanOrEqual(row.q1);
      expect(row.q1).toBeLessThanOrEqual(row.median);
      expect(row.median).toBeLessThanOrEqual(row.q3);
      expect(row.q3).toBeLessThanOrEqual(row.max);
    }
  });

  it('normalizes inverted five-number summaries so the box never renders inverted (#366)', () => {
    let model: any;
    const chart = document.createElement('mc-boxplot-chart') as MCBoxplotChart;
    document.body.appendChild(chart);
    chart.config = {
      width: 640,
      height: 360,
      animate: false,
      data: [{ category: 'Swapped', min: 9, q1: 7, median: 6, q3: 4, max: 1 }],
      layers: [
        'boxes',
        (ctx: any) => {
          model = ctx.state.model;
        }
      ]
    } as any;
    expect(model.boxes).toHaveLength(1);
    const [box] = model.boxes;
    // The five values are re-sorted onto their slots: 1, 4, 6, 7, 9.
    expect([box.min, box.q1, box.median, box.q3, box.max]).toEqual([1, 4, 6, 7, 9]);
    expect(box.min).toBeLessThanOrEqual(box.q1);
    expect(box.q1).toBeLessThanOrEqual(box.median);
    expect(box.median).toBeLessThanOrEqual(box.q3);
    expect(box.q3).toBeLessThanOrEqual(box.max);
    expect(box.iqr).toBe(3);
  });

  it('leaves well-formed five-number summaries untouched (#366)', () => {
    let model: any;
    const chart = document.createElement('mc-boxplot-chart') as MCBoxplotChart;
    document.body.appendChild(chart);
    chart.config = {
      width: 640,
      height: 360,
      animate: false,
      data: [{ category: 'Ordered', min: 18, q1: 32, median: 46, q3: 64, max: 92 }],
      layers: [
        'boxes',
        (ctx: any) => {
          model = ctx.state.model;
        }
      ]
    } as any;
    const [box] = model.boxes;
    expect([box.min, box.q1, box.median, box.q3, box.max]).toEqual([18, 32, 46, 64, 92]);
    expect(box.iqr).toBe(32);
  });
});
