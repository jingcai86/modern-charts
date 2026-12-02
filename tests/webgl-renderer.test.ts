import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  configureChartFeatures,
  getChartFeatures,
  isChartFeatureEnabled
} from '../src/core/features';
import { registerScatterChart } from '../src/entries/scatter';
import { registerHeatmapChart } from '../src/entries/heatmap';
import { registerWebGLRenderer } from '../src/entries/webgl';
import type { MCScatterChart } from '../src/charts/mc-scatter-chart';
import type { MCHeatmapChart } from '../src/charts/mc-heatmap-chart';
import type { HeatmapRow, ScatterSeries } from '../src/core/types';

interface MockWebGL2Recorder {
  drawCalls: Array<{ mode: number; first: number; count: number; instanceCount: number }>;
  bufferUploads: Array<{ byteLength: number; data: ArrayBufferView | null }>;
  uniforms: Map<string, number[]>;
  blendFuncs: Array<number[]>;
  cleared: number;
  deletedBuffers: number;
  deletedVaos: number;
  deletedPrograms: number;
  lost: boolean;
  gl: Record<string, any>;
}

function createMockWebGL2Context(): MockWebGL2Recorder {
  const recorder: MockWebGL2Recorder = {
    drawCalls: [],
    bufferUploads: [],
    uniforms: new Map(),
    blendFuncs: [],
    cleared: 0,
    deletedBuffers: 0,
    deletedVaos: 0,
    deletedPrograms: 0,
    lost: false,
    gl: {}
  };

  let nextId = 1;
  const gl: Record<string, any> = {
    VERTEX_SHADER: 0x8b31,
    FRAGMENT_SHADER: 0x8b30,
    COMPILE_STATUS: 0x8b81,
    LINK_STATUS: 0x8b82,
    ARRAY_BUFFER: 0x8892,
    STATIC_DRAW: 0x88e4,
    DYNAMIC_DRAW: 0x88e8,
    FLOAT: 0x1406,
    TRIANGLES: 0x0004,
    BLEND: 0x0be2,
    DEPTH_TEST: 0x0b71,
    FUNC_ADD: 0x8006,
    SRC_ALPHA: 0x0302,
    ONE_MINUS_SRC_ALPHA: 0x0303,
    ONE: 1,
    DST_COLOR: 0x0306,
    ONE_MINUS_SRC_COLOR: 0x0301,
    COLOR_BUFFER_BIT: 0x4000,
    isContextLost: () => recorder.lost,
    createShader: () => ({ id: nextId++ }),
    shaderSource: vi.fn(),
    compileShader: vi.fn(),
    getShaderParameter: () => true,
    deleteShader: vi.fn(),
    createProgram: () => ({ id: nextId++ }),
    attachShader: vi.fn(),
    linkProgram: vi.fn(),
    getProgramParameter: () => true,
    deleteProgram: () => {
      recorder.deletedPrograms++;
    },
    createVertexArray: () => ({ id: nextId++ }),
    bindVertexArray: vi.fn(),
    deleteVertexArray: () => {
      recorder.deletedVaos++;
    },
    createBuffer: () => ({ id: nextId++ }),
    bindBuffer: vi.fn(),
    bufferData: (_target: number, data: ArrayBufferView | null) => {
      recorder.bufferUploads.push({
        byteLength: data?.byteLength ?? 0,
        data
      });
    },
    deleteBuffer: () => {
      recorder.deletedBuffers++;
    },
    enableVertexAttribArray: vi.fn(),
    vertexAttribPointer: vi.fn(),
    vertexAttribDivisor: vi.fn(),
    getUniformLocation: (_prog: unknown, name: string) => ({ name }),
    useProgram: vi.fn(),
    uniform1f: (loc: { name: string } | null, x: number) => {
      if (loc) recorder.uniforms.set(loc.name, [x]);
    },
    uniform2f: (loc: { name: string } | null, x: number, y: number) => {
      if (loc) recorder.uniforms.set(loc.name, [x, y]);
    },
    uniform3f: (
      loc: { name: string } | null,
      x: number,
      y: number,
      z: number
    ) => {
      if (loc) recorder.uniforms.set(loc.name, [x, y, z]);
    },
    viewport: vi.fn(),
    enable: vi.fn(),
    disable: vi.fn(),
    blendEquation: vi.fn(),
    blendFuncSeparate: (...args: number[]) => {
      recorder.blendFuncs.push(args);
    },
    clearColor: vi.fn(),
    clear: () => {
      recorder.cleared++;
    },
    drawArraysInstanced: (
      mode: number,
      first: number,
      count: number,
      instanceCount: number
    ) => {
      recorder.drawCalls.push({ mode, first, count, instanceCount });
    }
  };

  recorder.gl = gl;
  return recorder;
}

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

describe('WebGL2 Instanced Renderer (Scatter & Heatmap)', () => {
  let getContextSpy: ReturnType<typeof vi.spyOn> | null = null;

  beforeEach(async () => {
    document.body.innerHTML = '';
    registerWebGLRenderer();
    await registerScatterChart({ features: { webgl: true, zoom: true } });
    await registerHeatmapChart({ features: { webgl: true, zoom: true } });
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
});
