import type * as d3 from 'd3';
import type { TooltipConfig, TooltipInput } from '../components/mc-tooltip.types';
import type { AnimationConfig, ItemAnimationSpec } from './animation-engine.types';
import type { AriaConfig, AriaItemDescriptor } from './aria-engine.types';
import type { ChartConfig } from './base-chart.types';
import type { ChartMargin } from './chart-layout.types';
import type { ViewConfig } from './chart-view-controller.types';
import type { ChartEventTargetRegistration } from './event-engine.types';
import type { WebGLSelectionItem } from './webgl-selection.types';
import type { ChartI18n } from './i18n';
import type { LabelDescriptor } from './label-engine.types';
import type { MeasuredLabel } from './label-measure.types';
import type { LegendItem, ResolvedLegendConfig } from './legend-engine.types';
import type {
  ResolvedMarker,
  ThresholdContextInfo,
  ThresholdEvaluationResult
} from './marker-engine.types';
import type { FillMatchContext } from './pattern-engine.types';
import type { ScaleConfig } from './scales/axis.types';
import type { ChartTheme } from './theme.types';
import type {
  ActiveChartRenderer,
  WebGLChartSurface,
  WebGLViewportTransform
} from './webgl-renderer.types';

export interface ChartRenderContext<TData = unknown> {
  /** Resolved internationalization shared by built-in and custom render layers. */
  i18n: ChartI18n;
  chartType: string;
  config: ChartConfig<TData>;
  data: TData;
  width: number;
  height: number;
  innerWidth: number;
  innerHeight: number;
  margin: ChartMargin;
  theme: ChartTheme;
  scaleConfig: ScaleConfig;
  viewConfig: ViewConfig;
  animationConfig: AnimationConfig;
  ariaConfig: AriaConfig;
  /** Effective interactivity state (`false` renders a fully static chart with zero listeners/tooltips). */
  isInteractive: boolean;
  /** Whether interactive item selection is currently enabled on this chart. */
  isSelectionEnabled?: boolean;
  /** Active data-mark renderer for this render pass (`'svg'` or `'webgl'`). */
  renderer?: ActiveChartRenderer;
  /** Active WebGL2 surface when `renderer === 'webgl'`. */
  webgl?: WebGLChartSurface;
  /** Current viewport zoom/pan transform (`{ k, x, y }`). */
  getViewportTransform?: () => WebGLViewportTransform;
  legendConfig: ResolvedLegendConfig;
  /** Resolved marker lines and marker areas with pixel positions and matched threshold items */
  markers: ResolvedMarker[];
  /** Threshold evaluation state and helpers passed to both built-in layers and client custom layers */
  thresholds: ThresholdContextInfo;
  xScale?: any;
  yScale?: any;
  colorScale: (key: string | number) => string;
  svg: SVGSVGElement;
  rootGroup: SVGGElement;
  layerGroup: SVGGElement;
  d3: typeof d3;
  renderLabel: (
    parent: SVGElement,
    descriptor: LabelDescriptor
  ) => SVGGElement | null;
  measureText: (
    text: string,
    options?: Partial<LabelDescriptor>
  ) => MeasuredLabel;
  decorateAriaItem: (
    element: SVGElement,
    descriptor: AriaItemDescriptor,
    options?: {
      /** A shared keyboard target without a persistent item element. */
      virtual?: boolean;
      navigateRelative?: (delta: number | 'first' | 'last') => void;
    }
  ) => SVGElement;
  /** Adds a model-backed item to the accessible data table without creating a DOM mark. */
  registerVirtualAriaItem?: (descriptor: AriaItemDescriptor) => void;
  animateItem: (
    element: SVGElement,
    spec: ItemAnimationSpec
  ) => void;
  /**
   * Registers an SVG element with the Unified Event System so any pointer, mouse,
   * click, focus, or keyboard interaction resolves to the target and carries its
   * associated data payload.
   */
  registerEventTarget: <TEventData = any>(
    element: Element,
    registration: ChartEventTargetRegistration<TEventData>
  ) => Element;
  /**
   * Registers a dynamic pointer-based event target resolver on an SVG hit-capture element
   * (used by WebGL layers so unified `mc-*` events and callbacks resolve to virtual items).
   */
  registerEventTargetResolver?: (
    element: Element,
    resolver: (nativeEvent: Event) => ChartEventTargetRegistration | null
  ) => Element;
  /** Registers a selectable GPU mark when item selection is enabled. */
  registerWebGLSelectionItem?: (id: string, item: WebGLSelectionItem) => void;
  evaluateThresholds: (
    value: number,
    datum?: any,
    axis?: 'x' | 'y',
    defaultColor?: string
  ) => ThresholdEvaluationResult;
  showTooltip: (
    content: TooltipInput,
    clientX: number,
    clientY: number,
    overrideConfig?: TooltipConfig<any>
  ) => void;
  hideTooltip: () => void;
  showLegendTooltip: (
    content: TooltipInput<LegendItem>,
    clientX: number,
    clientY: number
  ) => void;
  hideLegendTooltip: () => void;
  /** Resolves a configured pattern/gradient `url(#scopedId)` for a chart item or legend swatch, falling back to `matchCtx.color`. */
  resolveFill: (matchCtx: FillMatchContext) => string;
  /** Resolves a def ID or `url(#id)` string (e.g. from marker threshold styles) into a chart-scoped `url(#mc-def-...)`. */
  resolveDefUrl: (raw: string | undefined, baseColor: string) => string | undefined;
  state: Record<string, any>;
}

