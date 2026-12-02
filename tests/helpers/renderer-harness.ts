import { expect, vi } from 'vitest';
import { parseColorToRgb } from '../../src/core/theme';
import type { MCBaseChart } from '../../src/core/base-chart';
import type { MCHeatmapChart } from '../../src/charts/mc-heatmap-chart';
import type { MCSankeyChart } from '../../src/charts/mc-sankey-chart';
import type { MCScatterChart } from '../../src/charts/mc-scatter-chart';
import type { MCTreemapChart } from '../../src/charts/mc-treemap-chart';
import type { ScatterSymbolType } from '../../src/core/types';
import { SANKEY_RIBBON_VERTEX_COUNT } from '../../src/core/webgl-sankey';
import { registerWebGLRenderer } from '../../src/entries/webgl';

export const RENDERER_MODES = ['svg', 'webgl'] as const;
export type TestRendererMode = (typeof RENDERER_MODES)[number];

const CODE_TO_SYMBOL: readonly ScatterSymbolType[] = [
  'circle',
  'rect',
  'roundRect',
  'triangle',
  'diamond',
  'pin',
  'arrow',
  'cross',
  'star'
];

export interface MockWebGL2Capture {
  drawCalls: Array<{
    mode: number;
    first: number;
    count: number;
    instanceCount: number;
    vao: object | null;
  }>;
  bufferUploads: Array<{
    buffer: object | null;
    byteLength: number;
    data: ArrayBufferView | null;
  }>;
  uniforms: Map<string, number[]>;
  blendFuncs: Array<number[]>;
  cleared: number;
  deletedBuffers: number;
  deletedVaos: number;
  deletedPrograms: number;
  lost: boolean;
  gl: Record<string, any>;
  getAttributeBuffer(location: number): Float32Array | undefined;
  getVaoAttributeBuffer(
    vao: object | null,
    location: number
  ): Float32Array | undefined;
}

export function createMockWebGL2Capture(): MockWebGL2Capture {
  let boundBuffer: object | null = null;
  let boundVao: object | null = null;
  const attribBuffers = new Map<number, object>();
  const vaoAttribBuffers = new Map<object, Map<number, object>>();
  const bufferDataMap = new Map<object, Float32Array>();

  const capture: MockWebGL2Capture = {
    drawCalls: [],
    bufferUploads: [],
    uniforms: new Map(),
    blendFuncs: [],
    cleared: 0,
    deletedBuffers: 0,
    deletedVaos: 0,
    deletedPrograms: 0,
    lost: false,
    gl: {},
    getAttributeBuffer(location: number): Float32Array | undefined {
      const buf = attribBuffers.get(location);
      return buf ? bufferDataMap.get(buf) : undefined;
    },
    getVaoAttributeBuffer(
      vao: object | null,
      location: number
    ): Float32Array | undefined {
      if (!vao) return undefined;
      const buf = vaoAttribBuffers.get(vao)?.get(location);
      return buf ? bufferDataMap.get(buf) : undefined;
    }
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
    isContextLost: () => capture.lost,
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
      capture.deletedPrograms++;
    },
    createVertexArray: () => ({ id: nextId++ }),
    bindVertexArray: (vao: object | null) => {
      boundVao = vao;
    },
    deleteVertexArray: () => {
      capture.deletedVaos++;
    },
    createBuffer: () => ({ id: nextId++ }),
    bindBuffer: (_target: number, buf: object | null) => {
      boundBuffer = buf;
    },
    bufferData: (_target: number, data: ArrayBufferView | null) => {
      capture.bufferUploads.push({
        buffer: boundBuffer,
        byteLength: data?.byteLength ?? 0,
        data
      });
      if (boundBuffer && data instanceof Float32Array) {
        bufferDataMap.set(boundBuffer, new Float32Array(data));
      }
    },
    deleteBuffer: () => {
      capture.deletedBuffers++;
    },
    enableVertexAttribArray: vi.fn(),
    vertexAttribPointer: (location: number) => {
      if (boundBuffer) {
        attribBuffers.set(location, boundBuffer);
        if (boundVao) {
          let map = vaoAttribBuffers.get(boundVao);
          if (!map) {
            map = new Map<number, object>();
            vaoAttribBuffers.set(boundVao, map);
          }
          map.set(location, boundBuffer);
        }
      }
    },
    vertexAttribDivisor: vi.fn(),
    getUniformLocation: (_prog: unknown, name: string) => ({ name }),
    useProgram: vi.fn(),
    uniform1f: (loc: { name: string } | null, x: number) => {
      if (loc) capture.uniforms.set(loc.name, [x]);
    },
    uniform2f: (loc: { name: string } | null, x: number, y: number) => {
      if (loc) capture.uniforms.set(loc.name, [x, y]);
    },
    uniform3f: (
      loc: { name: string } | null,
      x: number,
      y: number,
      z: number
    ) => {
      if (loc) capture.uniforms.set(loc.name, [x, y, z]);
    },
    viewport: vi.fn(),
    enable: vi.fn(),
    disable: vi.fn(),
    blendEquation: vi.fn(),
    blendFuncSeparate: (...args: number[]) => {
      capture.blendFuncs.push(args);
    },
    clearColor: vi.fn(),
    clear: () => {
      capture.cleared++;
    },
    drawArraysInstanced: (
      mode: number,
      first: number,
      count: number,
      instanceCount: number
    ) => {
      capture.drawCalls.push({
        mode,
        first,
        count,
        instanceCount,
        vao: boundVao
      });
    }
  };

  capture.gl = gl;
  return capture;
}

