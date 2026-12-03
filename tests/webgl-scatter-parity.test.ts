import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import type { MCScatterChart } from '../src/charts/mc-scatter-chart';
import { registerScatterChart } from '../src/entries/scatter';
import {
  createMockWebGL2Capture,
  dispatchPlotPointerEvent
} from './helpers/renderer-harness';

beforeAll(async () => {
  await registerScatterChart({ features: { webgl: true } });
});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

it('uses the SVG threshold fill and symbol shape in WebGL and on hover', () => {
  const mock = createMockWebGL2Capture();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockImplementation(type => type === 'webgl2' ? mock.gl as WebGL2RenderingContext : null);

  const chart = document.createElement('mc-scatter-chart') as MCScatterChart;
  document.body.appendChild(chart);
  chart.config = {
    width: 560,
    height: 360,
    animate: false,
    renderer: 'svg',
    data: [{ id: 'dots', data: [
      { x: 1, y: 2, symbol: 'triangle', symbolRotate: 35 },
      { x: 3, y: 4, symbol: 'diamond' }
    ] }],
    markers: [{
      id: 'threshold',
      axis: 'y',
      value: 3,
      condition: 'below',
      matchStyle: {
        color: '#0033ff',
        fill: '#ff0088',
        stroke: '#110099',
        opacity: 0.42
      }
    }]
  };

  const svgMarks = Array.from(chart.shadowRoot!.querySelectorAll('.mc-scatter-node'));
  const first = svgMarks[0];
  const geometry = ['d', 'transform'].map(name => first.getAttribute(name));
  expect(first.getAttribute('fill')).toBe('#ff0088');

  chart.renderer = 'webgl';
  expect(chart.activeRenderer).toBe('webgl');
  const draw = mock.drawCalls.at(-1)!;
  const positions = draw.attributes.get(1)!;
  const fills = draw.attributes.get(2)!;
  const strokes = draw.attributes.get(3)!;
  expect([...fills.subarray(0, 3)].map(value => Math.round(value * 255))).toEqual([255, 0, 136]);
  expect(fills[3]).toBeCloseTo(0.42);
  expect([...strokes.subarray(0, 3)].map(value => Math.round(value * 255))).toEqual([17, 0, 153]);

  const tooltips = vi.fn();
  chart.addEventListener('mc-tooltip-show', tooltips);
  dispatchPlotPointerEvent(chart, 'webgl', 'mousemove', positions[0], positions[1]);
  dispatchPlotPointerEvent(chart, 'webgl', 'mousemove', positions[0] + 1, positions[1]);
  const highlight = chart.shadowRoot!.querySelector('.mc-scatter-webgl-highlight')!;
  expect(highlight.getAttribute('fill')).toBe('none');
  expect(highlight.getAttribute('stroke')).toBe('none');
  expect(mock.uniforms.get('uMarkHover')).toEqual([0, 0.96]);
  expect(tooltips).toHaveBeenCalledTimes(1);
  expect(mock.drawCalls.at(-1)?.attributes.get(3)?.[2]).toBeCloseTo(0.6);
  expect(['d', 'transform'].map(name => highlight.getAttribute(name))).toEqual(geometry);

  dispatchPlotPointerEvent(chart, 'webgl', 'mousemove', positions[4], positions[5]);
  expect(highlight.getAttribute('d')).toBe(svgMarks[1].getAttribute('d'));
  expect(highlight.getAttribute('transform')).toBeNull();
  expect(mock.uniforms.get('uMarkHover')).toEqual([1, 0.96]);
  dispatchPlotPointerEvent(chart, 'webgl', 'mouseleave', positions[4], positions[5]);
  expect(mock.uniforms.get('uMarkHover')?.[0]).toBe(-1);
  expect(chart.getTooltipElement()?.hidden).toBe(true);
});
