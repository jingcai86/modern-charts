import { MCBaseChart } from '../core/base-chart';
import { loadWebGLRendererChunk } from '../core/webgl-loader';
import { getHeatmapLegendAxisClearance, isHeatmapColorLegend } from '../core/heatmap-legend-layout';
import { getLegendMarginSide } from '../core/legend-layout';
import {
  createDefaultScaleConfig,
  renderCartesianAxes
} from '../core/scale-manager';
import type {
  ChartMargin,
  ChartRenderContext,
  HeatmapChartLayerItems,
  HeatmapRow,
  ScaleConfig
} from '../core/types';
import {
  computeHeatmapChartModel,
  type HeatmapChartModel
} from '../models/heatmap.model';
import {
  renderHeatmapCellLabelsLayer,
  renderHeatmapCellsLayer,
  renderHeatmapLegendLayer
} from '../presentation/layers/heatmap.layers';

/**
 * `<mc-heatmap-chart>` Orchestrator Web Component.
 * Wires the pure `computeHeatmapChartModel` Model Layer with the dumb presentation layers.
 */
export class MCHeatmapChart extends MCBaseChart<
  HeatmapRow[],
  HeatmapChartLayerItems
> {
  static observedAttributes = [
    ...MCBaseChart.baseObservedAttributes,
    'cell-shape',
    'color-scheme',
    'color-ramp-adjust',
    'cell-padding',
    'x-inner-padding',
    'y-inner-padding',
    'size-variation',
    'empty-color',
    'force-square',
    'min',
    'max',
    'border-radius',
    'enable-labels',
    'x-title',
    'y-title'
  ];

  get chartType(): string {
    return 'heatmap';
  }

  get defaultLayers(): string[] {
    return ['axes', 'cells', 'labels', 'legends'];
  }

  protected override get supportsMarkers(): boolean {
    return true;
  }

  protected override get retainedItemLayer(): string {
    return 'cells';
  }

  protected override get supportsWebGL(): boolean {
    return true;
  }

  protected override getWebGLItemCount(
    ctx: ChartRenderContext<HeatmapRow[]>
  ): number {
    return (ctx.state.model as HeatmapChartModel | undefined)?.cells.length ?? 0;
  }

  protected override loadWebGLRenderer(full = false): Promise<void> | undefined {
    return loadWebGLRendererChunk('heatmap', () => import('../core/webgl-render-heatmap'), full);
  }

  protected getDefaultMargin(): ChartMargin {
    const yPos = this.resolveScaleConfig().y?.position ?? 'left';
    return {
      top: 20,
      right: yPos === 'right' || yPos === 'both' ? 76 : 24,
      bottom: 20,
      left: yPos === 'left' || yPos === 'both' ? 76 : 24
    };
  }

  protected getDefaultScaleConfig(): ScaleConfig {
    return createDefaultScaleConfig('band', 'band');
  }

  protected override hasPlottableData(data: HeatmapRow[] | null): boolean {
    if (!Array.isArray(data) || data.length === 0) return false;
    return data.some(
      (r) =>
        Array.isArray(r?.data) &&
        r.data.some(
          (c) =>
            c != null &&
            c.y !== null &&
            c.y !== undefined &&
            (c.y as unknown) !== '' &&
            Number.isFinite(Number(c.y))
        )
    );
  }

  protected prepareContext(ctx: ChartRenderContext<HeatmapRow[]>): void {
    const model = computeHeatmapChartModel(ctx, {
      cellPadding: this.getOption('cellPadding', 'cell-padding', 0.1) ?? 0.1,
      xInnerPadding: this.getOption('xInnerPadding', 'x-inner-padding'),
      yInnerPadding: this.getOption('yInnerPadding', 'y-inner-padding'),
      sizeVariation: this.getOption('sizeVariation', 'size-variation', 0),
      emptyColor: this.getOption('emptyColor', 'empty-color'),
      forceSquare: Boolean(
        this.getOption('forceSquare', 'force-square', false)
      ),
      min: this.getOption('min', 'min', Number.NaN),
      max: this.getOption('max', 'max', Number.NaN),
      colorScheme: this.getOption('colorScheme', 'color-scheme') || 'theme',
      colorRampAdjust: this.getOption('colorRampAdjust', 'color-ramp-adjust'),
      cellShape:
        (this.getOption('cellShape', 'cell-shape', 'rect') as
          | 'rect'
          | 'circle') || 'rect',
      borderRadius: this.getOption('borderRadius', 'border-radius', 6) ?? 6,
      enableLabels:
        this.getOption('enableLabels', 'enable-labels', true) !== false
    });
    ctx.state.model = model;
    ctx.state.cells = model.cells;
  }

  protected getLayerRenderers(): Record<
    string,
    (ctx: ChartRenderContext<HeatmapRow[]>) => void
  > {
    return {
      axes: (ctx) => {
        const { legendConfig, margin } = ctx;
        const { position } = legendConfig;
        const xTitle = this.getOption('xTitle', 'x-title');
        const yTitle = this.getOption('yTitle', 'y-title');
        const side = getLegendMarginSide(position);
        const staticClearance = isHeatmapColorLegend(legendConfig) && this.getActiveLayers().includes('legends')
          ? getHeatmapLegendAxisClearance(position, ctx.scaleConfig, Boolean(xTitle), Boolean(yTitle))
          : 0;
        const clearance =
          staticClearance > 0
            ? Math.max(staticClearance, ctx.state.__legendInnerClearance?.[side] ?? 0)
            : staticClearance;
        // Keep axis labels within the part of the margin reserved for the axis.
        const axisMargin = clearance ? { ...margin, [side]: Math.min(margin[side], clearance) } : margin;
        renderCartesianAxes({ ...ctx, margin: axisMargin }, { xTitle, yTitle });
      },
      cells: (ctx) =>
        renderHeatmapCellsLayer(ctx.state.model as HeatmapChartModel, ctx),
      labels: (ctx) =>
        renderHeatmapCellLabelsLayer(ctx.state.model as HeatmapChartModel, ctx),
      legends: (ctx) => {
        const side = getLegendMarginSide(ctx.legendConfig.position);
        const staticClearance = this.getActiveLayers().includes('axes')
          ? getHeatmapLegendAxisClearance(
              ctx.legendConfig.position,
              ctx.scaleConfig,
              Boolean(this.getOption('xTitle', 'x-title')),
              Boolean(this.getOption('yTitle', 'y-title'))
            )
          : 0;
        const clearance =
          staticClearance > 0
            ? Math.max(staticClearance, ctx.state.__legendInnerClearance?.[side] ?? 0)
            : staticClearance;
        renderHeatmapLegendLayer(
          ctx.state.model as HeatmapChartModel,
          ctx,
          this.shadowRoot?.querySelector('.mc-chart-defs'),
          clearance
        );
      }
    };
  }
}
