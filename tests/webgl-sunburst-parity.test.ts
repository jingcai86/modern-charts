import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { MCSunburstChart } from '../src/charts/mc-sunburst-chart';
import type { TooltipPayload } from '../src/components/mc-tooltip.types';
import { getSharedWebGLContextPool } from '../src/core/webgl-context-pool';
import {
  packSunburstBoundary,
  pointInSunburstBoundary,
  SUNBURST_BOUNDARY_STRIDE,
  SUNBURST_FULL_CIRCLE
} from '../src/core/webgl-sunburst-boundary';
import { registerSunburstChart } from '../src/entries/sunburst';
import { sunburstArcPath, type SunburstArcGeometry } from '../src/models/sunburst.model';
import {
  dispatchPlotPointerEvent,
  installRendererHarness,
  readRenderedSunburstArcs,
  type RendererTestHarness
} from './helpers/renderer-harness';

const sector: SunburstArcGeometry = {
  innerRadius: 40,
  outerRadius: 80,
  startAngle: 0,
  endAngle: Math.PI / 2,
  padAngle: 0,
  padRadius: 20,
  cornerRadius: 0
};

function packSector(overrides: Partial<SunburstArcGeometry>) {
  const buffer = new Float32Array(SUNBURST_BOUNDARY_STRIDE);
  const geometry = { ...sector, ...overrides };
  const count = packSunburstBoundary(geometry, sunburstArcPath(geometry), buffer, 0);
  return {
    count,
    contains: (x: number, y: number) => pointInSunburstBoundary(x, y, buffer, 0, count)
  };
}

function polarPoint(angle: number, radius: number): [number, number] {
  return [radius * Math.sin(angle), -radius * Math.cos(angle)];
}

describe('Sunburst WebGL SVG contours', () => {
  it('uses D3 radius-dependent padding in either angular direction', () => {
    const clockwise = packSector({ padAngle: 0.2 });
    const counterclockwise = packSector({ startAngle: Math.PI / 2, endAngle: 0, padAngle: 0.2 });
    for (const packed of [clockwise, counterclockwise]) {
      expect(packed.count).toBe(2);
      expect(packed.contains(...polarPoint(0.04, 45))).toBe(false);
      expect(packed.contains(...polarPoint(0.04, 70))).toBe(true);
      expect(packed.contains(...polarPoint(0.01, 70))).toBe(false);
    }
  });

  it('keeps enough space when D3 splits a rounded, almost full sector', () => {
    const packed = packSector({
      innerRadius: 0.0001,
      outerRadius: 600,
      cornerRadius: 300,
      padRadius: 0.15,
      padAngle: 0.003,
      startAngle: -0.058,
      endAngle: Math.PI * 2 - 0.058 - 0.00005
    });
    expect(packed.count).toBeGreaterThan(6);
    expect(packed.count * 5).toBeLessThanOrEqual(SUNBURST_BOUNDARY_STRIDE);
  });

  it('preserves the rounded arc cuts and supports a collapsed inner arc', () => {
    const sharp = packSector({});
    const rounded = packSector({ cornerRadius: 10 });
    expect(sharp.contains(0.5, -79)).toBe(true);
    expect(rounded.count).toBe(6);
    expect(rounded.contains(0.5, -79)).toBe(false);
    expect(rounded.contains(10, -66)).toBe(true);

    const collapsed = packSector({ innerRadius: 0, padAngle: 0.2 });
    expect(collapsed.contains(4, -25)).toBe(true);
    expect(collapsed.contains(0.5, -25)).toBe(false);
    expect(packSector({ endAngle: Math.PI * 2 }).count).toBe(SUNBURST_FULL_CIRCLE);
    expect(packSector({ outerRadius: sector.innerRadius }).count).toBe(0);
  });
});

