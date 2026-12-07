import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { MCBumpChart } from '../src/charts/mc-bump-chart';
import type { TooltipPayload } from '../src/components/mc-tooltip.types';
import { getSharedWebGLContextPool } from '../src/core/webgl-context-pool';
import { registerBumpChart } from '../src/entries/bump';
import type { BumpChartModel } from '../src/models/bump.model';
import { installRendererHarness, stubSvgBoundingRect } from './helpers/renderer-harness';

const DATA = [
  { id: 'Alpha', color: '#1e40af', data: [
    { x: 'Q1', y: 1 }, { x: 'Q2', y: 3 }, { x: 'Q3', y: null },
    { x: 'Q4', y: 2 }, { x: 'Q5', y: 1 }
  ] },
  { id: 'Beta', color: '#d97706', data: [
    { x: 'Q1', y: 3 }, { x: 'Q2', y: 3 }, { x: 'Q3', y: null },
    { x: 'Q4', y: 1 }, { x: 'Q5', y: 2 }
  ] }
];

function createChart(options: Partial<MCBumpChart['config']> = {}): MCBumpChart {
  const chart = document.createElement('mc-bump-chart') as MCBumpChart;
  chart.config = {
    width: 640,
    height: 360,
    animate: false,
    data: DATA,
    renderer: 'webgl',
    ...options
  };
  document.body.appendChild(chart);
  return chart;
}

function model(chart: MCBumpChart): BumpChartModel {
  return (chart as unknown as { _chartState: { model: BumpChartModel } })._chartState.model;
}

function hit(chart: MCBumpChart, type: string, x: number, y: number): void {
  stubSvgBoundingRect(chart);
  const { margin } = chart.resolveDimensions();
  chart.shadowRoot!.querySelector('.mc-bump-webgl-hit')!.dispatchEvent(new MouseEvent(type, {
    bubbles: true,
    clientX: x + margin.left,
    clientY: y + margin.top
  }));
}

beforeAll(async () => {
  await registerBumpChart({ features: { tooltip: true, selection: true, webgl: true } });
});

