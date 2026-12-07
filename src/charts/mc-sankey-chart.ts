import { MCBaseChart } from '../core/base-chart';
import { loadWebGLRendererChunk } from '../core/webgl-loader';
import type { WebGLSankeyRenderOptions } from '../core/webgl-renderer.types';
import type {
  ChartMargin,
  ChartRenderContext,
  SankeyAlign,
  SankeyChartLayerItems,
  SankeyData,
  SankeyFocusMode
} from '../core/types';
import {
  computeSankeyChartModel,
  type SankeyChartModel
} from '../models/sankey.model';
import {
  renderSankeyLabelsLayer,
  renderSankeyLegendsLayer,
  renderSankeyLinksLayer,
  renderSankeyNodesLayer
} from '../presentation/layers/sankey.layers';

/**
 * `<mc-sankey-chart>` Orchestrator Web Component.
 * Wires the pure `computeSankeyChartModel` Model Layer with the dumb presentation layers.
 */
export class MCSankeyChart extends MCBaseChart<
  SankeyData,
  SankeyChartLayerItems
> {
  static observedAttributes = [
    ...MCBaseChart.baseObservedAttributes,
    'layout',
    'align',
    'node-width',
    'node-padding',
    'border-radius',
    'curveness',
    'focus-mode',
    'link-opacity',
    'enable-labels'
  ];

  get chartType(): string {
    return 'sankey';
  }

  get defaultLayers(): string[] {
    return ['links', 'nodes', 'labels', 'legends'];
  }

  protected override get retainedItemLayers(): readonly string[] {
    return ['links', 'nodes'];
  }

  protected override get supportsWebGL(): boolean {
    const options = this._chartState.__sankeyWebglOptions as WebGLSankeyRenderOptions | undefined;
    return !options || options.renderLinks || options.renderNodes;
  }

  protected override getWebGLItemCount(
    ctx: ChartRenderContext<SankeyData>
  ): number {
    const model = ctx.state.model as SankeyChartModel | undefined;
    const { renderLinks, renderNodes } = ctx.state.__sankeyWebglOptions as WebGLSankeyRenderOptions;
    if (!model) return 0;
    return (renderNodes ? model.nodes.length : 0) + (renderLinks ? model.links.length : 0);
  }

  protected override loadWebGLRenderer(): Promise<void> | undefined {
    return loadWebGLRendererChunk();
  }

  protected getDefaultMargin(): ChartMargin {
    const view = this.resolveViewConfig();
    const hasBottomControls = Boolean(
      view.showControls && (view.zoomable || view.pannable)
    );
    return { top: 36, right: 36, bottom: hasBottomControls ? 38 : 18, left: 36 };
  }

  get layout(): 'horizontal' | 'vertical' {
    const val = this.getOption('layout', 'layout', 'horizontal');
    return val === 'vertical' ? 'vertical' : 'horizontal';
  }
  set layout(val: 'horizontal' | 'vertical') {
    this._config.layout = val;
    this.setAttribute('layout', val);
  }

  get align(): SankeyAlign {
    return (
      (this.getOption('align', 'align', 'justify') as SankeyAlign) || 'justify'
    );
  }
  set align(val: SankeyAlign) {
    this._config.align = val;
    this.setAttribute('align', val);
  }

  protected override hasPlottableData(data: SankeyData | null): boolean {
    if (!data || typeof data !== 'object') return false;
    const hasNodes = Array.isArray(data.nodes) && data.nodes.length > 0;
    const hasLinks = Array.isArray(data.links) && data.links.length > 0;
    return hasNodes || hasLinks;
  }

  protected prepareContext(ctx: ChartRenderContext<SankeyData>): void {
    const model = computeSankeyChartModel(ctx, {
      layout: this.layout,
      align: this.align,
      nodeWidth: this.getOption('nodeWidth', 'node-width', 18) ?? 18,
      nodePadding: this.getOption('nodePadding', 'node-padding', 16) ?? 16,
      borderRadius: this.getOption('borderRadius', 'border-radius', 4) ?? 4,
      curveness: this.getOption('curveness', 'curveness', 0.5) ?? 0.5,
      focusMode:
        (this.getOption(
          'focusMode',
          'focus-mode',
          'adjacency'
        ) as SankeyFocusMode) ?? 'adjacency',
      linkOpacity: this.getOption('linkOpacity', 'link-opacity', 0.42) ?? 0.42,
      enableLabels:
        this.getOption('enableLabels', 'enable-labels', true) !== false
    });
    ctx.state.model = model;
    ctx.state.nodes = model.nodes;
    ctx.state.links = model.links;
    ctx.state.__sankeyWebglRendered = null;
    const layers = this.getResolvedLayerSequence();
    const links = layers.findIndex(layer => layer.builtIn && layer.name === 'links');
    const nodes = layers.findIndex(layer => layer.builtIn && layer.name === 'nodes');
    ctx.state.__sankeyWebglOptions = {
      renderLinks: links >= 0,
      renderNodes: nodes >= 0,
      linksOnTop: links > nodes
    } satisfies WebGLSankeyRenderOptions;
  }

  protected getLayerRenderers(): Record<
    string,
    (ctx: ChartRenderContext<SankeyData>) => void
  > {
    return {
      links: (ctx) =>
        renderSankeyLinksLayer(
          ctx.state.model as SankeyChartModel,
          ctx,
          this.shadowRoot?.querySelector('.mc-chart-defs')
        ),
      nodes: (ctx) =>
        renderSankeyNodesLayer(ctx.state.model as SankeyChartModel, ctx),
      labels: (ctx) =>
        renderSankeyLabelsLayer(ctx.state.model as SankeyChartModel, ctx),
      legends: (ctx) =>
        renderSankeyLegendsLayer(ctx.state.model as SankeyChartModel, ctx)
    };
  }
}
