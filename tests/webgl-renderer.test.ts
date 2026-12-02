import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  configureChartFeatures,
  getChartFeatures,
  isChartFeatureEnabled
} from '../src/core/features';
import { registerScatterChart } from '../src/entries/scatter';
import { registerHeatmapChart } from '../src/entries/heatmap';
import { registerTreemapChart } from '../src/entries/treemap';
import { registerLineChart } from '../src/entries/line';
import { registerWebGLRenderer } from '../src/entries/webgl';
import type { MCScatterChart } from '../src/charts/mc-scatter-chart';
import type { MCHeatmapChart } from '../src/charts/mc-heatmap-chart';
import type { MCTreemapChart } from '../src/charts/mc-treemap-chart';
import type { MCLineChart } from '../src/charts/mc-line-chart';
import type {
  HeatmapRow,
  HierarchyNode,
  LineSeries,
  ScatterSeries
} from '../src/core/types';
import { createMockWebGL2Capture } from './helpers/renderer-harness';

const createMockWebGL2Context = createMockWebGL2Capture;

const SAMPLE_SCATTER: ScatterSeries[] = [
  {
    id: 'Alpha',
    color: '#2563eb',
    symbol: 'circle',
    data: [
      { x: 10, y: 20, size: 8, label: 'A1' },
      { x: 50, y: 60, size: 12, label: 'A2' },
      { x: 90, y: 80, size: 10, label: 'A3', symbol: 'star', symbolRotate: 45 }
    ]
  },
  {
    id: 'Beta',
    color: '#e11d48',
    symbol: 'diamond',
    data: [
      { x: 25, y: 75, size: 9, label: 'B1' },
      { x: 75, y: 30, size: 14, label: 'B2' }
    ]
  }
];

const SAMPLE_HEATMAP: HeatmapRow[] = [
  {
    id: 'Mon',
    data: [
      { x: '00h', y: 12 },
      { x: '06h', y: 48 },
      { x: '12h', y: 86 }
    ]
  },
  {
    id: 'Tue',
    data: [
      { x: '00h', y: 30 },
      { x: '06h', y: null },
      { x: '12h', y: 95 }
    ]
  }
];

const SAMPLE_TREEMAP: HierarchyNode = {
  name: 'Platform',
  children: [
    {
      name: 'Core',
      children: [
        { name: 'Scales', value: 45 },
        { name: 'Labels', value: 65 },
        { name: 'Events', value: 30 }
      ]
    },
    {
      name: 'Charts',
      children: [
        { name: 'Bar', value: 50 },
        { name: 'Line', value: 40 }
      ]
    }
  ]
};

const SAMPLE_LINE: LineSeries[] = [
  {
    id: 'Latency',
    color: '#2563eb',
    lineStyle: 'solid',
    data: [
      { x: 'T1', y: 40 },
      { x: 'T2', y: 75 },
      { x: 'T3', y: 55 },
      { x: 'T4', y: 92 }
    ]
  },
  {
    id: 'Baseline',
    color: '#10b981',
    lineStyle: 'dashed',
    data: [
      { x: 'T1', y: 30 },
      { x: 'T2', y: 35 },
      { x: 'T3', y: 42 },
      { x: 'T4', y: 48 }
    ]
  }
];

