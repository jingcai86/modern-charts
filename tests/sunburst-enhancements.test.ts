import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  registerModernCharts,
  type HierarchyNode,
  type MCSunburstChart
} from '../src/index';
import {
  RENDERER_MODES,
  dispatchPlotPointerEvent,
  installRendererHarness,
  readRenderedSunburstArcs,
  type RendererTestHarness
} from './helpers/renderer-harness';

const HIERARCHY_DATA: HierarchyNode = {
  name: 'Platform',
  children: [
    {
      name: 'Core',
      children: [
        { name: 'Scales', value: 30 },
        { name: 'Labels', value: 70 }
      ]
    },
    {
      name: 'Charts',
      children: [
        { name: 'Bar', value: 40 },
        { name: 'Line', value: 20 }
      ]
    }
  ]
};

describe.each(RENDERER_MODES)(
  'Sunburst Chart Enhancements (Issue #73) [%s]',
  (renderer) => {
    let harness: RendererTestHarness;

    beforeAll(() => {
      registerModernCharts();
    });

    afterEach(() => {
      harness?.restore();
      document.body.innerHTML = '';
    });

    it('supports innerRadius, padAngle, startAngle/endAngle, sort, and inheritColorFromParent', () => {
      harness = installRendererHarness(renderer);
      const sunburst = document.createElement('mc-sunburst-chart') as MCSunburstChart;
      document.body.appendChild(sunburst);

      // 1. sort: 'desc' (default) vs 'asc'
      sunburst.config = {
        width: 480,
        height: 380,
        renderer,
        innerRadius: 0.35,
        padAngle: 1.5,
        startAngle: -90,
        endAngle: 90,
        sort: 'desc',
        inheritColorFromParent: true,
        data: HIERARCHY_DATA
      };

      const centerCircle = sunburst.shadowRoot!.querySelector<SVGCircleElement>('.mc-sunburst-center')!;
      expect(Number(centerCircle.getAttribute('r'))).toBeGreaterThan(35);

      const descArcs = readRenderedSunburstArcs(sunburst, harness);
      const descDepth1 = descArcs
        .filter((a) => a.depth === 1)
        .map((a) => a.name);
      // Core (100) > Charts (60)
      expect(descDepth1).toEqual(['Core', 'Charts']);

      // Verify polar angle span (-90°..90°) and non-zero padAngle reached the active renderer
      const coreDesc = descArcs.find((a) => a.name === 'Core')!;
      expect(coreDesc.startAngle).toBeCloseTo(-Math.PI / 2, 3);
      expect(coreDesc.padAngle).toBeGreaterThan(0);

      // 2. sort: 'asc' + inheritColorFromParent: false
      sunburst.config = {
        ...sunburst.config,
        sort: 'asc',
        inheritColorFromParent: false
      };

      const ascArcs = readRenderedSunburstArcs(sunburst, harness);
      const ascDepth1 = ascArcs
        .filter((a) => a.depth === 1)
        .map((a) => a.name);
      expect(ascDepth1).toEqual(['Charts', 'Core']);

      const coreArc = ascArcs.find((a) => a.name === 'Core')!;
      const labelsArc = ascArcs.find((a) => a.name === 'Labels')!;
      expect(coreArc.fillRgb).not.toEqual(labelsArc.fillRgb);
    });

    it('supports ancestor and descendant focusMode highlighting and radial/tangential label orientations', () => {
      harness = installRendererHarness(renderer);
      const sunburst = document.createElement('mc-sunburst-chart') as MCSunburstChart;
      document.body.appendChild(sunburst);

      const getFocusState = (name: string) =>
        readRenderedSunburstArcs(sunburst, harness).find((a) => a.name === name)?.focusState ?? null;

      // 1. focusMode: 'ancestor' + labelOrientation: 'radial'
      sunburst.config = {
        width: 480,
        height: 380,
        renderer,
        focusMode: 'ancestor',
        labelOrientation: 'radial',
        minArcAngleForLabel: 5,
        data: HIERARCHY_DATA
      };

      const initialArcs = readRenderedSunburstArcs(sunburst, harness);
      const labelsSnap = initialArcs.find((a) => a.name === 'Labels')!;

      // Hovering child 'Labels' highlights 'Labels' and its parent 'Core', while dimming 'Scales' and 'Charts'
      dispatchPlotPointerEvent(
        sunburst,
        renderer,
        renderer === 'svg' ? 'mouseenter' : 'mousemove',
        labelsSnap.cx + labelsSnap.centroid[0],
        labelsSnap.cy + labelsSnap.centroid[1],
        sunburst.shadowRoot!.querySelector<SVGPathElement>('.mc-sunburst-arc[data-name="Labels"]')
      );
      expect(getFocusState('Labels')).toBe('active');
      expect(getFocusState('Core')).toBe('active');
      expect(getFocusState('Scales')).toBe('dimmed');
      expect(getFocusState('Charts')).toBe('dimmed');

      dispatchPlotPointerEvent(
        sunburst,
        renderer,
        'mouseleave',
        0,
        0,
        sunburst.shadowRoot!.querySelector<SVGPathElement>('.mc-sunburst-arc[data-name="Labels"]')
      );
      expect(getFocusState('Charts')).toBeNull();

      // 2. focusMode: 'descendant' + labelOrientation: 'tangential'
      sunburst.config = {
        ...sunburst.config,
        focusMode: 'descendant',
        labelOrientation: 'tangential'
      };

      const descModeArcs = readRenderedSunburstArcs(sunburst, harness);
      const coreSnap = descModeArcs.find((a) => a.name === 'Core')!;

      // Hovering parent 'Core' highlights 'Core', 'Scales', and 'Labels', while dimming 'Charts' & 'Bar'
      dispatchPlotPointerEvent(
        sunburst,
        renderer,
        renderer === 'svg' ? 'mouseenter' : 'mousemove',
        coreSnap.cx + coreSnap.centroid[0],
        coreSnap.cy + coreSnap.centroid[1],
        sunburst.shadowRoot!.querySelector<SVGPathElement>('.mc-sunburst-arc[data-name="Core"]')
      );
      expect(getFocusState('Core')).toBe('active');
      expect(getFocusState('Scales')).toBe('active');
      expect(getFocusState('Labels')).toBe('active');
      expect(getFocusState('Charts')).toBe('dimmed');
      expect(getFocusState('Bar')).toBe('dimmed');
    });
  }
);
