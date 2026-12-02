import type { ChartDimensions } from './chart-layout.types';
import type { ChartRenderContext } from './chart-layers.types';
import type { ChartTheme } from './theme.types';
import type { BarChartModel } from '../models/bar.model';
import type { HeatmapChartModel } from '../models/heatmap.model';
import type { LineChartModel } from '../models/line.model';
import type { SankeyChartModel } from '../models/sankey.model';
import type { ScatterChartModel } from '../models/scatter.model';
import type { TreemapChartModel } from '../models/treemap.model';
import type { SunburstChartModel } from '../models/sunburst.model';

export type ChartRendererMode = 'svg' | 'webgl' | 'auto';
export type ActiveChartRenderer = 'svg' | 'webgl';

export interface WebGLViewportTransform {
  k: number;
  x: number;
  y: number;
}

export interface SunburstWebGLCallbacks {
  onDrilldown?: (pathNames: string[]) => void;
}

export interface WebGLLineRenderOptions {
  renderAreas?: boolean;
  renderLines?: boolean;
  renderPoints?: boolean;
  enableSlices?: boolean;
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
  renderLineLayer(
    model: LineChartModel,
    ctx: ChartRenderContext<any>,
    options?: WebGLLineRenderOptions
  ): boolean;
  renderSankeyLayer(
    model: SankeyChartModel,
    ctx: ChartRenderContext<any>
  ): boolean;
  destroy(): void;
}

export type WebGLSurfaceFactory = (
  container: HTMLElement,
  svg: SVGSVGElement,
  onContextRestored?: () => void
) => WebGLChartSurface | null;
