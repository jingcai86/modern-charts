import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  registerModernCharts,
  type MCBarChart,
  type MCLineChart
} from '../src/index';
import type { MCScaleLayer } from '../src/components/layers/mc-layers';
import type { ScaleConfig } from '../src/core/types';

// Issue #383: axis label skipping via xScale/yScale `labelSkip`
// - default/true: pretext-measured auto-fit with a 6px gap (labelSkipGap)
// - false: render every label, no measurement
// - number N: deterministic fixed stride (keep 1 label per N ticks)

function xTickLabels(chart: HTMLElement): string[] {
  return Array.from(
    chart.shadowRoot!.querySelectorAll('[data-label-id^="x-tick-"]')
  ).map((el) => el.textContent ?? '');
}

function yTickLabelCount(chart: HTMLElement): number {
  return chart.shadowRoot!.querySelectorAll('[data-label-id^="y-tick-"]')
    .length;
}

const CATEGORIES = Array.from({ length: 9 }, (_, i) => `C${i}`);
const LINE_DATA = CATEGORIES.map((c) => ({
  x: c,
  y: CATEGORIES.indexOf(c) + 1
}));

const LONG_CATEGORIES = [
  'Enterprise Cloud Infrastructure Platform',
  'Distributed Real-Time Analytics Engine',
  'Autonomous Observability & Tracing Suite',
  'Zero-Trust Identity & Access Gateway',
  'Multi-Region Edge Compute Orchestrator'
];

