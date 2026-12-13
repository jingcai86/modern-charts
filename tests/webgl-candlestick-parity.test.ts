import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import type { MCCandlestickChart } from '../src/charts/mc-candlestick-chart';
import { registerCandlestickChart } from '../src/entries/candlestick';
import { registerWebGLRenderer } from '../src/entries/webgl';
import type { ChartEventPayload, TooltipPayload } from '../src/core/types';
import { createMockWebGL2Capture, stubSvgBoundingRect } from './helpers/renderer-harness';

const data = [
  { date: 'Day 1', open: 102, high: 115, low: 98, close: 112, volume: 1030 },
  { date: 'Day 2', open: 112, high: 114, low: 90, close: 96 },
  { date: 'Day 3', open: 96, high: 103, low: 88, close: 96 }
];

beforeAll(async () => {
  await registerCandlestickChart({ features: { webgl: true, selection: true, tooltip: true } });
  registerWebGLRenderer();
});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

function createChart(available = true) {
  const mock = createMockWebGL2Capture();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockImplementation(type => type === 'webgl2' && available ? mock.gl as WebGL2RenderingContext : null);
  const chart = document.createElement('mc-candlestick-chart') as MCCandlestickChart;
  document.body.appendChild(chart);
  chart.config = {
    width: 640,
    height: 360,
    animate: false,
    data,
    selectable: true,
    renderer: 'svg'
  };
  return { chart, mock, root: chart.shadowRoot! };
}

function plotPointer(chart: MCCandlestickChart, name: string, x: number, y: number): void {
  stubSvgBoundingRect(chart);
  const { margin } = chart.resolveDimensions();
  const hit = chart.shadowRoot!.querySelector('.mc-candlestick-webgl-hit')!;
  expect(hit).not.toBeNull();
  hit.dispatchEvent(new MouseEvent(name, {
    bubbles: true, clientX: margin.left + x, clientY: margin.top + y
  }));
}

it('uses SVG OHLC geometry, styling, tooltip content and item event data in WebGL', () => {
  const { chart, root, mock } = createChart();
  chart.setConfig({ ...chart.config, hollowUp: true, upBorderColor: '#123456', borderRadius: 3 });
  const svgCandle = root.querySelector('.mc-candlestick-item')!;
  const body = svgCandle.querySelector('.mc-candlestick-body')!;
  const wick = svgCandle.querySelector('.mc-candlestick-wick')!;
  const [x, y, width, height, stroke] = ['x', 'y', 'width', 'height', 'stroke-width']
    .map(attr => Number(body.getAttribute(attr)));
  const wickX = Number(wick.getAttribute('x1'));
  const wickY = Number(wick.getAttribute('y1'));
  const wickHeight = Number(wick.getAttribute('y2')) - wickY;
  const wickWidth = Number(wick.getAttribute('stroke-width'));

  const tooltips: TooltipPayload[] = [];
  const clicks: ChartEventPayload[] = [];
  chart.addEventListener('mc-tooltip-show', event => tooltips.push((event as CustomEvent<TooltipPayload>).detail));
  chart.on('candlestickItem:click', (event) => clicks.push(event));
  svgCandle.dispatchEvent(new MouseEvent('mouseenter'));
  svgCandle.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  chart.clearSelection();

  chart.renderer = 'webgl';
  expect(chart.activeRenderer).toBe('webgl');
  expect(root.querySelector('.mc-candlestick-item')).toBeNull();
  const draw = mock.getLatestFrameDrawCalls().at(-1)!;
  expect(draw.instanceCount).toBe(data.length * 3);
  const rects = draw.attributes.get(1)!;
  const expected = [
    wickX - wickWidth / 2, wickY - wickWidth / 2, wickWidth, wickHeight + wickWidth,
    x - stroke / 2, y - stroke / 2, width + stroke, height + stroke,
    x + stroke / 2, y + stroke / 2, width - stroke, height - stroke
  ];
  expect([...rects.slice(0, 12)]).toEqual(expected.map(value => expect.closeTo(value, 3)));
  const color = [0x12 / 255, 0x34 / 255, 0x56 / 255, 1];
  expect([...draw.attributes.get(2)!.slice(0, 4)]).toEqual(color.map(value => expect.closeTo(value)));
  const pointerY = y + height / 2;
  plotPointer(chart, 'mousemove', wickX, pointerY);
  plotPointer(chart, 'mousemove', wickX + 1, pointerY);
  expect(tooltips).toHaveLength(2);
  expect(tooltips[1]).toMatchObject({
    title: tooltips[0].title, items: tooltips[0].items, datum: tooltips[0].datum, badge: tooltips[0].badge
  });
  const hover = root.querySelector('.mc-candlestick-webgl-hover')!;
  expect(hover.querySelector('.mc-candlestick-body')?.getAttribute('stroke-width')).toBe('2.25');
  plotPointer(chart, 'mouseleave', wickX, pointerY);
  expect(root.querySelector('.mc-candlestick-webgl-hover')).toBeNull();

  plotPointer(chart, 'click', wickX, pointerY);
  expect(clicks).toHaveLength(2);
  expect(clicks[1].data).toEqual(clicks[0].data);
  expect(chart.selectedIds).toEqual(['Day 1']);
  expect(root.querySelector('.mc-webgl-selection-outline')).not.toBeNull();

  const focus = root.querySelector('.mc-candlestick-webgl-focus')!;
  expect(focus.getAttribute('aria-label')).toContain('Open 102');
  focus.dispatchEvent(new FocusEvent('focus'));
  expect(tooltips[2]).toMatchObject({ source: 'keyboard', datum: tooltips[0].datum, items: tooltips[0].items });
  focus.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
  expect(chart.selectedIds).toEqual([]);

  chart.renderer = 'svg';
  expect(root.querySelector('.mc-candlestick-webgl-overlay')).toBeNull();
  expect(root.querySelectorAll('.mc-candlestick-item')).toHaveLength(data.length);
});

