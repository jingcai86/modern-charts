import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  registerModernCharts,
  type BarDatum,
  type MCBarChart
} from '../src/index';
import {
  RENDERER_MODES,
  installRendererHarness,
  readRenderedBars,
  type RendererTestHarness
} from './helpers/renderer-harness';

const BAR_DATA: BarDatum[] = [
  { category: 'Q1', Cloud: 2, Edge: 120 },
  { category: 'Q2', Cloud: 60, Edge: 180 }
];

describe.each(RENDERER_MODES)('Bar Chart Enhancements (Issue #73) [%s]', (renderer) => {
  let harness: RendererTestHarness;

  beforeAll(async () => {
    await registerModernCharts();
  });

  beforeEach(() => {
    harness = installRendererHarness(renderer);
  });

  afterEach(() => {
    harness.restore();
    document.body.innerHTML = '';
  });

  it('supports padding, innerPadding, barMaxWidth, barMinHeight, min/max, and reverse', () => {
    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    document.body.appendChild(bar);

    bar.config = {
      width: 560,
      height: 360,
      renderer,
      // Geometry assertions read GPU buffers synchronously; skip the entry transition.
      animate: false,
      indexBy: 'category',
      keys: ['Cloud', 'Edge'],
      groupMode: 'grouped',
      layout: 'vertical',
      padding: 0.3,
      innerPadding: 10,
      barMaxWidth: 28,
      barMinHeight: 14,
      min: 0,
      max: 250,
      data: BAR_DATA
    };

    const rects = readRenderedBars(bar, harness);
    expect(rects.length).toBe(4);

    // Every bar width is capped by barMaxWidth = 28
    for (const r of rects) {
      expect(r.width).toBeLessThanOrEqual(28.01);
    }

    // Small Q1 Cloud bar (value = 2 on 0..250 domain) is boosted to at least barMinHeight = 14px
    const q1Cloud = rects.find((r) => r.key === 'Cloud' && r.indexValue === 'Q1')!;
    expect(q1Cloud.height).toBeGreaterThanOrEqual(14);

    // Gap between Q1 Cloud and Q1 Edge equals innerPadding = 10px
    const q1Edge = rects.find((r) => r.key === 'Edge' && r.indexValue === 'Q1')!;
    const gap = q1Edge.x - (q1Cloud.x + q1Cloud.width);
    expect(gap).toBeCloseTo(10, 2);

    // Reversing value scale places zero baseline at the top (y = 0)
    bar.config = {
      ...bar.config,
      reverse: true
    };
    const reversedRects = readRenderedBars(bar, harness);
    const reversedQ1Edge = reversedRects.find(
      (r) => r.key === 'Edge' && r.indexValue === 'Q1'
    )!;
    expect(reversedQ1Edge.y).toBeCloseTo(0, 2);
  });
});
