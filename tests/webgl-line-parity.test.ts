import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildLineWebGLGeometry,
  LINE_AREA_FRAG,
  LINE_AREA_VERT,
  LINE_SEG_FRAG,
  LINE_SEG_VERT,
  type LineNormalizedRgba
} from '../src/core/webgl-line';
import { getSharedWebGLContextPool } from '../src/core/webgl-context-pool';
import { registerLineChart } from '../src/entries/line';
import { registerWebGLRenderer } from '../src/entries/webgl';
import type { MCLineChart } from '../src/charts/mc-line-chart';
import type {
  ChartRenderContext,
  LineSeries,
  ResolvedMarker,
  ScatterSymbolType
} from '../src/core/types';
import { computeLineChartModel } from '../src/models/line.model';
import type { TooltipPayload } from '../src/components/mc-tooltip.types';
import { createMockWebGL2Capture, dispatchPlotPointerEvent } from './helpers/renderer-harness';

const SYMBOL_CODES: Record<ScatterSymbolType, number> = {
  circle: 0,
  rect: 1,
  roundRect: 2,
  triangle: 3,
  diamond: 4,
  pin: 5,
  arrow: 6,
  cross: 7,
  star: 8
};

function resolveTestRgba(
  rawColor: string,
  cache: Map<string, LineNormalizedRgba>,
  opacityMultiplier = 1
): LineNormalizedRgba {
  const key = `${rawColor}|${opacityMultiplier}`;
  const hit = cache.get(key);
  if (hit) return hit;
  let r = 0;
  let g = 0;
  let b = 0;
  const hex = rawColor.trim();
  if (/^#[0-9a-f]{6}$/i.test(hex)) {
    r = Number.parseInt(hex.slice(1, 3), 16) / 255;
    g = Number.parseInt(hex.slice(3, 5), 16) / 255;
    b = Number.parseInt(hex.slice(5, 7), 16) / 255;
  }
  const rgba: LineNormalizedRgba = [r, g, b, opacityMultiplier];
  cache.set(key, rgba);
  return rgba;
}

function makeMockCtx(
  data: LineSeries[],
  markers: ResolvedMarker[] = [],
  stacked = false
): ChartRenderContext<LineSeries[]> {
  const innerWidth = 400;
  const innerHeight = 300;
  const xScale = ((x: number | string) => {
    const idx = typeof x === 'number' ? x : Number(x);
    return (idx / 4) * innerWidth;
  }) as any;
  xScale.domain = () => [0, 4];
  xScale.range = () => [0, innerWidth];

  const yScale = ((y: number) => innerHeight - (y / 300) * innerHeight) as any;
  yScale.domain = () => [0, 300];
  yScale.range = () => [innerHeight, 0];

  const resolvedMarkers: ResolvedMarker[] = markers.map((m) => ({
    ...m,
    pixelPos:
      m.value !== undefined
        ? m.axis === 'y'
          ? yScale(m.value)
          : xScale(m.value)
        : m.pixelPos,
    pixelFrom:
      m.from !== undefined
        ? m.axis === 'y'
          ? yScale(m.from)
          : xScale(m.from)
        : m.pixelFrom,
    pixelTo:
      m.to !== undefined
        ? m.axis === 'y'
          ? yScale(m.to)
          : xScale(m.to)
        : m.pixelTo
  }));

  return {
    data,
    innerWidth,
    innerHeight,
    margin: { top: 20, right: 20, bottom: 30, left: 40 },
    xScale,
    yScale,
    scaleConfig: {
      x: { type: 'linear' },
      y: { type: 'linear', min: 0, max: 300, stacked }
    },
    markers: resolvedMarkers,
    theme: {
      background: '#0f172a',
      textColor: '#f8fafc',
      mutedTextColor: '#94a3b8',
      axisColor: '#475569',
      gridColor: '#1e293b',
      fontSize: 12,
      fontFamily: 'sans-serif',
      palette: ['#2563eb', '#10b981', '#f59e0b']
    } as any,
    getSeriesColor: (i: number) => ['#2563eb', '#10b981', '#f59e0b'][i % 3],
    evaluateThresholds: (val: any) => {
      for (const m of resolvedMarkers) {
        if (m.axis === 'y' && m.condition === 'below' && m.value !== undefined) {
          const yVal = typeof val === 'object' ? val.y : val;
          if (Number(yVal) < Number(m.value)) {
            return {
              matched: true,
              isUnderThreshold: true,
              isAboveThreshold: false,
              matchedMarkerIds: [m.id],
              style: m.matchStyle ?? { color: '#ef4444' }
            };
          }
        }
        if (m.condition && typeof m.condition === 'function') {
          const yVal = typeof val === 'object' ? Number(val.y) : Number(val);
          if (m.condition(yVal, val)) {
            return {
              matched: true,
              isUnderThreshold: true,
              isAboveThreshold: false,
              matchedMarkerIds: [m.id],
              style: m.matchStyle ?? { color: '#ef4444' }
            };
          }
        }
      }
      return {
        matched: false,
        isUnderThreshold: false,
        isAboveThreshold: false,
        matchedMarkerIds: [],
        style: {}
      };
    }
  } as any;
}