describe('WebGL2 Instanced Renderer (Scatter, Heatmap, Treemap & Line)', () => {
  let getContextSpy: ReturnType<typeof vi.spyOn> | null = null;

  beforeEach(async () => {
    document.body.innerHTML = '';
    registerWebGLRenderer();
    await registerScatterChart({ features: { webgl: true, zoom: true } });
    await registerHeatmapChart({ features: { webgl: true, zoom: true } });
    await registerTreemapChart({ features: { webgl: true, zoom: true } });
    await registerLineChart({ features: { webgl: true, zoom: true } });
  });

  afterEach(() => {
    getContextSpy?.mockRestore();
    getContextSpy = null;
    document.body.innerHTML = '';
  });

  it('registers the webgl bootstrap feature flag cleanly', async () => {
    await configureChartFeatures({ webgl: true });
    expect(isChartFeatureEnabled('webgl')).toBe(true);
    expect(getChartFeatures().webgl).toBe(true);
  });

  it('gracefully falls back to SVG when WebGL2 context is unavailable', () => {
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(null);

    const scatter = document.createElement('mc-scatter-chart') as MCScatterChart;
    document.body.appendChild(scatter);
    scatter.config = {
      width: 500,
      height: 320,
      renderer: 'webgl',
      data: SAMPLE_SCATTER
    };

    expect(scatter.activeRenderer).toBe('svg');
    const canvas = scatter.shadowRoot!.querySelector<HTMLCanvasElement>('.mc-chart-webgl');
    expect(canvas).toBeNull();
    expect(scatter.shadowRoot!.querySelectorAll('.mc-scatter-node').length).toBe(5);
  });

  it('renders scatter points via WebGL2 instancing, preserves SVG chrome, and handles hover/click events', () => {
    const mock = createMockWebGL2Context();
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((type: string) =>
        type === 'webgl2' ? (mock.gl as any) : null
      );

    const scatter = document.createElement('mc-scatter-chart') as MCScatterChart;
    document.body.appendChild(scatter);

    const clicked: any[] = [];
    scatter.on('scatterPoint:click', (ev) => clicked.push(ev.data));

    scatter.config = {
      width: 600,
      height: 400,
      renderer: 'webgl',
      blendMode: 'multiply',
      clip: true,
      enableTrendline: true,
      data: SAMPLE_SCATTER
    };

    expect(scatter.activeRenderer).toBe('webgl');
    const svg = scatter.shadowRoot!.querySelector<SVGSVGElement>('.mc-chart-svg')!;
    const canvas = scatter.shadowRoot!.querySelector<HTMLCanvasElement>('.mc-chart-webgl')!;
    expect(svg.getAttribute('data-renderer')).toBe('webgl');
    expect(canvas.hidden).toBe(false);
    expect(svg.style.background).toBe('transparent');

    // Zero per-point SVG DOM marks, but SVG axes, trendline, and legend stay intact
    expect(scatter.shadowRoot!.querySelectorAll('.mc-scatter-node').length).toBe(0);
    expect(scatter.shadowRoot!.querySelector('.mc-scatter-trendline')).not.toBeNull();
    expect(scatter.shadowRoot!.querySelector('.mc-layer--axes')).not.toBeNull();
    expect(scatter.shadowRoot!.querySelector('.mc-scatter-webgl-hit')).not.toBeNull();

    // Instanced WebGL draw call with 5 scatter points + clip & multiply blend
    expect(mock.drawCalls.length).toBeGreaterThanOrEqual(1);
    const lastDraw = mock.drawCalls.at(-1)!;
    expect(lastDraw.instanceCount).toBe(5);
    expect(mock.uniforms.get('uClip')).toEqual([1]);
    expect(mock.blendFuncs.at(-1)?.[0]).toBe(mock.gl.DST_COLOR);

    // Hit-test hover and click on the first scatter point
    const nodes = (scatter as any)._chartState.nodes as Array<{
      px: number;
      py: number;
      label?: string;
      xValue: number;
      yValue: number;
    }>;
    const targetNode = nodes[0];
    const margin = (scatter as any)._lastMargin;
    const hitRect = scatter.shadowRoot!.querySelector('.mc-scatter-webgl-hit')!;
    const highlight = scatter.shadowRoot!.querySelector('.mc-scatter-webgl-highlight')!;

    vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 600,
      height: 400,
      right: 600,
      bottom: 400,
      x: 0,
      y: 0,
      toJSON: () => ({})
    });

    hitRect.dispatchEvent(
      new MouseEvent('mousemove', {
        bubbles: true,
        clientX: margin.left + targetNode.px,
        clientY: margin.top + targetNode.py
      })
    );
    expect(highlight.getAttribute('display')).toBeNull();

    hitRect.dispatchEvent(
      new MouseEvent('click', {
        bubbles: true,
        clientX: margin.left + targetNode.px,
        clientY: margin.top + targetNode.py
      })
    );
    expect(clicked.length).toBe(1);
    expect(clicked[0].label).toBe('A1');
    expect(clicked[0].x).toBe(10);
    expect(clicked[0].y).toBe(20);

    hitRect.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
    expect(highlight.getAttribute('display')).toBe('none');

    // Runtime switch back to SVG cleanly restores SVG marks and hides WebGL canvas
    scatter.renderer = 'svg';
    expect(scatter.activeRenderer).toBe('svg');
    expect(canvas.hidden).toBe(true);
    expect(scatter.shadowRoot!.querySelectorAll('.mc-scatter-node').length).toBe(5);
    expect(scatter.shadowRoot!.querySelector('.mc-scatter-webgl-hit')).toBeNull();
  });

  it('auto-switches scatter between SVG and WebGL based on webglThreshold', () => {
    const mock = createMockWebGL2Context();
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((type: string) =>
        type === 'webgl2' ? (mock.gl as any) : null
      );

    const scatter = document.createElement('mc-scatter-chart') as MCScatterChart;
    document.body.appendChild(scatter);

    scatter.config = {
      width: 500,
      height: 320,
      renderer: 'auto',
      webglThreshold: 10,
      data: SAMPLE_SCATTER
    };
    expect(scatter.activeRenderer).toBe('svg');
    expect(scatter.shadowRoot!.querySelectorAll('.mc-scatter-node').length).toBe(5);

    scatter.webglThreshold = 4;
    expect(scatter.activeRenderer).toBe('webgl');
    expect(scatter.shadowRoot!.querySelectorAll('.mc-scatter-node').length).toBe(0);
    expect(mock.drawCalls.at(-1)?.instanceCount).toBe(5);
  });

  it('renders heatmap cells via WebGL2 instancing with O(1) hover/click hit-testing', () => {
    const mock = createMockWebGL2Context();
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((type: string) =>
        type === 'webgl2' ? (mock.gl as any) : null
      );

    const heatmap = document.createElement('mc-heatmap-chart') as MCHeatmapChart;
    document.body.appendChild(heatmap);

    const clickedCells: any[] = [];
    heatmap.on('heatmapCell:click', (ev) => clickedCells.push(ev.data));

    heatmap.config = {
      width: 600,
      height: 360,
      renderer: 'webgl',
      borderRadius: 4,
      data: SAMPLE_HEATMAP
    };

    expect(heatmap.activeRenderer).toBe('webgl');
    expect(heatmap.shadowRoot!.querySelectorAll('.mc-heatmap-cell').length).toBe(0);
    expect(heatmap.shadowRoot!.querySelector('.mc-heatmap-webgl-hit')).not.toBeNull();
    expect(mock.drawCalls.at(-1)?.instanceCount).toBe(6);

    const svg = heatmap.shadowRoot!.querySelector<SVGSVGElement>('.mc-chart-svg')!;
    const hitRect = heatmap.shadowRoot!.querySelector('.mc-heatmap-webgl-hit')!;
    const highlight = heatmap.shadowRoot!.querySelector('.mc-heatmap-webgl-highlight')!;
    const cells = (heatmap as any)._chartState.cells as Array<{
      rowId: string;
      colId: string;
      value: number;
      x: number;
      y: number;
      width: number;
      height: number;
    }>;
    const margin = (heatmap as any)._lastMargin;
    const target = cells.find((c) => c.rowId === 'Mon' && c.colId === '12h')!;

    vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 600,
      height: 360,
      right: 600,
      bottom: 360,
      x: 0,
      y: 0,
      toJSON: () => ({})
    });

    const cx = margin.left + target.x + target.width / 2;
    const cy = margin.top + target.y + target.height / 2;

    hitRect.dispatchEvent(
      new MouseEvent('mousemove', { bubbles: true, clientX: cx, clientY: cy })
    );
    expect(highlight.getAttribute('display')).toBeNull();

    hitRect.dispatchEvent(
      new MouseEvent('click', { bubbles: true, clientX: cx, clientY: cy })
    );
    expect(clickedCells.length).toBe(1);
    expect(clickedCells[0].rowId).toBe('Mon');
    expect(clickedCells[0].colId).toBe('12h');
    expect(clickedCells[0].value).toBe(86);

    // Circle shape support in WebGL heatmap
    heatmap.config = {
      ...heatmap.config,
      cellShape: 'circle'
    };
    const circleHighlight = heatmap.shadowRoot!.querySelector('.mc-heatmap-webgl-highlight')!;
    expect(circleHighlight.tagName.toLowerCase()).toBe('circle');
  });

  it('redraws WebGL directly from cached GPU buffers on zoom without re-uploading VBOs', () => {
    const mock = createMockWebGL2Context();
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((type: string) =>
        type === 'webgl2' ? (mock.gl as any) : null
      );

    const scatter = document.createElement('mc-scatter-chart') as MCScatterChart;
    document.body.appendChild(scatter);
    scatter.config = {
      width: 600,
      height: 400,
      renderer: 'webgl',
      view: { enabled: true, zoomable: true, pannable: true },
      data: SAMPLE_SCATTER
    };

    const uploadsBeforeZoom = mock.bufferUploads.length;
    const drawsBeforeZoom = mock.drawCalls.length;

    scatter.zoomIn(2);

    expect(mock.drawCalls.length).toBeGreaterThan(drawsBeforeZoom);
    expect(mock.bufferUploads.length).toBe(uploadsBeforeZoom);
    expect(mock.uniforms.get('uZoom')?.[2]).toBeCloseTo(2, 4);
  });

  it('handles 10,000-point scatter and 100x100 heatmap datasets cleanly in WebGL2 mode', () => {
    const mock = createMockWebGL2Context();
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((type: string) =>
        type === 'webgl2' ? (mock.gl as any) : null
      );

    // 10,000 scatter points
    const largeScatterData: ScatterSeries[] = [
      {
        id: 'telemetry',
        data: Array.from({ length: 10_000 }, (_, i) => ({
          x: i,
          y: Math.sin(i * 0.01) * 100,
          label: `p-${i}`
        }))
      }
    ];

    const scatter = document.createElement('mc-scatter-chart') as MCScatterChart;
    document.body.appendChild(scatter);
    scatter.config = {
      width: 800,
      height: 450,
      renderer: 'auto',
      data: largeScatterData
    };

    expect(scatter.activeRenderer).toBe('webgl');
    expect(scatter.shadowRoot!.querySelectorAll('.mc-scatter-node').length).toBe(0);
    expect(scatter.shadowRoot!.querySelectorAll('.mc-label').length).toBeLessThan(100);
    expect(mock.drawCalls.at(-1)?.instanceCount).toBe(10_000);

    // 100x100 = 10,000 heatmap cells
    const largeHeatmapData: HeatmapRow[] = Array.from({ length: 100 }, (_, r) => ({
      id: `R${r}`,
      data: Array.from({ length: 100 }, (_, c) => ({
        x: `C${c}`,
        y: (r + c) % 100
      }))
    }));

    const heatmap = document.createElement('mc-heatmap-chart') as MCHeatmapChart;
    document.body.appendChild(heatmap);
    heatmap.config = {
      width: 800,
      height: 500,
      renderer: 'auto',
      data: largeHeatmapData
    };

    expect(heatmap.activeRenderer).toBe('webgl');
    expect(heatmap.shadowRoot!.querySelectorAll('.mc-heatmap-cell').length).toBe(0);
    expect(mock.drawCalls.at(-1)?.instanceCount).toBe(10_000);
  });

  it('releases WebGL resources on disconnect and handles context loss/restoration', () => {
    const mock = createMockWebGL2Context();
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((type: string) =>
        type === 'webgl2' ? (mock.gl as any) : null
      );

    const scatter = document.createElement('mc-scatter-chart') as MCScatterChart;
    document.body.appendChild(scatter);
    scatter.config = {
      width: 500,
      height: 300,
      renderer: 'webgl',
      data: SAMPLE_SCATTER
    };

    const canvas = scatter.shadowRoot!.querySelector<HTMLCanvasElement>('.mc-chart-webgl')!;
    const lostEvent = new Event('webglcontextlost', { cancelable: true });
    mock.lost = true;
    canvas.dispatchEvent(lostEvent);
    expect(lostEvent.defaultPrevented).toBe(true);

    // Re-render while lost falls back to SVG safely
    scatter.render();
    expect(scatter.activeRenderer).toBe('svg');

    // Restoring context re-activates WebGL automatically
    mock.lost = false;
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    expect(scatter.activeRenderer).toBe('webgl');

    // Disconnecting deletes GPU buffers, VAOs, and shader programs
    scatter.remove();
    expect(mock.deletedBuffers).toBeGreaterThanOrEqual(5);
    expect(mock.deletedVaos).toBeGreaterThanOrEqual(1);
    expect(mock.deletedPrograms).toBeGreaterThanOrEqual(1);
  });

  it('gracefully falls back to SVG on treemap when WebGL2 context is unavailable', () => {
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(null);

    const treemap = document.createElement('mc-treemap-chart') as MCTreemapChart;
    document.body.appendChild(treemap);
    treemap.config = {
      width: 560,
      height: 360,
      renderer: 'webgl',
      data: SAMPLE_TREEMAP
    };

    expect(treemap.activeRenderer).toBe('svg');
    expect(treemap.shadowRoot!.querySelector('.mc-chart-webgl')).toBeNull();
    expect(treemap.shadowRoot!.querySelectorAll('.mc-treemap-tile').length).toBe(5);
  });

  it('renders treemap tiles via WebGL2 instancing with hover/click hit-testing, drilldown, breadcrumb drill-up, and SVG fallback switch', () => {
    const mock = createMockWebGL2Context();
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((type: string) =>
        type === 'webgl2' ? (mock.gl as any) : null
      );

    const treemap = document.createElement('mc-treemap-chart') as MCTreemapChart;
    document.body.appendChild(treemap);

    const clickedTiles: any[] = [];
    treemap.on('treemapTile:click', (ev) => clickedTiles.push(ev.data));

    treemap.config = {
      width: 600,
      height: 380,
      renderer: 'webgl',
      borderRadius: 5,
      nodeOpacity: 0.9,
      interactiveDrilldown: true,
      data: SAMPLE_TREEMAP
    };

    expect(treemap.activeRenderer).toBe('webgl');
    const svg = treemap.shadowRoot!.querySelector<SVGSVGElement>('.mc-chart-svg')!;
    const canvas = treemap.shadowRoot!.querySelector<HTMLCanvasElement>('.mc-chart-webgl')!;
    expect(svg.getAttribute('data-renderer')).toBe('webgl');
    expect(canvas.hidden).toBe(false);
    expect(treemap.shadowRoot!.querySelectorAll('.mc-treemap-tile').length).toBe(0);
    expect(treemap.shadowRoot!.querySelectorAll('.mc-treemap-parent').length).toBe(2);
    expect(treemap.shadowRoot!.querySelector('.mc-treemap-webgl-hit')).not.toBeNull();
    expect(treemap.shadowRoot!.querySelectorAll('.mc-layer--labels .mc-label').length).toBeGreaterThan(0);
    expect(mock.drawCalls.at(-1)?.instanceCount).toBe(5);

    vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 600,
      height: 380,
      right: 600,
      bottom: 380,
      x: 0,
      y: 0,
      toJSON: () => ({})
    });

    const leaves = (treemap as any)._chartState.leaves as Array<{
      name: string;
      category: string;
      value: number;
      x0: number;
      y0: number;
      width: number;
      height: number;
    }>;
    const margin = (treemap as any)._lastMargin;
    const target = leaves.find((l) => l.name === 'Labels')!;
    const hitRect = treemap.shadowRoot!.querySelector('.mc-treemap-webgl-hit')!;
    const highlight = treemap.shadowRoot!.querySelector('.mc-treemap-webgl-highlight')!;

    const cx = margin.left + target.x0 + target.width / 2;
    const cy = margin.top + target.y0 + target.height / 2;

    // Hover shows highlight + tooltip
    hitRect.dispatchEvent(
      new MouseEvent('mousemove', { bubbles: true, clientX: cx, clientY: cy })
    );
    expect(highlight.getAttribute('display')).toBeNull();
    const tooltip = treemap.shadowRoot!.querySelector<HTMLElement>('.mc-tooltip')!;
    expect(tooltip.hidden).toBe(false);

    // Click emits treemapTile:click and triggers drilldown into Core (3 leaves)
    hitRect.dispatchEvent(
      new MouseEvent('click', { bubbles: true, clientX: cx, clientY: cy })
    );
    expect(clickedTiles).toHaveLength(1);
    expect(clickedTiles[0].name).toBe('Labels');
    expect(clickedTiles[0].category).toBe('Core');
    expect(clickedTiles[0].value).toBe(65);

    // Breadcrumb appears in SVG and WebGL draws 3 drilled-down leaves
    const breadcrumb = treemap.shadowRoot!.querySelector<SVGGElement>('.mc-treemap-breadcrumb')!;
    expect(breadcrumb).not.toBeNull();
    expect(breadcrumb.textContent).toContain('Platform › Core');
    expect(mock.drawCalls.at(-1)?.instanceCount).toBe(3);

    // Clicking SVG breadcrumb drills back up to all 5 leaves
    breadcrumb.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(treemap.shadowRoot!.querySelector('.mc-treemap-breadcrumb')).toBeNull();
    expect(mock.drawCalls.at(-1)?.instanceCount).toBe(5);

    // Clicking a parent header area also triggers drilldown
    const parents = (treemap as any)._chartState.parents as Array<{
      name: string;
      x0: number;
      y0: number;
      width: number;
      headerHeight: number;
    }>;
    const chartsParent = parents.find((p) => p.name === 'Charts')!;
    const freshHitRect = treemap.shadowRoot!.querySelector('.mc-treemap-webgl-hit')!;
    freshHitRect.dispatchEvent(
      new MouseEvent('click', {
        bubbles: true,
        clientX: margin.left + chartsParent.x0 + chartsParent.width / 2,
        clientY: margin.top + chartsParent.y0 + Math.min(8, chartsParent.headerHeight / 2)
      })
    );
    expect(treemap.shadowRoot!.querySelector('.mc-treemap-breadcrumb')?.textContent).toContain(
      'Platform › Charts'
    );
    expect(mock.drawCalls.at(-1)?.instanceCount).toBe(2);

    // Runtime switch back to SVG cleanly restores SVG tiles and hides WebGL canvas
    treemap.resetDrilldown();
    treemap.renderer = 'svg';
    expect(treemap.activeRenderer).toBe('svg');
    expect(canvas.hidden).toBe(true);
    expect(treemap.shadowRoot!.querySelectorAll('.mc-treemap-tile').length).toBe(5);
    expect(treemap.shadowRoot!.querySelector('.mc-treemap-webgl-hit')).toBeNull();
  });

  it('auto-switches treemap between SVG and WebGL based on webglThreshold and redraws on zoom without VBO re-upload', () => {
    const mock = createMockWebGL2Context();
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((type: string) =>
        type === 'webgl2' ? (mock.gl as any) : null
      );

    const treemap = document.createElement('mc-treemap-chart') as MCTreemapChart;
    document.body.appendChild(treemap);

    treemap.config = {
      width: 560,
      height: 360,
      renderer: 'auto',
      webglThreshold: 10,
      view: { enabled: true, zoomable: true, pannable: true },
      data: SAMPLE_TREEMAP
    };
    expect(treemap.activeRenderer).toBe('svg');
    expect(treemap.shadowRoot!.querySelectorAll('.mc-treemap-tile').length).toBe(5);

    treemap.webglThreshold = 4;
    expect(treemap.activeRenderer).toBe('webgl');
    expect(treemap.shadowRoot!.querySelectorAll('.mc-treemap-tile').length).toBe(0);
    expect(mock.drawCalls.at(-1)?.instanceCount).toBe(5);

    const uploadsBeforeZoom = mock.bufferUploads.length;
    const drawsBeforeZoom = mock.drawCalls.length;

    treemap.zoomIn(2);

    expect(mock.drawCalls.length).toBeGreaterThan(drawsBeforeZoom);
    expect(mock.bufferUploads.length).toBe(uploadsBeforeZoom);
    expect(mock.uniforms.get('uZoom')?.[2]).toBeCloseTo(2, 4);
  });

  it('handles a 5,000-leaf hierarchy stress test cleanly in WebGL2 mode with spatial hit-testing and resource cleanup', () => {
    const mock = createMockWebGL2Context();
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((type: string) =>
        type === 'webgl2' ? (mock.gl as any) : null
      );

    const largeHierarchy: HierarchyNode = {
      name: 'Enterprise',
      children: Array.from({ length: 50 }, (_, g) => ({
        name: `Group-${g}`,
        children: Array.from({ length: 100 }, (_, i) => ({
          name: `Leaf-${g}-${i}`,
          value: 10 + ((g * 17 + i * 31) % 90)
        }))
      }))
    };

    const treemap = document.createElement('mc-treemap-chart') as MCTreemapChart;
    document.body.appendChild(treemap);
    treemap.config = {
      width: 1200,
      height: 700,
      renderer: 'auto',
      tilePadding: 0,
      leavesOnly: true,
      interactiveDrilldown: false,
      data: largeHierarchy
    };

    expect(treemap.activeRenderer).toBe('webgl');
    expect(treemap.shadowRoot!.querySelectorAll('.mc-treemap-tile').length).toBe(0);
    expect(treemap.shadowRoot!.querySelectorAll('.mc-layer--labels .mc-label').length).toBeLessThanOrEqual(500);
    const renderedLeaves = (treemap as any)._chartState.renderedLeaves as Array<{
      name: string;
      x0: number;
      y0: number;
      width: number;
      height: number;
    }>;
    expect(renderedLeaves.length).toBe(5_000);
    expect(mock.drawCalls.at(-1)?.instanceCount).toBe(5_000);

    // Verify 2D spatial grid hit-testing picks a specific leaf accurately
    const svg = treemap.shadowRoot!.querySelector<SVGSVGElement>('.mc-chart-svg')!;
    vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 1200,
      height: 700,
      right: 1200,
      bottom: 700,
      x: 0,
      y: 0,
      toJSON: () => ({})
    });
    const clicked: any[] = [];
    treemap.on('treemapTile:click', (ev) => clicked.push(ev.data));
    const sample = renderedLeaves[1234];
    const margin = (treemap as any)._lastMargin;
    const hitRect = treemap.shadowRoot!.querySelector('.mc-treemap-webgl-hit')!;
    hitRect.dispatchEvent(
      new MouseEvent('click', {
        bubbles: true,
        clientX: margin.left + sample.x0 + sample.width / 2,
        clientY: margin.top + sample.y0 + sample.height / 2
      })
    );
    expect(clicked).toHaveLength(1);
    expect(clicked[0].name).toBe(sample.name);

    // Context loss falls back to SVG and restoration re-activates WebGL
    const canvas = treemap.shadowRoot!.querySelector<HTMLCanvasElement>('.mc-chart-webgl')!;
    mock.lost = true;
    canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    treemap.render();
    expect(treemap.activeRenderer).toBe('svg');

    mock.lost = false;
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    expect(treemap.activeRenderer).toBe('webgl');

    // Disconnecting cleans up GPU resources
    treemap.remove();
    expect(mock.deletedBuffers).toBeGreaterThanOrEqual(4);
    expect(mock.deletedVaos).toBeGreaterThanOrEqual(1);
    expect(mock.deletedPrograms).toBeGreaterThanOrEqual(1);
  });

  it('renders line areas, segments, and points via WebGL2 in order, handles hover/click, and switches back to SVG', () => {
    const mock = createMockWebGL2Context();
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((type: string) =>
        type === 'webgl2' ? (mock.gl as any) : null
      );

    const line = document.createElement('mc-line-chart') as MCLineChart;
    document.body.appendChild(line);

    const pointClicks: any[] = [];
    const sliceClicks: any[] = [];
    line.on('linePoint:click', (ev) => pointClicks.push(ev.data));
    line.on('lineSlice:click', (ev) => sliceClicks.push(ev.data));

    line.config = {
      width: 600,
      height: 360,
      renderer: 'webgl',
      curve: 'linear',
      enableArea: true,
      enableSlices: true,
      data: SAMPLE_LINE
    };

    expect(line.activeRenderer).toBe('webgl');
    const svg = line.shadowRoot!.querySelector<SVGSVGElement>('.mc-chart-svg')!;
    const canvas = line.shadowRoot!.querySelector<HTMLCanvasElement>('.mc-chart-webgl')!;
    expect(svg.getAttribute('data-renderer')).toBe('webgl');
    expect(canvas.hidden).toBe(false);
    expect(svg.style.background).toBe('transparent');

    // Zero SVG data marks & slice rects; axes, legend, crosshair, and WebGL hit rect remain intact
    expect(line.shadowRoot!.querySelectorAll('.mc-line-path').length).toBe(0);
    expect(line.shadowRoot!.querySelectorAll('.mc-line-area').length).toBe(0);
    expect(line.shadowRoot!.querySelectorAll('.mc-line-point').length).toBe(0);
    expect(line.shadowRoot!.querySelectorAll('.mc-slice-hit').length).toBe(0);
    expect(line.shadowRoot!.querySelector('.mc-layer--axes')).not.toBeNull();
    expect(line.shadowRoot!.querySelector('.mc-crosshair--x')).not.toBeNull();
    expect(line.shadowRoot!.querySelector('.mc-line-webgl-hit')).not.toBeNull();

    // Draw order within the single WebGL2 frame: areas -> line segments -> points
    const frameDraws = mock.getLatestFrameDrawCalls();
    expect(frameDraws.map((d) => d.programKind)).toEqual([
      'lineArea',
      'lineSeg',
      'scatter'
    ]);
    // 2 series x 3 linear segments = 6 area trapezoids, 6 line segments; 2 series x 4 points = 8 points
    expect(frameDraws[0].instanceCount).toBe(6);
    expect(frameDraws[1].instanceCount).toBe(6);
    expect(frameDraws[2].instanceCount).toBe(8);

    // Hit-test hover & click on the first point of Latency
    const series = (line as any)._chartState.computedSeries as Array<{
      id: string;
      points: Array<{ px: number; py: number; xValue: string; yValue: number }>;
    }>;
    const firstPt = series[0].points[0];
    const margin = (line as any)._lastMargin;
    const hitRect = line.shadowRoot!.querySelector('.mc-line-webgl-hit')!;
    const highlight = line.shadowRoot!.querySelector('.mc-line-webgl-highlight')!;

    vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 600,
      height: 360,
      right: 600,
      bottom: 360,
      x: 0,
      y: 0,
      toJSON: () => ({})
    });

    hitRect.dispatchEvent(
      new MouseEvent('mousemove', {
        bubbles: true,
        clientX: margin.left + firstPt.px,
        clientY: margin.top + firstPt.py
      })
    );
    expect(highlight.getAttribute('display')).toBeNull();
    expect(line.getTooltipElement()?.hidden).toBe(false);

    hitRect.dispatchEvent(
      new MouseEvent('click', {
        bubbles: true,
        clientX: margin.left + firstPt.px,
        clientY: margin.top + firstPt.py
      })
    );
    expect(pointClicks.length).toBe(1);
    expect(pointClicks[0].seriesId).toBe('Latency');
    expect(pointClicks[0].x).toBe('T1');
    expect(pointClicks[0].y).toBe(40);

    // Clicking away from points inside the plot column triggers lineSlice:click
    hitRect.dispatchEvent(
      new MouseEvent('click', {
        bubbles: true,
        clientX: margin.left + series[0].points[1].px,
        clientY: margin.top + 2
      })
    );
    expect(sliceClicks.length).toBe(1);
    expect(sliceClicks[0].x).toBe('T2');

    hitRect.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
    expect(highlight.getAttribute('display')).toBe('none');
    expect(line.getTooltipElement()?.hidden).toBe(true);

    // Runtime switch back to SVG cleanly restores SVG marks and hides WebGL canvas
    line.renderer = 'svg';
    expect(line.activeRenderer).toBe('svg');
    expect(canvas.hidden).toBe(true);
    expect(line.shadowRoot!.querySelectorAll('.mc-line-path').length).toBe(2);
    expect(line.shadowRoot!.querySelectorAll('.mc-line-area').length).toBe(2);
    expect(line.shadowRoot!.querySelectorAll('.mc-line-point').length).toBe(8);
    expect(line.shadowRoot!.querySelector('.mc-line-webgl-hit')).toBeNull();
  });

  it('auto-switches line chart between SVG and WebGL based on webglThreshold and falls back cleanly when WebGL2 is unavailable', () => {
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(null);

    const fallbackLine = document.createElement('mc-line-chart') as MCLineChart;
    document.body.appendChild(fallbackLine);
    fallbackLine.config = {
      width: 500,
      height: 300,
      renderer: 'webgl',
      data: SAMPLE_LINE
    };
    expect(fallbackLine.activeRenderer).toBe('svg');
    expect(fallbackLine.shadowRoot!.querySelectorAll('.mc-line-path').length).toBe(2);
    fallbackLine.remove();
    getContextSpy.mockRestore();

    const mock = createMockWebGL2Context();
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((type: string) =>
        type === 'webgl2' ? (mock.gl as any) : null
      );

    const line = document.createElement('mc-line-chart') as MCLineChart;
    document.body.appendChild(line);
    line.config = {
      width: 500,
      height: 300,
      renderer: 'auto',
      webglThreshold: 20,
      data: SAMPLE_LINE
    };
    expect(line.activeRenderer).toBe('svg');
    expect(line.shadowRoot!.querySelectorAll('.mc-line-point').length).toBe(8);

    line.webglThreshold = 8;
    expect(line.activeRenderer).toBe('webgl');
    expect(line.shadowRoot!.querySelectorAll('.mc-line-point').length).toBe(0);
    expect(mock.getLatestFrameDrawCalls().length).toBeGreaterThanOrEqual(2);
  });

  it('redraws line WebGL areas, segments, and points from cached GPU buffers on zoom without re-uploading VBOs', () => {
    const mock = createMockWebGL2Context();
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((type: string) =>
        type === 'webgl2' ? (mock.gl as any) : null
      );

    const line = document.createElement('mc-line-chart') as MCLineChart;
    document.body.appendChild(line);
    line.config = {
      width: 600,
      height: 360,
      renderer: 'webgl',
      curve: 'linear',
      enableArea: true,
      view: { enabled: true, zoomable: true, pannable: true },
      data: SAMPLE_LINE
    };

    const uploadsBeforeZoom = mock.bufferUploads.length;
    const drawsBeforeZoom = mock.drawCalls.length;

    line.zoomIn(2);

    expect(mock.drawCalls.length).toBe(drawsBeforeZoom + 3);
    expect(mock.bufferUploads.length).toBe(uploadsBeforeZoom);
    expect(mock.uniforms.get('uZoom')?.[2]).toBeCloseTo(2, 4);

    // Disconnecting deletes all 3 programs (area, lineSeg, scatter/points) and their VAOs/buffers
    line.remove();
    expect(mock.deletedPrograms).toBe(3);
    expect(mock.deletedVaos).toBe(3);
    expect(mock.deletedBuffers).toBeGreaterThanOrEqual(13);
  });

  it('handles 12,000-point multi-series line datasets in WebGL2 mode with O(1) DOM nodes and O(log N) hit-testing', () => {
    const mock = createMockWebGL2Context();
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((type: string) =>
        type === 'webgl2' ? (mock.gl as any) : null
      );

    const pointsPerSeries = 4_000;
    const largeLineData: LineSeries[] = ['Series A', 'Series B', 'Series C'].map(
      (id, sIdx) => ({
        id,
        data: Array.from({ length: pointsPerSeries }, (_, i) => ({
          x: i,
          y: Math.sin(i * 0.015 + sIdx) * 40 + 50 + sIdx * 10
        }))
      })
    );

    const line = document.createElement('mc-line-chart') as MCLineChart;
    document.body.appendChild(line);
    line.config = {
      width: 800,
      height: 420,
      renderer: 'auto',
      enableArea: true,
      enablePointLabels: true,
      xScale: { type: 'linear' },
      data: largeLineData
    };

    expect(line.activeRenderer).toBe('webgl');
    expect(line.shadowRoot!.querySelectorAll('.mc-line-path').length).toBe(0);
    expect(line.shadowRoot!.querySelectorAll('.mc-line-area').length).toBe(0);
    expect(line.shadowRoot!.querySelectorAll('.mc-line-point').length).toBe(0);
    expect(line.shadowRoot!.querySelectorAll('.mc-slice-hit').length).toBe(0);
    // Point labels are capped in WebGL mode to avoid 12,000 SVG text nodes
    expect(line.shadowRoot!.querySelectorAll('.mc-label').length).toBeLessThan(100);

    const frameDraws = mock.getLatestFrameDrawCalls();
    expect(frameDraws.map((d) => d.programKind)).toEqual([
      'lineArea',
      'lineSeg',
      'scatter'
    ]);
    expect(frameDraws[0].instanceCount).toBe(3 * (pointsPerSeries - 1));
    expect(frameDraws[1].instanceCount).toBe(3 * (pointsPerSeries - 1));
    expect(frameDraws[2].instanceCount).toBe(3 * pointsPerSeries);

    // O(log N) binary-search hover picks a point cleanly on the 12,000-point dataset
    const svg = line.shadowRoot!.querySelector<SVGSVGElement>('.mc-chart-svg')!;
    vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 800,
      height: 420,
      right: 800,
      bottom: 420,
      x: 0,
      y: 0,
      toJSON: () => ({})
    });
    const midPt = (line as any)._chartState.computedSeries[0].points[2000];
    const margin = (line as any)._lastMargin;
    const hitRect = line.shadowRoot!.querySelector('.mc-line-webgl-hit')!;
    hitRect.dispatchEvent(
      new MouseEvent('mousemove', {
        bubbles: true,
        clientX: margin.left + midPt.px,
        clientY: margin.top + midPt.py
      })
    );
    expect(line.getTooltipElement()?.hidden).toBe(false);
  });
});
