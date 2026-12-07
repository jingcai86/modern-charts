import { afterEach, expect, it, vi } from 'vitest';
import type { MCBarChart } from '../src/charts/mc-bar-chart';
import type { MCLineChart } from '../src/charts/mc-line-chart';
import { getSharedWebGLContextPool } from '../src/core/webgl-context-pool';
import { registerBarChart } from '../src/entries/bar';
import { registerLineChart } from '../src/entries/line';
import { installRendererHarness } from './helpers/renderer-harness';

const loadFullRenderer = vi.hoisted(() => vi.fn());

// Use the shared canvas harness without its eager full-renderer registration.
vi.mock('../src/entries/webgl', () => ({ registerWebGLRenderer: () => {} }));
vi.mock('../src/core/webgl-renderer', async importOriginal => {
  loadFullRenderer();
  return importOriginal();
});

afterEach(() => {
  document.body.replaceChildren();
  getSharedWebGLContextPool().reset();
  vi.restoreAllMocks();
});

it('loads Bar and Line GPU code independently and preserves custom layer rendering', async () => {
  const harness = installRendererHarness('webgl');
  await registerBarChart({ features: { webgl: true } });
  await registerLineChart();

  const bar = document.createElement('mc-bar-chart') as MCBarChart;
  bar.config = {
    width: 560,
    height: 360,
    renderer: 'webgl',
    animate: false,
    indexBy: 'category',
    keys: ['value'],
    data: [{ category: 'Quarter', value: 25 }]
  };
  document.body.append(bar);
  expect(bar.activeRenderer).toBe('webgl');
  expect(harness.getCapture(bar)?.getLatestFrameDrawCalls()).toEqual([
    expect.objectContaining({ programKind: 'heatmap', instanceCount: 1 })
  ]);
  expect(loadFullRenderer).not.toHaveBeenCalled();

  const line = document.createElement('mc-line-chart') as MCLineChart;
  line.config = {
    width: 560,
    height: 360,
    renderer: 'webgl',
    animate: false,
    data: [{ id: 'Revenue', data: [{ x: 0, y: 10 }, { x: 1, y: 20 }] }]
  };
  document.body.append(line);
  await vi.waitFor(() => {
    expect(line.activeRenderer).toBe('webgl');
    expect(harness.getCapture(line)?.getLatestFrameDrawCalls()).toContainEqual(
      expect.objectContaining({ programKind: 'lineSeg' })
    );
  });
  expect(bar.activeRenderer).toBe('webgl');
  expect(loadFullRenderer).not.toHaveBeenCalled();

  const empty = new Float32Array(0);
  bar.config = {
    ...bar.config,
    layers: [{
      name: 'custom-gpu-layer',
      render: ({ webgl }) => {
        webgl?.renderGroupedLineBuffers?.(() => ({
          areaTop: empty,
          areaBotAlpha: empty,
          areaColor: empty,
          areaGroup: empty,
          areaClipBounds: empty,
          areaGradY: empty,
          areaCount: 0,
          segPoints: Float32Array.of(20, 20, 80, 100),
          segColor: Float32Array.of(1, 0, 0, 1),
          segStyle: Float32Array.of(2, 0, 0, 0),
          segGroup: Float32Array.of(0),
          segClipBounds: Float32Array.of(0, 0, 100, 100),
          segCount: 1,
          pointPosRadRot: empty,
          pointFill: empty,
          pointStroke: empty,
          pointSymbol: empty,
          pointGroup: empty,
          pointCount: 0,
          pointStrokeWidth: 0,
          groupNames: ['Custom']
        }));
      }
    }]
  };
  await vi.waitFor(() => {
    expect(harness.getCapture(bar)?.getLatestFrameDrawCalls()).toEqual([
      expect.objectContaining({ programKind: 'lineSeg', instanceCount: 1 })
    ]);
  });
  expect(line.activeRenderer).toBe('webgl');

  const { createWebGL2ChartSurface } = await vi.importActual<typeof import('../src/entries/webgl')>(
    '../src/entries/webgl'
  );
  const container = document.createElement('div');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  container.append(svg);
  const fullSurface = createWebGL2ChartSurface(container, svg);
  expect(fullSurface?.isAvailable).toBe(true);
  expect(fullSurface?.renderBarLayer).toBeTypeOf('function');
  expect(fullSurface?.renderScatterLayer).toBeTypeOf('function');
  expect(fullSurface?.renderLineLayer).toBeTypeOf('function');
  expect(fullSurface?.renderSunburstLayer).toBeTypeOf('function');
  expect(fullSurface?.renderSankeyLayer).toBeTypeOf('function');
  fullSurface?.destroy();
});
