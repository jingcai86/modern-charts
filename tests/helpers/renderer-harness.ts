import { expect, vi } from 'vitest';
import { parseColorToRgb } from '../../src/core/theme';
import type { MCBaseChart } from '../../src/core/base-chart';
import type { MCBarChart } from '../../src/charts/mc-bar-chart';
import type { MCHeatmapChart } from '../../src/charts/mc-heatmap-chart';
import type { MCScatterChart } from '../../src/charts/mc-scatter-chart';
import type { MCTreemapChart } from '../../src/charts/mc-treemap-chart';
import type { MCSunburstChart } from '../../src/charts/mc-sunburst-chart';
import type { ComputedSunburstArcModel, SunburstChartModel } from '../../src/models/sunburst.model';
import type { ScatterSymbolType } from '../../src/core/types';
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
}

export function createMockWebGL2Capture(): MockWebGL2Capture {
  let boundBuffer: object | null = null;
  const attribBuffers = new Map<number, object>();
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
    bindVertexArray: vi.fn(),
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
      if (boundBuffer) attribBuffers.set(location, boundBuffer);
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
      capture.drawCalls.push({ mode, first, count, instanceCount });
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

export interface RenderedBarSnapshot {
  x: number;
  y: number;
  width: number;
  height: number;
  rx: number;
  fillRgb: [number, number, number];
  key: string;
  indexValue: string;
  isUnderThreshold: boolean;
}

export function readRenderedBars(
  chart: MCBarChart,
  harness: RendererTestHarness
): RenderedBarSnapshot[] {
  expect(chart.activeRenderer).toBe(harness.mode);

  if (harness.mode === 'svg') {
    return Array.from(
      chart.shadowRoot!.querySelectorAll<SVGElement>('.mc-bar-rect')
    )
      .filter((el) => !el.closest('[data-item-transition="exit"]'))
      .map((el) => {
        const rect =
          el.tagName.toLowerCase() === 'rect'
            ? el
            : el.querySelector<SVGRectElement>('rect');
        return {
          x: Number(rect?.getAttribute('x') ?? 0),
          y: Number(rect?.getAttribute('y') ?? 0),
          width: Number(rect?.getAttribute('width') ?? 0),
          height: Number(rect?.getAttribute('height') ?? 0),
          rx: Number(rect?.getAttribute('rx') ?? 0),
          fillRgb: parseColorToRgb(rect?.getAttribute('fill') ?? '') ?? [0, 0, 0],
          key: el.getAttribute('data-key') ?? '',
          indexValue: el.getAttribute('data-index') ?? '',
          isUnderThreshold: el.getAttribute('data-under-threshold') === 'true'
        };
      });
  }

  expect(chart.shadowRoot!.querySelectorAll('.mc-bar-rect').length).toBe(0);
  const capture = harness.getCapture(chart);
  expect(capture).toBeDefined();
  const lastDraw = capture!.drawCalls.at(-1);
  const count = lastDraw?.instanceCount ?? 0;
  const rects = capture!.getAttributeBuffer(1)!;
  const fillColors = capture!.getAttributeBuffer(2)!;
  const cornerShape = capture!.getAttributeBuffer(3)!;
  const modelBars = ((chart as any)._chartState?.computedBars ?? []) as Array<{
    key: string;
    indexValue: string;
    threshold?: { isUnderThreshold?: boolean };
  }>;

  const result: RenderedBarSnapshot[] = [];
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
      key: modelBars[i]?.key ?? '',
      indexValue: modelBars[i]?.indexValue ?? '',
      isUnderThreshold: Boolean(modelBars[i]?.threshold?.isUnderThreshold)
    });
  }
  return result;
}

export interface RenderedSunburstArcSnapshot {
  name: string;
  pathKey: string;
  depth: number;
  cx: number;
  cy: number;
  innerRadius: number;
  outerRadius: number;
  startAngle: number;
  endAngle: number;
  padAngle: number;
  strokeWidth: number;
  centroid: [number, number];
  fillRgb: [number, number, number];
  opacity: number;
  focusState: 'active' | 'dimmed' | null;
}

