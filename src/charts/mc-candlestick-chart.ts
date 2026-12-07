import { MCBaseChart } from '../core/base-chart';
import {
  renderCartesianAxes,
  renderCartesianGrid
} from '../core/cartesian-axes';
import { createChartI18n, type ChartI18n, type ChartMessages } from '../core/i18n';
import { createDefaultScaleConfig } from '../core/scale-manager';
import { loadWebGLRendererChunk } from '../core/webgl-loader';
import type {
  CandlestickChartLayerItems,
  CandlestickDatum,
  ChartRenderContext,
  ScaleConfig,
  TooltipPositionMode
} from '../core/types';
import {
  computeCandlestickChartModel,
  type CandlestickChartModel
} from '../models/candlestick.model';
import {
  renderCandlestickCandlesLayer,
  renderCandlestickLegendsLayer
} from '../presentation/layers/candlestick.layers';

const defaultMessages = {
  candlestickOpen: 'Open',
  candlestickHigh: 'High',
  candlestickLow: 'Low',
  candlestickClose: 'Close',
  candlestickUp: 'Up (Close ≥ Open)',
  candlestickDown: 'Down (Close < Open)',
  candlestickUpStrict: 'Up (Close > Open)',
  candlestickDownIncludingNeutral: 'Down or unchanged (Close ≤ Open)',
  candlestickNeutral: 'Unchanged (Close = Open)'
} satisfies Partial<ChartMessages>;

/**
 * `<mc-candlestick-chart>` Orchestrator Web Component.
 * Visualizes OHLC (open, high, low, close) price movements over time with
 * configurable bullish/bearish colors, wicks, candle bodies, markers,
 * shared themes, unified OHLC tooltips, and keyed transitions.
 */
export class MCCandlestickChart extends MCBaseChart<
  CandlestickDatum[],
  CandlestickChartLayerItems
> {
  static observedAttributes = [
    ...MCBaseChart.baseObservedAttributes,
    'index-by',
    'up-color',
    'down-color',
    'up-border-color',
    'down-border-color',
    'neutral-color',
    'candle-width',
    'wick-width',
    'border-radius',
    'padding',
    'hollow-up',
    'min',
    'max',
    'x-title',
    'y-title'
  ];

  get chartType(): string {
    return 'candlestick';
  }

  public override resolveI18n(): ChartI18n {
    return createChartI18n(this._config.i18n, defaultMessages);
  }

  get defaultLayers(): string[] {
    return ['grid', 'axes', 'candles', 'markers', 'legends'];
  }

  protected override get retainedItemLayer(): string {
    return 'candles';
  }

  protected override get supportsWebGL(): boolean {
    return true;
  }

  protected override getWebGLItemCount(ctx: ChartRenderContext<CandlestickDatum[]>): number {
    return (ctx.state.model as CandlestickChartModel).candles.length;
  }

  protected override loadWebGLRenderer(full = false): Promise<void> | undefined {
    return loadWebGLRendererChunk('candlestick', () => import('../core/webgl-render-candlestick'), full);
  }

  protected override getDefaultTooltipPosition(): TooltipPositionMode {
    return 'item';
  }

  protected override getDefaultScaleConfig(): ScaleConfig {
    return createDefaultScaleConfig('band', 'linear');
  }

  get upColor(): string | undefined {
    return this.getOption('upColor', 'up-color', undefined);
  }
  set upColor(val: string | undefined) {
    this._config.upColor = val;
    if (val) this.setAttribute('up-color', val);
    else this.removeAttribute('up-color');
  }

  get downColor(): string | undefined {
    return this.getOption('downColor', 'down-color', undefined);
  }
  set downColor(val: string | undefined) {
    this._config.downColor = val;
    if (val) this.setAttribute('down-color', val);
    else this.removeAttribute('down-color');
  }

  get hollowUp(): boolean {
    return Boolean(this.getOption('hollowUp', 'hollow-up', false));
  }
  set hollowUp(val: boolean) {
    this._config.hollowUp = val;
    this.setAttribute('hollow-up', String(val));
  }

  protected override hasPlottableData(data: CandlestickDatum[] | null): boolean {
    if (!Array.isArray(data) || data.length === 0) return false;
    return data.some(
      (d) =>
        Boolean(d && typeof d === 'object') &&
        Number.isFinite(Number(d.open)) &&
        Number.isFinite(Number(d.high)) &&
        Number.isFinite(Number(d.low)) &&
        Number.isFinite(Number(d.close))
    );
  }

  protected prepareContext(ctx: ChartRenderContext<CandlestickDatum[]>): void {
    const model = computeCandlestickChartModel(ctx, {
      indexBy: this.getOption('indexBy', 'index-by', 'date') || 'date',
      upColor: this.upColor,
      downColor: this.downColor,
      upBorderColor: this.getOption('upBorderColor', 'up-border-color', undefined),
      downBorderColor: this.getOption('downBorderColor', 'down-border-color', undefined),
      neutralColor: this.getOption('neutralColor', 'neutral-color', undefined),
      candleWidth: this.getOption('candleWidth', 'candle-width', undefined),
      wickWidth: this.getOption('wickWidth', 'wick-width', 1.75) ?? 1.75,
      borderRadius: this.getOption('borderRadius', 'border-radius', 2) ?? 2,
      padding: this.getOption('padding', 'padding', 0.32) ?? 0.32,
      hollowUp: this.hollowUp,
      min: this.getOption('min', 'min', undefined),
      max: this.getOption('max', 'max', undefined),
      xTitle: this.getOption('xTitle', 'x-title', undefined),
      yTitle: this.getOption('yTitle', 'y-title', undefined),
      setupThresholds: (renderCtx) => this.setupMarkersAndThresholds(renderCtx),
      recordThresholdItem: (item, evaluation) =>
        this._recordMatchedThresholdItem?.(item, evaluation)
    });

    ctx.state.model = model;
    ctx.state.candles = model.candles;
  }

  protected getLayerRenderers(): Record<
    string,
    (ctx: ChartRenderContext<CandlestickDatum[]>) => void
  > {
    return {
      grid: (ctx) =>
        renderCartesianGrid(ctx, {
          enableX: false,
          enableY: true
        }),
      axes: (ctx) => {
        const model = ctx.state.model as CandlestickChartModel;
        const targetCount = Math.max(2, Math.floor(ctx.innerWidth / 52));
        const tickCount = Math.min(model.candles.length, ctx.scaleConfig.x.tickCount ?? targetCount);
        // The band scale returns every period. Sample its domain before creating any SVG ticks.
        const xTickValues = model.candles.length > tickCount
          ? Array.from({ length: tickCount }, (_, index) => {
              const periodIndex = Math.round(index * (model.candles.length - 1) / Math.max(1, tickCount - 1));
              return model.candles[periodIndex].id;
            })
          : undefined;
        renderCartesianAxes(ctx, {
          xTickValues,
          xTitle: model.xTitle,
          yTitle: model.yTitle,
          xFormat: (v) => model.displayLabels.get(String(v)) ?? String(v)
        });
      },
      candles: (ctx) =>
        renderCandlestickCandlesLayer(
          ctx.state.model as CandlestickChartModel,
          ctx
        ),
      legends: (ctx) =>
        renderCandlestickLegendsLayer(
          ctx.state.model as CandlestickChartModel,
          ctx
        )
    };
  }
}