export interface RendererTestHarness {
  readonly mode: TestRendererMode;
  getCapture(chart: MCBaseChart<any>): MockWebGL2Capture | undefined;
  restore(): void;
}

export function installRendererHarness(
  mode: TestRendererMode
): RendererTestHarness {
  const captures = new WeakMap<HTMLCanvasElement, MockWebGL2Capture>();
  let spy: ReturnType<typeof vi.spyOn> | null = null;

  if (mode === 'webgl') {
    registerWebGLRenderer();
    spy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation(function (this: HTMLCanvasElement, type: string) {
        if (type !== 'webgl2') return null;
        let existing = captures.get(this);
        if (!existing) {
          existing = createMockWebGL2Capture();
          captures.set(this, existing);
        }
        return existing.gl as any;
      });
  }

  return {
    mode,
    getCapture(chart: MCBaseChart<any>): MockWebGL2Capture | undefined {
      const canvas = chart.shadowRoot?.querySelector<HTMLCanvasElement>(
        '.mc-chart-webgl'
      );
      return canvas ? captures.get(canvas) : undefined;
    },
    restore(): void {
      spy?.mockRestore();
      spy = null;
    }
  };
}

export interface RenderedScatterNodeSnapshot {
  px: number;
  py: number;
  radius: number;
  symbol: ScatterSymbolType;
  symbolRotate: number;
  fillRgb: [number, number, number];
  blendMode: string;
  clipped: boolean;
}

export function readRenderedScatterNodes(
  chart: MCScatterChart,
  harness: RendererTestHarness
): RenderedScatterNodeSnapshot[] {
  expect(chart.activeRenderer).toBe(harness.mode);
  const nodesLayer = chart.shadowRoot!.querySelector('.mc-layer--nodes')!;
  const clipped = nodesLayer.getAttribute('data-clipped') === 'true';

  if (harness.mode === 'svg') {
    return Array.from(
      chart.shadowRoot!.querySelectorAll<SVGElement>('.mc-scatter-node')
    )
      .filter((el) => !el.closest('[data-item-transition="exit"]'))
      .map((el) => ({
        px: Number(el.getAttribute('cx')),
        py: Number(el.getAttribute('cy')),
        radius: Number(el.getAttribute('r')),
        symbol: (el.getAttribute('data-symbol') as ScatterSymbolType) ?? 'circle',
        symbolRotate: Number(el.getAttribute('data-symbol-rotate') ?? 0),
        fillRgb: parseColorToRgb(el.getAttribute('fill') ?? '') ?? [0, 0, 0],
        blendMode: el.getAttribute('data-blend-mode') ?? 'normal',
        clipped
      }));
  }

  expect(chart.shadowRoot!.querySelectorAll('.mc-scatter-node').length).toBe(0);
  const capture = harness.getCapture(chart);
  expect(capture).toBeDefined();
  const lastDraw = capture!.drawCalls.at(-1);
  const count = lastDraw?.instanceCount ?? 0;
  const posRadRot = capture!.getAttributeBuffer(1)!;
  const fillColors = capture!.getAttributeBuffer(2)!;
  const symbolCodes = capture!.getAttributeBuffer(4)!;
  const uClip = capture!.uniforms.get('uClip')?.[0] ?? 0;
  const lastBlend = capture!.blendFuncs.at(-1);
  const blendMode =
    lastBlend?.[0] === capture!.gl.DST_COLOR
      ? 'multiply'
      : lastBlend?.[1] === capture!.gl.ONE_MINUS_SRC_COLOR
        ? 'screen'
        : lastBlend?.[1] === capture!.gl.ONE
          ? 'lighter'
          : 'normal';

  const result: RenderedScatterNodeSnapshot[] = [];
  for (let i = 0; i < count; i++) {
    const o4 = i * 4;
    const symCode = Math.round(symbolCodes[i] ?? 0);
    result.push({
      px: posRadRot[o4],
      py: posRadRot[o4 + 1],
      radius: posRadRot[o4 + 2],
      symbol: CODE_TO_SYMBOL[symCode] ?? 'circle',
      symbolRotate: Math.round(((posRadRot[o4 + 3] * 180) / Math.PI) * 1000) / 1000,
      fillRgb: [
        Math.round(fillColors[o4] * 255),
        Math.round(fillColors[o4 + 1] * 255),
        Math.round(fillColors[o4 + 2] * 255)
      ],
      blendMode,
      clipped: uClip > 0.5
    });
  }
  return result;
}

