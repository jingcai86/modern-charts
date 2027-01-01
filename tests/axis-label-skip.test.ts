import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  registerModernCharts,
  type MCBarChart,
  type MCLineChart
} from '../src/index';
import {
  normalizeOverflowStrategy,
  resolveLabelOverflowConfig
} from '../src/core/label-overflow-config';

// Issue #383: the 'skip' overflow strategy on axis ticks — dense labels are
// measured with pretext and skipped so kept labels fit evenly with `skipGap`
// (default 6px). On by default; any other strategy takes back control.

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

function denseDates(): Array<{ x: Date; y: number; label: string }> {
  return Array.from({ length: 14 }, (_, i) => {
    const d = new Date(2020, 4, 1 + i);
    return {
      x: d,
      y: i,
      label: `${String(d.getMonth() + 1).padStart(2, '0')}/${String(
        d.getDate()
      ).padStart(2, '0')}/2020`
    };
  });
}

describe("Axis tick 'skip' overflow strategy (Issue #383)", () => {
  beforeAll(async () => {
    await registerModernCharts();
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('normalizes the skip strategies and resolves skipGap', () => {
    expect(normalizeOverflowStrategy('skip')).toBe('skip');
    expect(normalizeOverflowStrategy('skip-rotate')).toBe('skip-rotate');
    expect(normalizeOverflowStrategy('skip-wrap')).toBe('skip-wrap');
    const resolved = resolveLabelOverflowConfig({
      overflow: { strategy: 'skip', skipGap: 12 }
    });
    expect(resolved.strategy).toBe('skip');
    expect(resolved.skipGap).toBe(12);
    expect(resolveLabelOverflowConfig({}).skipGap).toBeUndefined();
  });

  it('keeps every label by default when measured labels fit (6px gap)', () => {
    const line = document.createElement('mc-line-chart') as MCLineChart;
    line.config = {
      width: 720,
      height: 320,
      animate: false,
      data: [{ id: 'S', data: LINE_DATA }]
    };
    document.body.appendChild(line);

    expect(xTickLabels(line)).toEqual(CATEGORIES);
  });

  it('skips dense date labels by default versus strategy none rendering all', () => {
    const data = [{ id: 'S', data: denseDates() }];

    const none = document.createElement('mc-line-chart') as MCLineChart;
    none.config = {
      width: 320,
      height: 320,
      animate: false,
      xScale: { type: 'time', tickCount: 20 },
      labels: [{ overflow: { strategy: 'none' } }],
      data
    };
    document.body.appendChild(none);
    const noneCount = xTickLabels(none).length;

    const defaulted = document.createElement('mc-line-chart') as MCLineChart;
    defaulted.config = {
      width: 320,
      height: 320,
      animate: false,
      xScale: { type: 'time', tickCount: 20 },
      data
    };
    document.body.appendChild(defaulted);
    const defaultCount = xTickLabels(defaulted).length;

    expect(noneCount).toBeGreaterThan(2);
    expect(defaultCount).toBeLessThan(noneCount);
    expect(defaultCount).toBeGreaterThanOrEqual(2);
  });

  it('honors skipGap in the fit calculation on both axes', () => {
    const line = document.createElement('mc-line-chart') as MCLineChart;
    line.config = {
      width: 720,
      height: 320,
      animate: false,
      labels: [{ overflow: { strategy: 'skip', skipGap: 10000 } }],
      data: [{ id: 'S', data: LINE_DATA }]
    };
    document.body.appendChild(line);

    // A gap larger than the whole plot can only ever fit the first label
    expect(xTickLabels(line)).toEqual(['C0']);
    expect(yTickLabelCount(line)).toBe(1);
  });

  it('skip-rotate rotates overflowing ticks and skips by the rotated footprint', () => {
    const line = document.createElement('mc-line-chart') as MCLineChart;
    line.config = {
      width: 720,
      height: 320,
      animate: false,
      labels: [
        { overflow: { strategy: 'skip-rotate', maxRotation: -45 } }
      ],
      data: [
        {
          id: 'S',
          data: LONG_CATEGORIES.map((c, i) => ({ x: c, y: i + 1 }))
        }
      ]
    };
    document.body.appendChild(line);

    const labels = xTickLabels(line);
    // Dense labels are still skipped, just fewer of them would be needed
    expect(labels.length).toBeLessThan(LONG_CATEGORIES.length);
    expect(labels.length).toBeGreaterThanOrEqual(2);
    // Overflowing kept labels render rotated
    const transforms = Array.from(
      line.shadowRoot!.querySelectorAll('[data-label-id^="x-tick-"]')
    ).map((el) => el.getAttribute('transform') ?? '');
    expect(transforms.some((t) => t.includes('rotate('))).toBe(true);
  });

  it('skip-wrap wraps ticks into lines so more labels fit before skipping', () => {
    const line = document.createElement('mc-line-chart') as MCLineChart;
    line.config = {
      width: 900,
      height: 320,
      animate: false,
      labels: [{ overflow: { strategy: 'skip-wrap' } }],
      data: [
        {
          id: 'S',
          data: LONG_CATEGORIES.map((c, i) => ({ x: c, y: i + 1 }))
        }
      ]
    };
    document.body.appendChild(line);

    // Wrapped labels are narrow enough that every tick fits — nothing skipped
    expect(xTickLabels(line)).toHaveLength(LONG_CATEGORIES.length);
    const wrapped = Array.from(
      line.shadowRoot!.querySelectorAll('[data-label-id^="x-tick-"]')
    ).some((el) => el.querySelectorAll('tspan').length > 1);
    expect(wrapped).toBe(true);
  });

  it('lets an explicit strategy (rotate/truncate) take back control', () => {
    const data = [
      {
        id: 'S',
        data: LONG_CATEGORIES.map((c, i) => ({ x: c, y: i + 1 }))
      }
    ];

    const rotate = document.createElement('mc-line-chart') as MCLineChart;
    rotate.config = {
      width: 480,
      height: 320,
      animate: false,
      labels: [{ overflow: { strategy: 'rotate', maxRotation: -45 } }],
      data
    };
    document.body.appendChild(rotate);
    expect(xTickLabels(rotate)).toHaveLength(LONG_CATEGORIES.length);

    const truncate = document.createElement('mc-line-chart') as MCLineChart;
    truncate.config = {
      width: 480,
      height: 320,
      animate: false,
      labels: [{ overflow: { strategy: 'truncate' } }],
      data
    };
    document.body.appendChild(truncate);
    // All labels render (truncated to their slots) — nothing is skipped
    const truncateLabels = xTickLabels(truncate);
    expect(truncateLabels).toHaveLength(LONG_CATEGORIES.length);
    expect(truncateLabels[0].startsWith('Enterpri')).toBe(true);
  });

  it('ignores label entries targeting other label types (data-only override)', () => {
    const line = document.createElement('mc-line-chart') as MCLineChart;
    line.config = {
      width: 320,
      height: 320,
      animate: false,
      xScale: { type: 'time', tickCount: 20 },
      labels: [{ target: 'data', overflow: { strategy: 'none' } }],
      data: [{ id: 'S', data: denseDates() }]
    };
    document.body.appendChild(line);

    // Axis ticks still skip by default — the data-targeted entry does not apply
    const thinnedCount = xTickLabels(line).length;
    expect(thinnedCount).toBeGreaterThanOrEqual(2);
    expect(thinnedCount).toBeLessThan(14);
  });

  it('thins dense bar chart category labels by default', () => {
    const rows = Array.from({ length: 10 }, (_, i) => ({
      name: `Category-${String(i).padStart(2, '0')}`,
      v: i + 1
    }));

    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    bar.config = {
      width: 480,
      height: 320,
      animate: false,
      indexBy: 'name',
      data: rows
    };
    document.body.appendChild(bar);
    const thinned = xTickLabels(bar);

    const full = document.createElement('mc-bar-chart') as MCBarChart;
    full.config = {
      width: 480,
      height: 320,
      animate: false,
      indexBy: 'name',
      labels: [{ overflow: { strategy: 'none' } }],
      data: rows
    };
    document.body.appendChild(full);
    const all = xTickLabels(full);

    expect(all).toHaveLength(10);
    expect(thinned.length).toBeLessThan(all.length);
    expect(thinned.length).toBeGreaterThanOrEqual(2);
    expect(thinned[0]).toBe(all[0]);
  });
});
