import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { MCBarChart } from '../src/charts/mc-bar-chart';
import { registerBarChart } from '../src/entries/bar';
import {
  buildEntranceQuadSnapshot,
  canTransitionQuadFrames,
  runQuadBufferTransition,
  type QuadFrameSnapshot
} from '../src/core/webgl-quad-animation';
import { createMockWebGL2Capture, type MockWebGL2Capture } from './helpers/renderer-harness';

let mock: MockWebGL2Capture;

beforeAll(async () => {
  await registerBarChart({ features: { webgl: true } });
});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function makeChart(config: Record<string, unknown>): MCBarChart {
  mock = createMockWebGL2Capture();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    (type: string) => (type === 'webgl2' ? (mock.gl as WebGL2RenderingContext) : null)
  );
  const chart = document.createElement('mc-bar-chart') as MCBarChart;
  document.body.appendChild(chart);
  chart.config = {
    width: 560,
    height: 360,
    renderer: 'webgl',
    indexBy: 'category',
    keys: ['Spend'],
    ...config
  };
  return chart;
}

const DATA_A = [
  { category: 'Alpha', Spend: 30 },
  { category: 'Beta', Spend: 70 },
  { category: 'Gamma', Spend: 50 }
];
const DATA_B = [
  { category: 'Alpha', Spend: 90 },
  { category: 'Beta', Spend: 10 },
  { category: 'Gamma', Spend: 60 }
];

/** Last uploaded instanced rect buffer (vec4 x,y,w,h per instance; attribute location 1). */
function lastRects(): number[] {
  return Array.from(mock.getAttributeBuffer(1) ?? new Float32Array(0));
}

const enabledConfig = {
  enabled: true,
  duration: 500,
  easing: 'cubic-out' as const,
  stagger: 0,
  streamDelay: 0
};

function quadFrame(heights: number[]): QuadFrameSnapshot {
  const count = heights.length;
  const rects = new Float32Array(count * 4);
  const fills = new Float32Array(count * 4);
  const corners = new Float32Array(count * 2);
  const groups = new Float32Array(count);
  heights.forEach((h, i) => {
    rects[i * 4] = 10 + i * 20;
    rects[i * 4 + 1] = 100 - h;
    rects[i * 4 + 2] = 16;
    rects[i * 4 + 3] = h;
    fills[i * 4] = 0.2;
    fills[i * 4 + 1] = 0.4;
    fills[i * 4 + 2] = 0.8;
    fills[i * 4 + 3] = 1;
    corners[i * 2] = 3;
    corners[i * 2 + 1] = 0;
    groups[i] = i;
  });
  return { rects, fillColors: fills, cornerAndShape: corners, groupIds: groups, count, mode: 'bar' };
}

