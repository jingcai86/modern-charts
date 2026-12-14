import { getSharedWebGLContextPool, type WebGLPoolListener } from './webgl-context-pool';
import { linkProgram } from './webgl-shader-program';
import type { BarSvgPaint } from './webgl-render-bar';
import type { QuadFrameSnapshot } from './webgl-quad-animation';
import type { ScatterProgramHandles } from './webgl-surface-points';
import type { HeatmapProgramHandles } from './webgl-surface-rects';
import type { LineAreaProgramHandles, LineSegProgramHandles } from './webgl-line';
import type { SankeyRibbonProgramHandles } from './webgl-sankey';
import type { SunburstProgramHandles } from './webgl-sunburst';
import type { ChartDimensions, ChartTheme } from './types';
import type {
  WebGLBrushRect,
  WebGLChartSurface,
  WebGLHighlightState,
  WebGLSurfaceFactory,
  WebGLViewportTransform
} from './webgl-renderer.types';

type WebGLDrawMode =
  | 'scatter'
  | 'heatmap'
  | 'treemap'
  | 'sunburst'
  | 'bar'
  | 'line'
  | 'sankey'
  | 'tree';
type WebGLResourceCleanup = (gl: WebGL2RenderingContext, ownsPrograms: boolean) => void;
type WebGLSurfaceInstaller = (surface: WebGLSurfaceContext) => void;

const unavailable = (): false => false;

/** Owns canvas, context pooling and state shared by the installed GPU renderers. */
export class WebGLSurfaceContext implements WebGLChartSurface {
  #canvas: HTMLCanvasElement;
  #svg: SVGSVGElement;
  #container: HTMLElement;
  gl: WebGL2RenderingContext | null = null;
  #ctx2d: CanvasRenderingContext2D | null = null;
  #pooled = false;
  #pixelW = 1;
  #pixelH = 1;
  scatter: ScatterProgramHandles | null = null;
  heatmap: HeatmapProgramHandles | null = null;
  lineArea: LineAreaProgramHandles | null = null;
  lineSeg: LineSegProgramHandles | null = null;
  sankey: SankeyRibbonProgramHandles | null = null;
  sankeyLinksOnTop = false;
  sunburst: SunburstProgramHandles | null = null;
  hoveredSunburstArc = -1;
  dims = { width: 0, height: 0, marginLeft: 0, marginTop: 0, innerWidth: 0, innerHeight: 0 };
  transform: WebGLViewportTransform = { k: 1, x: 0, y: 0 };
  barSvgPaints: BarSvgPaint[] = [];
  lastMode: WebGLDrawMode | null = null;
  readonly drawModes: Partial<Record<WebGLDrawMode, (this: WebGLSurfaceContext) => void>> = {};
  readonly #releaseResources: WebGLResourceCleanup[] = [];

  renderScatterLayer: WebGLChartSurface['renderScatterLayer'] = unavailable;
  renderHeatmapLayer: WebGLChartSurface['renderHeatmapLayer'] = unavailable;
  renderTreemapLayer: WebGLChartSurface['renderTreemapLayer'] = unavailable;
  renderSunburstLayer: WebGLChartSurface['renderSunburstLayer'] = unavailable;
  renderBarLayer: WebGLChartSurface['renderBarLayer'] = unavailable;
  renderRects: NonNullable<WebGLChartSurface['renderRects']> = unavailable;
  renderGroupedLineBuffers: NonNullable<WebGLChartSurface['renderGroupedLineBuffers']> = unavailable;
  renderLineLayer: WebGLChartSurface['renderLineLayer'] = unavailable;
  renderSankeyLayer: WebGLChartSurface['renderSankeyLayer'] = unavailable;
  renderTreeLayer: NonNullable<WebGLChartSurface['renderTreeLayer']> = () => null;

  lastCount = 0;
  lastLinkCount = 0;
  lastNodeCount = 0;
  lineAreaCount = 0;
  lineSegCount = 0;
  linePointCount = 0;
  linePointStrokeWidth = 2.2;
  treeLinksOnTop = false;
  lastClip = false;
  lastBlendMode = 'normal';
  /** Active rAF handle for quad-family buffer transitions (see webgl-quad-animation). */
  quadAnimRaf: number | null = null;
  /** Last settled quad frame, used as the tween source on the next render. */
  quadAnimPrev: QuadFrameSnapshot | null = null;
  /** Snaps an in-flight quad transition to its final frame (used before image export). */
  quadAnimSettle: (() => void) | null = null;
  brushRect: [number, number, number, number] = [0, 0, 0, 0];
  hoveredIndex = -1;
  markHover: [index: number, effect: number] = [-1, 0];
  focusedGroup = -1;
  dimAlpha = 0.22;
  groupNameToIndex = new Map<string, number>();
  #contextLost = false;
  #destroyed = false;
  #poolListener: WebGLPoolListener;
  #onContextLost: (event: Event) => void;
  #onContextRestored: () => void;

