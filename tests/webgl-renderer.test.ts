import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  configureChartFeatures,
  getChartFeatures,
  isChartFeatureEnabled
} from '../src/core/features';
import { registerScatterChart } from '../src/entries/scatter';
import { registerHeatmapChart } from '../src/entries/heatmap';
import { registerTreemapChart } from '../src/entries/treemap';
import { registerSankeyChart } from '../src/entries/sankey';
import { registerWebGLRenderer } from '../src/entries/webgl';
import type { MCScatterChart } from '../src/charts/mc-scatter-chart';
import type { MCHeatmapChart } from '../src/charts/mc-heatmap-chart';
import type { MCTreemapChart } from '../src/charts/mc-treemap-chart';
import type { MCSankeyChart } from '../src/charts/mc-sankey-chart';
import type {
  HeatmapRow,
  HierarchyNode,
  SankeyData,
  ScatterSeries
} from '../src/core/types';
import { SANKEY_RIBBON_VERTEX_COUNT } from '../src/core/webgl-sankey';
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

const SAMPLE_SANKEY: SankeyData = {
  nodes: [
    { id: 'Solar', name: 'Solar', color: '#f59e0b' },
    { id: 'Wind', name: 'Wind', color: '#06b6d4' },
    { id: 'Grid', name: 'Grid', color: '#3b82f6' },
    { id: 'Homes', name: 'Homes', color: '#10b981' },
    { id: 'Industry', name: 'Industry', color: '#8b5cf6' }
  ],
  links: [
    { source: 'Solar', target: 'Grid', value: 45 },
    { source: 'Wind', target: 'Grid', value: 35 },
    { source: 'Grid', target: 'Homes', value: 50 },
    { source: 'Grid', target: 'Industry', value: 30 }
  ]
};

