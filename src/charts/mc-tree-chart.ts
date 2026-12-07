import { MCBaseChart } from '../core/base-chart';
import type {
  ChartMargin,
  ChartRenderContext,
  TooltipPositionMode,
  TreeChartLayerItems,
  TreeEdgeShape,
  TreeFocusMode,
  TreeLayout,
  TreeNode,
  TreeOrient,
  TreeToggleDetail
} from '../core/types';
import {
  computeTreeChartModel,
  type ComputedTreeNodeModel,
  type TreeChartModel
} from '../models/tree.model';
import {
  renderTreeLabelsLayer,
  renderTreeLegendsLayer,
  renderTreeLinksLayer,
  renderTreeNodesLayer
} from '../presentation/layers/tree.layers';

/**
 * `<mc-tree-chart>` Orchestrator Web Component.
 * Apache ECharts-style hierarchical node-link tree chart supporting
 * horizontal, vertical, and radial layouts, branch expand/collapse with
 * configurable initial depth, shared themes, tooltips, and unified node events.
 */
export class MCTreeChart extends MCBaseChart<TreeNode, TreeChartLayerItems> {
  static observedAttributes = [
    ...MCBaseChart.baseObservedAttributes,
    'layout',
    'orient',
    'edge-shape',
    'edge-fork-position',
    'initial-tree-depth',
    'expand-and-collapse',
    'node-size',
    'link-width',
    'link-opacity',
    'curveness',
    'inherit-color-from-parent',
    'focus-mode',
    'enable-labels'
  ];

  #expandedOverrides = new Map<string, boolean>();
  #lastInitialTreeDepth: number | undefined;
  #lastModel: TreeChartModel | undefined;

  get chartType(): string {
    return 'tree';
  }

  get defaultLayers(): string[] {
    return ['links', 'nodes', 'labels', 'legends'];
  }

  protected override get retainedItemLayers(): readonly string[] {
    return ['links', 'nodes'];
  }

  protected override getDefaultTooltipPosition(): TooltipPositionMode {
    return 'item';
  }

  protected getDefaultMargin(): ChartMargin {
    const view = this.resolveViewConfig();
    const hasBottomControls = Boolean(
      view.showControls && (view.zoomable || view.pannable)
    );
    return { top: 36, right: 24, bottom: hasBottomControls ? 38 : 16, left: 24 };
  }

  get layout(): TreeLayout {
    const val = this.getOption('layout', 'layout', 'horizontal');
    return val === 'vertical' || val === 'radial' ? val : 'horizontal';
  }
  set layout(val: TreeLayout) {
    this._config.layout = val;
    this.setAttribute('layout', val);
  }

  get orient(): TreeOrient | undefined {
    const val = this.getOption('orient', 'orient', undefined);
    if (val === 'LR' || val === 'RL' || val === 'TB' || val === 'BT') return val;
    return undefined;
  }
  set orient(val: TreeOrient | undefined) {
    this._config.orient = val;
    if (val) this.setAttribute('orient', val);
    else this.removeAttribute('orient');
  }

  get edgeShape(): TreeEdgeShape {
    return this.getOption('edgeShape', 'edge-shape', 'curve') === 'polyline'
      ? 'polyline'
      : 'curve';
  }
  set edgeShape(val: TreeEdgeShape) {
    this._config.edgeShape = val;
    this.setAttribute('edge-shape', val);
  }

  get initialTreeDepth(): number {
    const raw = this.getOption('initialTreeDepth', 'initial-tree-depth', 2);
    return Number.isFinite(Number(raw)) ? Math.floor(Number(raw)) : 2;
  }
  set initialTreeDepth(val: number) {
    this._config.initialTreeDepth = val;
    this.setAttribute('initial-tree-depth', String(val));
  }

  get expandAndCollapse(): boolean {
    return (
      this.getOption('expandAndCollapse', 'expand-and-collapse', true) !== false
    );
  }
  set expandAndCollapse(val: boolean) {
    this._config.expandAndCollapse = val;
    this.setAttribute('expand-and-collapse', String(val));
  }

  /** Expands a branch node by path key (`'Root/Branch'`) or path segments (`['Root', 'Branch']`). */
  public expandNode(pathOrKey: string | readonly string[]): void {
    const key = this.#resolveBranchKey(pathOrKey);
    if (!key) return;
    this.#expandedOverrides.set(key, true);
    this.render();
  }

  /** Collapses a branch node by path key (`'Root/Branch'`) or path segments (`['Root', 'Branch']`). */
  public collapseNode(pathOrKey: string | readonly string[]): void {
    const key = this.#resolveBranchKey(pathOrKey);
    if (!key) return;
    this.#expandedOverrides.set(key, false);
    this.render();
  }

  /** Toggles expansion state of a branch node by path key, segment array, or node name. */
  public toggleNode(pathOrKey: string | readonly string[]): void {
    const key = this.#resolveBranchKey(pathOrKey);
    if (!key) return;
    const isCurrentlyCollapsed =
      this.#lastModel?.collapsedBranchKeys.includes(key) ?? false;
    this.#expandedOverrides.set(key, isCurrentlyCollapsed);
    this.render();
  }