describe('Sunburst WebGL chart parity', () => {
  let harness: RendererTestHarness;
  let chart: MCSunburstChart;

  beforeEach(async () => {
    harness = installRendererHarness('webgl');
    await registerSunburstChart({ features: { webgl: true } });
    chart = document.createElement('mc-sunburst-chart') as MCSunburstChart;
    chart.config = {
      width: 520,
      height: 420,
      renderer: 'webgl',
      animate: false,
      startAngle: 0,
      endAngle: 180,
      padAngle: 10,
      cornerRadius: 12,
      data: { name: 'Total', children: [{ name: 'A', value: 1 }, { name: 'B', value: 1 }] }
    };
    document.body.appendChild(chart);
  });

  afterEach(() => {
    chart.remove();
    harness.restore();
    getSharedWebGLContextPool().reset();
  });

  it('matches SVG hover lightening, focus dimming, and tooltip behavior', () => {
    chart.config = { ...chart.config, focusMode: 'ancestor', tooltip: { position: 'item' } };
    const arcs = readRenderedSunburstArcs(chart, harness);
    const capture = harness.getCapture(chart)!;
    const shown: TooltipPayload[] = [];
    let hideCount = 0;
    chart.addEventListener('mc-tooltip-show', event => {
      shown.push((event as CustomEvent<TooltipPayload>).detail);
    });
    chart.addEventListener('mc-tooltip-hide', () => { hideCount++; });

    const readTooltips = (renderer: 'svg' | 'webgl') => {
      chart.renderer = renderer;
      shown.length = hideCount = 0;
      for (const [index, arc] of arcs.entries()) {
        const mark = [...chart.shadowRoot!.querySelectorAll<SVGPathElement>('.mc-sunburst-arc')]
          .find(item => item.dataset.name === arc.name);
        const x = arc.cx + arc.centroid[0];
        const y = arc.cy + arc.centroid[1];
        dispatchPlotPointerEvent(chart, renderer, renderer === 'svg' ? 'mouseenter' : 'mousemove', x, y, mark);
        if (renderer === 'svg') {
          expect(mark?.style.filter).toBe('brightness(1.12)');
          expect(chart.shadowRoot!.querySelectorAll('.mc-sunburst-arc[data-focus-state="dimmed"]').length).toBe(1);
        } else {
          expect(capture.uniforms.get('uHoveredArc')).toEqual([index]);
          expect(readRenderedSunburstArcs(chart, harness).map(item => item.opacity))
            .toEqual(index === 0 ? [1, 0.25] : [0.25, 1]);
          expect(chart.shadowRoot!.querySelector('.mc-sunburst-webgl-highlight')).toBeNull();
        }
        dispatchPlotPointerEvent(chart, renderer, 'mousemove', x + 1, y, mark);
        if (renderer === 'svg' || index === arcs.length - 1) {
          dispatchPlotPointerEvent(chart, renderer, 'mouseleave', x, y, mark);
        }
      }
      expect(shown).toHaveLength(2);
      expect(hideCount).toBe(2);
      expect(chart.getTooltipElement()?.hidden).toBe(true);
      return shown.map(({ title, formattedValue, anchor, datum }) => ({
        title, formattedValue, anchor, datum
      }));
    };

    expect(readTooltips('webgl')).toEqual(readTooltips('svg'));
    expect(capture.uniforms.get('uHoveredArc')).toEqual([-1]);
  });

  it('hits the visible arc and leaves padded gaps and rounded corners inert', () => {
    const [arc] = readRenderedSunburstArcs(chart, harness);
    const clicked: Array<string | undefined> = [];
    chart.on('sunburstArc:click', (event) => clicked.push(event.targetId));
    const clickAt = (angle: number, r: number) => {
      const [x, y] = polarPoint(angle, r);
      dispatchPlotPointerEvent(chart, 'webgl', 'click', arc.cx + x, arc.cy + y);
    };

    const r = (arc.innerRadius + arc.outerRadius) / 2;
    clickAt(arc.startAngle + 0.01, r);
    clickAt(arc.startAngle + 0.05, arc.outerRadius - 1);
    expect(clicked).toEqual([]);
    clickAt((arc.startAngle + arc.endAngle) / 2, r);
    expect(clicked).toEqual([arc.name]);

    chart.config = { ...chart.config, layers: ['labels', 'center'] };
    expect(chart.shadowRoot!.querySelector<HTMLCanvasElement>('.mc-chart-webgl')?.hidden).toBe(true);
    expect(chart.shadowRoot!.querySelector('.mc-sunburst-webgl-hit')).toBeNull();
  });
});
