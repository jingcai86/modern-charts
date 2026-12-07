import { MCBaseChart } from '../core/base-chart';
import {
  renderCartesianAxes,
  renderCartesianGrid
} from '../core/scale-manager';
import type {
  BumpChartLayerItems,
  BumpInterpolation,
  BumpSeries,
  ChartMargin,
  ChartRenderContext,
  TooltipPositionMode
} from '../core/types';
import {
  computeBumpChartModel,
  type BumpChartModel
} from '../models/bump.model';
import {
  renderBumpLabelsLayer,
  renderBumpLegendsLayer,
  renderBumpLinesLayer,
  renderBumpPointsLayer
} from '../presentation/layers/bump.layers';

/**
 * `<mc-bump-chart>` Orchestrator Web Component.
 * Visualizes rank trajectories across ordered steps with rank 1 at the top by default,
 * gap-preserving missing ranks (`y: null`), shared-coordinate ties with hover/focus elevation,
 * configurable point markers and start/end series labels, and keyed transitions.
 */
export class MCBumpChart extends MCBaseChart<BumpSeries[], BumpChartLayerItems> {
  static observedAttributes = [
    ...MCBaseChart.baseObservedAttributes,
    'interpolation',
    'line-width',
    'active-line-width',
    'inactive-line-width',
    'inactive-opacity',
    'enable-points',
    'point-size',
    'active-point-size',
    'inactive-point-size',
    'point-border-width',
    'enable-labels',
    'start-label',
    'end-label',
    'reverse',
    'x-padding',
    'x-outer-padding',
    'y-outer-padding',
    'x-title',
    'y-title'
  ];

  get chartType(): string {
    return 'bump';
  }

  get defaultLayers(): string[] {
    return ['grid', 'axes', 'lines', 'points', 'labels', 'legends'];
  }

  protected override get retainedItemLayers(): readonly string[] {
    return ['lines', 'points'];
  }

  protected override getDefaultTooltipPosition(): TooltipPositionMode {
    return 'item';
  }

  protected override getDefaultMargin(): ChartMargin {
    const enableLabels =
      this.getOption('enableLabels', 'enable-labels', true) !== false;
    const startLabel =
      enableLabels &&
      Boolean(this.getOption('startLabel', 'start-label', false));
    const endLabel =
      enableLabels && this.getOption('endLabel', 'end-label', true) !== false;
    const hasXTitle = Boolean(
      this.getOption('xTitle', 'x-title', undefined) ||
        this.resolveScaleConfig().x?.title
    );

    return {
      top: 38,
      right: endLabel ? 104 : 36,
      bottom: hasXTitle ? 50 : 34,
      left: startLabel ? 104 : 58
    };
  }

  get interpolation(): BumpInterpolation {
    const val = this.getOption('interpolation', 'interpolation', 'smooth');
    return val === 'linear' ? 'linear' : 'smooth';
  }
  set interpolation(val: BumpInterpolation) {
    this._config.interpolation = val;
    this.setAttribute('interpolation', val);
  }

  get startLabel(): boolean {
    return Boolean(this.getOption('startLabel', 'start-label', false));
  }
  set startLabel(val: boolean) {
    this._config.startLabel = val;
    if (val) this.setAttribute('start-label', 'true');
    else this.removeAttribute('start-label');
  }

  get endLabel(): boolean {
    return this.getOption('endLabel', 'end-label', true) !== false;
  }
  set endLabel(val: boolean) {
    this._config.endLabel = val;
    this.setAttribute('end-label', String(val));
  }

  get enablePoints(): boolean {
    return this.getOption('enablePoints', 'enable-points', true) !== false;
  }
  set enablePoints(val: boolean) {
    this._config.enablePoints = val;
    this.setAttribute('enable-points', String(val));
  }

  get enableLabels(): boolean {
    return this.getOption('enableLabels', 'enable-labels', true) !== false;
  }
  set enableLabels(val: boolean) {
    this._config.enableLabels = val;
    this.setAttribute('enable-labels', String(val));
  }

  protected override hasPlottableData(data: BumpSeries[] | null): boolean {
    if (!Array.isArray(data) || data.length === 0) return false;
    return data.some(
      (s) =>
        Array.isArray(s?.data) &&
        s.data.some(
          (pt) =>
            pt != null &&
            pt.y !== null &&
            pt.y !== undefined &&
            (pt.y as unknown) !== '' &&
            Number.isFinite(Number(pt.y))
        )
    );
  }

  protected prepareContext(ctx: ChartRenderContext<BumpSeries[]>): void {
    const model = computeBumpChartModel(ctx, {
      interpolation: this.interpolation,
      lineWidth: this.getOption('lineWidth', 'line-width', 3) ?? 3,
      activeLineWidth:
        this.getOption('activeLineWidth', 'active-line-width', 5) ?? 5,
      inactiveLineWidth:
        this.getOption('inactiveLineWidth', 'inactive-line-width', 1.5) ?? 1.5,
      inactiveOpacity:
        this.getOption('inactiveOpacity', 'inactive-opacity', 0.2) ?? 0.2,
      enablePoints: this.enablePoints,
      pointSize: this.getOption('pointSize', 'point-size', 10) ?? 10,
      activePointSize:
        this.getOption('activePointSize', 'active-point-size', 14) ?? 14,
      inactivePointSize:
        this.getOption('inactivePointSize', 'inactive-point-size', 6) ?? 6,
      pointBorderWidth:
        this.getOption('pointBorderWidth', 'point-border-width', 2.5) ?? 2.5,
      enableLabels: this.enableLabels,
      startLabel: this.startLabel,
      endLabel: this.endLabel,
      reverse: Boolean(this.getOption('reverse', 'reverse', false)),
      xPadding: this.getOption('xPadding', 'x-padding', 0.6) ?? 0.6,
      xOuterPadding:
        this.getOption('xOuterPadding', 'x-outer-padding', 0.5) ?? 0.5,
      yOuterPadding:
        this.getOption('yOuterPadding', 'y-outer-padding', 0.5) ?? 0.5,
      xTitle: this.getOption('xTitle', 'x-title'),
      yTitle: this.getOption('yTitle', 'y-title')
    });

    ctx.state.model = model;
    ctx.state.computedSeries = model.series;
  }

  protected getLayerRenderers(): Record<
    string,
    (ctx: ChartRenderContext<BumpSeries[]>) => void
  > {
    return {
      grid: (ctx) => renderCartesianGrid(ctx),
      axes: (ctx) => {
        const model = ctx.state.model as BumpChartModel;
        renderCartesianAxes(ctx, {
          xTitle: model.xTitle,
          yTitle: model.yTitle,
          yFormat: (v) =>
            `#${ctx.i18n.formatNumber(Number(v), { useGrouping: false })}`
        });
      },
      lines: (ctx) =>
        renderBumpLinesLayer(ctx.state.model as BumpChartModel, ctx),
      points: (ctx) =>
        renderBumpPointsLayer(ctx.state.model as BumpChartModel, ctx),
      labels: (ctx) =>
        renderBumpLabelsLayer(ctx.state.model as BumpChartModel, ctx),
      legends: (ctx) =>
        renderBumpLegendsLayer(ctx.state.model as BumpChartModel, ctx)
    };
  }
}
