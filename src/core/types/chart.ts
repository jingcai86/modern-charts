import type * as d3 from 'd3';
import type { ChartI18n, ChartI18nConfig } from '../i18n';
import type {
  ChartGradientConfig,
  ChartPaletteName,
  ChartTheme,
  FillMatchContext,
  FillRule,
  GradientDirection,
  SvgFillDef,
  ThemeModePreference
} from './appearance';
import type {
  GaugePointerType,
  LineCrosshairType,
  LineStrokeStyle,
  PieRoseType,
  RadarBlendMode,
  SankeyAlign,
  SankeyFocusMode,
  ScatterPoint,
  ScatterSeries,
  ScatterSymbolType,
  SunburstFocusMode,
  SunburstLabelOrientation,
  SunburstSortOrder,
  TreemapColorBy,
  TreemapTileMethod
} from './data';
import type {
  AnimationConfig,
  CsvExportOptions,
  ItemAnimationSpec,
  MotionPresetName,
  ViewConfig
} from './features';
import type {
  AriaConfig,
  AriaItemDescriptor,
  AriaItemLabelAccessor,
  ChartEventHandler,
  ChartEventTargetRegistration,
  ChartEventsConfig,
  SelectionChangeDetail,
  SelectionConfig,
  SelectionMode,
  TooltipConfig,
  TooltipInput,
  TooltipPositionMode
} from './interaction';
import type {
  BarOuterLabelConfig,
  CustomLabelRenderer,
  LabelDescriptor,
  LabelOverflowConfig,
  LabelOverflowStrategy,
  LabelRenderMode,
  LabelStyleOverride,
  MeasuredLabel
} from './labels';
import type {
  ChartMargin,
  LegendConfig,
  LegendItem,
  ResolvedLegendConfig,
  ScaleAxisConfig,
  ScaleConfig
} from './layout';
import type {
  MarkerConfig,
  ResolvedMarker,
  ThresholdContextInfo,
  ThresholdEvaluationResult
} from './markers';

/**
 * Single unified Nivo-style chart configuration object (`chart.config = { ... }`).
 * Underneath, the chart maps this single config onto its composable sub-components:
 * `<mc-theme-layer>`, `<mc-scale-layer>`, `<mc-view-layer>`, `<mc-animation-layer>`,
 * `<mc-aria-layer>`, `<mc-marker-layer>`, `<mc-label>`, and the `layers` rendering pipeline.
 */
export interface ChartConfig<TData = any> {
  /** Locale, time zone, text direction, and UI messages for this chart. */
  i18n?: ChartI18nConfig;
  data?: TData;
  width?: number;
  height?: number;
  autoSize?: boolean;
  margin?: Partial<ChartMargin>;
  title?: string;

  // Shared <mc-chart-state> loading & empty overlay config
  loading?: boolean;
  loadingText?: string;
  emptyText?: string;

  // Nivo-style layers list (built-in layer names or custom layer functions)
  layers?: LayerInput<TData>[];

  // Theme layer config
  theme?: Partial<ChartTheme>;
  themeMode?: ThemeModePreference;
  palette?: ChartPaletteName;
  colors?: string[];
  /**
   * Auto-generates directional SVG linear gradients from the chart's theme palette,
   * custom `colors[]`, or a single seed color — automatically adapting to vertical vs.
   * horizontal layouts and flipping gradient direction for negative values (`value < 0`).
   */
  gradient?: boolean | GradientDirection | ChartGradientConfig;

  // Scale layer config (Nivo-style xScale, yScale, scales, colorScheme)
  xScale?: Partial<ScaleAxisConfig>;
  yScale?: Partial<ScaleAxisConfig>;
  scales?: Partial<ScaleConfig>;
  colorScheme?: string;

  // ECharts-style View / Roam / Zoom layer config
  view?: Partial<ViewConfig>;

  // Interactive Item Selection config (Issue #124)
  selection?: boolean | SelectionConfig;
  /** Shorthand for `selection.enabled` (default `false`). */
  selectable?: boolean;
  /** Shorthand for `selection.mode` (`'single' | 'multiple'`, default `'single'`). */
  selectionMode?: SelectionMode;
  /** Shorthand for `selection.onChange`. */
  onSelectionChange?: (detail: SelectionChangeDetail) => void;

  // Customizable CSV Data Export config (Issue #125)
  csvExport?: CsvExportOptions<TData>;
  export?: CsvExportOptions<TData>;

  // Nivo-style Animation layer config (animate + motionConfig + animation)
  animate?: boolean;
  motionConfig?: MotionPresetName | Partial<AnimationConfig>;
  animation?: Partial<AnimationConfig>;

  // Marker & Threshold layer config (Nivo markers + ECharts markLine/markArea + conditional threshold styling)
  markers?: MarkerConfig[];

  // Shared SVG <defs> pattern & gradient registry + fill match rules (Issue #15)
  defs?: SvgFillDef[];
  fill?: FillRule[];

  // Universal <mc-label> & <mc-truncate> overflow config
  label?: Partial<LabelStyleOverride> | Partial<LabelStyleOverride>[];
  labelMode?: LabelRenderMode;
  labelRenderer?: CustomLabelRenderer;
  labelOverflow?: LabelOverflowStrategy | LabelOverflowConfig;
  enableLabels?: boolean;

