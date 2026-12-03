import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  parseColorToRgb,
  patternLines,
  registerModernCharts,
  type LineSeries,
  type MCLineChart
} from '../src/index';
import {
  RENDERER_MODES,
  dispatchPlotPointerEvent,
  installRendererHarness,
  readRenderedLineChart,
  type RendererTestHarness
} from './helpers/renderer-harness';

const LINE_DATA_WITH_NULL: LineSeries[] = [
  {
    id: 'API',
    data: [
      { x: 'T1', y: 100 },
      { x: 'T2', y: null },
      { x: 'T3', y: 180 }
    ]
  },
  {
    id: 'Worker',
    data: [
      { x: 'T1', y: 50 },
      { x: 'T2', y: 90 },
      { x: 'T3', y: 120 }
    ]
  }
];

describe.each(RENDERER_MODES)(
  'Line Chart Enhancements (Issue #73) [%s]',
  (renderer) => {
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

    it('supports connectNulls (true vs false), stacked, areaBaselineValue, lineStyle, symbol, pointBorderWidth, and crosshairType', () => {
      const lineChart = document.createElement('mc-line-chart') as MCLineChart;
      document.body.appendChild(lineChart);

      // 1. connectNulls: false splits the 'API' path across the null T2 point
      lineChart.config = {
        width: 560,
        height: 360,
        renderer,
        curve: 'linear',
        connectNulls: false,
        enableArea: true,
        areaBaselineValue: 20,
        lineStyle: 'dashed',
        symbol: 'diamond',
        pointBorderWidth: 3.5,
        crosshairType: 'cross',
        data: LINE_DATA_WITH_NULL
      };

      const snapFalse = readRenderedLineChart(lineChart, harness);
      expect(snapFalse.hasAreas).toBe(true);
      expect(snapFalse.hasLines).toBe(true);
      // Only 5 defined points are rendered (API has 2 defined points, Worker has 3)
      expect(snapFalse.points.length).toBe(5);
      expect(snapFalse.points[0].symbol).toBe('diamond');
      expect(snapFalse.points[0].strokeWidth).toBe(3.5);
      expect(snapFalse.segments[0].dashLen).toBe(8);
      expect(snapFalse.segments[0].gapLen).toBe(5);

      if (renderer === 'svg') {
        const apiPath = lineChart.shadowRoot!.querySelector<SVGPathElement>(
          '.mc-line-path[data-series-id="API"]'
        )!;
        const moveCommandsFalse = (apiPath.getAttribute('d') || '').match(/M/g) || [];
        expect(moveCommandsFalse.length).toBe(2);
        expect(apiPath.getAttribute('stroke-dasharray')).toBe('8 5');
      } else {
        // API has 2 isolated points separated by null (0 segments); Worker has 2 segments
        expect(snapFalse.segments.length).toBe(2);
      }

      // crosshairType: 'cross' renders both .mc-crosshair--x and .mc-crosshair--y
      expect(lineChart.shadowRoot!.querySelector('.mc-crosshair--x')).not.toBeNull();
      expect(lineChart.shadowRoot!.querySelector('.mc-crosshair--y')).not.toBeNull();

      // 2. connectNulls: true bridges across null T2 in a single continuous path + stacked: true
      lineChart.config = {
        ...lineChart.config,
        connectNulls: true,
        stacked: true,
        lineStyle: 'dotted'
      };

      const snapTrue = readRenderedLineChart(lineChart, harness);
      expect(snapTrue.segments[0].dashLen).toBe(2);
      expect(snapTrue.segments[0].gapLen).toBe(4);
      if (renderer === 'svg') {
        const apiPathConnected = lineChart.shadowRoot!.querySelector<SVGPathElement>(
          '.mc-line-path[data-series-id="API"]'
        )!;
        const moveCommandsTrue =
          (apiPathConnected.getAttribute('d') || '').match(/M/g) || [];
        expect(moveCommandsTrue.length).toBe(1);
        expect(apiPathConnected.getAttribute('stroke-dasharray')).toBe('2 4');
      } else {
        // API now bridges T1 -> T3 (1 segment) + Worker (2 segments) = 3 segments
        expect(snapTrue.segments.length).toBe(3);
      }
    });

    it('splits a patterned area when the baseline crosses a threshold below the whole line', () => {
      const line = document.createElement('mc-line-chart') as MCLineChart;
      line.config = {
        width: 480,
        height: 300,
        renderer,
        animate: false,
        enableArea: true,
        areaBaselineValue: 0,
        data: [{ id: 'Load', color: '#456', data: [{ x: 'AM', y: 7 }, { x: 'PM', y: 9 }] }],
        defs: [patternLines('warning')],
        markers: [{
          id: 'limit', axis: 'y', value: 5, condition: 'above',
          matchStyle: { color: '#c00', fill: 'warning', opacity: 0.25 }
        }]
      };
      document.body.append(line);
      const snap = readRenderedLineChart(line, harness);
      expect(snap.hasAreas).toBe(true);
      expect(snap.segments[0].strokeRgb).toEqual(parseColorToRgb('#c00'));

      if (renderer === 'svg') {
        const root = line.shadowRoot!;
        const path = root.querySelector('path.mc-line-path')!;
        const base = root.querySelector('.mc-line-area-segment--base')!;
        const overlay = root.querySelector('.mc-line-area-segment--threshold')!;

        expect(path.getAttribute('stroke')).toBe('#c00');
        expect(path.getAttribute('clip-path')).toBeNull();
        expect(base.getAttribute('fill')).toMatch(/^url\(#mc-line-area-grad-/);
        expect(overlay.getAttribute('fill')).toMatch(/^url\(#mc-def-\d+-warning/);
        expect(Number(overlay.getAttribute('fill-opacity'))).toBeCloseTo(0.55);
        expect(overlay.getAttribute('clip-path')).not.toBe(base.getAttribute('clip-path'));
      }
    });

    it('uses item-wide stroke overrides and restores the point symbol after hovering', () => {
      const line = document.createElement('mc-line-chart') as MCLineChart;
      line.config = {
        width: 480,
        height: 300,
        renderer,
        animate: false,
        enableSlices: false,
        data: [{ id: 'Load', color: '#456', symbol: 'diamond', lineStyle: 'dashed', data: [
          { x: 'AM', y: 2 }, { x: 'PM', y: 9 }
        ] }],
        markers: [{
          id: 'limit', axis: 'y', value: 5, condition: 'below', matchScope: 'item',
          matchStyle: { stroke: '#c00', strokeWidth: 4, className: 'low-load', radius: 6 }
        }]
      };
      document.body.append(line);
      const root = line.shadowRoot!;
      const snap = readRenderedLineChart(line, harness);

      expect(snap.segments[0].strokeRgb).toEqual(parseColorToRgb('#c00'));
      expect(snap.segments[0].strokeWidth).toBe(4);
      expect(snap.segments[0].dashLen).toBe(8);
      expect(snap.segments[0].gapLen).toBe(5);
      expect(snap.points[0].strokeRgb).toEqual(parseColorToRgb('#c00'));

      const firstPt = (line as any)._chartState.computedSeries[0].points[0];
      const svgPoint = root.querySelector('path.mc-line-point.low-load');
      const initialPath = svgPoint?.getAttribute('d');

      if (renderer === 'svg') {
        expect(svgPoint?.getAttribute('data-under-threshold')).toBe('true');
      }

      dispatchPlotPointerEvent(
        line,
        renderer,
        renderer === 'svg' ? 'mouseenter' : 'mousemove',
        firstPt.px,
        firstPt.py,
        svgPoint
      );
      const tooltip = line.getTooltipElement()!;
      expect(tooltip.hidden).toBe(false);
      expect(tooltip.renderedHtml).toContain('limit');
      if (renderer === 'svg') {
        expect(svgPoint!.getAttribute('d')).not.toBe(initialPath);
      } else {
        expect(root.querySelector('.mc-line-webgl-highlight')?.getAttribute('display')).toBeNull();
      }

      dispatchPlotPointerEvent(
        line,
        renderer,
        'mouseleave',
        firstPt.px,
        firstPt.py,
        svgPoint
      );
      if (renderer === 'svg') {
        expect(svgPoint!.getAttribute('d')).toBe(initialPath);
      } else {
        expect(root.querySelector('.mc-line-webgl-highlight')?.getAttribute('display')).toBe('none');
      }
      expect(tooltip.hidden).toBe(true);
    });

    it('honors an explicitly declared area layer and data-label overrides without enabling slices', () => {
      const line = document.createElement('mc-line-chart') as MCLineChart;
      line.innerHTML = '<mc-chart-layer name="areas"></mc-chart-layer>';
      line.config = {
        width: 480,
        height: 300,
        renderer,
        animate: false,
        enableSlices: false,
        pointSize: 0,
        labels: [{ target: 'data' }],
        data: [
          { id: 'Observation', data: [{ x: 'AM', y: -2, label: 'Measured' }] },
          { id: 'No observations', data: [{ x: 'AM', y: null }] }
        ]
      };
      document.body.append(line);
      const root = line.shadowRoot!;
      expect(line.activeRenderer).toBe(renderer);

      if (renderer === 'svg') {
        expect(root.querySelector('.mc-line-area[data-series-id="Observation"]')).not.toBeNull();
      }

      line.config = { ...line.config, layers: ['areas', 'lines', 'points', 'pointLabels', 'slices'] };
      const snap = readRenderedLineChart(line, harness);
      expect(snap.points).toHaveLength(0);
      expect(root.querySelector('[data-label-id="point-label-Observation-0"]')?.textContent).toBe('Measured');
      expect(root.querySelector('.mc-slice-hit')).toBeNull();
      if (renderer === 'svg') {
        expect(root.querySelectorAll('.mc-line-path')).toHaveLength(1);
        expect(root.querySelector('.mc-line-point')).toBeNull();
      }
    });

    it.each([
      ['catmullRom', /C/g, 2, 3],
      ['natural', /C/g, 2, 3],
      ['step', /L/g, 5, 5],
      ['stepAfter', /L/g, 4, 4],
      ['stepBefore', /L/g, 4, 4]
    ] as const)('renders the %s curve with the expected geometry', (curve, command, count, minWebGLSegments) => {
      const line = document.createElement('mc-line-chart') as MCLineChart;
      line.config = {
        width: 480,
        height: 300,
        renderer,
        animate: false,
        data: [{ id: 'Load', data: [{ x: 'AM', y: 2 }, { x: 'Noon', y: 9 }, { x: 'PM', y: 3 }] }]
      };
      line.curve = curve;
      document.body.append(line);

      expect(line.getAttribute('curve')).toBe(curve);
      if (renderer === 'svg') {
        const path = line.shadowRoot!.querySelector('.mc-line-path')!.getAttribute('d')!;
        expect(path.match(command)).toHaveLength(count);
      } else {
        const snap = readRenderedLineChart(line, harness);
        if (curve.startsWith('step')) {
          expect(snap.segments).toHaveLength(minWebGLSegments);
        } else {
          expect(snap.segments.length).toBeGreaterThanOrEqual(minWebGLSegments);
        }
      }
    });
  }
);