describe('webgl-quad-animation pure logic', () => {
  it('collapses vertical bars to their baseline and dims alpha for entrance frames', () => {
    const next = quadFrame([40, 80]);
    const entry = buildEntranceQuadSnapshot(next, 'bars-vertical');
    expect(entry.rects[1]).toBe(100); // y moved down by h
    expect(entry.rects[3]).toBe(0); // height collapsed
    expect(entry.fillColors[3]).toBeCloseTo(0.25);
    const horizontal = buildEntranceQuadSnapshot(next, 'bars-horizontal');
    expect(horizontal.rects[2]).toBe(0); // width collapsed
    expect(horizontal.rects[3]).toBe(40); // height untouched
    const fade = buildEntranceQuadSnapshot(next, 'fade');
    expect(Array.from(fade.rects)).toEqual(Array.from(next.rects));
    expect(fade.fillColors[3]).toBeCloseTo(0.25);
  });

  it('only transitions same-shape frames within one mode when enabled', () => {
    const a = quadFrame([10, 20]);
    const b = quadFrame([30, 40]);
    expect(canTransitionQuadFrames(a, b, enabledConfig)).toBe(true);
    expect(canTransitionQuadFrames(null, b, enabledConfig)).toBe(false);
    expect(canTransitionQuadFrames(a, quadFrame([10, 20, 30]), enabledConfig)).toBe(false);
    expect(canTransitionQuadFrames(a, { ...b, mode: 'heatmap' }, enabledConfig)).toBe(false);
    expect(canTransitionQuadFrames(a, b, { ...enabledConfig, enabled: false })).toBe(false);
    const reordered = quadFrame([30, 40]);
    reordered.groupIds[0] = 9;
    expect(canTransitionQuadFrames(a, reordered, enabledConfig)).toBe(false);
  });

  it('steps interpolated frames, settles exactly on the target, and snaps via the settle closure', () => {
    const scheduled: Array<(now: number) => void> = [];
    vi.stubGlobal('requestAnimationFrame', (cb: (now: number) => void) => {
      scheduled.push(cb);
      return scheduled.length;
    });
    const fakeSurface = {
      quadAnimRaf: null as number | null,
      quadAnimSettle: null as null | (() => void),
      cancelQuadAnimation() {
        this.quadAnimRaf = null;
        this.quadAnimSettle = null;
      }
    };
    const uploaded: number[][] = [];
    const animated = runQuadBufferTransition({
      surface: fakeSurface as never,
      prev: quadFrame([10, 20]),
      next: quadFrame([50, 80]),
      config: enabledConfig,
      entranceKind: null,
      upload: (frame) => uploaded.push(Array.from(frame.rects)),
      draw: () => {}
    });
    expect(animated).toBe(true);
    // First frame draws synchronously at t=0: still at the source geometry.
    expect(uploaded[0][3]).toBe(10);
    // The settle closure restores the exact target frame when invoked mid-flight.
    uploaded.length = 0;
    fakeSurface.quadAnimSettle!();
    expect(uploaded.at(-1)![3]).toBe(50);
    expect(uploaded.at(-1)![7]).toBe(80);
    // Driving the scheduled frame past the duration finishes and clears state.
    scheduled[0](100000);
    expect(fakeSurface.quadAnimRaf).toBe(null);
    expect(fakeSurface.quadAnimSettle).toBe(null);
    vi.unstubAllGlobals();
  });
});

describe('webgl quad animation integration', () => {
  it('animates bars in on mount and settles with non-zero heights', async () => {
    vi.useFakeTimers();
    makeChart({ animate: true, data: DATA_A });
    // Entry frame collapses heights toward the baseline.
    expect(lastRects().filter((_, i) => i % 4 === 3).every((h) => h === 0)).toBe(true);
    const drawsAfterMount = mock.drawCalls.length;

    await vi.advanceTimersByTimeAsync(2000);

    expect(lastRects().some((_, i) => i % 4 === 3 && _ > 0)).toBe(true);
    expect(mock.drawCalls.length).toBeGreaterThan(drawsAfterMount);
  });

  it('tweens geometry when data changes with the same instance count', async () => {
    vi.useFakeTimers();
    const chart = makeChart({ animate: true, data: DATA_A });
    await vi.advanceTimersByTimeAsync(2000);
    const before = lastRects();

    chart.config = { ...chart.config, data: DATA_B };
    await vi.advanceTimersByTimeAsync(120);
    const mid = lastRects();
    // Mid-flight: partially moved away from the old geometry...
    expect(mid).not.toEqual(before);
    // ...but not yet at the new one.
    await vi.advanceTimersByTimeAsync(2000);
    const after = lastRects();
    expect(after).not.toEqual(before);
    expect(after).not.toEqual(mid);
  });

  it('snaps without extra frames when animate is false', async () => {
    vi.useFakeTimers();
    const chart = makeChart({ animate: false, data: DATA_A });
    await vi.advanceTimersByTimeAsync(2000);
    const before = lastRects();

    chart.config = { ...chart.config, data: DATA_B };
    const drawsAfterChange = mock.drawCalls.length;
    await vi.advanceTimersByTimeAsync(2000);

    expect(mock.drawCalls.length).toBe(drawsAfterChange);
    expect(lastRects()).not.toEqual(before);
  });

  it('snaps when prefers-reduced-motion is set', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string) =>
      ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false
      }) as unknown as MediaQueryList
    );
    vi.useFakeTimers();
    const chart = makeChart({ animate: true, data: DATA_A });
    await vi.advanceTimersByTimeAsync(2000);
    const before = lastRects();
    const drawsBeforeChange = mock.drawCalls.length;

    chart.config = { ...chart.config, data: DATA_B };
    const drawsAfterChange = mock.drawCalls.length;
    await vi.advanceTimersByTimeAsync(2000);

    expect(mock.drawCalls.length).toBe(drawsAfterChange);
    expect(mock.drawCalls.length).toBeGreaterThan(drawsBeforeChange);
    expect(lastRects()).not.toEqual(before);
  });
});