export interface RenderedHeatmapCellSnapshot {
  x: number;
  y: number;
  width: number;
  height: number;
  rx: number;
  shape: 'rect' | 'circle';
  fillRgb: [number, number, number];
  rowId: string;
  colId: string;
  isEmpty: boolean;
}

export function readRenderedHeatmapCells(
  chart: MCHeatmapChart,
  harness: RendererTestHarness
): RenderedHeatmapCellSnapshot[] {
  expect(chart.activeRenderer).toBe(harness.mode);

  if (harness.mode === 'svg') {
    return Array.from(
      chart.shadowRoot!.querySelectorAll<SVGElement>('.mc-heatmap-cell')
    )
      .filter((el) => !el.closest('[data-item-transition="exit"]'))
      .map((el) => {
        const isCircle = el.tagName.toLowerCase() === 'circle';
        const r = isCircle ? Number(el.getAttribute('r')) : 0;
        const x = isCircle
          ? Number(el.getAttribute('cx')) - r
          : Number(el.getAttribute('x'));
        const y = isCircle
          ? Number(el.getAttribute('cy')) - r
          : Number(el.getAttribute('y'));
        return {
          x,
          y,
          width: isCircle ? r * 2 : Number(el.getAttribute('width')),
          height: isCircle ? r * 2 : Number(el.getAttribute('height')),
          rx: Number(el.getAttribute('rx') ?? 0),
          shape: isCircle ? 'circle' : 'rect',
          fillRgb: parseColorToRgb(el.getAttribute('fill') ?? '') ?? [0, 0, 0],
          rowId: el.getAttribute('data-row') ?? '',
          colId: el.getAttribute('data-col') ?? '',
          isEmpty: el.getAttribute('data-empty') === 'true'
        };
      });
  }

  expect(chart.shadowRoot!.querySelectorAll('.mc-heatmap-cell').length).toBe(0);
  const capture = harness.getCapture(chart);
  expect(capture).toBeDefined();
  const lastDraw = capture!.drawCalls.at(-1);
  const count = lastDraw?.instanceCount ?? 0;
  const rects = capture!.getAttributeBuffer(1)!;
  const fillColors = capture!.getAttributeBuffer(2)!;
  const cornerShape = capture!.getAttributeBuffer(3)!;
  const modelCells = ((chart as any)._chartState?.cells ?? []) as Array<{
    rowId: string;
    colId: string;
    isEmpty?: boolean;
  }>;

  const result: RenderedHeatmapCellSnapshot[] = [];
  for (let i = 0; i < count; i++) {
    const o4 = i * 4;
    const o2 = i * 2;
    result.push({
      x: rects[o4],
      y: rects[o4 + 1],
      width: rects[o4 + 2],
      height: rects[o4 + 3],
      rx: cornerShape[o2],
      shape: cornerShape[o2 + 1] > 0.5 ? 'circle' : 'rect',
      fillRgb: [
        Math.round(fillColors[o4] * 255),
        Math.round(fillColors[o4 + 1] * 255),
        Math.round(fillColors[o4 + 2] * 255)
      ],
      rowId: modelCells[i]?.rowId ?? '',
      colId: modelCells[i]?.colId ?? '',
      isEmpty: Boolean(modelCells[i]?.isEmpty)
    });
  }
  return result;
}

