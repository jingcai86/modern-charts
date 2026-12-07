import { MCBaseChart } from '../core/base-chart';
import type {
  ChartRenderContext,
  CirclePackingChartLayerItems,
  CirclePackingColorBy,
  HierarchyNode
} from '../core/types';
import {
  computeCirclePackingChartModel,
  type CirclePackingChartModel
} from '../models/circle-packing.model';
import {
  renderCirclePackingCirclesLayer,
  renderCirclePackingLabelsLayer,
  renderCirclePackingLegendsLayer
} from '../presentation/layers/circle-packing.layers';

/**
 * `<mc-circle-packing-chart>` Orchestrator Web Component.
 * Wires the pure `computeCirclePackingChartModel` Model Layer with the dumb presentation layers.
 */
export class MCCirclePackingChart extends MCBaseChart<
  HierarchyNode,
  CirclePackingChartLayerItems
> {
  static observedAttributes = [
    ...MCBaseChart.baseObservedAttributes,
    'padding',
    'leaves-only',
    'color-by',
    'inherit-color-from-parent',
    'node-opacity',
    'min-radius-for-label',
    'enable-labels',
    'interactive-drilldown'
  ];

  #focusPath: string[] = [];
  #focusPathKey: string | undefined;

  get chartType(): string {
    return 'circle-packing';
  }

  get defaultLayers(): string[] {
    return ['circles', 'labels', 'legends'];
  }

  protected override get retainedItemLayer(): string {
    return 'circles';
  }

  public get focusPath(): string[] {
    return [...this.#focusPath];
  }

  public set focusPath(path: string[]) {
    this.focusGroup(path);
  }

  public focusGroup(path: string[]): void {
    this.#focusPath = Array.isArray(path) ? path.map(String) : [];
    this.#focusPathKey = undefined;
    this.render();
  }

  public override zoomOut(factor?: number): void {
    if (factor === undefined && this.#focusPath.length > 0) {
      this.#stepOut();
      return;
    }
    super.zoomOut(factor);
  }

  #stepOut(): void {
    this.#focusPath = this.#focusPath.slice(0, -1);
    this.#focusPathKey = this.#focusPathKey?.split('/').slice(0, -1).join('/') || undefined;
    this.render();
  }

  public resetDrilldown(): void {
    this.focusGroup([]);
  }

  public resetZoomFocus(): void {
    this.resetDrilldown();
  }

  protected override hasPlottableData(data: HierarchyNode | null): boolean {
    if (!data || typeof data !== 'object') return false;
    const hasPositiveLeaf = (node: HierarchyNode): boolean => {
      if (Array.isArray(node.children) && node.children.length > 0) {
        return node.children.some((c) => c && hasPositiveLeaf(c));
      }
      return Number.isFinite(Number(node.value)) && Number(node.value) > 0;
    };
    return hasPositiveLeaf(data);
  }

  protected prepareContext(ctx: ChartRenderContext<HierarchyNode>): void {
    const rawColorBy = this.getOption('colorBy', 'color-by', undefined) as
      | CirclePackingColorBy
      | 'parent'
      | 'name'
      | undefined;
    const model = computeCirclePackingChartModel(ctx, {
      focusPath: this.#focusPath,
      focusPathKey: this.#focusPathKey,
      padding: this.getOption('padding', 'padding', 4) ?? 4,
      leavesOnly: Boolean(this.getOption('leavesOnly', 'leaves-only', false)),
      colorBy: rawColorBy,
      inheritColorFromParent:
        this.getOption(
          'inheritColorFromParent',
          'inherit-color-from-parent',
          true
        ) !== false,
      nodeOpacity: this.getOption('nodeOpacity', 'node-opacity', 0.9) ?? 0.9,
      minRadiusForLabel:
        this.getOption('minRadiusForLabel', 'min-radius-for-label', 20) ?? 20,
      enableLabels:
        this.getOption('enableLabels', 'enable-labels', true) !== false,
      interactiveDrilldown:
        this.getOption(
          'interactiveDrilldown',
          'interactive-drilldown',
          true
        ) !== false
    });
    this.#focusPath = model.focusPath;
    this.#focusPathKey = model.focusPathKey;
    ctx.state.model = model;
    ctx.state.nodes = model.nodes;
  }

  protected getLayerRenderers(): Record<
    string,
    (ctx: ChartRenderContext<HierarchyNode>) => void
  > {
    return {
      circles: (ctx) =>
        renderCirclePackingCirclesLayer(
          ctx.state.model as CirclePackingChartModel,
          ctx,
          (nextPath, pathKey) => {
            this.#focusPath = [...nextPath];
            this.#focusPathKey = pathKey;
            this.render();
          },
          () => this.#stepOut()
        ),
      labels: (ctx) =>
        renderCirclePackingLabelsLayer(
          ctx.state.model as CirclePackingChartModel,
          ctx
        ),
      legends: (ctx) =>
        renderCirclePackingLegendsLayer(
          ctx.state.model as CirclePackingChartModel,
          ctx
        )
    };
  }
}
