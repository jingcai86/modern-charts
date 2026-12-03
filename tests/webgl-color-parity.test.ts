import { afterEach, expect, it, vi } from 'vitest';
import type { MCScatterChart } from '../src/charts/mc-scatter-chart';
import { registerScatterChart } from '../src/entries/scatter';
import { registerWebGLRenderer } from '../src/entries/webgl';
import { createMockWebGL2Capture } from './helpers/renderer-harness';

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

it('uses the same named, percentage, and space-separated colors as SVG', async () => {
  const capture = createMockWebGL2Capture();
  const normalizedColors = new Map([
    ['rebeccapurple', '#663399'],
    ['rgba(100%, 0%, 0%, 0.5)', 'rgba(255, 0, 0, 0.5)']
  ]);
  let fillStyle = '#000000';
  const colorContext = {
    get fillStyle() {
      return fillStyle;
    },
    set fillStyle(value: string) {
      if (value.startsWith('#')) fillStyle = value;
      else fillStyle = normalizedColors.get(value) ?? fillStyle;
    }
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    ((type: string) => (type === 'webgl2' ? capture.gl : type === '2d' ? colorContext : null)) as typeof HTMLCanvasElement.prototype.getContext
  );
  await registerScatterChart();
  registerWebGLRenderer();

  const colors = [
    { css: 'rebeccapurple', rgba: [102 / 255, 51 / 255, 153 / 255, 0.74] },
    { css: 'rgba(100%, 0%, 0%, 0.5)', rgba: [1, 0, 0, 0.37] },
    { css: 'rgb(12 34 56 / 50%)', rgba: [12 / 255, 34 / 255, 56 / 255, 0.37] }
  ];
  const chart = document.createElement('mc-scatter-chart') as MCScatterChart;
  chart.config = {
    width: 400,
    height: 320,
    animate: false,
    renderer: 'svg',
    data: colors.map(({ css }, i) => ({ id: String(i), color: css, data: [{ x: i, y: i }] }))
  };
  document.body.appendChild(chart);
  const svgFills = [...chart.shadowRoot!.querySelectorAll('.mc-layer--nodes .mc-scatter-node')]
    .map((node) => node.getAttribute('fill'));
  expect(svgFills).toEqual(colors.map(({ css }) => css));

  chart.config = { ...chart.config, renderer: 'webgl' };
  expect(chart.activeRenderer).toBe('webgl');
  const fillBuffer = capture.getAttributeBuffer(2)!;
  expect(fillBuffer).toHaveLength(colors.length * 4);
  for (const [index, { rgba }] of colors.entries()) {
    for (const [channel, value] of rgba.entries()) {
      expect(fillBuffer[index * 4 + channel]).toBeCloseTo(value, 6);
    }
  }
});