  /** Expands every branch in the hierarchy. */
  public expandAll(): void {
    const keys = this.#lastModel?.allBranchKeys ?? [];
    for (const key of keys) {
      this.#expandedOverrides.set(key, true);
    }
    this.render();
  }

  /** Collapses every branch below the root (or root itself when `includeRoot` is true). */
  public collapseAll(includeRoot = false): void {
    const keys = this.#lastModel?.allBranchKeys ?? [];
    keys.forEach((key, index) => {
      if (index === 0 && !includeRoot) {
        this.#expandedOverrides.set(key, true);
      } else {
        this.#expandedOverrides.set(key, false);
      }
    });
    this.render();
  }

  /** Clears interactive expand/collapse overrides and restores `initialTreeDepth`. */
  public resetExpansion(): void {
    this.#expandedOverrides.clear();
    this.render();
  }

  /** Returns the currently expanded branch path keys. */
  public getExpandedPaths(): string[] {
    return [...(this.#lastModel?.expandedBranchKeys ?? [])];
  }

  /** Returns the currently collapsed branch path keys. */
  public getCollapsedPaths(): string[] {
    return [...(this.#lastModel?.collapsedBranchKeys ?? [])];
  }

  #resolveBranchKey(pathOrKey: string | readonly string[]): string | undefined {
    const rawKey = Array.isArray(pathOrKey)
      ? pathOrKey.join('/')
      : String(pathOrKey ?? '').trim();
    if (!rawKey) return undefined;
    const allKeys = this.#lastModel?.allBranchKeys ?? [];
    if (allKeys.includes(rawKey)) return rawKey;
    // Allow shorthand lookup by trailing segment name (e.g. 'Platform') when unambiguous
    const suffixMatch = allKeys.find(
      (candidate) => candidate === rawKey || candidate.endsWith(`/${rawKey}`)
    );
    return suffixMatch ?? rawKey;
  }

  #handleToggleNode(node: ComputedTreeNodeModel): void {
    if (!node.hasChildren) return;
    const nextExpanded = node.collapsed;
    this.#expandedOverrides.set(node.pathKey, nextExpanded);
    const detail: TreeToggleDetail = {
      id: node.id,
      name: node.name,
      breadcrumb: node.breadcrumb,
      pathNames: [...node.pathNames],
      depth: node.depth,
      collapsed: !nextExpanded,
      childCount: node.childCount,
      descendantCount: node.descendantCount
    };
    this.dispatchEvent(
      new CustomEvent<TreeToggleDetail>('mc-tree-toggle', {
        bubbles: true,
        composed: true,
        detail
      })
    );
    this.render();
  }

  protected override hasPlottableData(data: TreeNode | null): boolean {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
    const hasName = typeof data.name === 'string' && data.name.trim().length > 0;
    const hasChildren =
      Array.isArray(data.children) &&
      data.children.some((c) => Boolean(c && typeof c === 'object'));
    return hasName || hasChildren;
  }

  protected prepareContext(ctx: ChartRenderContext<TreeNode>): void {
    const nextInitialDepth = this.initialTreeDepth;
    if (
      this.#lastInitialTreeDepth !== undefined &&
      this.#lastInitialTreeDepth !== nextInitialDepth
    ) {
      this.#expandedOverrides.clear();
    }
    this.#lastInitialTreeDepth = nextInitialDepth;

    const model = computeTreeChartModel(ctx, {
      layout: this.layout,
      orient: this.orient,
      edgeShape: this.edgeShape,
      edgeForkPosition:
        this.getOption('edgeForkPosition', 'edge-fork-position', 0.5) ?? 0.5,
      initialTreeDepth: nextInitialDepth,
      expandAndCollapse: this.expandAndCollapse,
      nodeSize: this.getOption('nodeSize', 'node-size', 10) ?? 10,
      linkWidth: this.getOption('linkWidth', 'link-width', 1.75) ?? 1.75,
      linkOpacity: this.getOption('linkOpacity', 'link-opacity', 0.65) ?? 0.65,
      curveness: this.getOption('curveness', 'curveness', 0.5) ?? 0.5,
      inheritColorFromParent:
        this.getOption(
          'inheritColorFromParent',
          'inherit-color-from-parent',
          true
        ) !== false,
      focusMode:
        (this.getOption('focusMode', 'focus-mode', 'none') as TreeFocusMode) ??
        'none',
      enableLabels:
        this.getOption('enableLabels', 'enable-labels', true) !== false,
      expandedOverrides: this.#expandedOverrides
    });

    this.#lastModel = model;
    ctx.state.model = model;
    ctx.state.nodes = model.nodes;
    ctx.state.links = model.links;
  }

  protected getLayerRenderers(): Record<
    string,
    (ctx: ChartRenderContext<TreeNode>) => void
  > {
    return {
      links: (ctx) =>
        renderTreeLinksLayer(ctx.state.model as TreeChartModel, ctx),
      nodes: (ctx) =>
        renderTreeNodesLayer(
          ctx.state.model as TreeChartModel,
          ctx,
          (node) => this.#handleToggleNode(node)
        ),
      labels: (ctx) =>
        renderTreeLabelsLayer(ctx.state.model as TreeChartModel, ctx),
      legends: (ctx) =>
        renderTreeLegendsLayer(ctx.state.model as TreeChartModel, ctx)
    };
  }
}
