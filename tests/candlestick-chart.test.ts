import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MCCandlestickChart,
  configureChartFeatures,
  extractChartCsvData,
  registerModernCharts,
  type CandlestickDatum,
  type ChartEventPayload,
  type TooltipPayload
} from '../src/index';
import { CANDLESTICK_CHART_ENTRY } from '../apps/studio/catalog/charts/candlestick';
import { renderChartDetailPage } from '../apps/studio/pages/chart-detail/index';
import {
  SAMPLE_CANDLESTICK_DATA,
  generateRandomDataForChart
} from '../apps/testbed/fixtures/sample-data';

registerModernCharts();

const OHLC_DATA: CandlestickDatum[] = [
  { date: 'Day 1', open: 100, high: 112, low: 96, close: 108, volume: 1200 },
  { date: 'Day 2', open: 108, high: 110, low: 98, close: 101, volume: 950 },
  { date: 'Day 3', open: 101, high: 106, low: 99, close: 101, volume: 780 },
  { date: 'Day 4', open: 101, high: 118, low: 100, close: 115, volume: 1640 }
];

function createCandlestickChart(config: Record<string, any> = {}): MCCandlestickChart {
  const el = document.createElement('mc-candlestick-chart') as MCCandlestickChart;
  document.body.appendChild(el);
  el.config = {
    data: OHLC_DATA,
    width: 640,
    height: 360,
    animate: false,
    ...config
  };
  return el;
}

