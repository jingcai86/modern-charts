import { MCBaseChart } from '../core/base-chart';
import type {
  ChartMargin,
  ChartRenderContext,
  FunnelChartLayerItems,
  FunnelDatum
} from '../core/types';
import {
  computeFunnelChartModel,
  type FunnelChartModel
} from '../models/funnel.model';
import {
  renderFunnelLabelsLayer,
  renderFunnelLegendsLayer,
  renderFunnelStagesLayer
} from '../presentation/layers/funnel.layers';

/**
 * `<mc-funnel-chart>` Orchestrator Web Component.
 * Wires the pure `computeFunnelChartModel` Model Layer with the dumb presentation layers.
 */
export class MCFunnelChart extends MCBaseChart<
  FunnelDatum[],
  FunnelChartLayerItems
> {
  static observedAttributes = [
    ...MCBaseChart.baseObservedAttributes,
    'layout',
    'shape-blending',
    'spacing',
    'enable-labels',
    'show-conversion',
    'zero-stage-min-size',
    'current-part-size-extension',
    'enable-before-separators',
    'enable-after-separators'
  ];

  get chartType(): string {
    return 'funnel';
  }

  get defaultLayers(): string[] {
    return ['stages', 'labels', 'legends'];
  }

  protected override get retainedItemLayer(): string {
    return 'stages';
  }

  protected getDefaultTooltipPosition(): 'item' {
    return 'item';
  }

  protected getDefaultMargin(): ChartMargin {
    return { top: 36, right: 32, bottom: 56, left: 32 };
  }

  protected override hasPlottableData(data: FunnelDatum[] | null): boolean {
    if (!Array.isArray(data) || data.length === 0) return false;
    return data.some(
      (d) => d != null && Number.isFinite(Number(d.value)) && Number(d.value) >= 0
    );
  }

  protected prepareContext(ctx: ChartRenderContext<FunnelDatum[]>): void {
    const model = computeFunnelChartModel(ctx, {
      layout:
        this.getOption('layout', 'layout', 'vertical') === 'horizontal'
          ? 'horizontal'
          : 'vertical',
      shapeBlending: this.getOption('shapeBlending', 'shape-blending', 0.66) ?? 0.66,
      spacing: this.getOption('spacing', 'spacing', 4) ?? 4,
      zeroStageMinSize:
        this.getOption('zeroStageMinSize', 'zero-stage-min-size', 4) ?? 4,
      currentPartSizeExtension:
        this.getOption(
          'currentPartSizeExtension',
          'current-part-size-extension',
          8
        ) ?? 8,
      enableLabels:
        this.getOption('enableLabels', 'enable-labels', true) !== false,
      showConversion:
        this.getOption('showConversion', 'show-conversion', true) !== false,
      enableBeforeSeparators:
        this.getOption(
          'enableBeforeSeparators',
          'enable-before-separators',
          false
        ) === true,
      enableAfterSeparators:
        this.getOption(
          'enableAfterSeparators',
          'enable-after-separators',
          false
        ) === true,
      valueFormat: this._config.valueFormat,
      labelFormat: this._config.labelFormat
    });
    ctx.state.model = model;
    ctx.state.computedStages = model.stages;
  }

  protected getLayerRenderers(): Record<
    string,
    (ctx: ChartRenderContext<FunnelDatum[]>) => void
  > {
    return {
      stages: (ctx) =>
        renderFunnelStagesLayer(ctx.state.model as FunnelChartModel, ctx),
      labels: (ctx) =>
        renderFunnelLabelsLayer(ctx.state.model as FunnelChartModel, ctx),
      legends: (ctx) =>
        renderFunnelLegendsLayer(ctx.state.model as FunnelChartModel, ctx)
    };
  }
}