export function readRenderedSunburstArcs(
  chart: MCSunburstChart,
  harness: RendererTestHarness
): RenderedSunburstArcSnapshot[] {
  expect(chart.activeRenderer).toBe(harness.mode);
  const model = (chart as any)._chartState?.model as SunburstChartModel | undefined;
  const modelArcs: ComputedSunburstArcModel[] = model?.arcs ?? [];

  if (harness.mode === 'svg') {
    const byPath = new Map(modelArcs.map((a) => [a.pathKey, a]));
    return Array.from(
      chart.shadowRoot!.querySelectorAll<SVGPathElement>('.mc-sunburst-arc')
    )
      .filter((el) => !el.closest('[data-item-transition="exit"]'))
      .map((el, i) => {
        const pathKey = el.getAttribute('data-path') ?? '';
        const arc = byPath.get(pathKey) ?? modelArcs[i];
        const rawFocus = el.getAttribute('data-focus-state');
        const focusState =
          rawFocus === 'active' || rawFocus === 'dimmed' ? rawFocus : null;
        return {
          name: el.getAttribute('data-name') ?? arc?.name ?? '',
          pathKey,
          depth: Number(el.getAttribute('data-depth') ?? arc?.depth ?? 0),
          cx: model?.cx ?? 0,
          cy: model?.cy ?? 0,
          innerRadius: arc?.geometry.innerRadius ?? 0,
          outerRadius: arc?.geometry.outerRadius ?? 0,
          startAngle: arc?.geometry.startAngle ?? 0,
          endAngle: arc?.geometry.endAngle ?? 0,
          padAngle: arc?.geometry.padAngle ?? 0,
          strokeWidth: 0,
          centroid: arc?.centroid ?? [0, 0],
          fillRgb: parseColorToRgb(el.getAttribute('fill') ?? '') ?? [0, 0, 0],
          opacity: el.style.opacity ? Number(el.style.opacity) : 1,
          focusState
        };
      });
  }

  expect(chart.shadowRoot!.querySelectorAll('.mc-sunburst-arc').length).toBe(0);
  const capture = harness.getCapture(chart);
  expect(capture).toBeDefined();
  const lastDraw = capture!.drawCalls.at(-1);
  const count = lastDraw?.instanceCount ?? 0;
  const centerRadii = capture!.getAttributeBuffer(1)!;
  const anglesPadStroke = capture!.getAttributeBuffer(2)!;
  const fillColors = capture!.getAttributeBuffer(3)!;

  let hasAnyDimmed = false;
  for (let i = 0; i < count; i++) {
    if ((fillColors[i * 4 + 3] ?? 1) < 0.5) {
      hasAnyDimmed = true;
      break;
    }
  }

  const result: RenderedSunburstArcSnapshot[] = [];
  for (let i = 0; i < count; i++) {
    const o4 = i * 4;
    const arc = modelArcs[i];
    const opacity = fillColors[o4 + 3] ?? 1;
    const focusState = hasAnyDimmed
      ? opacity < 0.5
        ? 'dimmed'
        : 'active'
      : null;
    result.push({
      name: arc?.name ?? '',
      pathKey: arc?.pathKey ?? '',
      depth: arc?.depth ?? 0,
      cx: centerRadii[o4],
      cy: centerRadii[o4 + 1],
      innerRadius: centerRadii[o4 + 2],
      outerRadius: centerRadii[o4 + 3],
      startAngle: anglesPadStroke[o4],
      endAngle: anglesPadStroke[o4 + 1],
      padAngle: anglesPadStroke[o4 + 2],
      strokeWidth: anglesPadStroke[o4 + 3],
      centroid: arc?.centroid ?? [0, 0],
      fillRgb: [
        Math.round(fillColors[o4] * 255),
        Math.round(fillColors[o4 + 1] * 255),
        Math.round(fillColors[o4 + 2] * 255)
      ],
      opacity,
      focusState
    });
  }
  return result;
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
    '.mc-scatter-webgl-hit, .mc-heatmap-webgl-hit, .mc-treemap-webgl-hit, .mc-sunburst-webgl-hit, .mc-bar-webgl-hit'
  );
  expect(hit).not.toBeNull();
  hit!.dispatchEvent(
    new MouseEvent(eventType, { bubbles: true, clientX, clientY })
  );
}
