import { MCBaseChart } from '../core/base-chart';
import {
  renderCartesianAxes,
  renderCartesianGrid
} from '../core/cartesian-axes';
import { createChartI18n, type ChartI18n, type ChartMessages } from '../core/i18n';
import { createDefaultScaleConfig } from '../core/scale-manager';
import type {
  BoxplotChartLayerItems,
  BoxplotDatum,
  BoxplotLayout,
  ChartMargin,
  ChartRenderContext,
  ScaleConfig,
  TooltipPositionMode
} from '../core/types';
import {
  computeBoxplotChartModel,
  type BoxplotChartModel
} from '../models/boxplot.model';
import {
  renderBoxplotBoxesLayer,
  renderBoxplotLabelsLayer,
  renderBoxplotLegendsLayer,
  renderBoxplotOutliersLayer
} from '../presentation/layers/boxplot.layers';

const defaultMessages = {
  boxplotMax: 'Max (Upper Whisker)',
  boxplotQ3: 'Q3 ({{percent}})',
  boxplotMedian: 'Median ({{percent}})',
  boxplotQ1: 'Q1 ({{percent}})',
  boxplotMin: 'Min (Lower Whisker)',
  boxplotIqr: 'IQR (Q3 − Q1)',
  boxplotOutliers: 'Outliers',
  boxplotIqrBadge: 'IQR {{value}}',
  boxplotLowerWhisker: 'Lower Whisker (Min)',
  boxplotUpperWhisker: 'Upper Whisker (Max)',
  boxplotAboveUpperWhisker: 'Above Upper Whisker',
  boxplotBelowLowerWhisker: 'Below Lower Whisker',
  boxplotOutlier: 'Outlier',
  boxplotOutlierTitle: '{{label}} — Outlier',
  boxplotOutlierLabel: '{{label}} outlier',
  boxplotOutlierValue: 'Outlier Value',
  boxplotCategoryMedian: 'Category Median'
} satisfies Partial<ChartMessages>;

/**
 * `<mc-boxplot-chart>` Orchestrator Web Component.
 * Compares statistical distributions across categories via five-number summaries
 * (min whisker, Q1, median, Q3, max whisker) and optional outlier points in
 * vertical or horizontal orientation.
 */
export class MCBoxplotChart extends MCBaseChart<
  BoxplotDatum[],
  BoxplotChartLayerItems
