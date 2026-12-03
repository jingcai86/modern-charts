import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import type { MCBarChart } from '../src/charts/mc-bar-chart';
import { registerBarChart } from '../src/entries/bar';
import {
  createMockWebGL2Capture,
  dispatchPlotPointerEvent
} from './helpers/renderer-harness';

beforeAll(async () => {
  await registerBarChart({ features: { webgl: true } });
});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

function makeChart() {
  const mock = createMockWebGL2Capture();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockImplementation(type => type === 'webgl2' ? mock.gl as WebGL2RenderingContext : null);
  const chart = document.createElement('mc-bar-chart') as MCBarChart;
  document.body.appendChild(chart);
  return { chart, mock, root: chart.shadowRoot! };
}

it('preserves an item-scoped outline and opacity beside instanced bars', () => {
  const { chart, mock, root } = makeChart();
  chart.config = {
    width: 560,
    height: 360,
    renderer: 'webgl',
    animate: false,
    indexBy: 'category',
    keys: ['Spend', 'Revenue'],
    data: [{ category: 'Quarter', Spend: 25, Revenue: 100 }],
    borderRadius: 5,
    markers: [{
      id: 'floor',
      axis: 'y',
      value: 50,
      condition: 'below',
      matchScope: 'item',
      matchStyle: {
        fill: '#ef4444',
        opacity: 0.7,
        stroke: '#fda4af',
        strokeWidth: 1.5,
        strokeDasharray: '4 2'
      }
    }]
  };

  expect(chart.activeRenderer).toBe('webgl');
  expect(mock.drawCalls.at(-1)?.instanceCount).toBe(1);
  const overlay = root.querySelector<SVGElement>('.mc-bar-webgl-paint')!;
  expect(overlay.getAttribute('data-key')).toBe('Spend');
  expect(overlay.getAttribute('stroke')).toBe('#fda4af');
  expect(overlay.getAttribute('stroke-width')).toBe('1.5');
  expect(overlay.getAttribute('stroke-dasharray')).toBe('4 2');
  expect(overlay.getAttribute('fill')).toBe('#ef4444');
  expect(overlay.getAttribute('fill-opacity')).toBe('0.7');
  expect(overlay.getAttribute('rx')).toBe('5');
  expect(overlay.getAttribute('pointer-events')).toBe('none');
  expect(overlay.getAttribute('aria-hidden')).toBe('true');
  expect(overlay.hasAttribute('tabindex')).toBe(false);

  const x = Number(overlay.getAttribute('x')) + Number(overlay.getAttribute('width')) / 2;
  const y = Number(overlay.getAttribute('y')) + Number(overlay.getAttribute('height')) / 2;
  const tooltips = vi.fn();
  chart.addEventListener('mc-tooltip-show', tooltips);
  dispatchPlotPointerEvent(chart, 'webgl', 'mousemove', x, y);
  dispatchPlotPointerEvent(chart, 'webgl', 'mousemove', x + 1, y);
  expect(overlay.style.filter).toBe('brightness(1.1)');
  expect(tooltips).toHaveBeenCalledTimes(1);
  expect(mock.uniforms.get('uMarkHover')?.[0]).toBe(-1);
  dispatchPlotPointerEvent(chart, 'webgl', 'mouseleave', x, y);
  expect(overlay.style.filter).toBe('');

  const clicked = vi.fn();
  chart.on('barItem:click', clicked);
  dispatchPlotPointerEvent(chart, 'webgl', 'click', x, y);
  expect(clicked).toHaveBeenCalledTimes(1);
  expect(clicked.mock.calls[0][0].data).toMatchObject({
    key: 'Spend',
    matchedMarkerIds: ['floor'],
    thresholdCoverage: 'full'
  });

  const legends = root.querySelectorAll('.mc-legend-item');
  legends[1].dispatchEvent(new MouseEvent('mouseenter'));
  expect(overlay.style.opacity).toBe('0.22');
  legends[1].dispatchEvent(new MouseEvent('mouseleave'));
  expect(overlay.style.opacity).toBe('');

  chart.renderer = 'svg';
  expect(root.querySelector('.mc-bar-webgl-paint')).toBeNull();
  expect(root.querySelector('[data-key="Spend"].mc-bar-rect')?.getAttribute('stroke')).toBe('#fda4af');
});

it('keeps uncovered rounded bar regions when marker ranges overlap', () => {
  const { chart, mock, root } = makeChart();
  chart.config = {
    width: 560,
    height: 360,
    renderer: 'webgl',
    animate: false,
    indexBy: 'category',
    keys: ['Spend'],
    yScale: { type: 'linear', min: 0, max: 100 },
    data: [{ category: 'Quarter', Spend: 100 }],
    borderRadius: 6,
    markers: [
      {
        id: 'first-band',
        type: 'area',
        axis: 'y',
        from: 0,
        to: 60,
        condition: 'between',
        matchStyle: { fill: '#ff0088', opacity: 0.4 }
      },
      {
        id: 'second-band',
        type: 'area',
        axis: 'y',
        from: 40,
        to: 80,
        condition: 'between',
        matchStyle: { fill: '#0088ff', opacity: 0.6 }
      }
    ]
  };

  expect(chart.activeRenderer).toBe('webgl');
  expect(mock.getLatestFrameDrawCalls()).toHaveLength(0);
  const overlay = root.querySelector('.mc-bar-webgl-paint')!;
  expect(overlay.getAttribute('data-threshold-split')).toBe('partial');
  const base = overlay.querySelector('.mc-bar-segment--base');
  const slices = [...overlay.querySelectorAll('.mc-bar-segment--threshold')];
  expect(slices.map(slice => slice.getAttribute('fill-opacity'))).toEqual(['0.4', '0.6']);
  for (const shape of [base, ...slices]) {
    expect(shape?.getAttribute('rx')).toBe('6');
    const clip = shape?.getAttribute('clip-path')?.match(/^url\(#(.+)\)$/)?.[1];
    expect(clip && root.getElementById(clip)).toBeTruthy();
  }
  expect(root.querySelector('.mc-bar-webgl-hit')).not.toBeNull();
});

it('preserves resolved SVG gradient fill rules for only the matching bars', () => {
  const { chart, mock, root } = makeChart();
  const useGradient = vi.fn((_datum, item) => item.target === 'item' && item.category === 'Special');
  chart.config = {
    width: 560,
    height: 360,
    renderer: 'webgl',
    animate: false,
    indexBy: 'category',
    keys: ['Spend'],
    data: [
      { category: 'Special', Spend: 40 },
      { category: 'Standard', Spend: 80 }
    ],
    defs: [{ id: 'bar-gradient', type: 'linearGradient', colors: ['#8b5cf6', '#2563eb'] }],
    fill: [{ id: 'bar-gradient', match: useGradient }]
  };

  expect(mock.drawCalls.at(-1)?.instanceCount).toBe(1);
  const overlay = root.querySelector('.mc-bar-webgl-paint')!;
  expect(overlay.getAttribute('data-index')).toBe('Special');
  const gradientId = overlay.getAttribute('fill')?.match(/^url\(#(.+)\)$/)?.[1];
  expect(gradientId && root.getElementById(gradientId)?.localName).toBe('linearGradient');
  expect(useGradient.mock.calls.filter(([, item]) => item.category === 'Special')).toHaveLength(1);
});
