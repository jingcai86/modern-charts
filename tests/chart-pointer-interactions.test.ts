import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import {
  MCLineChart,
  MCBarChart,
  MCPieChart,
  MCSankeyChart,
  MCScatterChart,
  MCTreemapChart,
  MCSunburstChart,
  MCTooltipElement,
  registerModernCharts,
  type ChartEventPayload
} from '../src/index';
import { baseChartStyles } from '../src/core/chart-styles';
import {
  SAMPLE_BAR_DATA,
  SAMPLE_LINE_DATA,
  SAMPLE_SANKEY_DATA,
  SAMPLE_SCATTER_DATA,
  SAMPLE_SUNBURST_DATA
} from '../apps/testbed/fixtures/sample-data';
import {
  RENDERER_MODES,
  dispatchPlotPointerEvent,
  installRendererHarness,
  readRenderedBars,
  readRenderedLineChart,
  readRenderedSankey,
  readRenderedScatterNodes,
  readRenderedTreemapTiles,
  readRenderedSunburstArcs
} from './helpers/renderer-harness';

beforeAll(async () => {
  await registerModernCharts({ features: { zoom: true } });
});

describe('Chart pointer interactions', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('keeps markers non-blocking (pointer-events: none) so tooltips work on items under markers across bar, line, and scatter charts', () => {
    // 1. Bar Chart: markers layer sits on top of bars (both SVG and WebGL)
    for (const renderer of RENDERER_MODES) {
      const harness = installRendererHarness(renderer);
      try {
        const bar = document.createElement('mc-bar-chart') as MCBarChart;
        document.body.appendChild(bar);
        bar.config = {
          data: SAMPLE_BAR_DATA,
          width: 600,
          height: 360,
          renderer,
          indexBy: 'quarter',
          keys: ['Cloud', 'Edge', 'OnPrem'],
          markers: [
            {
              id: 'floor-area',
              type: 'area',
              axis: 'y',
              from: 0,
              to: 100,
              label: 'Risk Zone',
              fill: '#ef4444'
            },
            {
              id: 'floor-line',
              type: 'line',
              axis: 'y',
              value: 100,
              label: 'Floor $100K',
              condition: 'below',
              matchStyle: { fill: '#ef4444' }
            }
          ],
          layers: ['grid', 'axes', 'bars', 'markers', 'labels', 'legends']
        };

        const barMarkerLayer = bar.shadowRoot?.querySelector('.mc-layer--markers');
        expect(barMarkerLayer?.getAttribute('pointer-events')).toBe('none');
        bar.shadowRoot
          ?.querySelectorAll('.mc-marker, .mc-marker-area, .mc-marker-line, .mc-label--marker')
          .forEach((el) => {
            expect(el.getAttribute('pointer-events')).toBe('none');
          });

        const underBarModel = ((bar as any)._chartState.computedBars as Array<{
          x: number;
          y: number;
          width: number;
          height: number;
          threshold?: { isUnderThreshold?: boolean };
        }>).find((b) => b.threshold?.isUnderThreshold)!;
        expect(underBarModel).toBeDefined();
        dispatchPlotPointerEvent(
          bar,
          renderer,
          renderer === 'svg' ? 'mouseenter' : 'mousemove',
          underBarModel.x + underBarModel.width / 2,
          underBarModel.y + underBarModel.height / 2,
          bar.shadowRoot?.querySelector('.mc-bar-rect[data-under-threshold="true"]')
        );
        const barTooltip = bar.shadowRoot?.querySelector(
          '.mc-tooltip'
        ) as MCTooltipElement;
        expect(barTooltip.hidden).toBe(false);
        expect(barTooltip.renderedHtml).toContain('Under Threshold');
        bar.remove();
      } finally {
        harness.restore();
      }
    }

    // 2. Line Chart: markers layer placed above points & slices (both SVG and WebGL)
    for (const renderer of RENDERER_MODES) {
      const harness = installRendererHarness(renderer);
      try {
        const line = document.createElement('mc-line-chart') as MCLineChart;
        document.body.appendChild(line);
        line.config = {
          data: SAMPLE_LINE_DATA,
          width: 600,
          height: 360,
          renderer,
          enableSlices: false,
          markers: [
            {
              id: 'line-zone',
              type: 'area',
              axis: 'y',
              from: 0,
              to: 120,
              label: 'Below Target',
              condition: 'below',
              matchStyle: { color: '#ef4444' }
            }
          ],
          layers: ['grid', 'axes', 'areas', 'lines', 'points', 'markers', 'legends']
        };

        const lineMarkerLayer = line.shadowRoot?.querySelector('.mc-layer--markers');
        expect(lineMarkerLayer?.getAttribute('pointer-events')).toBe('none');
        const snap = readRenderedLineChart(line, harness);
        expect(snap.points.length).toBeGreaterThan(0);
        dispatchPlotPointerEvent(
          line,
          renderer,
          renderer === 'svg' ? 'mouseenter' : 'mousemove',
          snap.points[0].px,
          snap.points[0].py,
          line.shadowRoot?.querySelector('.mc-line-point')
        );
        const lineTooltip = line.shadowRoot?.querySelector('.mc-tooltip') as HTMLElement;
        expect(lineTooltip.hidden).toBe(false);
        line.remove();
      } finally {
        harness.restore();
      }
    }

    // 3. Scatter Chart: markers layer placed above nodes (both SVG and WebGL)
    for (const renderer of RENDERER_MODES) {
      const harness = installRendererHarness(renderer);
      try {
        const scatter = document.createElement('mc-scatter-chart') as MCScatterChart;
        document.body.appendChild(scatter);
        scatter.config = {
          data: SAMPLE_SCATTER_DATA,
          width: 600,
          height: 360,
          renderer,
          markers: [
            {
              id: 'scatter-band',
              type: 'area',
              axis: 'y',
              from: 0,
              to: 75,
              label: 'Target Band'
            }
          ],
          layers: ['grid', 'axes', 'nodes', 'markers', 'labels', 'legends']
        };

        const scatterMarkerLayer = scatter.shadowRoot?.querySelector('.mc-layer--markers');
        expect(scatterMarkerLayer?.getAttribute('pointer-events')).toBe('none');
        const nodes = readRenderedScatterNodes(scatter, harness);
        expect(nodes.length).toBeGreaterThan(0);
        dispatchPlotPointerEvent(
          scatter,
          renderer,
          renderer === 'svg' ? 'mouseenter' : 'mousemove',
          nodes[0].px,
          nodes[0].py,
          scatter.shadowRoot?.querySelector('.mc-scatter-node')
        );
        const scatterTooltip = scatter.shadowRoot?.querySelector('.mc-tooltip') as HTMLElement;
        expect(scatterTooltip.hidden).toBe(false);
        scatter.remove();
      } finally {
        harness.restore();
      }
    }
  });

  it.each(RENDERER_MODES)(
    'does not hijack clicks via setPointerCapture when view.pannable is enabled (only captures after drag threshold) [%s]',
    (renderer) => {
      const harness = installRendererHarness(renderer);
      try {
        const bar = document.createElement('mc-bar-chart') as MCBarChart;
        document.body.appendChild(bar);

        bar.config = {
          data: SAMPLE_BAR_DATA,
          width: 560,
          height: 320,
          renderer,
          indexBy: 'quarter',
          keys: ['Cloud'],
          view: { zoomable: true, pannable: true }
        };

        const svg = bar.shadowRoot?.querySelector('.mc-chart-svg') as SVGSVGElement;
        let captureCalls = 0;
        (svg as any).setPointerCapture = () => {
          captureCalls += 1;
        };
        (svg as any).releasePointerCapture = () => {};

        const bars = readRenderedBars(bar, harness);
        const firstBar = bars[0];
        const clicks: ChartEventPayload[] = [];
        bar.on('barItem:click', (ev) => clicks.push(ev));

        // Simple click without dragging must NOT engage pointer capture
        const svgTarget = bar.shadowRoot?.querySelector('.mc-bar-rect');
        dispatchPlotPointerEvent(
          bar,
          renderer,
          'pointerdown',
          firstBar.x + firstBar.width / 2,
          firstBar.y + firstBar.height / 2,
          svgTarget
        );
        dispatchPlotPointerEvent(
          bar,
          renderer,
          'pointerup',
          firstBar.x + firstBar.width / 2,
          firstBar.y + firstBar.height / 2,
          svgTarget
        );
        dispatchPlotPointerEvent(
          bar,
          renderer,
          'click',
          firstBar.x + firstBar.width / 2,
          firstBar.y + firstBar.height / 2,
          svgTarget
        );

        expect(captureCalls).toBe(0);
        expect(clicks.length).toBe(1);
        expect(clicks[0].target).toBe('barItem');

        // Dragging beyond 4px engages pointer capture for smooth panning
        svg.dispatchEvent(
          new MouseEvent('pointerdown', {
            bubbles: true,
            button: 0,
            clientX: 100,
            clientY: 100
          })
        );
        svg.dispatchEvent(
          new MouseEvent('pointermove', {
            bubbles: true,
            button: 0,
            clientX: 120,
            clientY: 100
          })
        );
        svg.dispatchEvent(
          new MouseEvent('pointerup', {
            bubbles: true,
            button: 0,
            clientX: 120,
            clientY: 100
          })
        );
        expect(captureCalls).toBe(1);
      } finally {
        harness.restore();
      }
    }
  );

  it('keeps pie/donut arcLabels non-blocking (pointer-events: none) so hovering sector text preserves arc tooltips', () => {
    const pie = document.createElement('mc-pie-chart') as MCPieChart;
    document.body.appendChild(pie);
    pie.config = {
      width: 480,
      height: 320,
      innerRadius: 0.55,
      enableArcLabels: true,
      data: [
        { id: 'Cloud', value: 45 },
        { id: 'Edge', value: 30 },
        { id: 'OnPrem', value: 25 }
      ]
    };

    const arcLabelsLayer = pie.shadowRoot?.querySelector('.mc-layer--arcLabels');
    expect(arcLabelsLayer?.getAttribute('pointer-events')).toBe('none');
    const arcLabel = arcLabelsLayer?.querySelector('.mc-label--arc');
    expect(arcLabel).not.toBeNull();
    expect(baseChartStyles).toContain('.mc-layer--arcLabels');
  });

  it.each(RENDERER_MODES)(
    'keeps treemap labels non-blocking while preserving tile tooltips and clickable breadcrumb drill-up in %s mode',
    (renderer) => {
      const harness = installRendererHarness(renderer);
      try {
        const treemap = document.createElement('mc-treemap-chart') as MCTreemapChart;
        document.body.appendChild(treemap);
        treemap.config = {
          data: SAMPLE_SUNBURST_DATA,
          width: 560,
          height: 360,
          renderer,
          enableLabels: true,
          interactiveDrilldown: true
        };

        const labelsLayer = treemap.shadowRoot?.querySelector('.mc-layer--labels');
        expect(labelsLayer?.getAttribute('pointer-events')).toBe('none');

        const tiles = readRenderedTreemapTiles(treemap, harness);
        expect(tiles.length).toBeGreaterThan(0);
        const firstTile = tiles[0];
        const svgTile = treemap.shadowRoot?.querySelector('.mc-treemap-tile');
        dispatchPlotPointerEvent(
          treemap,
          renderer,
          renderer === 'svg' ? 'mouseenter' : 'mousemove',
          firstTile.x + firstTile.width / 2,
          firstTile.y + firstTile.height / 2,
          svgTile
        );

        const tooltip = treemap.shadowRoot?.querySelector('.mc-tooltip') as HTMLElement;
        expect(tooltip.hidden).toBe(false);

        // Click drills down and keeps breadcrumb pointer-events: auto
        dispatchPlotPointerEvent(
          treemap,
          renderer,
          'click',
          firstTile.x + firstTile.width / 2,
          firstTile.y + firstTile.height / 2,
          svgTile
        );
        const breadcrumb = treemap.shadowRoot?.querySelector('.mc-treemap-breadcrumb') as SVGGElement | null;
        expect(breadcrumb).not.toBeNull();
        expect(breadcrumb?.getAttribute('pointer-events')).toBe('auto');

        breadcrumb!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        expect(treemap.shadowRoot?.querySelector('.mc-treemap-breadcrumb')).toBeNull();
      } finally {
        harness.restore();
      }
    }
  );

  it.each(RENDERER_MODES)(
    'keeps sunburst labels non-blocking, center drill-up interactive, and arc tooltips working in %s mode',
    (renderer) => {
      const harness = installRendererHarness(renderer);
      try {
        const sunburst = document.createElement('mc-sunburst-chart') as MCSunburstChart;
        document.body.appendChild(sunburst);
        sunburst.config = {
          width: 480,
          height: 360,
          renderer,
          enableLabels: true,
          data: SAMPLE_SUNBURST_DATA
        };

        const labelsGroup = sunburst.shadowRoot?.querySelector('.mc-layer--labels g');
        expect(labelsGroup?.getAttribute('pointer-events')).toBe('none');
        const centerCircle = sunburst.shadowRoot?.querySelector('.mc-sunburst-center');
        expect(centerCircle?.getAttribute('pointer-events')).toBe('auto');

        const arcs = readRenderedSunburstArcs(sunburst, harness);
        expect(arcs.length).toBeGreaterThan(0);
        const target = arcs[0];
        dispatchPlotPointerEvent(
          sunburst,
          renderer,
          renderer === 'svg' ? 'mouseenter' : 'mousemove',
          target.cx + target.centroid[0],
          target.cy + target.centroid[1],
          sunburst.shadowRoot?.querySelector('.mc-sunburst-arc')
        );
        const tooltip = sunburst.shadowRoot?.querySelector('.mc-tooltip') as HTMLElement;
        expect(tooltip.hidden).toBe(false);
        sunburst.remove();
      } finally {
        harness.restore();
      }
    }
  );

  it.each(RENDERER_MODES)(
    'keeps sankey labels non-blocking (pointer-events: none) and opens node/link tooltips in %s mode',
    (renderer) => {
      const harness = installRendererHarness(renderer);
      try {
        const sankey = document.createElement('mc-sankey-chart') as MCSankeyChart;
        document.body.appendChild(sankey);
        sankey.config = {
          data: SAMPLE_SANKEY_DATA,
          width: 560,
          height: 340,
          renderer
        };

        const labelsLayer = sankey.shadowRoot?.querySelector('.mc-layer--labels');
        expect(labelsLayer?.getAttribute('pointer-events')).toBe('none');

        const snap = readRenderedSankey(sankey, harness);
        expect(snap.nodes.length).toBeGreaterThan(0);
        expect(snap.links.length).toBeGreaterThan(0);

        const firstNode = snap.nodes[0];
        dispatchPlotPointerEvent(
          sankey,
          renderer,
          renderer === 'svg' ? 'mouseenter' : 'mousemove',
          firstNode.x + firstNode.width / 2,
          firstNode.y + firstNode.height / 2,
          sankey.shadowRoot?.querySelector('.mc-sankey-node')
        );
        const tooltip = sankey.shadowRoot?.querySelector(
          '.mc-tooltip'
        ) as MCTooltipElement;
        expect(tooltip.hidden).toBe(false);

        const firstLink = snap.links[0];
        dispatchPlotPointerEvent(
          sankey,
          renderer,
          renderer === 'svg' ? 'mouseenter' : 'mousemove',
          (firstLink.sx + firstLink.tx) / 2,
          (firstLink.sy + firstLink.ty) / 2,
          sankey.shadowRoot?.querySelector('.mc-sankey-link')
        );
        expect(tooltip.hidden).toBe(false);
        expect(tooltip.renderedHtml).toContain('→');
      } finally {
        harness.restore();
      }
    }
  );
});