describe('WebGL2 Instanced Renderer (Scatter, Heatmap, Treemap & Sankey)', () => {
  let getContextSpy: ReturnType<typeof vi.spyOn> | null = null;

  beforeEach(async () => {
    document.body.innerHTML = '';
    registerWebGLRenderer();
    await registerScatterChart({ features: { webgl: true, zoom: true } });
    await registerHeatmapChart({ features: { webgl: true, zoom: true } });
    await registerTreemapChart({ features: { webgl: true, zoom: true } });
    await registerSankeyChart({ features: { webgl: true, zoom: true } });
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

  it('gracefully falls back to SVG for sankey when WebGL2 context is unavailable', () => {
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(null);

    const sankey = document.createElement('mc-sankey-chart') as MCSankeyChart;
    document.body.appendChild(sankey);
    sankey.config = {
      width: 600,
      height: 360,
      renderer: 'webgl',
      data: SAMPLE_SANKEY
    };

    expect(sankey.activeRenderer).toBe('svg');
    expect(sankey.shadowRoot!.querySelector('.mc-chart-webgl')).toBeNull();
    expect(sankey.shadowRoot!.querySelectorAll('.mc-sankey-node').length).toBe(5);
    expect(sankey.shadowRoot!.querySelectorAll('.mc-sankey-link').length).toBe(4);
  });

  it('renders sankey ribbons (gradient & solid colors) and nodes via WebGL2 instancing, with node/link hit-testing and SVG fallback switch', () => {
    const mock = createMockWebGL2Context();
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((type: string) =>
        type === 'webgl2' ? (mock.gl as any) : null
      );

    const sankey = document.createElement('mc-sankey-chart') as MCSankeyChart;
    document.body.appendChild(sankey);

    const clickedNodes: any[] = [];
    const clickedLinks: any[] = [];
    const hoveredEvents: string[] = [];
    sankey.on('sankeyNode:click', (ev) => clickedNodes.push(ev.data));
    sankey.on('sankeyLink:click', (ev) => clickedLinks.push(ev.data));
    sankey.on('sankeyNode:mouseenter', (ev) => hoveredEvents.push(`node:${ev.targetId}`));
    sankey.on('sankeyLink:mouseenter', (ev) => hoveredEvents.push(`link:${ev.targetId}`));

    sankey.config = {
      width: 640,
      height: 380,
      renderer: 'webgl',
      linkOpacity: 0.45,
      data: SAMPLE_SANKEY
    };

    expect(sankey.activeRenderer).toBe('webgl');
    const svg = sankey.shadowRoot!.querySelector<SVGSVGElement>('.mc-chart-svg')!;
    const canvas = sankey.shadowRoot!.querySelector<HTMLCanvasElement>('.mc-chart-webgl')!;
    expect(svg.getAttribute('data-renderer')).toBe('webgl');
    expect(canvas.hidden).toBe(false);

    // Zero heavy SVG marks, but labels, legend, and hit overlay stay in SVG
    expect(sankey.shadowRoot!.querySelectorAll('.mc-sankey-node').length).toBe(0);
    expect(sankey.shadowRoot!.querySelectorAll('.mc-sankey-link').length).toBe(0);
    expect(sankey.shadowRoot!.querySelectorAll('.mc-layer--labels .mc-label').length).toBe(5);
    expect(sankey.shadowRoot!.querySelector('.mc-layer--legends')).not.toBeNull();
    expect(sankey.shadowRoot!.querySelector('.mc-sankey-webgl-hit')).not.toBeNull();

    // Two instanced WebGL draws in order: links (ribbons) first, nodes second
    const linkDraw = mock.drawCalls.find((d) => d.count === SANKEY_RIBBON_VERTEX_COUNT)!;
    const nodeDraw = mock.drawCalls.find((d) => d.count === 6)!;
    expect(linkDraw).toBeDefined();
    expect(nodeDraw).toBeDefined();
    expect(mock.drawCalls.indexOf(linkDraw)).toBeLessThan(mock.drawCalls.indexOf(nodeDraw));
    expect(linkDraw.instanceCount).toBe(4);
    expect(nodeDraw.instanceCount).toBe(5);

    // Gradient link colors interpolate source -> target (distinct RGBs)
    const srcCols = mock.getVaoAttributeBuffer(linkDraw.vao, 3)!;
    const dstCols = mock.getVaoAttributeBuffer(linkDraw.vao, 4)!;
    expect(srcCols[0]).not.toBeCloseTo(dstCols[0], 2);
    expect(srcCols[3]).toBeCloseTo(0.45, 2);

    // Hit-testing nodes & links
    const model = (sankey as any)._chartState.model;
    const margin = (sankey as any)._lastMargin;
    const hitRect = sankey.shadowRoot!.querySelector('.mc-sankey-webgl-hit')!;
    const highlight = sankey.shadowRoot!.querySelector('.mc-sankey-webgl-highlight')!;

    vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 640,
      height: 380,
      right: 640,
      bottom: 380,
      x: 0,
      y: 0,
      toJSON: () => ({})
    });

    // Hover & click node 'Grid'
    const gridNode = model.nodes.find((n: any) => n.id === 'Grid');
    const nx = margin.left + (gridNode.x0 + gridNode.x1) / 2;
    const ny = margin.top + (gridNode.y0 + gridNode.y1) / 2;
    hitRect.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: nx, clientY: ny }));
    expect(highlight.getAttribute('display')).toBeNull();
    expect(highlight.getAttribute('data-target-kind')).toBe('node');
    expect(highlight.getAttribute('data-target-id')).toBe('Grid');

    hitRect.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: nx, clientY: ny }));
    expect(clickedNodes.length).toBe(1);
    expect(clickedNodes[0].id).toBe('Grid');
    expect(clickedNodes[0].value).toBe(80);

    // Hover & click link Solar -> Grid at exact ribbon midpoint
    const firstLink = model.links[0];
    const lx = margin.left + (firstLink.sx + firstLink.tx) / 2;
    const ly = margin.top + (firstLink.sy + firstLink.ty) / 2;
    hitRect.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: lx, clientY: ly }));
    expect(highlight.getAttribute('data-target-kind')).toBe('link');
    expect(highlight.getAttribute('data-target-id')).toBe(firstLink.id);

    hitRect.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: lx, clientY: ly }));
    expect(clickedLinks.length).toBe(1);
    expect(clickedLinks[0].source).toBe('Solar');
    expect(clickedLinks[0].target).toBe('Grid');
    expect(clickedLinks[0].value).toBe(45);
    expect(hoveredEvents).toEqual(['node:Grid', `link:${firstLink.id}`]);

    hitRect.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
    expect(highlight.getAttribute('display')).toBe('none');

    // Solid link color override via fill rule
    sankey.config = {
      ...sankey.config,
      defs: [{ id: 'unused-pattern', type: 'dots' }],
      fill: [{ match: { target: 'link' }, id: '#ef4444' }]
    };
    const solidDraw = [...mock.drawCalls]
      .reverse()
      .find((d) => d.count === SANKEY_RIBBON_VERTEX_COUNT)!;
    const solidSrc = mock.getVaoAttributeBuffer(solidDraw.vao, 3)!;
    const solidDst = mock.getVaoAttributeBuffer(solidDraw.vao, 4)!;
    expect(Math.round(solidSrc[0] * 255)).toBe(239);
    expect(Math.round(solidDst[0] * 255)).toBe(239);

    // Runtime switch back to SVG cleanly restores SVG nodes/links and hides canvas
    sankey.renderer = 'svg';
    expect(sankey.activeRenderer).toBe('svg');
    expect(canvas.hidden).toBe(true);
    expect(sankey.shadowRoot!.querySelectorAll('.mc-sankey-node').length).toBe(5);
    expect(sankey.shadowRoot!.querySelectorAll('.mc-sankey-link').length).toBe(4);
    expect(sankey.shadowRoot!.querySelector('.mc-sankey-webgl-hit')).toBeNull();
  });

  it('auto-switches sankey between SVG and WebGL based on webglThreshold and redraws zoom from cached GPU buffers', () => {
    const mock = createMockWebGL2Context();
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((type: string) =>
        type === 'webgl2' ? (mock.gl as any) : null
      );

    const sankey = document.createElement('mc-sankey-chart') as MCSankeyChart;
    document.body.appendChild(sankey);

    // 5 nodes + 4 links = 9 items
    sankey.config = {
      width: 600,
      height: 360,
      renderer: 'auto',
      webglThreshold: 12,
      view: { enabled: true, zoomable: true, pannable: true },
      data: SAMPLE_SANKEY
    };
    expect(sankey.activeRenderer).toBe('svg');
    expect(sankey.shadowRoot!.querySelectorAll('.mc-sankey-link').length).toBe(4);

    sankey.webglThreshold = 8;
    expect(sankey.activeRenderer).toBe('webgl');
    expect(sankey.shadowRoot!.querySelectorAll('.mc-sankey-link').length).toBe(0);
    expect(sankey.shadowRoot!.querySelectorAll('.mc-sankey-node').length).toBe(0);

    const uploadsBeforeZoom = mock.bufferUploads.length;
    const drawsBeforeZoom = mock.drawCalls.length;

    sankey.zoomIn(2);

    expect(mock.drawCalls.length).toBe(drawsBeforeZoom + 2);
    expect(mock.bufferUploads.length).toBe(uploadsBeforeZoom);
    expect(mock.uniforms.get('uZoom')?.[2]).toBeCloseTo(2, 4);
  });

  it('handles 2,500+ link multi-stage sankey flows cleanly in WebGL2 mode and caps SVG labels above 500 nodes', () => {
    const mock = createMockWebGL2Context();
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((type: string) =>
        type === 'webgl2' ? (mock.gl as any) : null
      );

    // 4 stages x 30 nodes = 120 nodes, 3 x 30 x 30 = 2,700 links
    const stages = 4;
    const perStage = 30;
    const nodes: Array<{ id: string; name: string }> = [];
    for (let s = 0; s < stages; s++) {
      for (let i = 0; i < perStage; i++) {
        nodes.push({ id: `S${s}_${i}`, name: `Stage ${s} #${i}` });
      }
    }
    const links: Array<{ source: string; target: string; value: number }> = [];
    for (let s = 0; s < stages - 1; s++) {
      for (let i = 0; i < perStage; i++) {
        for (let j = 0; j < perStage; j++) {
          links.push({
            source: `S${s}_${i}`,
            target: `S${s + 1}_${j}`,
            value: 1 + ((i + j) % 5)
          });
        }
      }
    }

    const sankey = document.createElement('mc-sankey-chart') as MCSankeyChart;
    document.body.appendChild(sankey);
    sankey.config = {
      width: 900,
      height: 520,
      renderer: 'auto',
      data: { nodes, links }
    };

    expect(sankey.activeRenderer).toBe('webgl');
    expect(sankey.shadowRoot!.querySelectorAll('.mc-sankey-node').length).toBe(0);
    expect(sankey.shadowRoot!.querySelectorAll('.mc-sankey-link').length).toBe(0);
    const linkDraw = [...mock.drawCalls]
      .reverse()
      .find((d) => d.count === SANKEY_RIBBON_VERTEX_COUNT)!;
    const nodeDraw = [...mock.drawCalls].reverse().find((d) => d.count === 6)!;
    expect(linkDraw.instanceCount).toBe(2700);
    expect(nodeDraw.instanceCount).toBe(120);

    // Verify >500 nodes suppresses SVG label DOM bloat in WebGL mode
    const manyNodes = Array.from({ length: 520 }, (_, i) => ({
      id: `N${i}`,
      name: `Node ${i}`
    }));
    const chainLinks = Array.from({ length: 260 }, (_, i) => ({
      source: `N${i}`,
      target: `N${i + 260}`,
      value: 5
    }));
    sankey.config = {
      width: 900,
      height: 520,
      renderer: 'webgl',
      enableLabels: true,
      data: { nodes: manyNodes, links: chainLinks }
    };
    expect(sankey.shadowRoot!.querySelectorAll('.mc-layer--labels .mc-label').length).toBe(0);
  });

  it('releases sankey WebGL resources on disconnect and handles context loss/restoration', () => {
    const mock = createMockWebGL2Context();
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((type: string) =>
        type === 'webgl2' ? (mock.gl as any) : null
      );

    const sankey = document.createElement('mc-sankey-chart') as MCSankeyChart;
    document.body.appendChild(sankey);
    sankey.config = {
      width: 600,
      height: 360,
      renderer: 'webgl',
      data: SAMPLE_SANKEY
    };

    const canvas = sankey.shadowRoot!.querySelector<HTMLCanvasElement>('.mc-chart-webgl')!;
    const lostEvent = new Event('webglcontextlost', { cancelable: true });
    mock.lost = true;
    canvas.dispatchEvent(lostEvent);
    expect(lostEvent.defaultPrevented).toBe(true);

    sankey.render();
    expect(sankey.activeRenderer).toBe('svg');
    expect(sankey.shadowRoot!.querySelectorAll('.mc-sankey-node').length).toBe(5);
    expect(sankey.shadowRoot!.querySelectorAll('.mc-sankey-link').length).toBe(4);

    mock.lost = false;
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    expect(sankey.activeRenderer).toBe('webgl');
    expect(sankey.shadowRoot!.querySelectorAll('.mc-sankey-node').length).toBe(0);

    sankey.remove();
    // 5 sankey ribbon VBOs + 4 heatmap node VBOs = 9 buffers, 2 VAOs, 2 programs
    expect(mock.deletedBuffers).toBeGreaterThanOrEqual(9);
    expect(mock.deletedVaos).toBeGreaterThanOrEqual(2);
    expect(mock.deletedPrograms).toBeGreaterThanOrEqual(2);
  });
});