describe('<mc-candlestick-chart> OHLC Candlestick chart (Issue #205)', () => {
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

  it('draws candle bodies from open/close and wicks from low/high with exact geometry', () => {
    const chart = createCandlestickChart();
    const items = chart.shadowRoot?.querySelectorAll<SVGGElement>('.mc-candlestick-item');
    const wicks = chart.shadowRoot?.querySelectorAll<SVGLineElement>('.mc-candlestick-wick');
    const bodies = chart.shadowRoot?.querySelectorAll<SVGRectElement>('.mc-candlestick-body');
    const legends = chart.shadowRoot?.querySelectorAll('.mc-legend-item');

    expect(items?.length).toBe(4);
    expect(wicks?.length).toBe(4);
    expect(bodies?.length).toBe(4);
    expect(legends?.length).toBe(2);
    expect(chart.defaultLayers).toEqual(['grid', 'axes', 'candles', 'markers', 'legends']);

    // Verify directions: Day 1 up, Day 2 down, Day 3 neutral (doji), Day 4 up
    expect(items?.[0].getAttribute('data-direction')).toBe('up');
    expect(items?.[1].getAttribute('data-direction')).toBe('down');
    expect(items?.[2].getAttribute('data-direction')).toBe('neutral');
    expect(items?.[3].getAttribute('data-direction')).toBe('up');

    // Every candle wick spans at least as tall as its body (y1 <= bodyY, y2 >= bodyY + bodyHeight)
    items?.forEach((item) => {
      const wick = item.querySelector<SVGLineElement>('.mc-candlestick-wick')!;
      const body = item.querySelector<SVGRectElement>('.mc-candlestick-body')!;
      const wickTop = Number(wick.getAttribute('y1'));
      const wickBottom = Number(wick.getAttribute('y2'));
      const bodyTop = Number(body.getAttribute('y'));
      const bodyHeight = Number(body.getAttribute('height'));
      expect(wickTop).toBeLessThanOrEqual(bodyTop + 0.01);
      expect(wickBottom).toBeGreaterThanOrEqual(bodyTop + bodyHeight - 2.01);
      expect(bodyHeight).toBeGreaterThanOrEqual(2);
    });
  });

  it('supports configurable up/down colors, border colors, neutralColor, and hollowUp style', () => {
    const chart = createCandlestickChart({
      upColor: '#0ea5e9',
      downColor: '#f97316',
      upBorderColor: '#0369a1',
      downBorderColor: '#c2410c',
      neutralColor: '#64748b'
    });

    const getBody = (idx: number) =>
      chart.shadowRoot?.querySelectorAll<SVGRectElement>('.mc-candlestick-body')[idx];
    const getWick = (idx: number) =>
      chart.shadowRoot?.querySelectorAll<SVGLineElement>('.mc-candlestick-wick')[idx];

    expect(getBody(0)?.getAttribute('fill')).toBe('#0ea5e9');
    expect(getBody(0)?.getAttribute('stroke')).toBe('#0369a1');
    expect(getWick(0)?.getAttribute('stroke')).toBe('#0369a1');

    expect(getBody(1)?.getAttribute('fill')).toBe('#f97316');
    expect(getBody(1)?.getAttribute('stroke')).toBe('#c2410c');
    expect(getWick(1)?.getAttribute('stroke')).toBe('#c2410c');

    expect(getBody(2)?.getAttribute('fill')).toBe('#64748b');

    // Hollow-up renders rising candles with theme background fill and up border stroke
    chart.config = { ...chart.config, hollowUp: true, themeMode: 'dark' };
    expect(getBody(0)?.getAttribute('fill')).not.toBe('#0ea5e9');
    expect(getBody(0)?.getAttribute('stroke')).toBe('#0369a1');
    expect(getBody(1)?.getAttribute('fill')).toBe('#f97316');
  });

  it('shows all four OHLC values in the unified tooltip and fires candlestickItem events', () => {
    const tooltips: TooltipPayload[] = [];
    const events: ChartEventPayload[] = [];
    const chart = createCandlestickChart();

    chart.addEventListener('mc-tooltip-show', (e) => {
      tooltips.push((e as CustomEvent<TooltipPayload>).detail);
    });
    chart.on('candlestickItem:click', (ev) => events.push(ev));

    const first = chart.shadowRoot?.querySelector<SVGGElement>('.mc-candlestick-item')!;
    first.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 140, clientY: 160 })
    );

    expect(tooltips).toHaveLength(1);
    expect(tooltips[0].title).toBe('Day 1');
    expect(tooltips[0].items?.map((i) => i.label)).toEqual([
      'Open',
      'High',
      'Low',
      'Close'
    ]);
    expect(tooltips[0].items?.map((i) => i.value)).toEqual([100, 112, 96, 108]);
    expect(tooltips[0].datum).toMatchObject({
      open: 100,
      high: 112,
      low: 96,
      close: 108,
      direction: 'up'
    });

    first.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(events).toHaveLength(1);
    expect(events[0].target).toBe('candlestickItem');
    expect(events[0].data).toMatchObject({
      open: 100,
      high: 112,
      low: 96,
      close: 108
    });
  });

  it('supports ARIA OHLC labels, item selection, price markers, and CSV export', () => {
    const onSelect = vi.fn();
    const chart = createCandlestickChart({
      selectable: true,
      selectionMode: 'single',
      onSelectionChange: onSelect,
      markers: [
        {
          id: 'resistance',
          type: 'line',
          axis: 'y',
          value: 110,
          label: 'Resistance 110',
          condition: 'above'
        }
      ]
    });

    const first = chart.shadowRoot?.querySelector<SVGGElement>('.mc-candlestick-item')!;
    expect(first.getAttribute('aria-roledescription')).toBe('candlestick');
    expect(first.getAttribute('aria-label')).toContain('Open 100');
    expect(first.getAttribute('aria-label')).toContain('High 112');
    expect(first.getAttribute('aria-label')).toContain('Low 96');
    expect(first.getAttribute('aria-label')).toContain('Close 108');

    // Day 4 closes at 115 (above resistance 110)
    const fourth = chart.shadowRoot?.querySelectorAll<SVGGElement>('.mc-candlestick-item')[3]!;
    expect(fourth.getAttribute('data-threshold-matched')).toBe('true');

    first.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(chart.selectedItems[0]?.id).toBe('Day 1');

    // CSV export includes OHLC (and optional volume)
    const csvWithVol = extractChartCsvData('candlestick', OHLC_DATA);
    expect(csvWithVol.defaultColumns).toEqual([
      'date',
      'open',
      'high',
      'low',
      'close',
      'volume'
    ]);
    expect(csvWithVol.rows).toHaveLength(4);

    const csvNoVol = extractChartCsvData('candlestick', SAMPLE_CANDLESTICK_DATA);
    expect(csvNoVol.defaultColumns).toEqual(['date', 'open', 'high', 'low', 'close']);
  });

  it('handles Date timestamps, empty data, non-interactive mode, and animated updates', () => {
    const chart = createCandlestickChart({
      data: [
        { date: new Date('2026-01-05T00:00:00Z'), open: 50, high: 55, low: 48, close: 53 },
        { date: new Date('2026-01-06T00:00:00Z'), open: 53, high: 56, low: 51, close: 52 }
      ],
      animate: true,
      motionConfig: { enabled: true, duration: 150 }
    });
    expect(chart.shadowRoot?.querySelectorAll('.mc-candlestick-item').length).toBe(2);

    // Updating OHLC values animates existing candles in place
    chart.data = [
      { date: new Date('2026-01-05T00:00:00Z'), open: 50, high: 58, low: 47, close: 57 }
    ];
    expect(
      chart.shadowRoot?.querySelectorAll('[data-item-transition="exit"]').length
    ).toBeGreaterThan(0);

    // Empty data triggers empty state
    chart.config = { ...chart.config, data: [] };
    expect(chart.chartState).toBe('empty');

    // Static non-interactive mode omits tabindex
    chart.config = { ...chart.config, data: OHLC_DATA, isInteractive: false };
    expect(chart.chartState).toBe('ready');
    const first = chart.shadowRoot?.querySelector<SVGGElement>('.mc-candlestick-item');
    expect(first?.hasAttribute('tabindex')).toBe(false);
  });

  it('keeps periods with duplicate or suffixed display labels in separate bands', () => {
    const chart = createCandlestickChart({
      data: [
        { ...OHLC_DATA[0], date: 'Session' },
        { ...OHLC_DATA[1], date: 'Session' },
        { ...OHLC_DATA[2], date: 'Session#2' }
      ]
    });
    const items = [...chart.shadowRoot!.querySelectorAll('.mc-candlestick-item')];
    const ids = items.map((item) => item.getAttribute('data-candle-id'));
    const positions = items.map((item) =>
      item.querySelector('.mc-candlestick-wick')?.getAttribute('x1')
    );
    expect(new Set(ids).size).toBe(3);
    expect(new Set(positions).size).toBe(3);
  });

  it('retains a selected Date candle across locale and time-zone changes', () => {
    const date = new Date('2026-01-05T01:00:00Z');
    const chart = createCandlestickChart({
      data: [{ ...OHLC_DATA[0], date }],
      i18n: { locale: 'en-US', timeZone: 'UTC' },
      selectable: true
    });
    const candle = () => chart.shadowRoot!.querySelector('.mc-candlestick-item')!;
    const id = candle().getAttribute('data-candle-id');
    const firstLabel = candle().getAttribute('data-index-value');
    candle().dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(chart.selectedItems[0]?.id).toBe(id);

    chart.setConfig({
      ...chart.config,
      i18n: { locale: 'de-DE', timeZone: 'America/Los_Angeles' }
    });

    expect(candle().getAttribute('data-index-value')).not.toBe(firstLabel);
    expect(candle().getAttribute('data-candle-id')).toBe(id);
    expect(chart.selectedItems[0]?.id).toBe(id);
  });

  it('fits a valid sub-unit OHLC range inside the automatic log scale', () => {
    const chart = createCandlestickChart({
      data: [
        { date: 'Small', open: 0.02, high: 0.05, low: 0.01, close: 0.04 },
        { date: 'Large', open: 12, high: 100, low: 8, close: 55 }
      ],
      yScale: { type: 'log' }
    });
    const wick = chart.shadowRoot!.querySelector('.mc-candlestick-wick')!;
    const { innerHeight } = chart.resolveDimensions();

    expect(Number(wick.getAttribute('y1'))).toBeGreaterThan(0);
    expect(Number(wick.getAttribute('y2'))).toBeLessThanOrEqual(innerHeight + 0.01);
  });

  it('mounts cleanly in Studio with OHLC sample data and randomizer', () => {
    const root = document.createElement('div');
    document.body.appendChild(root);
    const chart = renderChartDetailPage(root, CANDLESTICK_CHART_ENTRY) as MCCandlestickChart;

    expect(chart.tagName.toLowerCase()).toBe('mc-candlestick-chart');
    expect(chart.shadowRoot?.querySelectorAll('.mc-candlestick-item').length).toBe(
      SAMPLE_CANDLESTICK_DATA.length
    );

    const randomized = generateRandomDataForChart(
      'candlestick',
      SAMPLE_CANDLESTICK_DATA
    ) as CandlestickDatum[];
    expect(randomized).toHaveLength(SAMPLE_CANDLESTICK_DATA.length);
    for (const row of randomized) {
      expect(row.high).toBeGreaterThanOrEqual(Math.max(row.open, row.close));
      expect(row.low).toBeLessThanOrEqual(Math.min(row.open, row.close));
    }
  });
});
