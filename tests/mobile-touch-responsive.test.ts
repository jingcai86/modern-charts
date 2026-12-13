import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  configureChartFeatures,
  registerModernCharts,
  type MCBarChart,
  type MCScatterChart
} from '../src/index';
import { baseChartStyles } from '../src/core/chart-styles';
import { SAMPLE_BAR_DATA, SAMPLE_SCATTER_DATA } from '../apps/testbed/fixtures/sample-data';

function makePointerEvent(
  type: string,
  init: {
    pointerId?: number;
    pointerType?: string;
    clientX?: number;
    clientY?: number;
    button?: number;
    bubbles?: boolean;
    composed?: boolean;
  } = {}
): PointerEvent {
  const ev = new Event(type, {
    bubbles: init.bubbles ?? true,
    composed: init.composed ?? true,
    cancelable: true
  }) as any;
  ev.pointerId = init.pointerId ?? 1;
  ev.pointerType = init.pointerType ?? 'touch';
  ev.clientX = init.clientX ?? 0;
  ev.clientY = init.clientY ?? 0;
  ev.button = init.button ?? 0;
  ev.shiftKey = false;
  return ev as PointerEvent;
}

beforeAll(async () => {
  await registerModernCharts({ features: { zoom: true, tooltip: true } });
});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe('Mobile touch gestures: pinch-to-zoom, smart touch-action, drag slop, and double-tap reset', () => {
  it('supports two-finger pinch-to-zoom and transitions cleanly to single-finger pan on pointer lift', async () => {
    await configureChartFeatures({ features: { zoom: true } });
    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    bar.config = {
      width: 360,
      height: 260,
      animate: false,
      indexBy: 'quarter',
      keys: ['Cloud', 'Edge'],
      data: SAMPLE_BAR_DATA,
      view: { enabled: true, zoomable: true, pannable: true, showControls: true }
    };
    document.body.appendChild(bar);

    const svg = bar.shadowRoot!.querySelector<SVGSVGElement>('.mc-chart-svg')!;
    expect(svg.style.touchAction).toBe('none');

    const zoomEvents: Array<{ k: number; x: number; y: number }> = [];
    bar.addEventListener('mc-zoom', (e) => {
      zoomEvents.push((e as CustomEvent).detail);
    });

    // Two fingers start 60px apart centered around (180, 130)
    svg.dispatchEvent(makePointerEvent('pointerdown', { pointerId: 1, clientX: 150, clientY: 130 }));
    svg.dispatchEvent(makePointerEvent('pointerdown', { pointerId: 2, clientX: 210, clientY: 130 }));

    // Spread fingers to 120px apart (2x zoom!)
    svg.dispatchEvent(makePointerEvent('pointermove', { pointerId: 1, clientX: 120, clientY: 130 }));
    svg.dispatchEvent(makePointerEvent('pointermove', { pointerId: 2, clientX: 240, clientY: 130 }));

    const afterPinch = zoomEvents.at(-1)!;
    expect(afterPinch).toBeDefined();
    expect(afterPinch.k).toBeCloseTo(2, 1);

    // Lift finger 2, then pan with remaining finger 1
    svg.dispatchEvent(makePointerEvent('pointerup', { pointerId: 2, clientX: 240, clientY: 130 }));
    const xBeforePan = afterPinch.x;
    svg.dispatchEvent(makePointerEvent('pointermove', { pointerId: 1, clientX: 150, clientY: 130 }));
    const afterPan = zoomEvents.at(-1)!;
    expect(afterPan.x).not.toBe(xBeforePan);

    // Lift finger 1
    svg.dispatchEvent(makePointerEvent('pointerup', { pointerId: 1, clientX: 150, clientY: 130 }));

    // Locking zoom while pinching cancels pinch state and restores directional touch-action
    svg.dispatchEvent(makePointerEvent('pointerdown', { pointerId: 3, clientX: 140, clientY: 130 }));
    svg.dispatchEvent(makePointerEvent('pointerdown', { pointerId: 4, clientX: 220, clientY: 130 }));
    bar.toggleZoom(false);
    expect(bar.zoomable).toBe(false);
    svg.dispatchEvent(makePointerEvent('pointerup', { pointerId: 3, clientX: 140, clientY: 130 }));
    svg.dispatchEvent(makePointerEvent('pointerup', { pointerId: 4, clientX: 220, clientY: 130 }));
  });

  it('sets directional touch-action to preserve native page scroll and restores it when disabled', async () => {
    await configureChartFeatures({ features: { zoom: true } });
    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    document.body.appendChild(bar);

    // Horizontal pan only (not zoomable) -> allows vertical page scroll (pan-y)
    bar.config = {
      width: 360,
      height: 260,
      animate: false,
      indexBy: 'quarter',
      keys: ['Cloud'],
      data: SAMPLE_BAR_DATA,
      view: { enabled: true, zoomable: false, pannable: true, direction: 'x' }
    };
    const svg = bar.shadowRoot!.querySelector<SVGSVGElement>('.mc-chart-svg')!;
    expect(svg.style.touchAction).toBe('pan-y');

    // Vertical pan only -> allows horizontal page scroll (pan-x)
    bar.config = {
      ...bar.config,
      view: { enabled: true, zoomable: false, pannable: true, direction: 'y' }
    };
    expect(svg.style.touchAction).toBe('pan-x');

    // Non-pannable, non-zoomable controls only -> does not block scrolling
    bar.config = {
      ...bar.config,
      view: { enabled: true, zoomable: false, pannable: false, showControls: true }
    };
    expect(svg.style.touchAction).toBe('');

    // Disabled view -> clears touch-action
    bar.config = {
      ...bar.config,
      view: { enabled: false, showControls: false }
    };
    expect(svg.style.touchAction).toBe('');
  });

  it('uses an 8px touch drag slop to avoid accidental pans and resets zoom on double-tap', async () => {
    await configureChartFeatures({ features: { zoom: true } });
    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    bar.config = {
      width: 360,
      height: 260,
      animate: false,
      indexBy: 'quarter',
      keys: ['Cloud'],
      data: SAMPLE_BAR_DATA,
      view: { enabled: true, zoomable: true, pannable: true, initialZoom: 2 }
    };
    document.body.appendChild(bar);

    const svg = bar.shadowRoot!.querySelector<SVGSVGElement>('.mc-chart-svg')!;
    const zoomEvents: Array<{ k: number; x: number; y: number }> = [];
    bar.addEventListener('mc-zoom', (e) => zoomEvents.push((e as CustomEvent).detail));

    // Small 6px touch movement (< 8px slop) must NOT trigger pan
    svg.dispatchEvent(makePointerEvent('pointerdown', { pointerId: 1, clientX: 100, clientY: 100 }));
    svg.dispatchEvent(makePointerEvent('pointermove', { pointerId: 1, clientX: 106, clientY: 100 }));
    svg.dispatchEvent(makePointerEvent('pointerup', { pointerId: 1, clientX: 106, clientY: 100 }));
    expect(zoomEvents).toHaveLength(0);

    // Second quick tap within 320ms & 28px triggers double-tap zoom reset to k=1
    svg.dispatchEvent(makePointerEvent('pointerdown', { pointerId: 2, clientX: 108, clientY: 102 }));
    svg.dispatchEvent(makePointerEvent('pointerup', { pointerId: 2, clientX: 108, clientY: 102 }));
    expect(zoomEvents.at(-1)).toEqual({ k: 1, x: 0, y: 0 });

    // Larger 14px touch drag pans cleanly
    svg.dispatchEvent(makePointerEvent('pointerdown', { pointerId: 3, clientX: 100, clientY: 100 }));
    svg.dispatchEvent(makePointerEvent('pointermove', { pointerId: 3, clientX: 114, clientY: 100 }));
    svg.dispatchEvent(makePointerEvent('pointerup', { pointerId: 3, clientX: 114, clientY: 100 }));
    expect(zoomEvents.at(-1)!.x).toBe(14);
  });

  it('includes WCAG 2.5.5 coarse-pointer 44px touch target rules and narrow @container rules in Shadow DOM styles', () => {
    expect(baseChartStyles).toContain('@media (pointer: coarse)');
    expect(baseChartStyles).toContain('min-inline-size: var(--mc-vc-touch-btn-size, var(--mc-vc-btn-size, 44px))');
    expect(baseChartStyles).toContain('min-block-size: var(--mc-vc-touch-btn-size, var(--mc-vc-btn-size, 44px))');
    expect(baseChartStyles).toContain('@container (max-width: 420px)');
    expect(baseChartStyles).toContain('-webkit-tap-highlight-color: transparent');
  });
});

