import type { BumpInterpolation } from '../charts/mc-bump-chart.types';
import type { ChordRibbonColorMode, ChordSortOrder } from '../charts/mc-chord-chart.types';
import type { CirclePackingColorBy } from '../charts/mc-circle-packing-chart.types';
import type { FunnelLabelFormatter, FunnelValueFormatter } from '../charts/mc-funnel-chart.types';
import type { GaugePointerType } from '../charts/mc-gauge-chart.types';
import type { HeatmapColorRamp, HeatmapColorRampAdjust } from '../charts/mc-heatmap-chart.types';
import type { LineCrosshairType, LineStrokeStyle } from '../charts/mc-line-chart.types';
import type { PieRoseType } from '../charts/mc-pie-chart.types';
import type { RadarBlendMode } from '../charts/mc-radar-chart.types';
import type { SankeyAlign, SankeyFocusMode } from '../charts/mc-sankey-chart.types';
import type {
  ScatterPoint,
  ScatterSeries,
  ScatterSymbolType
} from '../charts/mc-scatter-chart.types';
import type {
  SunburstFocusMode,
  ArcLabelOrientation,
  SunburstSortOrder
} from '../charts/mc-sunburst-chart.types';
import type {
  TreeEdgeShape,
  TreeFocusMode,
  TreeLayout,
  TreeOrient
} from '../charts/mc-tree-chart.types';
import type { TreemapColorBy, TreemapTileMethod } from '../charts/mc-treemap-chart.types';
import type { TooltipConfig, TooltipPositionMode } from '../components/mc-tooltip.types';
import type { BarOuterLabelConfig } from '../presentation/layers/bar.layers.types';
import type { AnimationConfig, MotionPresetName } from './animation-engine.types';
import type { AriaConfig, AriaItemLabelAccessor } from './aria-engine.types';
import type { ChartLayerExtensions, LayerInput } from './chart-layers.types';
import type { ChartMargin } from './chart-layout.types';
import type { ViewConfig } from './chart-view-controller.types';
import type { CsvExportOptions } from './csv-export.types';
import type { ImageExportOptions } from './image-export.types';
import type { ChartEventHandler, ChartEventsConfig } from './event-engine.types';
import type { ChartI18nConfig } from './i18n';
import type {
  CustomLabelRenderer,
  LabelStyleOverride
} from './label-engine.types';
import type { LabelOverflowConfig, LabelOverflowStrategy } from './label-overflow-config.types';
import type { LegendConfig } from './legend-engine.types';
import type { MarkerConfig } from './marker-engine.types';
import type { FillRule, SvgFillDef } from './pattern-engine.types';
import type { ScaleAxisConfig, ScaleConfig } from './scales/axis.types';
import type {
  SelectionChangeDetail,
  SelectionConfig,
  SelectionMode
} from './selection-engine.types';
import type { ChartGradientConfig, GradientDirection } from './theme-gradients.types';
import type { ChartPaletteName, ChartTheme, ThemeModePreference } from './theme.types';
import type { ChartRendererMode } from './webgl-renderer.types';

/**
 * Single unified Nivo-style chart configuration object (`chart.config = { ... }`).
 * Underneath, the chart maps this single config onto its composable sub-components:
 * `<mc-theme-layer>`, `<mc-scale-layer>`, `<mc-view-layer>`, `<mc-animation-layer>`,
 * `<mc-aria-layer>`, `<mc-marker-layer>`, `<mc-label>`, and the `layers` rendering pipeline.
 */
export interface ChartConfig<
  TData = any,
  TLayers extends Record<string, any> = Record<string, any>
