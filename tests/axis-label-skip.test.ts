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
import { truncateTextWithPretext } from '../src/core/label-truncate';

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

  it('skip-rotate rotates overflowing ticks and skips only when rotated parallel strips collide', () => {
    const sparse = document.createElement('mc-line-chart') as MCLineChart;
    sparse.config = {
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
    document.body.appendChild(sparse);
    // 5 rotated labels on a 720px axis have generous diagonal clearance — none skipped
    expect(xTickLabels(sparse)).toHaveLength(LONG_CATEGORIES.length);
    const sparseTransforms = Array.from(
      sparse.shadowRoot!.querySelectorAll('[data-label-id^="x-tick-"]')
    ).map((el) => el.getAttribute('transform') ?? '');
    expect(sparseTransforms.some((t) => t.includes('rotate('))).toBe(true);

    // On a truly dense axis (20 categories in 320px), rotated labels still collide and get skipped,
    // while keeping more labels than unrotated horizontal 'skip'
    const denseCats = Array.from({ length: 20 }, (_, i) => `Enterprise Category ${i + 1}`);
    const denseData = [{ id: 'S', data: denseCats.map((c, i) => ({ x: c, y: i + 1 })) }];

    const denseRotate = document.createElement('mc-line-chart') as MCLineChart;
    denseRotate.config = {
      width: 320,
      height: 320,
      animate: false,
      labels: [{ overflow: { strategy: 'skip-rotate', maxRotation: -45 } }],
      data: denseData
    };
    document.body.appendChild(denseRotate);

    const densePlain = document.createElement('mc-line-chart') as MCLineChart;
    densePlain.config = {
      width: 320,
      height: 320,
      animate: false,
      labels: [{ overflow: { strategy: 'skip' } }],
      data: denseData
    };
    document.body.appendChild(densePlain);

    const rotLabels = xTickLabels(denseRotate);
    const plainLabels = xTickLabels(densePlain);
    expect(rotLabels.length).toBeLessThan(denseCats.length);
    expect(rotLabels.length).toBeGreaterThan(plainLabels.length);
    const rotTransforms = Array.from(
      denseRotate.shadowRoot!.querySelectorAll('[data-label-id^="x-tick-"]')
    ).map((el) => el.getAttribute('transform') ?? '');
    expect(rotTransforms.some((t) => t.includes('rotate('))).toBe(true);
    // Horizontal numeric Y ticks do not rotate and must not be over-skipped
    expect(yTickLabelCount(denseRotate)).toBe(yTickLabelCount(densePlain));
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

  it('honors skipGap even when strategy is omitted (relying on default skip)', () => {
    const line = document.createElement('mc-line-chart') as MCLineChart;
    line.config = {
      width: 720,
      height: 320,
      animate: false,
      labels: [{ overflow: { skipGap: 10000 } }],
      data: [{ id: 'S', data: LINE_DATA }]
    };
    document.body.appendChild(line);

    expect(xTickLabels(line)).toEqual(['C0']);
    expect(yTickLabelCount(line)).toBe(1);
  });

  it('honors HTML label-overflow attribute and declarative <mc-truncate> with skip-gap', () => {
    const data = [{ id: 'S', data: denseDates() }];

    const attrNone = document.createElement('mc-line-chart') as MCLineChart;
    attrNone.setAttribute('label-overflow', 'none');
    attrNone.config = {
      width: 320,
      height: 320,
      animate: false,
      xScale: { type: 'time', tickCount: 20 },
      data
    };
    document.body.appendChild(attrNone);

    const declGap = document.createElement('mc-line-chart') as MCLineChart;
    const truncEl = document.createElement('mc-truncate');
    truncEl.setAttribute('for', 'axis-tick');
    truncEl.setAttribute('strategy', 'skip');
    truncEl.setAttribute('skip-gap', '10000');
    declGap.appendChild(truncEl);
    declGap.config = {
      width: 720,
      height: 320,
      animate: false,
      data: [{ id: 'S', data: LINE_DATA }]
    };
    document.body.appendChild(declGap);

    expect(xTickLabels(attrNone).length).toBeGreaterThan(5);
    expect(xTickLabels(declGap)).toEqual(['C0']);
  });

  it('does not let axis-title overrides disable axis-tick skipping', () => {
    const line = document.createElement('mc-line-chart') as MCLineChart;
    line.config = {
      width: 320,
      height: 320,
      animate: false,
      xScale: { type: 'time', tickCount: 20, title: 'Date' },
      labels: [{ target: 'axis-title', overflow: { strategy: 'truncate' } }],
      data: [{ id: 'S', data: denseDates() }]
    };
    document.body.appendChild(line);

    const count = xTickLabels(line).length;
    expect(count).toBeGreaterThanOrEqual(2);
    expect(count).toBeLessThan(10);
  });

  it('renders kept plain skip labels without re-truncating them to ellipsis', () => {
    const dates = denseDates();
    const line = document.createElement('mc-line-chart') as MCLineChart;
    line.config = {
      width: 280,
      height: 260,
      animate: false,
      data: [{ id: 'S', data: dates.map((d) => ({ x: d.label, y: d.y })) }]
    };
    document.body.appendChild(line);

    const kept = xTickLabels(line);
    expect(kept.length).toBeGreaterThanOrEqual(2);
    expect(kept.length).toBeLessThan(dates.length);
    for (const text of kept) {
      expect(text).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
      expect(text.includes('…')).toBe(false);
    }
  });

  it('does not apply maxHeight truncation cap to skip-wrap (matches wrap)', () => {
    const wrapped = truncateTextWithPretext(
      'Enterprise Cloud Infrastructure Platform Operations',
      { strategy: 'wrap', maxWidth: 80, maxHeight: 16, fontSize: 11 }
    );
    const skipWrapped = truncateTextWithPretext(
      'Enterprise Cloud Infrastructure Platform Operations',
      { strategy: 'skip-wrap', maxWidth: 80, maxHeight: 16, fontSize: 11 }
    );
    expect(skipWrapped.truncated).toBe(false);
    expect(skipWrapped.lines.length).toBe(wrapped.lines.length);
    expect(skipWrapped.text).toBe(wrapped.text);
  });
});
