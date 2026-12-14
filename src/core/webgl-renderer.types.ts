import type { ChartDimensions } from './chart-layout.types';
import type { ChartRenderContext } from './chart-layers.types';
import type { ChartTheme } from './theme.types';
import type { BarChartModel } from '../models/bar.model';
import type { LineWebGLGeometry, ResolveRgbaFn } from './webgl-line';
import type { HeatmapChartModel } from '../models/heatmap.model';
import type { LineChartModel } from '../models/line.model';
import type { SankeyChartModel } from '../models/sankey.model';
import type { ScatterChartModel } from '../models/scatter.model';
import type { TreemapChartModel } from '../models/treemap.model';
import type { SunburstChartModel } from '../models/sunburst.model';
import type { ComputedTreeNodeModel } from '../models/tree.model';
import type { ResolveTreeRgba, TreeWebGLGeometry, TreeWebGLUpdateRanges } from './webgl-tree-geometry';

export type ChartRendererMode = 'svg' | 'webgl' | 'auto';
export type ActiveChartRenderer = 'svg' | 'webgl';

export interface WebGLViewportTransform {
  k: number;
  x: number;
  y: number;
}

export interface WebGLBrushRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface WebGLHighlightState {
  /** Zero-based GPU instance index to emphasize (`-1` or `null` = none). */
  hoveredIndex?: number | null;
  /** Zero-based numeric group/series index to focus (`-1` or `null` = none). */
  focusedGroup?: number | null;
  /** String series/key/branch ID to resolve against the active chart's group table. */
  focusedGroupId?: string | null;
  /** Alpha multiplier applied to dimmed instances when brush or highlight is active (default `0.22`). */
  dimAlpha?: number;
}

export interface SunburstWebGLCallbacks {
  onDrilldown?: (pathNames: string[]) => void;
}

export interface WebGLLineRenderOptions {
  renderAreas?: boolean;
  renderLines?: boolean;
  renderPoints?: boolean;
  enableSlices?: boolean;
  pointsAboveSlices?: boolean;
}

export interface WebGLSankeyRenderOptions {
  renderLinks: boolean;
  renderNodes: boolean;
  linksOnTop?: boolean;
}

export interface WebGLRectBatch {
  rects: Float32Array;
  fills: Float32Array;
  corners: Float32Array;
  groups: Float32Array;
  groupMap: Map<string, number>;
}

export interface WebGLTreeRenderOptions {
  renderLinks: boolean;
  renderNodes: boolean;
  linksOnTop?: boolean;
  onToggleNode?: (node: ComputedTreeNodeModel) => void;
}

export interface WebGLTreeBatch {
  geometry: TreeWebGLGeometry;
  update(ranges: TreeWebGLUpdateRanges): void;
}

export interface WebGLChartSurface {
  readonly isAvailable: boolean;
  readonly isContextLost: boolean;
  activate(
    dims: ChartDimensions,
    theme: ChartTheme,
    svg: SVGSVGElement,
    container: HTMLElement | null,
    transform: WebGLViewportTransform
  ): void;
  deactivate(
    theme: ChartTheme,
    svg: SVGSVGElement,
    container: HTMLElement | null
  ): void;
  setTransform(transform: WebGLViewportTransform): void;
  setBrushRect?(rect: WebGLBrushRect | null): void;
  setHighlightState?(state: WebGLHighlightState | null): void;
  /** Synchronously redraws the active WebGL2 layer (used before canvas image export). */
  redraw?(): void;
  /** Snaps an in-flight quad buffer transition to its final frame, if any. */
  settleQuadAnimation?(): void;
  renderScatterLayer(
    model: ScatterChartModel,
    ctx: ChartRenderContext<any>
  ): boolean;
  renderHeatmapLayer(
    model: HeatmapChartModel,
    ctx: ChartRenderContext<any>
  ): boolean;
  renderTreemapLayer(
    model: TreemapChartModel,
    ctx: ChartRenderContext<any>,
    callbacks?: { onDrilldown?: (pathNames: string[]) => void }
  ): boolean;
  renderSunburstLayer(
    model: SunburstChartModel,
    ctx: ChartRenderContext<any>,
    callbacks?: SunburstWebGLCallbacks
  ): boolean;
  renderBarLayer(
    model: BarChartModel,
    ctx: ChartRenderContext<any>
  ): boolean;
  /** Draws an instanced rectangle batch with chart-local coordinates. */
  renderRects?(build: (resolveColor: (color: string) => readonly [number, number, number, number]) => WebGLRectBatch): boolean;
  renderGroupedLineBuffers?(
    build: (resolveColor: ResolveRgbaFn) => LineWebGLGeometry
  ): boolean;
  renderLineLayer(
    model: LineChartModel,
    ctx: ChartRenderContext<any>,
    options?: WebGLLineRenderOptions
  ): boolean;
  renderSankeyLayer(
    model: SankeyChartModel,
    ctx: ChartRenderContext<any>,
    options?: WebGLSankeyRenderOptions
  ): boolean;
  renderTreeLayer?(
    buildGeometry: (resolveRgba: ResolveTreeRgba) => TreeWebGLGeometry | null,
    linksOnTop: boolean,
    pointStrokeWidth: number
  ): WebGLTreeBatch | null;
  destroy(): void;
}

export type WebGLSurfaceFactory = (
  container: HTMLElement,
  svg: SVGSVGElement,
  onContextRestored?: () => void
) => WebGLChartSurface | null;