export interface RenderedTreemapTileSnapshot {
  x: number;
  y: number;
  width: number;
  height: number;
  rx: number;
  fillRgb: [number, number, number];
  opacity: number;
  name: string;
  category: string;
}

export function readRenderedTreemapTiles(
  chart: MCTreemapChart,
  harness: RendererTestHarness
): RenderedTreemapTileSnapshot[] {
  expect(chart.activeRenderer).toBe(harness.mode);

  if (harness.mode === 'svg') {
    return Array.from(
      chart.shadowRoot!.querySelectorAll<SVGRectElement>('.mc-treemap-tile')
    )
      .filter((el) => !el.closest('[data-item-transition="exit"]'))
      .map((el) => ({
        x: Number(el.getAttribute('x')),
        y: Number(el.getAttribute('y')),
        width: Number(el.getAttribute('width')),
        height: Number(el.getAttribute('height')),
        rx: Number(el.getAttribute('rx') ?? 0),
        fillRgb: parseColorToRgb(el.getAttribute('fill') ?? '') ?? [0, 0, 0],
        opacity:
          el.getAttribute('fill-opacity') !== null
            ? Number(el.getAttribute('fill-opacity'))
            : 1,
        name: el.getAttribute('data-name') ?? '',
        category: el.getAttribute('data-category') ?? ''
      }));
  }

  expect(chart.shadowRoot!.querySelectorAll('.mc-treemap-tile').length).toBe(0);
  const capture = harness.getCapture(chart);
  expect(capture).toBeDefined();
  const lastDraw = capture!.drawCalls.at(-1);
  const count = lastDraw?.instanceCount ?? 0;
  const rects = capture!.getAttributeBuffer(1)!;
  const fillColors = capture!.getAttributeBuffer(2)!;
  const cornerShape = capture!.getAttributeBuffer(3)!;
  const modelLeaves = ((chart as any)._chartState?.renderedLeaves ??
    (chart as any)._chartState?.leaves ??
    []) as Array<{ name: string; category: string }>;

  const result: RenderedTreemapTileSnapshot[] = [];
  for (let i = 0; i < count; i++) {
    const o4 = i * 4;
    const o2 = i * 2;
    result.push({
      x: rects[o4],
      y: rects[o4 + 1],
      width: rects[o4 + 2],
      height: rects[o4 + 3],
      rx: cornerShape[o2],
      fillRgb: [
        Math.round(fillColors[o4] * 255),
        Math.round(fillColors[o4 + 1] * 255),
        Math.round(fillColors[o4 + 2] * 255)
      ],
      opacity: Math.round(fillColors[o4 + 3] * 1000) / 1000,
      name: modelLeaves[i]?.name ?? '',
      category: modelLeaves[i]?.category ?? ''
    });
  }
  return result;
}

export interface RenderedSankeyNodeSnapshot {
  id: string;
  column: number;
  x: number;
  y: number;
  width: number;
  height: number;
  rx: number;
  fillRgb: [number, number, number];
  opacity: number;
  focusState: 'active' | 'dimmed' | null;
}

export interface RenderedSankeyLinkSnapshot {
  id: string;
  sourceId: string;
  targetId: string;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  width: number;
  curveness: number;
  isVertical: boolean;
  sourceRgb: [number, number, number];
  targetRgb: [number, number, number];
  opacity: number;
}

export interface RenderedSankeySnapshot {
  nodes: RenderedSankeyNodeSnapshot[];
  links: RenderedSankeyLinkSnapshot[];
}