> {
  static observedAttributes = [
    ...MCBaseChart.baseObservedAttributes,
    'index-by',
    'layout',
    'padding',
    'box-width',
    'box-fill-opacity',
    'box-border-width',
    'whisker-width',
    'whisker-cap-ratio',
    'median-width',
    'border-radius',
    'show-outliers',
    'outlier-radius',
    'enable-labels',
    'min',
    'max',
    'x-title',
    'y-title'
  ];

  get chartType(): string {
    return 'boxplot';
  }

  public override resolveI18n(): ChartI18n {
    return createChartI18n(this._config.i18n, defaultMessages);
  }

  get defaultLayers(): string[] {
    return ['grid', 'axes', 'boxes', 'outliers', 'markers', 'labels', 'legends'];
  }

  protected override get retainedItemLayers(): readonly string[] {
    return ['boxes', 'outliers'];
  }

  protected override getDefaultTooltipPosition(): TooltipPositionMode {
    return 'item';
  }

  protected override getDefaultScaleConfig(): ScaleConfig {
    return createDefaultScaleConfig('band', 'linear');
  }

  protected getDefaultMargin(): ChartMargin {
    const yPos = this.resolveScaleConfig().y?.position ?? 'left';
    const horiz = this.layout === 'horizontal';
    return {
      top: 20,
      right: horiz && (yPos === 'right' || yPos === 'both') ? 104 : 24,
      bottom: 20,
      left: horiz && (yPos === 'left' || yPos === 'both') ? 104 : 24
    };
  }

  get layout(): BoxplotLayout {
    return this.getOption('layout', 'layout', 'vertical') === 'horizontal'
      ? 'horizontal'
      : 'vertical';
  }
  set layout(val: BoxplotLayout) {
    const normalized: BoxplotLayout = val === 'horizontal' ? 'horizontal' : 'vertical';
    this._config.layout = normalized;
    this.setAttribute('layout', normalized);
  }

  get showOutliers(): boolean {
    return this.getOption('showOutliers', 'show-outliers', true) !== false;
  }
  set showOutliers(val: boolean) {
    this._config.showOutliers = Boolean(val);
    this.setAttribute('show-outliers', String(Boolean(val)));
  }

  protected override hasPlottableData(data: BoxplotDatum[] | null): boolean {
    if (!Array.isArray(data) || data.length === 0) return false;
    return data.some(
      (d) =>
        Boolean(d && typeof d === 'object') &&
        Number.isFinite(Number(d.min)) &&
        Number.isFinite(Number(d.q1)) &&
        Number.isFinite(Number(d.median)) &&
        Number.isFinite(Number(d.q3)) &&
        Number.isFinite(Number(d.max))
    );
  }

  protected prepareContext(ctx: ChartRenderContext<BoxplotDatum[]>): void {
    const fillOpacityFallback =
      this._config.boxFillOpacity ?? this._config.fillOpacity;
    const model = computeBoxplotChartModel(ctx, {
      indexBy: this.getOption('indexBy', 'index-by', 'category') || 'category',
      layout: this.layout,
      padding: this.getOption('padding', 'padding', 0.36) ?? 0.36,
      boxWidth: this.getOption('boxWidth', 'box-width', undefined),
      boxFillOpacity:
        this.getOption('boxFillOpacity', 'box-fill-opacity', fillOpacityFallback ?? 0.32) ??
        0.32,
      boxBorderWidth:
        this.getOption('boxBorderWidth', 'box-border-width', 1.75) ?? 1.75,
      whiskerWidth:
        this.getOption('whiskerWidth', 'whisker-width', 1.75) ?? 1.75,
      whiskerCapRatio:
        this.getOption('whiskerCapRatio', 'whisker-cap-ratio', 0.55) ?? 0.55,
      medianWidth: this.getOption('medianWidth', 'median-width', 2.5) ?? 2.5,
      borderRadius: this.getOption('borderRadius', 'border-radius', 3) ?? 3,
      showOutliers: this.showOutliers,
      outlierRadius: this.getOption('outlierRadius', 'outlier-radius', 4) ?? 4,
      enableLabels:
        this.getOption('enableLabels', 'enable-labels', false) === true,
      min: this.getOption('min', 'min', undefined),
      max: this.getOption('max', 'max', undefined),
      xTitle: this.getOption('xTitle', 'x-title', undefined),
      yTitle: this.getOption('yTitle', 'y-title', undefined),
      setupThresholds: (renderCtx) => this.setupMarkersAndThresholds(renderCtx),
      recordThresholdItem: (item, evaluation) =>
        this._recordMatchedThresholdItem?.(item, evaluation)
    });

    ctx.state.model = model;
    ctx.state.boxes = model.boxes;
    ctx.state.outliers = model.outliers;
  }

  protected getLayerRenderers(): Record<
    string,
    (ctx: ChartRenderContext<BoxplotDatum[]>) => void
  > {
    return {
      grid: (ctx) => {
        const model = ctx.state.model as BoxplotChartModel;
        renderCartesianGrid(ctx, {
          enableX: model.layout === 'horizontal',
          enableY: model.layout === 'vertical'
        });
      },
      axes: (ctx) => {
        const model = ctx.state.model as BoxplotChartModel;
        const formatCategory = (v: unknown) =>
          model.displayLabels.get(String(v)) ?? String(v);
        renderCartesianAxes(ctx, {
          xTitle: model.xTitle,
          yTitle: model.yTitle,
          ...(model.layout === 'horizontal'
            ? { yFormat: formatCategory }
            : { xFormat: formatCategory })
        });
      },
      boxes: (ctx) =>
        renderBoxplotBoxesLayer(ctx.state.model as BoxplotChartModel, ctx),
      outliers: (ctx) =>
        renderBoxplotOutliersLayer(ctx.state.model as BoxplotChartModel, ctx),
      labels: (ctx) =>
        renderBoxplotLabelsLayer(ctx.state.model as BoxplotChartModel, ctx),
      legends: (ctx) =>
        renderBoxplotLegendsLayer(ctx.state.model as BoxplotChartModel, ctx)
    };
  }
}