const SAMPLE_SERIES: LineSeries[] = [
  {
    id: 'API',
    color: '#2563eb',
    data: [
      { x: 0, y: 180 },
      { x: 1, y: 60 },
      { x: 2, y: 240 },
      { x: 3, y: 120 },
      { x: 4, y: 210 }
    ]
  }
];

describe('WebGL2 Line visual parity with SVG', () => {
  let getContextSpy: ReturnType<typeof vi.spyOn> | null = null;

  beforeEach(() => {
    registerWebGLRenderer();
    registerLineChart();
    getSharedWebGLContextPool().reset();
  });

  afterEach(() => {
    getContextSpy?.mockRestore();
    getContextSpy = null;
    document.body.innerHTML = '';
    getSharedWebGLContextPool().reset();
  });

  it('matches SVG slice tooltips and crosshairs without covering gaps between slices', () => {
    const mock = createMockWebGL2Capture();
    getContextSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((type: string) => type === 'webgl2' ? (mock.gl as any) : null);
    const chart = document.createElement('mc-line-chart') as MCLineChart;
    document.body.appendChild(chart);
    chart.config = {
      width: 500,
      height: 320,
      renderer: 'svg',
      enableSlices: true,
      crosshairType: 'cross',
      xScale: { type: 'linear' },
      tooltip: { position: 'item' },
      data: SAMPLE_SERIES
    };
    const root = chart.shadowRoot!;
    const firstPoint = root.querySelector('.mc-line-point')!;
    const firstSlice = root.querySelector('.mc-slice-hit')!;
    const px = Number(firstPoint.getAttribute('cx'));
    const py = Number(firstPoint.getAttribute('cy'));
    const gap = Number(firstSlice.getAttribute('x')) + Number(firstSlice.getAttribute('width')) + 1;
    const shown: TooltipPayload[] = [];
    chart.addEventListener('mc-tooltip-show', (event) =>
      shown.push((event as CustomEvent<TooltipPayload>).detail)
    );

    dispatchPlotPointerEvent(chart, 'svg', 'mousemove', px, py, firstSlice);
    dispatchPlotPointerEvent(chart, 'svg', 'mousemove', px + 1, py, firstSlice);
    expect(shown).toHaveLength(1);
    dispatchPlotPointerEvent(chart, 'svg', 'mouseleave', px, py, firstSlice);

    chart.renderer = 'webgl';
    dispatchPlotPointerEvent(chart, 'webgl', 'mousemove', px, py);
    dispatchPlotPointerEvent(chart, 'webgl', 'mousemove', px + 1, py);
    expect(shown).toHaveLength(2);
    expect(shown[1]).toEqual(shown[0]);
    expect(root.querySelector('.mc-line-webgl-highlight')?.getAttribute('display')).toBe('none');
    expect(root.querySelector('.mc-crosshair--x')?.getAttribute('x1')).toBe(String(px));
    expect(root.querySelector('.mc-crosshair--y')?.getAttribute('y1')).toBe(String(py));

    dispatchPlotPointerEvent(chart, 'webgl', 'mousemove', gap, py);
    expect(chart.getTooltipElement()?.hidden).toBe(true);
    expect(root.querySelector<SVGElement>('.mc-crosshair--x')?.style.opacity).toBe('0');
  });

  it('shows the same point symbol, paint, and tooltip and ignores hidden points', () => {
    const mock = createMockWebGL2Capture();
    getContextSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((type: string) => type === 'webgl2' ? (mock.gl as any) : null);
    const chart = document.createElement('mc-line-chart') as MCLineChart;
    document.body.appendChild(chart);
    chart.config = {
      width: 500,
      height: 320,
      renderer: 'svg',
      symbol: 'triangle',
      xScale: { type: 'linear' },
      pointSize: 8,
      enableSlices: false,
      tooltip: { position: 'item' },
      data: SAMPLE_SERIES
    };
    const root = chart.shadowRoot!;
    const svgPoint = root.querySelector('.mc-line-point')!;
    const { points } = (chart as any)._chartState.computedSeries[0];
    const { px, py } = points[1];
    const point = root.querySelector('.mc-line-point[data-point-index="1"]')!;
    const pointClicks: string[] = [];
    chart.on('linePoint:click', (event) => pointClicks.push(event.targetId!));
    const shown: TooltipPayload[] = [];
    chart.addEventListener('mc-tooltip-show', (event) =>
      shown.push((event as CustomEvent<TooltipPayload>).detail)
    );
    expect(svgPoint.localName).toBe('path');
    dispatchPlotPointerEvent(chart, 'svg', 'mouseenter', px, py, point);
    dispatchPlotPointerEvent(chart, 'svg', 'mousemove', px + 1, py, point);
    const attributes = ['d', 'fill', 'stroke', 'stroke-width'] as const;
    const paint = attributes.map((attr) => point.getAttribute(attr));
    dispatchPlotPointerEvent(chart, 'svg', 'mouseleave', px, py, point);

    chart.renderer = 'webgl';
    dispatchPlotPointerEvent(chart, 'webgl', 'mousemove', px, py);
    dispatchPlotPointerEvent(chart, 'webgl', 'mousemove', px + 1, py);
    const highlight = root.querySelector('.mc-line-webgl-highlight')!;
    expect(attributes.map((attr) => highlight.getAttribute(attr))).toEqual(paint);
    expect(highlight.getAttribute('display')).toBeNull();
    expect(shown).toHaveLength(2);
    expect(shown[1]).toEqual(shown[0]);
    dispatchPlotPointerEvent(chart, 'webgl', 'click', px, py);
    expect(pointClicks).toEqual([points[1].id]);

    chart.config = { ...chart.config, pointSize: 0 };
    dispatchPlotPointerEvent(chart, 'webgl', 'mousemove', px, py);
    expect(chart.getTooltipElement()?.hidden).toBe(true);
    expect(shown).toHaveLength(2);
  });

  it('uses premultipliedAlpha: true on WebGL2 context to match Porter-Duff source-over blending without darkening translucent fills', () => {
    const capturedAttrs: Array<WebGLContextAttributes | undefined> = [];
    const mock = createMockWebGL2Capture();
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((type: string, attrs?: any) => {
        if (type === 'webgl2') {
          capturedAttrs.push(attrs);
          return mock.gl as any;
        }
        return null;
      });

    const chart = document.createElement('mc-line-chart') as MCLineChart;
    document.body.appendChild(chart);
    chart.config = {
      width: 500,
      height: 320,
      renderer: 'webgl',
      enableArea: true,
      areaOpacity: 0.22,
      data: SAMPLE_SERIES
    };

    expect(chart.activeRenderer).toBe('webgl');
    expect(capturedAttrs.length).toBeGreaterThan(0);
    expect(capturedAttrs[0]?.premultipliedAlpha).toBe(true);
  });

  it('includes per-instance clip bounds and series bounding-box gradient uniforms in line shaders', () => {
    expect(LINE_AREA_VERT).toContain('in vec4 aClipBounds');
    expect(LINE_AREA_VERT).toContain('in vec2 aGradY');
    expect(LINE_AREA_FRAG).toContain('vClipBounds');
    expect(LINE_AREA_FRAG).toContain('vGradY');
    expect(LINE_SEG_VERT).toContain('in vec4 aClipBounds');
    expect(LINE_SEG_FRAG).toContain('vClipBounds');
  });

  it('splits line strokes and area fills exactly along horizontal Y-threshold boundaries matching SVG clipPath plans', () => {
    const slaMarker: ResolvedMarker = {
      id: 'sla-min-line',
      type: 'line',
      axis: 'y',
      value: 90,
      stroke: '#ef4444',
      condition: 'below',
      matchedItems: [],
      matchStyle: {
        color: '#ef4444',
        fill: '#ef4444',
        stroke: '#ef4444',
        strokeWidth: 3.5,
        strokeDasharray: '6 4',
        opacity: 0.85
      }
    };
    const ctx = makeMockCtx(SAMPLE_SERIES, [slaMarker]);
    const model = computeLineChartModel(ctx, {
      curve: 'linear',
      enableArea: true,
      areaOpacity: 0.22,
      lineWidth: 2.5,
      pointSize: 9,
      enablePointLabels: false,
      enableSlices: false,
      setupThresholds: () => {}
    });

    const geom = buildLineWebGLGeometry(
      model,
      ctx,
      { renderAreas: true, renderLines: true, renderPoints: true },
      resolveTestRgba,
      SYMBOL_CODES
    );

    // y = 90 maps to yPx = 300 - (90/300)*300 = 210
    const y90Px = ctx.yScale(90);
    expect(y90Px).toBeCloseTo(210, 4);

    // Areas should include BOTH base bands (above y90Px) AND red overlay bands (below y90Px, down to baseline y=300)
    let baseAreaCount = 0;
    let redAreaCount = 0;
    for (let i = 0; i < geom.areaCount; i++) {
      const o4 = i * 4;
      const yMin = geom.areaClipBounds[o4 + 1];
      const yMax = geom.areaClipBounds[o4 + 3];
      const r = geom.areaColor[o4];
      const b = geom.areaColor[o4 + 2];
      if (yMax <= y90Px + 0.5) {
        baseAreaCount++;
        // Blue base series (#2563eb -> b > r)
        expect(b).toBeGreaterThan(r);
      } else if (yMin >= y90Px - 0.5) {
        redAreaCount++;
        // Red threshold overlay (#ef4444 -> r > b)
        expect(r).toBeGreaterThan(b);
      }
    }
    expect(baseAreaCount).toBe(4);
    // Every linear span's area drops to baseline y=300 (> y90Px), so all 4 area spans intersect the red band below y=90
    expect(redAreaCount).toBe(4);

    // Line segments: spans 0->1 (180->60) and 1->2 (60->240) cross y=90; spans 2->3 and 3->4 stay strictly above y=90
    let baseSegCount = 0;
    let redSegCount = 0;
    for (let i = 0; i < geom.segCount; i++) {
      const o4 = i * 4;
      const yMin = geom.segClipBounds[o4 + 1];
      const yMax = geom.segClipBounds[o4 + 3];
      const r = geom.segColor[o4];
      const b = geom.segColor[o4 + 2];
      if (yMax <= y90Px + 0.5) {
        baseSegCount++;
        expect(b).toBeGreaterThan(r);
        expect(geom.segStyle[o4]).toBeCloseTo(2.5, 4);
      } else if (yMin >= y90Px - 0.5) {
        redSegCount++;
        expect(r).toBeGreaterThan(b);
        expect(geom.segStyle[o4]).toBeCloseTo(3.5, 4);
        expect(geom.segStyle[o4 + 1]).toBeCloseTo(6, 4);
        expect(geom.segStyle[o4 + 2]).toBeCloseTo(4, 4);
      }
    }
    expect(baseSegCount).toBe(4);
    expect(redSegCount).toBe(2);
  });

  it('computes a single series-wide vertical bounding box for area gradients matching SVG objectBoundingBox gradients', () => {
    const ctx = makeMockCtx(SAMPLE_SERIES);
    const model = computeLineChartModel(ctx, {
      curve: 'monotoneX',
      enableArea: true,
      areaOpacity: 0.22,
      lineWidth: 2.5,
      pointSize: 9,
      enablePointLabels: false,
      enableSlices: false,
      setupThresholds: () => {}
    });

    const geom = buildLineWebGLGeometry(
      model,
      ctx,
      { renderAreas: true, renderLines: true, renderPoints: true },
      resolveTestRgba,
      SYMBOL_CODES
    );

    expect(geom.areaCount).toBeGreaterThan(10);
    // Series highest peak is y=240 -> py=60; baseline is y=0 -> py0=300
    const expectedMinY = geom.areaGradY[0];
    const expectedMaxY = geom.areaGradY[1];
    expect(expectedMinY).toBeCloseTo(60, 0);
    expect(expectedMaxY).toBeCloseTo(300, 1);

    // Every area instance in the series must share the exact same [seriesMinY, seriesMaxY] range
    for (let i = 0; i < geom.areaCount; i++) {
      expect(geom.areaGradY[i * 2]).toBeCloseTo(expectedMinY, 4);
      expect(geom.areaGradY[i * 2 + 1]).toBeCloseTo(expectedMaxY, 4);
    }
  });

  it('supports X-axis partial threshold clipping, full-match thresholds, and item-scope predicate markers', () => {
    // 1. X-axis between threshold
    const xBetweenMarker: ResolvedMarker = {
      id: 'x-window',
      type: 'area',
      axis: 'x',
      from: 1,
      to: 3,
      condition: 'between',
      matchedItems: [],
      matchStyle: { color: '#10b981', stroke: '#10b981' }
    };
    const ctxX = makeMockCtx(SAMPLE_SERIES, [xBetweenMarker]);
    const modelX = computeLineChartModel(ctxX, {
      curve: 'linear',
      enableArea: true,
      areaOpacity: 0.2,
      lineWidth: 2,
      pointSize: 0,
      enablePointLabels: false,
      enableSlices: false,
      setupThresholds: () => {}
    });
    const geomX = buildLineWebGLGeometry(
      modelX,
      ctxX,
      { renderAreas: true, renderLines: true, renderPoints: false },
      resolveTestRgba,
      SYMBOL_CODES
    );
    const hasXClippedSeg = Array.from({ length: geomX.segCount }, (_, i) => ({
      xMin: geomX.segClipBounds[i * 4],
      xMax: geomX.segClipBounds[i * 4 + 2]
    })).some((b) => Math.abs(b.xMin - 100) < 1 && Math.abs(b.xMax - 300) < 1);
    expect(hasXClippedSeg).toBe(true);

    // 2. Full-match Y threshold (all points below 500)
    const fullMarker: ResolvedMarker = {
      id: 'all-below',
      type: 'line',
      axis: 'y',
      value: 300,
      condition: 'below',
      matchedItems: [],
      matchStyle: { color: '#ef4444', stroke: '#ef4444', strokeWidth: 4 }
    };
    const ctxFull = makeMockCtx(SAMPLE_SERIES, [fullMarker]);
    const modelFull = computeLineChartModel(ctxFull, {
      curve: 'linear',
      enableArea: true,
      areaOpacity: 0.2,
      lineWidth: 2,
      pointSize: 0,
      enablePointLabels: false,
      enableSlices: false,
      setupThresholds: () => {}
    });
    const geomFull = buildLineWebGLGeometry(
      modelFull,
      ctxFull,
      { renderAreas: true, renderLines: true, renderPoints: false },
      resolveTestRgba,
      SYMBOL_CODES
    );
    expect(geomFull.segCount).toBe(4);
    expect(geomFull.segColor[0]).toBeGreaterThan(geomFull.segColor[2]); // red
    expect(geomFull.segStyle[0]).toBeCloseTo(4, 4);

    // 3. Item-scope predicate marker
    const fnMarker: ResolvedMarker = {
      id: 'fn-rule',
      type: 'line',
      axis: 'y',
      value: 90,
      matchScope: 'item',
      condition: (value) => value < 90,
      matchedItems: [],
      matchStyle: { color: '#f59e0b', stroke: '#f59e0b', strokeWidth: 5 }
    };
    const ctxItem = makeMockCtx(SAMPLE_SERIES, [fnMarker]);
    const modelItem = computeLineChartModel(ctxItem, {
      curve: 'linear',
      enableArea: true,
      areaOpacity: 0.2,
      lineWidth: 2,
      pointSize: 0,
      enablePointLabels: false,
      enableSlices: false,
      setupThresholds: () => {}
    });
    const geomItem = buildLineWebGLGeometry(
      modelItem,
      ctxItem,
      { renderAreas: true, renderLines: true, renderPoints: false },
      resolveTestRgba,
      SYMBOL_CODES
    );
    expect(geomItem.segCount).toBe(4);
    expect(geomItem.segStyle[0]).toBeCloseTo(5, 4);
  });

  it('samples exact D3 curve paths across monotoneX, catmullRom, natural, step variants, and stacked baselines', () => {
    const curves = [
      'monotoneX',
      'catmullRom',
      'natural',
      'step',
      'stepAfter',
      'stepBefore'
    ] as const;

    for (const curve of curves) {
      const ctx = makeMockCtx(SAMPLE_SERIES);
      const model = computeLineChartModel(ctx, {
        curve,
        enableArea: true,
        areaOpacity: 0.2,
        lineWidth: 2,
        pointSize: 0,
        enablePointLabels: false,
        enableSlices: false,
        setupThresholds: () => {}
      });
      const geom = buildLineWebGLGeometry(
        model,
        ctx,
        { renderAreas: true, renderLines: true, renderPoints: false },
        resolveTestRgba,
        SYMBOL_CODES
      );
      expect(geom.segCount).toBeGreaterThan(4);
      // First segment starts at point 0 and last segment ends at point 4
      expect(geom.segPoints[0]).toBeCloseTo(0, 2);
      expect(geom.segPoints[1]).toBeCloseTo(120, 2);
      const lastO4 = (geom.segCount - 1) * 4;
      expect(geom.segPoints[lastO4 + 2]).toBeCloseTo(400, 2);
      expect(geom.segPoints[lastO4 + 3]).toBeCloseTo(90, 2);
    }

    // Stacked multi-series with curved varying baselines (py0 != constant)
    const stackedData: LineSeries[] = [
      {
        id: 'Base',
        color: '#2563eb',
        data: [
          { x: 0, y: 60 },
          { x: 1, y: 110 },
          { x: 2, y: 80 },
          { x: 3, y: 130 },
          { x: 4, y: 90 }
        ]
      },
      {
        id: 'Top',
        color: '#10b981',
        data: [
          { x: 0, y: 70 },
          { x: 1, y: 90 },
          { x: 2, y: 100 },
          { x: 3, y: 60 },
          { x: 4, y: 80 }
        ]
      }
    ];
    const ctxStacked = makeMockCtx(stackedData, [], true);
    const modelStacked = computeLineChartModel(ctxStacked, {
      curve: 'monotoneX',
      enableArea: true,
      areaOpacity: 0.25,
      stacked: true,
      lineWidth: 2,
      pointSize: 0,
      enablePointLabels: false,
      enableSlices: false,
      setupThresholds: () => {}
    });
    const geomStacked = buildLineWebGLGeometry(
      modelStacked,
      ctxStacked,
      { renderAreas: true, renderLines: true, renderPoints: false },
      resolveTestRgba,
      SYMBOL_CODES
    );
    expect(geomStacked.areaCount).toBeGreaterThan(20);
    // Second series has varying py0 baselines (not all equal to 300)
    let hasVaryingBaseline = false;
    for (let i = 0; i < geomStacked.areaCount; i++) {
      if (geomStacked.areaGroup[i] === 1 && geomStacked.areaBotAlpha[i * 4] < 299) {
        hasVaryingBaseline = true;
        break;
      }
    }
    expect(hasVaryingBaseline).toBe(true);
  });

  it('cleans up clip-bounds and gradient GPU VBOs on chart disconnect', () => {
    const mock = createMockWebGL2Capture();
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((type: string) =>
        type === 'webgl2' ? (mock.gl as any) : null
      );

    const chart = document.createElement('mc-line-chart') as MCLineChart;
    document.body.appendChild(chart);
    chart.config = {
      width: 500,
      height: 320,
      renderer: 'webgl',
      enableArea: true,
      data: SAMPLE_SERIES
    };
    expect(chart.activeRenderer).toBe('webgl');

    const deleteBufferSpy = vi.spyOn(mock.gl, 'deleteBuffer');
    chart.remove();
    // LineArea (7 VBOs) + LineSeg (6 VBOs) + Scatter points (6 VBOs) = 19 deleted VBOs
    expect(deleteBufferSpy.mock.calls.length).toBeGreaterThanOrEqual(19);
  });
});