export type CustomLayerRenderer<TData = unknown> = (
  ctx: ChartRenderContext<TData>
) => SVGElement | string | void;

export type LayerInput<TData = unknown> =
  | string
  | CustomLayerRenderer<TData>
  | {
      name: string;
      render: CustomLayerRenderer<TData>;
    };

/** Computed item paired with its rendered SVG mark and wrapper group for a built-in layer. */
export interface RenderedLayerItem<
  TItem = unknown,
  TMark extends SVGElement = SVGElement
> {
  /** Computed model item produced for this rendered mark. */
  readonly item: TItem;
  /** Primary rendered SVG mark element (ARIA, tooltip, event, and selection host when interactive). */
  readonly mark: TMark;
  /**
   * Wrapper `<g>` that owns keyed data-transition transforms for joined layers,
   * or the containing `<g>` (`ctx.layerGroup` or sub-group) for non-joined layers.
   */
  readonly group: SVGGElement;
  /** Zero-based index of this item within the active rendered items for the layer. */
  readonly index: number;
}

/** Context passed to a built-in layer extension callback immediately after the built-in layer renders. */
export interface BuiltInLayerExtensionContext<
  TData = unknown,
  TItem = unknown,
  TMark extends SVGElement = SVGElement
> extends ChartRenderContext<TData> {
  /** Name of the built-in layer being extended (e.g. `'bars'`, `'arcs'`, `'markers'`). */
  readonly layerName: string;
  /** Active computed items paired with their rendered SVG marks and groups (excludes exiting ghosts). */
  readonly items: readonly RenderedLayerItem<TItem, TMark>[];
}

export type BuiltInLayerExtension<
  TData = unknown,
  TItem = unknown,
  TMark extends SVGElement = SVGElement
> = (ctx: BuiltInLayerExtensionContext<TData, TItem, TMark>) => void;

export type LayerExtensionEntry<
  TData = unknown,
  TItem = unknown,
  TMark extends SVGElement = SVGElement
> =
  | BuiltInLayerExtension<TData, TItem, TMark>
  | readonly BuiltInLayerExtension<TData, TItem, TMark>[];

export type ChartLayerExtensions<
  TData = unknown,
  TLayers extends Record<string, any> = Record<string, any>
> = {
  [K in keyof TLayers]?: LayerExtensionEntry<TData, TLayers[K]>;
};

/** Computed item descriptor for a rendered Cartesian grid line (`grid` layer). */
export interface CartesianGridLineItem {
  readonly axis: 'x' | 'y';
  readonly value: unknown;
  readonly position: number;
}

/** Computed item descriptor for a rendered Cartesian axis tick (`axes` layer). */
export interface CartesianAxisTickItem {
  readonly axis: 'x' | 'y';
  readonly value: unknown;
  readonly coordinate: number;
  readonly label: SVGGElement | null;
}