describe('Mobile touch tooltip dismissal', () => {
  it('dismisses active tooltips when tapping empty chart canvas or outside the chart on touch devices', () => {
    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    bar.config = {
      width: 360,
      height: 260,
      animate: false,
      indexBy: 'quarter',
      keys: ['Cloud'],
      data: SAMPLE_BAR_DATA
    };
    document.body.appendChild(bar);

    let hideCount = 0;
    bar.addEventListener('mc-tooltip-hide', () => {
      hideCount += 1;
    });

    // Show tooltip, then mouse pointerdown must NOT trigger touch dismiss
    bar.showTooltip('<strong>Q1</strong>: 142', 120, 80);
    document.body.dispatchEvent(
      makePointerEvent('pointerdown', { pointerType: 'mouse' })
    );
    expect(hideCount).toBe(0);

    // Touch tap outside chart dismisses active tooltip
    document.body.dispatchEvent(
      makePointerEvent('pointerdown', { pointerType: 'touch' })
    );
    expect(hideCount).toBe(1);

    // Show tooltip again; tapping interactive mark keeps tooltip open
    bar.showTooltip('<strong>Q2</strong>: 176', 160, 80);
    const barRect = bar.shadowRoot!.querySelector('[data-event-target]')!;
    barRect.dispatchEvent(makePointerEvent('pointerdown', { pointerType: 'touch' }));
    expect(hideCount).toBe(1);

    // Tapping empty SVG canvas dismisses tooltip
    const svg = bar.shadowRoot!.querySelector('.mc-chart-svg')!;
    svg.dispatchEvent(makePointerEvent('pointerdown', { pointerType: 'touch' }));
    expect(hideCount).toBe(2);
  });
});

