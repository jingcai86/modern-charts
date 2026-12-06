import { MCBaseChart } from '../core/base-chart';
import type {
  ChartMargin,
  ChartRenderContext,
  ChordChartLayerItems,
  ChordData,
  ChordRibbonColorMode,
  ChordSortOrder
} from '../core/types';
import {
  computeChordChartModel,
  type ChordChartModel
} from '../models/chord.model';
import {
  renderChordArcsLayer,
  renderChordLabelsLayer,
  renderChordLegendsLayer,
  renderChordRibbonsLayer
} from '../presentation/layers/chord.layers';

/**
 * `<mc-chord-chart>` Orchestrator Web Component.
 * Wires the pure `computeChordChartModel` Model Layer with the dumb presentation layers.
 */
export class MCChordChart extends MCBaseChart<ChordData, ChordChartLayerItems> {
  static observedAttributes = [
    ...MCBaseChart.baseObservedAttributes,
    'pad-angle',
    'inner-radius-ratio',
    'inner-radius-offset',
    'ribbon-opacity',
    'active-ribbon-opacity',
    'inactive-ribbon-opacity',
    'ribbon-color-mode',
    'directed',
    'sort-groups',
    'arc-border-width',
    'enable-labels'
  ];

  get chartType(): string {
    return 'chord';
  }

  get defaultLayers(): string[] {
    return ['ribbons', 'arcs', 'labels', 'legends'];
  }

  protected override get retainedItemLayers(): readonly string[] {
    return ['ribbons', 'arcs'];
  }

  protected getDefaultMargin(): ChartMargin {
    return { top: 36, right: 80, bottom: 58, left: 80 };
  }

  get directed(): boolean {
    return Boolean(this.getOption('directed', 'directed', false));
  }
  set directed(val: boolean) {
    this._config.directed = Boolean(val);
    if (val) this.setAttribute('directed', 'true');
    else this.removeAttribute('directed');
  }

  get ribbonColorMode(): ChordRibbonColorMode {
    const val = this.getOption('ribbonColorMode', 'ribbon-color-mode', 'gradient');
    return val === 'source' || val === 'target' ? val : 'gradient';
  }
  set ribbonColorMode(val: ChordRibbonColorMode) {
    this._config.ribbonColorMode = val;
    this.setAttribute('ribbon-color-mode', val);
  }

  get sortGroups(): ChordSortOrder {
    const val = this.getOption('sortGroups', 'sort-groups', 'none');
    return val === 'asc' || val === 'desc' ? val : 'none';
  }
  set sortGroups(val: ChordSortOrder) {
    this._config.sortGroups = val;
    this.setAttribute('sort-groups', val);
  }

  protected override hasPlottableData(data: ChordData | null): boolean {
    if (!data || typeof data !== 'object') return false;
    if (!Array.isArray(data.keys) || data.keys.length === 0) return false;
    if (!Array.isArray(data.matrix) || data.matrix.length === 0) return false;
    for (let i = 0; i < data.keys.length; i++) {
      const row = data.matrix[i];
      if (!Array.isArray(row)) continue;
      for (let j = 0; j < data.keys.length; j++) {
        const v = Number(row[j]);
        if (Number.isFinite(v) && v > 0) return true;
      }
    }
    return false;
  }

  protected prepareContext(ctx: ChartRenderContext<ChordData>): void {
    const model = computeChordChartModel(ctx, {
      padAngle: this.getOption('padAngle', 'pad-angle', 0.04) ?? 0.04,
      innerRadiusRatio:
        this.getOption('innerRadiusRatio', 'inner-radius-ratio', 0.88) ?? 0.88,
      innerRadiusOffset:
        this.getOption('innerRadiusOffset', 'inner-radius-offset', 0.02) ?? 0.02,
      ribbonOpacity:
        this.getOption('ribbonOpacity', 'ribbon-opacity', 0.55) ?? 0.55,
      activeRibbonOpacity:
        this.getOption('activeRibbonOpacity', 'active-ribbon-opacity', 0.85) ??
        0.85,
      inactiveRibbonOpacity:
        this.getOption(
          'inactiveRibbonOpacity',
          'inactive-ribbon-opacity',
          0.12
        ) ?? 0.12,
      ribbonColorMode: this.ribbonColorMode,
      directed: this.directed,
      sortGroups: this.sortGroups,
      arcBorderWidth:
        this.getOption('arcBorderWidth', 'arc-border-width', 1) ?? 1,
      enableLabels:
        this.getOption('enableLabels', 'enable-labels', true) !== false
    });
    ctx.state.model = model;
    ctx.state.arcs = model.arcs;
    ctx.state.ribbons = model.ribbons;
  }

  protected getLayerRenderers(): Record<
    string,
    (ctx: ChartRenderContext<ChordData>) => void
  > {
    return {
      ribbons: (ctx) =>
        renderChordRibbonsLayer(
          ctx.state.model as ChordChartModel,
          ctx,
          this.shadowRoot?.querySelector('.mc-chart-defs')
        ),
      arcs: (ctx) =>
        renderChordArcsLayer(ctx.state.model as ChordChartModel, ctx),
      labels: (ctx) =>
        renderChordLabelsLayer(ctx.state.model as ChordChartModel, ctx),
      legends: (ctx) =>
        renderChordLegendsLayer(ctx.state.model as ChordChartModel, ctx)
    };
  }
}