it('keeps SVG-only threshold paint visible beside accelerated candles', () => {
  const { chart, root, mock } = createChart();
  chart.setConfig({
    ...chart.config,
    renderer: 'webgl',
    markers: [{
      axis: 'y',
      value: 110,
      condition: 'above',
      matchStyle: { fill: '#555555', opacity: 0.65, strokeDasharray: '4 2' }
    }]
  });
  const paint = root.querySelector('.mc-candlestick-webgl-paint')!;
  expect(paint.getAttribute('opacity')).toBe('0.65');
  expect(paint.querySelector('.mc-candlestick-body')?.getAttribute('stroke-dasharray')).toBe('4 2');
  expect(mock.getLatestFrameDrawCalls().at(-1)?.instanceCount).toBe(6);
  expect(root.querySelectorAll('.mc-candlestick-webgl-hit')).toHaveLength(1);
});

it('keeps dense history on the GPU, sampling axis labels and picking the nearest period', () => {
  const { chart, mock, root } = createChart();
  const candles = Array.from({ length: 5000 }, (_, index) => ({ ...data[0], date: `Day ${index + 1}` }));
  chart.setConfig({ ...chart.config, renderer: 'auto', webglThreshold: 150, data: candles, xScale: { type: 'band', reverse: true } });

  expect(chart.activeRenderer).toBe('webgl');
  const axisTicks = root.querySelectorAll('.mc-axis--x [data-event-id^="x-tick-line-"]');
  expect(axisTicks.length).toBeGreaterThan(1);
  expect(axisTicks.length).toBeLessThan(20);
  expect(root.querySelectorAll('.mc-candlestick-webgl-focus')).toHaveLength(100);
  expect(root.querySelectorAll('.mc-candlestick-item')).toHaveLength(0);
  const draw = mock.getLatestFrameDrawCalls().at(-1)!;
  expect(draw.instanceCount).toBe(candles.length * 3);

  const index = 3150;
  const rects = draw.attributes.get(1)!;
  const [x, y, width, height] = rects.slice(index * 12 + 4, index * 12 + 8);
  plotPointer(chart, 'click', x + width / 2, y + height / 2);
  expect(chart.selectedIds).toEqual(['Day 3151']);
});

it('falls back to SVG when WebGL2 is unavailable', () => {
  const { chart, root } = createChart(false);
  chart.renderer = 'webgl';
  expect(chart.activeRenderer).toBe('svg');
  expect(root.querySelectorAll('.mc-candlestick-item')).toHaveLength(data.length);
  expect(root.querySelector('.mc-candlestick-webgl-overlay')).toBeNull();
});

it('draws WebGL marks in static mode without installing SVG hit or focus targets', () => {
  const { chart, mock, root } = createChart();
  chart.setConfig({ ...chart.config, renderer: 'webgl', isInteractive: false });
  expect(chart.activeRenderer).toBe('webgl');
  expect(mock.getLatestFrameDrawCalls().at(-1)?.instanceCount).toBe(data.length * 3);
  expect(root.querySelector('.mc-candlestick-webgl-hit')).toBeNull();
  expect(root.querySelector('.mc-candlestick-webgl-focus')).toBeNull();
});
