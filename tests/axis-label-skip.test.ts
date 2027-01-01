import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  registerModernCharts,
  type MCBarChart,
  type MCLineChart
} from '../src/index';
import type { MCScaleLayer } from '../src/components/layers/mc-layers';
import type { ScaleConfig } from '../src/core/types';

// Issue #383: axis label skipping via xScale/yScale `labelSkip`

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

describe('Axis label skipping (Issue #383)', () => {
  beforeAll(async () => {
    await registerModernCharts();
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('thins X tick labels on a line chart with xScale.labelSkip (keeps first tick)', () => {
    const line = document.createElement('mc-line-chart') as MCLineChart;
    line.config = {
      width: 720,
      height: 320,
      animate: false,
      xScale: { type: 'point', labelSkip: 3 },
      data: [{ id: 'S', data: LINE_DATA }]
    };
    document.body.appendChild(line);

    // 9 categories → default keeps all 9; stride 3 keeps indices 0, 3, 6
    expect(xTickLabels(line)).toEqual(['C0', 'C3', 'C6']);
  });

  it('treats labelSkip: true as keeping every 2nd label', () => {
    const line = document.createElement('mc-line-chart') as MCLineChart;
    line.config = {
      width: 720,
      height: 320,
      animate: false,
      xScale: { type: 'point', labelSkip: true },
      data: [
        {
          id: 'S',
          data: CATEGORIES.slice(0, 6).map((c, i) => ({ x: c, y: i + 1 }))
        }
      ]
    };
    document.body.appendChild(line);

    expect(xTickLabels(line)).toEqual(['C0', 'C2', 'C4']);
  });

  it('thins Y tick labels with yScale.labelSkip on the same render', () => {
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

  it('thins dense date labels through the shared time axis path', () => {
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

    const base = document.createElement('mc-line-chart') as MCLineChart;
    base.config = {
      width: 320,
      height: 320,
      animate: false,
      xScale: { type: 'time' },
      data: [{ id: 'S', data: dates }]
    };
    document.body.appendChild(base);
    const baseCount = xTickLabels(base).length;

    const skipped = document.createElement('mc-line-chart') as MCLineChart;
    skipped.config = {
      width: 320,
      height: 320,
      animate: false,
      xScale: { type: 'time', labelSkip: 2 },
      data: [{ id: 'S', data: dates }]
    };
    document.body.appendChild(skipped);
    const skipCount = xTickLabels(skipped).length;

    expect(skipCount).toBeLessThan(baseCount);
    expect(skipCount).toBeGreaterThanOrEqual(Math.ceil(baseCount / 2));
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

  it('parses label-skip attributes in MCScaleLayer.applyToConfig', () => {
    const scope = document.createElement('div');
    scope.innerHTML =
      '<mc-scale-layer x-label-skip="3" y-label-skip="true"></mc-scale-layer>' +
      '<mc-scale-layer target="x" label-skip="4"></mc-scale-layer>';
    document.body.appendChild(scope);

    const base: ScaleConfig = {
      x: { type: 'point' },
      y: { type: 'linear' }
    };

    const combined = scope.children[0] as MCScaleLayer;
    const combinedResult = combined.applyToConfig(base);
    expect(combinedResult.x.labelSkip).toBe(3);
    expect(combinedResult.y.labelSkip).toBe(true);

    const targeted = scope.children[1] as MCScaleLayer;
    const targetedResult = targeted.applyToConfig(base);
    expect(targetedResult.x.labelSkip).toBe(4);
    expect(targetedResult.y.labelSkip).toBeUndefined();
  });
});