  constructor(
    container: HTMLElement,
    svg: SVGSVGElement,
    onContextRestored?: () => void
  ) {
    const existing = container.querySelector<HTMLCanvasElement>('.mc-chart-webgl');
    const canvas = existing ?? document.createElement('canvas');
    if (!existing) {
      canvas.className = 'mc-chart-webgl';
      canvas.setAttribute('part', 'webgl-canvas');
      canvas.setAttribute('aria-hidden', 'true');
      canvas.hidden = true;
      canvas.style.cssText =
        'position:absolute;inset:0;pointer-events:none;z-index:0;';
      svg.style.position = 'relative';
      svg.style.zIndex = '1';
      container.insertBefore(canvas, svg);
    }
    this.#canvas = canvas;
    this.#svg = svg;
    this.#container = container;

    const resetGpuHandles = () => {
      this.scatter = null;
      this.heatmap = null;
      this.sankey = null;
      this.sunburst = null;
      this.lineArea = null;
      this.lineSeg = null;
    };

    this.#poolListener = {
      onContextLost: () => {
        this.#contextLost = true;
        resetGpuHandles();
      },
      onContextRestored: (gl) => {
        if (this.#destroyed) return;
        this.#contextLost = false;
        this.gl = gl;
        onContextRestored?.();
      }
    };

    const ctx2d = canvas.getContext('2d');
    if (
      ctx2d &&
      typeof ctx2d.drawImage === 'function' &&
      typeof ctx2d.clearRect === 'function'
    ) {
      const sharedGl = getSharedWebGLContextPool().acquire(this.#poolListener);
      if (sharedGl) {
        this.#pooled = true;
        this.#ctx2d = ctx2d;
        this.gl = sharedGl;
      }
    } else {
      this.gl = canvas.getContext('webgl2', {
        alpha: true,
        antialias: true,
        premultipliedAlpha: true,
        preserveDrawingBuffer: false
      });
    }

    this.#onContextLost = (event: Event) => {
      if (this.#pooled) {
        getSharedWebGLContextPool().handleContextLost(event);
        return;
      }
      event.preventDefault();
      this.#contextLost = true;
      resetGpuHandles();
    };

    this.#onContextRestored = () => {
      if (this.#destroyed) return;
      if (this.#pooled) {
        getSharedWebGLContextPool().handleContextRestored();
        return;
      }
      this.#contextLost = false;
      this.gl = this.#canvas.getContext('webgl2', {
        alpha: true,
        antialias: true,
        premultipliedAlpha: true,
        preserveDrawingBuffer: false
      });
      onContextRestored?.();
    };

    if (this.gl) {
      canvas.addEventListener('webglcontextlost', this.#onContextLost, false);
      canvas.addEventListener(
        'webglcontextrestored',
        this.#onContextRestored,
        false
      );
    }
  }

  get isAvailable(): boolean {
    return (
      !this.#destroyed &&
      !this.#contextLost &&
      this.gl !== null &&
      !(typeof this.gl.isContextLost === 'function' && this.gl.isContextLost())
    );
  }

  get isContextLost(): boolean {
    return this.#contextLost;
  }

  activate(
    dims: ChartDimensions,
    theme: ChartTheme,
    svg: SVGSVGElement,
    container: HTMLElement | null,
    transform: WebGLViewportTransform
  ): void {
    const gl = this.gl;
    if (!gl || !this.isAvailable) return;

    this.dims = {
      width: dims.width,
      height: dims.height,
      marginLeft: dims.margin.left,
      marginTop: dims.margin.top,
      innerWidth: dims.innerWidth,
      innerHeight: dims.innerHeight
    };
    this.#svg = svg;
    if (container) this.#container = container;
    this.#syncCanvasBox();
    this.#canvas.hidden = false;

    svg.style.background = 'transparent';
    if (container) container.style.background = theme.background;

    this.transform = {
      k: Number.isFinite(transform.k) ? transform.k : 1,
      x: Number.isFinite(transform.x) ? transform.x : 0,
      y: Number.isFinite(transform.y) ? transform.y : 0
    };
  }

  #syncCanvasBox(): void {
    const gl = this.gl;
    if (!gl || !this.isAvailable) return;
    const dpr = Math.max(
      1,
      Math.min(
        3,
        typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio)
          ? window.devicePixelRatio
          : 1
      )
    );
    let cssLeft = 0;
    let cssTop = 0;
    let cssW = this.dims.width;
    let cssH = this.dims.height;
    const svgRect = this.#svg.getBoundingClientRect?.();
    const containerRect = this.#container.getBoundingClientRect?.();
    if (
      svgRect &&
      containerRect &&
      svgRect.width > 0 &&
      svgRect.height > 0 &&
      this.dims.width > 0 &&
      this.dims.height > 0
    ) {
      const scale = Math.min(
        svgRect.width / this.dims.width,
        svgRect.height / this.dims.height
      );
      cssW = this.dims.width * scale;
      cssH = this.dims.height * scale;
      cssLeft = svgRect.left - containerRect.left + (svgRect.width - cssW) / 2;
      cssTop = svgRect.top - containerRect.top + (svgRect.height - cssH) / 2;
    }

    const pixelW = Math.max(1, Math.round(cssW * dpr));
    const pixelH = Math.max(1, Math.round(cssH * dpr));
    this.#pixelW = pixelW;
    this.#pixelH = pixelH;
    if (this.#canvas.width !== pixelW) this.#canvas.width = pixelW;
    if (this.#canvas.height !== pixelH) this.#canvas.height = pixelH;
    this.#canvas.style.left = `${cssLeft}px`;
    this.#canvas.style.top = `${cssTop}px`;
    this.#canvas.style.width = `${cssW}px`;
    this.#canvas.style.height = `${cssH}px`;
    if (!this.#pooled) {
      gl.viewport(0, 0, pixelW, pixelH);
    }
  }

  deactivate(
    theme: ChartTheme,
    svg: SVGSVGElement,
    container: HTMLElement | null
  ): void {
    this.barSvgPaints = [];
    this.brushRect = [0, 0, 0, 0];
    this.hoveredIndex = -1;
    this.markHover[0] = -1;
    this.focusedGroup = -1;
    this.dimAlpha = 0.22;
    this.clear();
    this.#canvas.hidden = true;
    svg.style.background = theme.background;
    if (container) container.style.background = '';
  }

  setTransform(transform: WebGLViewportTransform): void {
    this.transform = {
      k: Number.isFinite(transform.k) ? transform.k : 1,
      x: Number.isFinite(transform.x) ? transform.x : 0,
      y: Number.isFinite(transform.y) ? transform.y : 0
    };
    this.#redrawActive(true);
  }

  setBrushRect(rect: WebGLBrushRect | null): void {
    const next: [number, number, number, number] =
      rect &&
      Number.isFinite(rect.x0) &&
      Number.isFinite(rect.y0) &&
      Number.isFinite(rect.x1) &&
      Number.isFinite(rect.y1) &&
      rect.x1 > rect.x0 &&
      rect.y1 > rect.y0
        ? [rect.x0, rect.y0, rect.x1, rect.y1]
        : [0, 0, 0, 0];

    if (
      next[0] === this.brushRect[0] &&
      next[1] === this.brushRect[1] &&
      next[2] === this.brushRect[2] &&
      next[3] === this.brushRect[3]
    ) {
      return;
    }
    this.brushRect = next;
    this.#redrawActive(false);
  }

  setHighlightState(state: WebGLHighlightState | null): void {
    const nextHovered =
      state?.hoveredIndex !== undefined &&
      state.hoveredIndex !== null &&
      Number.isFinite(state.hoveredIndex) &&
      state.hoveredIndex >= 0
        ? Math.trunc(state.hoveredIndex)
        : -1;

    let nextGroup = -1;
    if (
      state?.focusedGroup !== undefined &&
      state.focusedGroup !== null &&
      Number.isFinite(state.focusedGroup) &&
      state.focusedGroup >= 0
    ) {
      nextGroup = Math.trunc(state.focusedGroup);
    } else if (state?.focusedGroupId) {
      const resolved = this.groupNameToIndex.get(state.focusedGroupId);
      if (resolved !== undefined) nextGroup = resolved;
    }

    const nextDim =
      state?.dimAlpha !== undefined && Number.isFinite(state.dimAlpha)
        ? Math.max(0.05, Math.min(1, state.dimAlpha))
        : 0.22;

    if (
      nextHovered === this.hoveredIndex &&
      nextGroup === this.focusedGroup &&
      nextDim === this.dimAlpha
    ) {
      return;
    }
    this.hoveredIndex = nextHovered;
    this.focusedGroup = nextGroup;
    this.dimAlpha = nextDim;
    this.#redrawActive(false);
  }

  redraw(): void {
    this.#redrawActive(true);
  }

  /** Stops any in-flight quad buffer transition; called before new renders and on teardown. */
  cancelQuadAnimation(): void {
    if (this.quadAnimRaf !== null) {
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this.quadAnimRaf);
      this.quadAnimRaf = null;
    }
    this.quadAnimSettle = null;
  }

  /** Uploads and draws the final frame of an in-flight transition, if any. */
  settleQuadAnimation(): void {
    const settle = this.quadAnimSettle;
    if (this.quadAnimRaf !== null) {
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this.quadAnimRaf);
      this.quadAnimRaf = null;
    }
    this.quadAnimSettle = null;
    settle?.();
  }

  #redrawActive(syncBox: boolean): void {
    if (!this.isAvailable || !this.lastMode || this.lastCount === 0) return;
    if (syncBox) this.#syncCanvasBox();
    this.drawModes[this.lastMode]?.call(this);
  }

  destroy(): void {
    if (this.#destroyed) return;
    this.#destroyed = true;
    this.cancelQuadAnimation();
    this.quadAnimPrev = null;
    this.#canvas.removeEventListener('webglcontextlost', this.#onContextLost);
    this.#canvas.removeEventListener(
      'webglcontextrestored',
      this.#onContextRestored
    );

    const gl = this.gl;
    const ownsPrograms = !this.#pooled;
    if (gl && !(typeof gl.isContextLost === 'function' && gl.isContextLost())) {
      for (const release of this.#releaseResources) release(gl, ownsPrograms);
    }

    if (this.#pooled) {
      getSharedWebGLContextPool().release(this.#poolListener);
    }

    this.barSvgPaints = [];
    this.scatter = null;
    this.heatmap = null;
    this.sankey = null;
    this.sunburst = null;
    this.lineArea = null;
    this.lineSeg = null;
    this.gl = null;
    this.#ctx2d = null;
    this.#pooled = false;
    this.#canvas.remove();
  }

  clear(): void {
    const gl = this.gl;
    if (!gl || !this.isAvailable) return;
    this.cancelQuadAnimation();
    this.quadAnimPrev = null;
    this.lastCount = 0;
    this.lastLinkCount = 0;
    this.lastNodeCount = 0;
    this.lineAreaCount = 0;
    this.lineSegCount = 0;
    this.linePointCount = 0;
    if (this.#pooled && this.#ctx2d) {
      this.#ctx2d.clearRect(0, 0, this.#pixelW, this.#pixelH);
      return;
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  beginDraw(gl: WebGL2RenderingContext, blendMode: string): void {
    if (this.#pooled) {
      getSharedWebGLContextPool().beginFrame(this.#pixelW, this.#pixelH);
    }
    gl.disable(gl.DEPTH_TEST);
    this.#applyBlendMode(gl, blendMode);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  endDraw(): void {
    if (this.#pooled && this.#ctx2d) {
      getSharedWebGLContextPool().presentFrame(
        this.#ctx2d,
        this.#pixelW,
        this.#pixelH
      );
    }
  }

  acquireProgram(
    key: string,
    gl: WebGL2RenderingContext,
    vertSrc: string,
    fragSrc: string
  ): WebGLProgram | null {
    if (this.#pooled) {
      return getSharedWebGLContextPool().getOrCreateProgram(
        key,
        vertSrc,
        fragSrc,
        linkProgram
      );
    }
    return linkProgram(gl, vertSrc, fragSrc);
  }

  #applyBlendMode(gl: WebGL2RenderingContext, blendMode: string): void {
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    if (blendMode === 'multiply') {
      gl.blendFuncSeparate(gl.DST_COLOR, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    } else if (blendMode === 'screen') {
      gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_COLOR, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    } else if (blendMode === 'lighter') {
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    } else {
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
  }

  setMarkHover(index: number, effect: number): void {
    if (index === this.markHover[0] && effect === this.markHover[1]) return;
    this.markHover = [index, effect];
    this.#redrawActive(false);
  }

  applyInteractionUniforms(
    gl: WebGL2RenderingContext,
    handles: {
      uBrushRect: WebGLUniformLocation | null;
      uHighlight: WebGLUniformLocation | null;
      uMarkHover?: WebGLUniformLocation | null;
    }
  ): void {
    if (handles.uMarkHover != null) {
      const [index, effect] = this.markHover;
      const active = this.lastMode !== 'sankey';
      gl.uniform2f(handles.uMarkHover, active ? index : -1, effect);
    }
    if (typeof gl.uniform4f === 'function') {
      gl.uniform4f(
        handles.uBrushRect,
        this.brushRect[0],
        this.brushRect[1],
        this.brushRect[2],
        this.brushRect[3]
      );
    }
    gl.uniform3f(
      handles.uHighlight,
      this.hoveredIndex,
      this.focusedGroup,
      this.dimAlpha
    );
  }

  releaseResources(cleanup: WebGLResourceCleanup): void {
    this.#releaseResources.push(cleanup);
  }
}

export function createWebGLSurfaceFactory(
  ...installers: WebGLSurfaceInstaller[]
): WebGLSurfaceFactory {
  return (container, svg, onContextRestored) => {
    const surface = new WebGLSurfaceContext(container, svg, onContextRestored);
    if (!surface.isAvailable) {
      surface.destroy();
      return null;
    }
    for (const install of installers) install(surface);
    return surface;
  };
}
