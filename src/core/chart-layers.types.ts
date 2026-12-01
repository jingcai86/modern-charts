import type * as d3 from 'd3';
import type { TooltipConfig, TooltipInput } from '../components/mc-tooltip.types';
import type { AnimationConfig, ItemAnimationSpec } from './animation-engine.types';
import type { AriaConfig, AriaItemDescriptor } from './aria-engine.types';
import type { ChartConfig } from './base-chart.types';
import type { ChartMargin } from './chart-layout.types';
import type { ViewConfig } from './chart-view-controller.types';
import type { ChartEventTargetRegistration } from './event-engine.types';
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
    descriptor: AriaItemDescriptor
  ) => SVGElement;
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
