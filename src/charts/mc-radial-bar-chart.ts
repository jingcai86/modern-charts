import { MCBaseChart } from '../core/base-chart';
import type {
  ChartMargin,
  ChartRenderContext,
  RadialBarChartLayerItems,
  RadialBarGroup,
  RadialBarGroupMode
} from '../core/types';
import {
  computeRadialBarChartModel,
  type RadialBarChartModel
} from '../models/radial-bar.model';
import {
  renderRadialBarBarsLayer,
  renderRadialBarGridLayer,
  renderRadialBarLabelsLayer,
  renderRadialBarLegendsLayer,
  renderRadialBarTracksLayer
} from '../presentation/layers/radial-bar.layers';

/**
 * `<mc-radial-bar-chart>` Orchestrator Web Component.
 * Compares categorical values as arcs in concentric rings on a common value scale,
 * inspired by Nivo's Radial Bar chart. Supports single-series, stacked, and grouped
 * layouts, full-sweep background tracks, radial & circular grids, outer value ticks,
 * interactive legend hover/toggle, tooltips, ARIA keyboard navigation, selection,
 * viewport zoom/pan, CSV export, and keyed transitions.
 */
export class MCRadialBarChart extends MCBaseChart<
  RadialBarGroup[],
  RadialBarChartLayerItems
> {
  static observedAttributes = [
    ...MCBaseChart.baseObservedAttributes,
    'start-angle',
    'end-angle',
    'inner-radius',
    'padding',
    'pad-angle',
    'corner-radius',
    'group-mode',
    'max-value',
    'enable-tracks',
    'track-color',
    'track-opacity',
    'enable-radial-grid',
    'enable-circular-grid',
    'enable-labels',
    'enable-value-ticks'
  ];

  #hiddenSeries = new Set<string>();

  get chartType(): string {
    return 'radial-bar';
  }

  get defaultLayers(): string[] {
    return ['grid', 'tracks', 'bars', 'labels', 'legends'];
  }

  protected override get retainedItemLayer(): string {
    return 'bars';
  }

  protected getDefaultMargin(): ChartMargin {
    return { top: 20, right: 44, bottom: 20, left: 44 };
  }

  get groupMode(): RadialBarGroupMode {
    const val = this.getOption('groupMode', 'group-mode', 'stacked');
    return val === 'grouped' ? 'grouped' : 'stacked';
  }
  set groupMode(val: RadialBarGroupMode) {
    this._config.groupMode = val === 'grouped' ? 'grouped' : 'stacked';
    this.setAttribute('group-mode', this._config.groupMode);
  }

  get hiddenSeries(): string[] {
    return Array.from(this.#hiddenSeries);
  }

  public toggleSeries(seriesId: string): boolean {
    if (!seriesId) return false;
    let isVisible: boolean;
    if (this.#hiddenSeries.has(seriesId)) {
      this.#hiddenSeries.delete(seriesId);
      isVisible = true;
    } else {
      this.#hiddenSeries.add(seriesId);
      isVisible = false;
    }
    this.render();
    return isVisible;
  }

  public showAllSeries(): void {
    if (this.#hiddenSeries.size === 0) return;
    this.#hiddenSeries.clear();
    this.render();
  }

  protected override hasPlottableData(data: RadialBarGroup[] | null): boolean {
    if (!Array.isArray(data) || data.length === 0) return false;
    return data.some(
      (group) =>
        group != null &&
        typeof group === 'object' &&
        Array.isArray(group.data) &&
        group.data.some(
          (d) =>
            d != null &&
            typeof d === 'object' &&
            Number.isFinite(Number(d.y)) &&
            Number(d.y) > 0
        )
    );
  }

  protected prepareContext(ctx: ChartRenderContext<RadialBarGroup[]>): void {
    const rawMax: unknown = this.getOption('maxValue', 'max-value', 'auto');
    const maxValue: number | 'auto' =
      rawMax === 'auto' || rawMax === undefined || rawMax === ''
        ? 'auto'
        : Number.isFinite(Number(rawMax)) && Number(rawMax) > 0
        ? Number(rawMax)
        : 'auto';

    // Prune hidden series keys that no longer exist in current data
    const presentKeys = new Set<string>();
    if (Array.isArray(ctx.data)) {
      for (const group of ctx.data) {
        if (!group || !Array.isArray(group.data)) continue;
        for (const datum of group.data) {
          if (datum?.x) presentKeys.add(String(datum.x));
        }
      }
    }
    for (const key of Array.from(this.#hiddenSeries)) {
      if (!presentKeys.has(key)) this.#hiddenSeries.delete(key);
    }

    const model = computeRadialBarChartModel(ctx, {
      startAngle: this.getOption('startAngle', 'start-angle', 0) ?? 0,
      endAngle: this.getOption('endAngle', 'end-angle', 270) ?? 270,
      innerRadius: this.getOption('innerRadius', 'inner-radius', 0.3) ?? 0.3,
      padding: this.getOption('padding', 'padding', 0.28) ?? 0.28,
      padAngle: this.getOption('padAngle', 'pad-angle', 1) ?? 1,
      cornerRadius: this.getOption('cornerRadius', 'corner-radius', 3) ?? 3,
      groupMode: this.groupMode,
      maxValue,
      enableTracks:
        this.getOption('enableTracks', 'enable-tracks', true) !== false,
      trackColor: this.getOption('trackColor', 'track-color'),
      trackOpacity: this.getOption('trackOpacity', 'track-opacity'),
      enableRadialGrid:
        this.getOption('enableRadialGrid', 'enable-radial-grid', true) !==
        false,
      enableCircularGrid:
        this.getOption('enableCircularGrid', 'enable-circular-grid', true) !==
        false,
      enableLabels:
        this.getOption('enableLabels', 'enable-labels', true) !== false,
      enableValueTicks:
        this.getOption('enableValueTicks', 'enable-value-ticks', true) !==
        false,
      hiddenSeries: this.#hiddenSeries
    });

    ctx.state.model = model;
    ctx.state.arcs = model.arcs;
    ctx.state.rings = model.rings;
    ctx.state.tracks = model.tracks;
  }

  protected getLayerRenderers(): Record<
    string,
    (ctx: ChartRenderContext<RadialBarGroup[]>) => void
  > {
    return {
      grid: (ctx) =>
        renderRadialBarGridLayer(ctx.state.model as RadialBarChartModel, ctx),
      tracks: (ctx) =>
        renderRadialBarTracksLayer(ctx.state.model as RadialBarChartModel, ctx),
      bars: (ctx) =>
        renderRadialBarBarsLayer(ctx.state.model as RadialBarChartModel, ctx),
      labels: (ctx) =>
        renderRadialBarLabelsLayer(ctx.state.model as RadialBarChartModel, ctx),
      legends: (ctx) =>
        renderRadialBarLegendsLayer(
          ctx.state.model as RadialBarChartModel,
          ctx,
          (seriesId) => {
            this.toggleSeries(seriesId);
          }
        )
    };
  }
}