> {
  /** Locale, time zone, text direction, and UI messages for this chart. */
  i18n?: ChartI18nConfig;
  data?: TData;
  width?: number;
  height?: number;
  /**
   * When enabled, the chart and legend fill their container: a ResizeObserver
   * re-renders on container resize and margins are computed automatically.
   * `margin` is ignored while this is true.
   */
  autoSize?: boolean;
  /**
   * Inner margins in pixels per side. Ignored while `autoSize` is true —
   * computed clearances (axes, title band, legend, markers) size the chart
   * instead. Applies when `autoSize` is false.
   */
  margin?: Partial<ChartMargin>;
  title?: string;
  /**
   * Rendering backend for data marks (`'svg'`, `'webgl'`, or `'auto'`).
   * Defaults to `'svg'`. Supported on WebGL-enabled charts (`scatter`, `heatmap`);
   * gracefully falls back to `'svg'` when WebGL2 is unavailable.
   */
  renderer?: ChartRendererMode;
  /**
   * Minimum item count before `renderer: 'auto'` switches from SVG to WebGL2.
   * Defaults to `2000`.
   */
  webglThreshold?: number;

  // Shared <mc-chart-state> loading & empty overlay config
  loading?: boolean;
  loadingText?: string;
  emptyText?: string;

  // Nivo-style layers list (built-in layer names or custom layer functions)
  layers?: LayerInput<TData>[];

  /**
   * Extends one or more named built-in layers in place while preserving layer order,
   * keyed transitions, interactions, tooltips, and selection.
   */
  layerExtensions?: ChartLayerExtensions<TData, TLayers>;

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
  /** The active theme (`'theme'`) or a Heatmap callback. Legacy strings use the active theme. */
  colorScheme?: string | HeatmapColorRamp;
  /** Where to trim surplus Heatmap callback colors or repeat endpoints. Defaults to `'both'`. */
  colorRampAdjust?: HeatmapColorRampAdjust;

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

  // Opt-in Lazy-Loaded Chart Image Export config (Issue #181)
  imageExport?: ImageExportOptions<TData>;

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
  /**
   * Label overrides in application order. Omit `target` to match all labels.
   * The chart applies object entries from the array and skips malformed input.
   */
  labels?: Partial<LabelStyleOverride>[];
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
  layout?: TreeLayout;
  orient?: TreeOrient;
  edgeShape?: TreeEdgeShape;
  edgeForkPosition?: number;
  initialTreeDepth?: number;
  expandAndCollapse?: boolean;
  nodeSize?: number;
  linkWidth?: number;
  outerLabels?: boolean | BarOuterLabelConfig;
  curve?: string;
  enableArea?: boolean;
  areaOpacity?: number;
  lineWidth?: number;
  pointSize?: number;
  enablePointLabels?: boolean;
  /** Renders each line series' maximum value as a text label (Issue #381). Suppressed while all-point labels are active. */
  showMax?: boolean;
  /** Renders each line series' minimum value as a text label (Issue #381). Suppressed while all-point labels are active. */
  showMin?: boolean;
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
  maxValue?: number | 'auto';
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
  focusMode?: SankeyFocusMode | SunburstFocusMode | TreeFocusMode;
  /** Orientation of labels inside Pie, Donut, and Sunburst sectors. */
  labelOrientation?: ArcLabelOrientation;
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
  colorBy?: TreemapColorBy | CirclePackingColorBy;
  nodeOpacity?: number;
  minRadiusForLabel?: number;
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
  /** Candlestick bullish/rising candle fill color. */
  upColor?: string;
  /** Candlestick bearish/falling candle fill color. */
  downColor?: string;
  /** Candlestick bullish/rising candle border & wick color (defaults to `upColor`). */
  upBorderColor?: string;
  /** Candlestick bearish/falling candle border & wick color (defaults to `downColor`). */
  downBorderColor?: string;
  /** Candlestick color when `open === close` (defaults to `upColor`). */
  neutralColor?: string;
  /** Optional explicit candle body width in pixels. */
  candleWidth?: number;
  /** Stroke width of candlestick high-low wicks in pixels. */
  wickWidth?: number;
  /** When true, rising candles render hollow (background fill with colored stroke). */
  hollowUp?: boolean;
  shapeBlending?: number;
  spacing?: number;
  showConversion?: boolean;
  zeroStageMinSize?: number;
  currentPartSizeExtension?: number;
  enableBeforeSeparators?: boolean;
  enableAfterSeparators?: boolean;
  valueFormat?: FunnelValueFormatter;
  labelFormat?: FunnelLabelFormatter;
  // Chord diagram options
  innerRadiusRatio?: number;
  innerRadiusOffset?: number;
  ribbonOpacity?: number;
  activeRibbonOpacity?: number;
  inactiveRibbonOpacity?: number;
  ribbonColorMode?: ChordRibbonColorMode;
  directed?: boolean;
  sortGroups?: ChordSortOrder;
  arcBorderWidth?: number;
  // Bump chart options
  interpolation?: BumpInterpolation;
  activeLineWidth?: number;
  inactiveLineWidth?: number;
  inactiveOpacity?: number;
  enablePoints?: boolean;
  activePointSize?: number;
  inactivePointSize?: number;
  startLabel?: boolean;
  endLabel?: boolean;
  xPadding?: number;
  xOuterPadding?: number;
  yOuterPadding?: number;
  // Box plot chart options
  /** Optional explicit IQR box thickness in pixels (auto-sized from band width when omitted). */
  boxWidth?: number;
  /** Fill opacity of the Q1–Q3 interquartile range box (0–1). */
  boxFillOpacity?: number;
  /** Stroke width of the Q1–Q3 box border in pixels. */
  boxBorderWidth?: number;
  /** Stroke width of whisker stems and end caps in pixels. */
  whiskerWidth?: number;
  /** Whisker end-cap span as a fraction of the box thickness (0–1). */
  whiskerCapRatio?: number;
  /** Stroke width of the median indicator line inside each box in pixels. */
  medianWidth?: number;
  /** Whether to render individual outlier circle points from `datum.outliers`. */
  showOutliers?: boolean;
  /** Radius of outlier circle points in pixels. */
  outlierRadius?: number;
  // Radial Bar chart options
  enableTracks?: boolean;
  trackColor?: string;
  trackOpacity?: number;
  enableRadialGrid?: boolean;
  enableCircularGrid?: boolean;
  enableValueTicks?: boolean;
}
