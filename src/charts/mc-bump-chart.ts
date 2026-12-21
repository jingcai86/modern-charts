import { MCBaseChart } from '../core/base-chart';
import { loadWebGLRendererChunk } from '../core/webgl-loader';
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

type RenderBumpWebGL = typeof import('../presentation/layers/bump-webgl.layers').renderBumpWebGL;
let renderWebGL: RenderBumpWebGL | undefined;
let pendingAdapter: Promise<void> | undefined;
let adapterFailed = false;

/**
 * `<mc-bump-chart>` Orchestrator Web Component.
 * Visualizes rank trajectories across ordered steps with rank 1 at the top by default,
 * gap-preserving missing ranks (`y: null`), shared-coordinate ties with hover/focus elevation,
 * configurable point markers and start/end series labels, and keyed transitions.
 */
export class MCBumpChart extends MCBaseChart<BumpSeries[], BumpChartLayerItems> {
  #adapterRequest?: Promise<void>;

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

  protected override get supportsWebGL(): boolean {
    if (adapterFailed || this.layerExtensions?.lines || this.layerExtensions?.points) return false;
    const layers = this.getResolvedLayerSequence();
    const lines = layers.findIndex((layer) => layer.builtIn && layer.name === 'lines');
    const points = layers.findIndex((layer) => layer.builtIn && layer.name === 'points');
    return (lines >= 0 || points >= 0) && (points < 0 || lines < points);
  }

  protected override getWebGLItemCount(ctx: ChartRenderContext<BumpSeries[]>): number {
    const model = ctx.state.model as BumpChartModel;
    return model.series.reduce((count, series) => count + series.definedCount, 0);
  }

  protected override loadWebGLRenderer(full = false): Promise<void> | undefined {
    return loadWebGLRendererChunk('bump', () => import('../core/webgl-render-bump'), full);
  }

  #tryWebGL(ctx: ChartRenderContext<BumpSeries[]>): boolean {
    if (ctx.state.__webglPending) {
      ctx.layerGroup.replaceChildren();
      return true;
    }
    if (ctx.renderer !== 'webgl') {
      if (ctx.layerGroup.querySelector('.mc-bump-webgl-hit')) {
        ctx.layerGroup.replaceChildren();
      }
      return false;
    }
    if (ctx.state.bumpWebGLRendered) {
      ctx.layerGroup.replaceChildren();
      return true;
    }
    if (!renderWebGL) {
      pendingAdapter ??= import('../presentation/layers/bump-webgl.layers')
        .then((module) => { renderWebGL = module.renderBumpWebGL; })
        .catch(() => { adapterFailed = true; });
      if (this.#adapterRequest !== pendingAdapter) {
        this.#adapterRequest = pendingAdapter;
        void pendingAdapter.then(() => { if (this.isConnected) this.render(); });
      }
      ctx.layerGroup.replaceChildren();
      return true;
    }
    const layers = this.getResolvedLayerSequence();
    const renderLines = layers.some((layer) => layer.builtIn && layer.name === 'lines');
    const renderPoints = layers.some((layer) => layer.builtIn && layer.name === 'points');
    const rendered = renderWebGL(
      ctx.state.model as BumpChartModel, ctx, { renderLines, renderPoints }
    );
    ctx.state.bumpWebGLRendered = rendered;
    if (!rendered && ctx.layerGroup.querySelector('.mc-bump-webgl-hit')) {
      ctx.layerGroup.replaceChildren();
    }
    return rendered;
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

    const reverseX = this.resolveScaleConfig().x?.reverse;
    return {
      top: 20,
      right: (reverseX ? startLabel : endLabel) ? 104 : 24,
      bottom: 20,
      left: (reverseX ? endLabel : startLabel) ? 104 : 24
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
    ctx.state.bumpWebGLRendered = false;
    ctx.state.bumpWebGLFocus = undefined;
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
        if (ctx.state.__measureAxesOnly && model.enableLabels && (model.startLabel || model.endLabel)) {
          const clearance = (ctx.state.__measuredAxisClearance ??= {
            top: 0,
            right: 0,
            bottom: 0,
            left: 0
          }) as ChartMargin;
          const fontSize = Math.max(10, ctx.theme.fontSize - 1);
          const reverseX = ctx.scaleConfig?.x?.reverse;
          const measureSide = (items: readonly { text: string }[], side: 'left' | 'right') => {
            for (const item of items) {
              const m = ctx.measureText(item.text, { type: 'data', fontSize, fontWeight: 600 });
              if (m?.lineCount) {
                clearance[side] = Math.max(clearance[side], Math.ceil(m.boxWidth) + 16);
              }
            }
          };
          if (model.startLabel) measureSide(model.startLabels, reverseX ? 'right' : 'left');
          if (model.endLabel) measureSide(model.endLabels, reverseX ? 'left' : 'right');
        }
      },
      lines: (ctx) => {
        if (!this.#tryWebGL(ctx)) renderBumpLinesLayer(ctx.state.model as BumpChartModel, ctx);
      },
      points: (ctx) => {
        if (!this.#tryWebGL(ctx)) renderBumpPointsLayer(ctx.state.model as BumpChartModel, ctx);
      },
      labels: (ctx) =>
        renderBumpLabelsLayer(ctx.state.model as BumpChartModel, ctx),
      legends: (ctx) =>
        renderBumpLegendsLayer(ctx.state.model as BumpChartModel, ctx)
    };
  }
}