describe('Bump WebGL parity', () => {
  const harness = installRendererHarness('webgl');
  afterAll(() => harness.restore());
  afterEach(() => {
    document.body.replaceChildren();
    getSharedWebGLContextPool().reset();
  });

  it.each(['smooth', 'linear'] as const)('draws %s trajectories and rank markers with gap-preserving GPU geometry', async (interpolation) => {
    const chart = createChart({ interpolation, isInteractive: false, xScale: { reverse: true } });
    const root = chart.shadowRoot!;
    await vi.waitFor(() => expect(harness.getCapture(chart)?.drawCalls.length).toBeGreaterThan(0));

    const frame = harness.getCapture(chart)!.getLatestFrameDrawCalls();
    const line = frame.find(call => call.programKind === 'lineSeg')!;
    const points = frame.find(call => call.programKind === 'scatter')!;
    const alpha = model(chart).series[0];
    const missingStepX = alpha.points[2].px;
    const vertices = line.attributes.get(1)!;
    expect(points.instanceCount).toBe(8);
    expect(line.instanceCount).toBeGreaterThanOrEqual(12);
    for (let i = 0; i < vertices.length; i += 4) {
      expect(vertices[i]).toBeGreaterThan(vertices[i + 2]);
      expect((vertices[i] - missingStepX) * (vertices[i + 2] - missingStepX)).toBeGreaterThan(0);
    }
    expect(root.querySelector('.mc-bump-line, .mc-bump-point, .mc-bump-webgl-hit')).toBeNull();
    expect(root.querySelectorAll('.mc-bump-label')).toHaveLength(2);
  });

  it('matches tied-point tooltips and selects GPU points and trajectories', async () => {
    const chart = createChart({
      isFocusable: false,
      selection: { enabled: true, mode: 'multiple' },
      i18n: { messages: { bumpTiedWith: 'À égalité avec {{series}}' } }
    });
    const root = chart.shadowRoot!;
    await vi.waitFor(() => expect(root.querySelector('.mc-bump-webgl-hit')).not.toBeNull());
    const beta = model(chart).series[1];
    const point = beta.points[1];
    const tooltips: TooltipPayload[] = [];
    chart.addEventListener('mc-tooltip-show', event =>
      tooltips.push((event as CustomEvent<TooltipPayload>).detail)
    );
    hit(chart, 'mousemove', point.px, point.py);
    expect(tooltips.at(-1)).toEqual(expect.objectContaining({
      title: 'Beta', category: 'Q2', value: 3, formattedValue: '#3', badge: 'À égalité avec Alpha'
    }));
    expect(root.querySelector('.mc-bump-label[data-series-id="Beta"]')?.getAttribute('data-focus-state')).toBe('active');
    expect(root.querySelector('.mc-bump-webgl-highlight')?.getAttribute('r')).toBe('7');
    const frame = harness.getCapture(chart)!.getLatestFrameDrawCalls();
    expect(frame.find(call => call.programKind === 'scatter')?.attributes.get(1)?.filter(
      (_, index) => index % 4 === 2
    )).toEqual(Float32Array.of(3, 3, 3, 3, 7, 7, 7, 7));

    hit(chart, 'click', point.px, point.py);
    expect(chart.selectedIds).toEqual([point.id]);
    expect(root.querySelector('circle.mc-webgl-selection-outline')).not.toBeNull();
    const lineX = beta.points[0].px + model(chart).stepWidth / 4;
    hit(chart, 'mousemove', lineX, beta.points[0].py);
    expect(root.querySelector('.mc-bump-webgl-highlight')?.getAttribute('display')).toBe('none');
    const clicks: string[] = [];
    chart.on('bumpSeries:click', event => clicks.push(event.targetId!));
    hit(chart, 'click', lineX, beta.points[0].py);
    expect(clicks).toEqual(['Beta']);
    expect(chart.selectedIds).toEqual([point.id, beta.points[0].id]);

    hit(chart, 'mouseleave', lineX, beta.points[0].py);
    expect(root.querySelector('[data-focus-state="active"]')).toBeNull();
    chart.renderer = 'svg';
    expect(root.querySelector('.mc-bump-webgl-hit')).toBeNull();
    expect(root.querySelectorAll('.mc-bump-line')).toHaveLength(2);
    expect(chart.selectedIds).toEqual([point.id, beta.points[0].id]);
  });

  it('hits an inactive marker that is wider than the active size', async () => {
    const chart = createChart({ inactivePointSize: 100, isFocusable: false });
    const root = chart.shadowRoot!;
    await vi.waitFor(() => expect(root.querySelector('.mc-bump-webgl-hit')).not.toBeNull());
    const [alpha, beta] = model(chart).series;
    hit(chart, 'mousemove', alpha.points[0].px, alpha.points[0].py);
    const point = beta.points[0];
    const nextColumn = (Math.floor((point.px + 9) / 32) + 1) * 32 + 1;
    hit(chart, 'mousemove', nextColumn, point.py);
    expect(root.querySelector('.mc-bump-webgl-highlight')?.hasAttribute('display')).toBe(false);
    expect(root.querySelector('.mc-bump-label[data-series-id="Beta"]')?.getAttribute('data-focus-state')).toBe('active');
  });

  it('limits dense interactive DOM and keeps focus selection available', async () => {
    const data = ['Alpha', 'Beta'].map((id, series) => ({
      id,
      data: Array.from({ length: 375 }, (_, i) => ({
        x: `W${i + 1}`,
        y: (i + series * 4) % 8 + 1
      }))
    }));
    const chart = createChart({
      data,
      renderer: 'auto',
      webglThreshold: 500,
      selection: { enabled: true },
      layers: ['grid', 'axes', 'points']
    });
    const root = chart.shadowRoot!;
    await vi.waitFor(() => expect(root.querySelector('.mc-bump-webgl-hit')).not.toBeNull());
    expect(chart.activeRenderer).toBe('webgl');
    expect(root.querySelectorAll('.mc-grid-line--x').length).toBeLessThan(20);
    const axis = root.querySelector('.mc-axis--x')!;
    expect(axis.querySelectorAll('line').length).toBeLessThan(20);
    expect(axis.textContent).toContain('W1');
    expect(axis.textContent).toContain('W375');
    expect(harness.getCapture(chart)!.getLatestFrameDrawCalls().map(
      ({ programKind, instanceCount }) => [programKind, instanceCount]
    )).toEqual([['scatter', 750]]);
    const focus = root.querySelector<SVGCircleElement>('.mc-bump-point[tabindex="0"]')!;
    expect(root.querySelectorAll('.mc-bump-point')).toHaveLength(500);
    expect(root.querySelectorAll('.mc-bump-point[data-series-id="Beta"]')).toHaveLength(250);
    expect(focus.getAttribute('fill')).toBe('transparent');
    expect(focus.getAttribute('aria-label')).toContain('W1');
    focus.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(chart.selectedIds).toEqual([model(chart).series[0].points[0].id]);

    const last = model(chart).series[1].points.at(-2)!;
    hit(chart, 'click', last.px, last.py);
    expect(chart.selectedIds).toEqual([last.id]);
    expect(root.querySelector('circle.mc-webgl-selection-outline')).not.toBeNull();
  });

  it('falls back to usable SVG when WebGL2 is unavailable', () => {
    const context = vi.mocked(HTMLCanvasElement.prototype.getContext);
    const implementation = context.getMockImplementation()!;
    context.mockImplementation(() => null);
    try {
      const chart = createChart();
      expect(chart.activeRenderer).toBe('svg');
      expect(chart.shadowRoot!.querySelectorAll('.mc-bump-line')).toHaveLength(2);
      expect(chart.shadowRoot!.querySelectorAll('.mc-bump-point')).toHaveLength(8);
      expect(chart.shadowRoot!.querySelector('.mc-bump-webgl-hit')).toBeNull();
    } finally {
      context.mockImplementation(implementation);
    }
  });

  it('uses SVG marks when the extension needs live built-in elements', () => {
    const chart = createChart({ layerExtensions: { lines: () => {} } });
    expect(chart.activeRenderer).toBe('svg');
    expect(chart.shadowRoot!.querySelectorAll('.mc-bump-line')).toHaveLength(2);
  });
});