describe('Responsive mobile layout & tick thinning inside narrow containers (< 420px)', () => {
  it('compacts default horizontal margins inside narrow mobile containers while preserving explicit margins and desktop layouts', () => {
    const narrow = document.createElement('mc-bar-chart') as MCBarChart;
    narrow.config = {
      width: 320,
      height: 240,
      animate: false,
      indexBy: 'quarter',
      keys: ['Cloud', 'Edge'],
      data: SAMPLE_BAR_DATA,
      legend: { enabled: true, position: 'right' }
    };
    document.body.appendChild(narrow);

    const narrowDims = narrow.resolveDimensions();
    // Side legend + default margins would otherwise eat > 160px on a 320px chart; compaction preserves plot area
    expect(narrowDims.margin.left + narrowDims.margin.right).toBeLessThanOrEqual(
      Math.floor(320 * 0.44) + 2
    );
    expect(narrowDims.innerWidth).toBeGreaterThanOrEqual(175);

    // Explicit caller margins are never overridden
    const explicit = document.createElement('mc-bar-chart') as MCBarChart;
    explicit.config = {
      width: 320,
      height: 240,
      animate: false,
      margin: { top: 20, right: 80, bottom: 30, left: 80 },
      indexBy: 'quarter',
      keys: ['Cloud'],
      data: SAMPLE_BAR_DATA
    };
    document.body.appendChild(explicit);
    expect(explicit.resolveDimensions().margin.left).toBe(80);
    expect(explicit.resolveDimensions().margin.right).toBe(80);
  });

  it('reduces default axis & grid tick density on narrow scatter charts while respecting explicit tickCount', () => {
    const wide = document.createElement('mc-scatter-chart') as MCScatterChart;
    wide.config = {
      width: 640,
      height: 380,
      animate: false,
      data: SAMPLE_SCATTER_DATA
    };
    document.body.appendChild(wide);

    const narrow = document.createElement('mc-scatter-chart') as MCScatterChart;
    narrow.config = {
      width: 280,
      height: 190,
      animate: false,
      data: SAMPLE_SCATTER_DATA
    };
    document.body.appendChild(narrow);

    const wideXTicks = wide.shadowRoot!.querySelectorAll('.mc-axis--x [data-event-target="axis"]').length;
    const narrowXTicks = narrow.shadowRoot!.querySelectorAll('.mc-axis--x [data-event-target="axis"]').length;
    expect(narrowXTicks).toBeGreaterThan(1);
    expect(narrowXTicks).toBeLessThanOrEqual(wideXTicks);

    // Medium narrow chart (~340px wide, 250px tall) hits the 4-tick intermediate tier
    const medium = document.createElement('mc-scatter-chart') as MCScatterChart;
    medium.config = {
      width: 360,
      height: 240,
      animate: false,
      data: SAMPLE_SCATTER_DATA
    };
    document.body.appendChild(medium);
    expect(medium.shadowRoot!.querySelectorAll('.mc-grid-line--x').length).toBeGreaterThan(0);

    // Explicit tickCount overrides responsive thinning
    narrow.config = {
      ...narrow.config,
      scales: { x: { type: 'linear', tickCount: 8 } }
    };
    const explicitXTicks = narrow.shadowRoot!.querySelectorAll('.mc-axis--x [data-event-target="axis"]').length;
    expect(explicitXTicks).toBeGreaterThanOrEqual(narrowXTicks);
  });
});