  // Unified <mc-tooltip> config (one singleton <mc-tooltip> per chart)
  tooltip?: boolean | TooltipConfig<any>;
  /** Convenience shorthand for `tooltip.position` (`'item' | 'follow'`), also reflected by the `tooltip-position` HTML attribute. */
  tooltipPosition?: TooltipPositionMode;

  // Unified SVG <mc-legend> config (shared across categorical charts)
  legend?: boolean | LegendConfig;

  // Unified Event System config (global & scoped handlers on item, axis, legend, marker, title, label, canvas)
  events?: ChartEventsConfig;
  onClick?: ChartEventHandler<any>;
  onDoubleClick?: ChartEventHandler<any>;
  onContextMenu?: ChartEventHandler<any>;
  onFocus?: ChartEventHandler<any>;
  onBlur?: ChartEventHandler<any>;
  onMouseOver?: ChartEventHandler<any>;
  onMouseOut?: ChartEventHandler<any>;
  onMouseEnter?: ChartEventHandler<any>;
  onMouseLeave?: ChartEventHandler<any>;
  onMouseMove?: ChartEventHandler<any>;
  onPointerDown?: ChartEventHandler<any>;
  onPointerUp?: ChartEventHandler<any>;
  onKeyDown?: ChartEventHandler<any>;

  // Universal <mc-aria-layer> config + interactivity / focus switches
  role?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  /**
   * Master interactivity switch (default `true`).
   * When `false`, renders a fully static chart: no `<mc-tooltip>` mounted,
   * no hover/active styles or pointer cursors, no pointer/keyboard listeners or events,
   * no `tabindex` (overrides `isFocusable`), and keeps `role="img"` + `aria-label` on the SVG.
   */
  isInteractive?: boolean;
  /**
   * Controls keyboard focusability when `isInteractive` is `true` (default `true`).
   * Use `isInteractive: true, isFocusable: false` for mouse-only interactive charts.
   */
  isFocusable?: boolean;
  barAriaLabel?: AriaItemLabelAccessor;
  pointAriaLabel?: AriaItemLabelAccessor;
  arcAriaLabel?: AriaItemLabelAccessor;
  cellAriaLabel?: AriaItemLabelAccessor;
  nodeAriaLabel?: AriaItemLabelAccessor;
  linkAriaLabel?: AriaItemLabelAccessor;
  aria?: Partial<AriaConfig>;

  // Chart-specific options
  keys?: string[];
  padding?: number;
  innerPadding?: number;
  barMaxWidth?: number;
  barMinHeight?: number;
  reverse?: boolean;
  indexBy?: string;
  groupMode?: 'grouped' | 'stacked';
  layout?: 'vertical' | 'horizontal';
  outerLabels?: boolean | BarOuterLabelConfig;
  curve?: string;
  enableArea?: boolean;
  areaOpacity?: number;
  lineWidth?: number;
  pointSize?: number;
  enablePointLabels?: boolean;
  enableSlices?: boolean;
  stacked?: boolean;
  connectNulls?: boolean;
  areaBaselineValue?: number;
  pointBorderWidth?: number;
  lineStyle?: LineStrokeStyle;
  crosshairType?: LineCrosshairType;
  innerRadius?: number;
  padAngle?: number;
  cornerRadius?: number;
  centerLabel?: string;
  cellShape?: 'rect' | 'circle';
  cellPadding?: number;
  borderRadius?: number;
  gridShape?: 'circular' | 'linear';
  gridLevels?: number;
  maxValue?: number;
  startAngle?: number;
  endAngle?: number;
  roseType?: PieRoseType;
  activeOuterRadiusOffset?: number;
  minAngle?: number;
  enableArcLabels?: boolean;
  enableArcLinkLabels?: boolean;
  arcLinkLabelsSkipAngle?: number;
  arcLinkLabelsDiagonalLength?: number;
  arcLinkLabelsStraightLength?: number;
  gridLabelOffset?: number;
  fillOpacity?: number;
  enableDots?: boolean;
  enableDotLabels?: boolean;
  dotSize?: number;
  dotBorderWidth?: number;
  blendMode?: RadarBlendMode;
  splitArea?: boolean;
  enableTrendline?: boolean;
  interactiveDrilldown?: boolean;
  sort?: SunburstSortOrder;
  inheritColorFromParent?: boolean;
  focusMode?: SankeyFocusMode | SunburstFocusMode;
  labelOrientation?: SunburstLabelOrientation;
  minArcAngleForLabel?: number;
  nodeWidth?: number;
  nodePadding?: number;
  align?: SankeyAlign;
  curveness?: number;
  linkOpacity?: number;
  xInnerPadding?: number;
  yInnerPadding?: number;
  sizeVariation?: number;
  emptyColor?: string;
  forceSquare?: boolean;
  minNodeSize?: number;
  maxNodeSize?: number;
  symbol?:
    | ScatterSymbolType
    | ((point: ScatterPoint, series: ScatterSeries) => ScatterSymbolType);
  symbolRotate?: number;
  useMesh?: boolean;
  clip?: boolean;
  jitter?: number;
  tile?: TreemapTileMethod;
  tilePadding?: number;
  leavesOnly?: boolean;
  parentLabelHeight?: number;
  orientLabel?: boolean;
  colorBy?: TreemapColorBy;
  nodeOpacity?: number;
  xTitle?: string;
  yTitle?: string;
  min?: number;
  max?: number;
  unit?: string;
  splitNumber?: number;
  minorSplitNumber?: number;
  pointerType?: GaugePointerType;
  pointerLength?: number;
  pointerWidth?: number;
}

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