describe('Axis label skipping (Issue #383)', () => {
  beforeAll(async () => {
    await registerModernCharts();
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('supports a deterministic fixed stride with labelSkip: N', () => {
    const line = document.createElement('mc-line-chart') as MCLineChart;
    line.config = {
      width: 720,
      height: 320,
      animate: false,
      xScale: { type: 'point', labelSkip: 3 },
      data: [{ id: 'S', data: LINE_DATA }]
    };
    document.body.appendChild(line);

    // 9 categories → stride 3 keeps indices 0, 3, 6
    expect(xTickLabels(line)).toEqual(['C0', 'C3', 'C6']);
  });

  it('keeps every label by default when measured labels fit (auto-fit, gap 6)', () => {
    const line = document.createElement('mc-line-chart') as MCLineChart;
    line.config = {
      width: 720,
      height: 320,
      animate: false,
      data: [{ id: 'S', data: LINE_DATA }]
    };
    document.body.appendChild(line);

    // Default labelSkip (true) auto-fits: short labels fit easily at this width
    expect(xTickLabels(line)).toEqual(CATEGORIES);
  });

  it('auto-fit thins to only the labels that fit the configured gap', () => {
    const line = document.createElement('mc-line-chart') as MCLineChart;
    line.config = {
      width: 720,
      height: 320,
      animate: false,
      xScale: { type: 'point', labelSkip: true, labelSkipGap: 10000 },
      data: [{ id: 'S', data: LINE_DATA }]
    };
    document.body.appendChild(line);

    // A gap larger than the whole plot can only ever fit the first label
    expect(xTickLabels(line)).toEqual(['C0']);
  });

  it('renders every label with labelSkip: false even when they collide', () => {
    const line = document.createElement('mc-line-chart') as MCLineChart;
    line.config = {
      width: 480,
      height: 320,
      animate: false,
      xScale: { type: 'point', labelSkip: false },
      data: [
        {
          id: 'S',
          data: LONG_CATEGORIES.map((c, i) => ({ x: c, y: i + 1 }))
        }
      ]
    };
    document.body.appendChild(line);

    // All 5 labels render (the engine truncates the long text to fit each slot)
    const labels = xTickLabels(line);
    expect(labels).toHaveLength(LONG_CATEGORIES.length);
    expect(labels[0].startsWith('Enterpri')).toBe(true);
  });

  it('auto-fit thins dense date labels versus labelSkip: false', () => {
    const dates = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(2020, 4, 1 + i);
      return {
        x: d,
        y: i,
        label: `${String(d.getMonth() + 1).padStart(2, '0')}/${String(
          d.getDate()
        ).padStart(2, '0')}/2020`
      };
    });
    const data = [{ id: 'S', data: dates }];

    const all = document.createElement('mc-line-chart') as MCLineChart;
    all.config = {
      width: 320,
      height: 320,
      animate: false,
      xScale: { type: 'time', tickCount: 20, labelSkip: false },
      data
    };
    document.body.appendChild(all);
    const allLabels = xTickLabels(all);

    const auto = document.createElement('mc-line-chart') as MCLineChart;
    auto.config = {
      width: 320,
      height: 320,
      animate: false,
      xScale: { type: 'time', tickCount: 20 },
      data
    };
    document.body.appendChild(auto);
    const autoLabels = xTickLabels(auto);

    expect(allLabels.length).toBeGreaterThan(2);
    expect(autoLabels.length).toBeLessThan(allLabels.length);
    expect(autoLabels.length).toBeGreaterThanOrEqual(2);
  });

  it('lets bar charts benefit from xScale.labelSkip on dense category axes', () => {
    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    bar.config = {
      width: 720,
      height: 320,
      animate: false,
      indexBy: 'name',
      xScale: { labelSkip: 4 },
      data: [
        { name: 'A', v: 1 },
        { name: 'B', v: 2 },
        { name: 'C', v: 3 },
        { name: 'D', v: 4 },
        { name: 'E', v: 5 },
        { name: 'F', v: 6 },
        { name: 'G', v: 7 },
        { name: 'H', v: 8 }
      ]
    };
    document.body.appendChild(bar);

    // 8 categories → stride 4 keeps A and E
    expect(xTickLabels(bar)).toEqual(['A', 'E']);
  });

  it('thins Y tick labels with a fixed yScale.labelSkip stride', () => {
    const base = document.createElement('mc-line-chart') as MCLineChart;
    base.config = {
      width: 480,
      height: 640,
      animate: false,
      data: [{ id: 'S', data: LINE_DATA }]
    };
    document.body.appendChild(base);
    const baseCount = yTickLabelCount(base);
    expect(baseCount).toBeGreaterThan(2);

    const skipped = document.createElement('mc-line-chart') as MCLineChart;
    skipped.config = {
      width: 480,
      height: 640,
      animate: false,
      yScale: { labelSkip: 2 },
      data: [{ id: 'S', data: LINE_DATA }]
    };
    document.body.appendChild(skipped);

    const skipCount = yTickLabelCount(skipped);
    expect(skipCount).toBe(Math.ceil(baseCount / 2));
    expect(skipCount).toBeLessThan(baseCount);
  });

  it('stands auto-fit down while a rotate/wrap overflow strategy is active', () => {
    const chart = document.createElement('mc-line-chart') as MCLineChart;
    chart.config = {
      width: 480,
      height: 320,
      animate: false,
      labelOverflow: { strategy: 'wrap', maxLines: 3 },
      data: [
        {
          id: 'S',
          data: LONG_CATEGORIES.map((c, i) => ({ x: c, y: i + 1 }))
        }
      ]
    };
    document.body.appendChild(chart);

    // Issue #353 strategies already declutter — every label still renders
    expect(xTickLabels(chart)).toEqual(LONG_CATEGORIES);
  });

  it('supports declarative <mc-scale-layer> label-skip attributes', () => {
    const line = document.createElement('mc-line-chart') as MCLineChart;
    line.innerHTML =
      '<mc-scale-layer x-label-skip="3" y-label-skip="true"></mc-scale-layer>';
    document.body.appendChild(line);
    line.config = {
      width: 720,
      height: 320,
      animate: false,
      data: [{ id: 'S', data: LINE_DATA }]
    };

    expect(xTickLabels(line)).toEqual(['C0', 'C3', 'C6']);
    expect(yTickLabelCount(line)).toBeGreaterThanOrEqual(1);
  });

  it('parses label-skip and label-skip-gap attributes in MCScaleLayer.applyToConfig', () => {
    const scope = document.createElement('div');
    scope.innerHTML =
      '<mc-scale-layer x-label-skip="3" y-label-skip="true" x-label-skip-gap="12"></mc-scale-layer>' +
      '<mc-scale-layer target="x" label-skip="4" label-skip-gap="0"></mc-scale-layer>' +
      '<mc-scale-layer y-label-skip="false"></mc-scale-layer>';
    document.body.appendChild(scope);

    const base: ScaleConfig = {
      x: { type: 'point' },
      y: { type: 'linear' }
    };

    const combined = scope.children[0] as MCScaleLayer;
    const combinedResult = combined.applyToConfig(base);
    expect(combinedResult.x.labelSkip).toBe(3);
    expect(combinedResult.x.labelSkipGap).toBe(12);
    expect(combinedResult.y.labelSkip).toBe(true);

    const targeted = scope.children[1] as MCScaleLayer;
    const targetedResult = targeted.applyToConfig(base);
    expect(targetedResult.x.labelSkip).toBe(4);
    expect(targetedResult.x.labelSkipGap).toBe(0);
    expect(targetedResult.y.labelSkip).toBeUndefined();

    const off = scope.children[2] as MCScaleLayer;
    expect(off.applyToConfig(base).y.labelSkip).toBe(false);
  });
});