export function readRenderedSankey(
  chart: MCSankeyChart,
  harness: RendererTestHarness
): RenderedSankeySnapshot {
  expect(chart.activeRenderer).toBe(harness.mode);
  const model = (chart as any)._chartState?.model as
    | {
        nodes: Array<{
          id: string;
          column: number;
          borderRadius: number;
          color: string;
        }>;
        links: Array<{
          id: string;
          source: { id: string; color: string };
          target: { id: string; color: string };
          sx: number;
          sy: number;
          tx: number;
          ty: number;
          width: number;
          curveness: number;
          isVertical: boolean;
          opacity: number;
        }>;
      }
    | undefined;

  if (harness.mode === 'svg') {
    const nodes = Array.from(
      chart.shadowRoot!.querySelectorAll<SVGRectElement>('.mc-sankey-node')
    )
      .filter((el) => !el.closest('[data-item-transition="exit"]'))
      .map((el) => {
        const focusAttr = el.getAttribute('data-focus-state');
        const rawOpacity = el.style.opacity;
        return {
          id: el.getAttribute('data-node-id') ?? '',
          column: Number(el.getAttribute('data-column') ?? 0),
          x: Number(el.getAttribute('x')),
          y: Number(el.getAttribute('y')),
          width: Number(el.getAttribute('width')),
          height: Number(el.getAttribute('height')),
          rx: Number(el.getAttribute('rx') ?? 0),
          fillRgb: parseColorToRgb(el.getAttribute('fill') ?? '') ?? [0, 0, 0],
          opacity: rawOpacity ? Number(rawOpacity) : 1,
          focusState: (focusAttr === 'active' || focusAttr === 'dimmed'
            ? focusAttr
            : null) as 'active' | 'dimmed' | null
        };
      });

    const links = Array.from(
      chart.shadowRoot!.querySelectorAll<SVGPathElement>('.mc-sankey-link')
    )
      .filter((el) => !el.closest('[data-item-transition="exit"]'))
      .map((el, idx) => {
        const mLink = model?.links[idx];
        const fillAttr = el.getAttribute('fill') ?? '';
        let sourceRgb: [number, number, number] = [0, 0, 0];
        let targetRgb: [number, number, number] = [0, 0, 0];
        const gradMatch = /^url\(#([^)]+)\)$/.exec(fillAttr);
        if (gradMatch) {
          const grad = chart.shadowRoot!.getElementById(gradMatch[1]);
          const stops = grad?.querySelectorAll('stop');
          sourceRgb =
            parseColorToRgb(stops?.[0]?.getAttribute('stop-color') ?? '') ?? [
              0, 0, 0
            ];
          targetRgb =
            parseColorToRgb(stops?.[1]?.getAttribute('stop-color') ?? '') ?? [
              0, 0, 0
            ];
        } else {
          sourceRgb = parseColorToRgb(fillAttr) ?? [0, 0, 0];
          targetRgb = sourceRgb;
        }
        return {
          id: el.getAttribute('data-link-id') ?? '',
          sourceId: el.getAttribute('data-source') ?? '',
          targetId: el.getAttribute('data-target') ?? '',
          sx: mLink?.sx ?? 0,
          sy: mLink?.sy ?? 0,
          tx: mLink?.tx ?? 0,
          ty: mLink?.ty ?? 0,
          width: mLink?.width ?? 0,
          curveness: mLink?.curveness ?? 0.5,
          isVertical: Boolean(mLink?.isVertical),
          sourceRgb,
          targetRgb,
          opacity: Number(el.getAttribute('fill-opacity') ?? 1)
        };
      });

    return { nodes, links };
  }

  expect(chart.shadowRoot!.querySelectorAll('.mc-sankey-node').length).toBe(0);
  expect(chart.shadowRoot!.querySelectorAll('.mc-sankey-link').length).toBe(0);
  const capture = harness.getCapture(chart);
  expect(capture).toBeDefined();

  const nodeDraw = [...capture!.drawCalls]
    .reverse()
    .find((d) => d.count === 6);
  const linkDraw = [...capture!.drawCalls]
    .reverse()
    .find((d) => d.count === SANKEY_RIBBON_VERTEX_COUNT);

  const nodeCount = nodeDraw?.instanceCount ?? 0;
  const nodeRects = nodeDraw
    ? capture!.getVaoAttributeBuffer(nodeDraw.vao, 1)
    : undefined;
  const nodeFills = nodeDraw
    ? capture!.getVaoAttributeBuffer(nodeDraw.vao, 2)
    : undefined;
  const nodeCorners = nodeDraw
    ? capture!.getVaoAttributeBuffer(nodeDraw.vao, 3)
    : undefined;

  let anyNodeDimmed = false;
  for (let i = 0; i < nodeCount; i++) {
    if ((nodeFills?.[i * 4 + 3] ?? 1) < 0.5) {
      anyNodeDimmed = true;
      break;
    }
  }

  const nodes: RenderedSankeyNodeSnapshot[] = [];
  for (let i = 0; i < nodeCount; i++) {
    const o4 = i * 4;
    const o2 = i * 2;
    const alpha = nodeFills?.[o4 + 3] ?? 1;
    const focusState: 'active' | 'dimmed' | null = anyNodeDimmed
      ? alpha < 0.5
        ? 'dimmed'
        : 'active'
      : null;
    nodes.push({
      id: model?.nodes[i]?.id ?? '',
      column: model?.nodes[i]?.column ?? 0,
      x: nodeRects?.[o4] ?? 0,
      y: nodeRects?.[o4 + 1] ?? 0,
      width: nodeRects?.[o4 + 2] ?? 0,
      height: nodeRects?.[o4 + 3] ?? 0,
      rx: nodeCorners?.[o2] ?? 0,
      fillRgb: [
        Math.round((nodeFills?.[o4] ?? 0) * 255),
        Math.round((nodeFills?.[o4 + 1] ?? 0) * 255),
        Math.round((nodeFills?.[o4 + 2] ?? 0) * 255)
      ],
      opacity: alpha,
      focusState
    });
  }

  const linkCount = linkDraw?.instanceCount ?? 0;
  const linkEndpoints = linkDraw
    ? capture!.getVaoAttributeBuffer(linkDraw.vao, 1)
    : undefined;
  const linkParams = linkDraw
    ? capture!.getVaoAttributeBuffer(linkDraw.vao, 2)
    : undefined;
  const linkSourceColors = linkDraw
    ? capture!.getVaoAttributeBuffer(linkDraw.vao, 3)
    : undefined;
  const linkTargetColors = linkDraw
    ? capture!.getVaoAttributeBuffer(linkDraw.vao, 4)
    : undefined;

  const links: RenderedSankeyLinkSnapshot[] = [];
  for (let i = 0; i < linkCount; i++) {
    const o4 = i * 4;
    const o3 = i * 3;
    links.push({
      id: model?.links[i]?.id ?? '',
      sourceId: model?.links[i]?.source.id ?? '',
      targetId: model?.links[i]?.target.id ?? '',
      sx: linkEndpoints?.[o4] ?? 0,
      sy: linkEndpoints?.[o4 + 1] ?? 0,
      tx: linkEndpoints?.[o4 + 2] ?? 0,
      ty: linkEndpoints?.[o4 + 3] ?? 0,
      width: linkParams?.[o3] ?? 0,
      curveness: linkParams?.[o3 + 1] ?? 0,
      isVertical: (linkParams?.[o3 + 2] ?? 0) > 0.5,
      sourceRgb: [
        Math.round((linkSourceColors?.[o4] ?? 0) * 255),
        Math.round((linkSourceColors?.[o4 + 1] ?? 0) * 255),
        Math.round((linkSourceColors?.[o4 + 2] ?? 0) * 255)
      ],
      targetRgb: [
        Math.round((linkTargetColors?.[o4] ?? 0) * 255),
        Math.round((linkTargetColors?.[o4 + 1] ?? 0) * 255),
        Math.round((linkTargetColors?.[o4 + 2] ?? 0) * 255)
      ],
      opacity: linkSourceColors?.[o4 + 3] ?? 0
    });
  }

  return { nodes, links };
}

export function stubSvgBoundingRect(chart: MCBaseChart<any>): SVGSVGElement {
  const svg = chart.shadowRoot!.querySelector<SVGSVGElement>('.mc-chart-svg')!;
  const dims = chart.resolveDimensions();
  vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    width: dims.width,
    height: dims.height,
    right: dims.width,
    bottom: dims.height,
    x: 0,
    y: 0,
    toJSON: () => ({})
  });
  return svg;
}

export function dispatchPlotPointerEvent(
  chart: MCBaseChart<any>,
  mode: TestRendererMode,
  eventType: string,
  plotX: number,
  plotY: number,
  svgElement?: Element | null
): void {
  const margin = chart.resolveDimensions().margin;
  const clientX = margin.left + plotX;
  const clientY = margin.top + plotY;

  if (mode === 'svg') {
    expect(svgElement).not.toBeNull();
    svgElement!.dispatchEvent(
      new MouseEvent(eventType, { bubbles: true, clientX, clientY })
    );
    return;
  }

  stubSvgBoundingRect(chart);
  const hit = chart.shadowRoot!.querySelector(
    '.mc-scatter-webgl-hit, .mc-heatmap-webgl-hit, .mc-treemap-webgl-hit, .mc-sankey-webgl-hit'
  );
  expect(hit).not.toBeNull();
  hit!.dispatchEvent(
    new MouseEvent(eventType, { bubbles: true, clientX, clientY })
  );
}
