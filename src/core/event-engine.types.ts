import type { LabelTargetType } from './label-engine.types';
import type { LegendItem, LegendPosition } from './legend-engine.types';
import type {
  MarkerConfig,
  MarkerType,
  ResolvedMarker,
  ThresholdMatchedItem
} from './marker-engine.types';

/**
 * All interactive event types emitted by the Unified Event System across every chart.
 */
export type ChartEventType =
  | 'click'
  | 'dblclick'
  | 'contextmenu'
  | 'focus'
  | 'blur'
  | 'mouseover'
  | 'mouseout'
  | 'mouseenter'
  | 'mouseleave'
  | 'mousemove'
  | 'pointerdown'
  | 'pointerup'
  | 'keydown';

/**
 * Specific interactive target within any chart.
 */
export type ChartEventTargetKind =
  | 'barItem'
  | 'candlestickItem'
  | 'linePoint'
  | 'lineSeries'
  | 'lineSlice'
  | 'pieSlice'
  | 'sunburstArc'
  | 'sunburstCenter'
  | 'heatmapCell'
  | 'treemapTile'
  | 'treeNode'
  | 'treeLink'
  | 'circlePackingNode'
  | 'radarDot'
  | 'radarPolygon'
  | 'scatterPoint'
  | 'sankeyNode'
  | 'sankeyLink'
  | 'chordArc'
  | 'chordRibbon'
  | 'gaugeArc'
  | 'gaugeNeedle'
  | 'funnelStage'
  | 'bumpSeries'
  | 'bumpPoint'
  | 'boxplotBox'
  | 'boxplotOutlier'
  | 'radialBarArc'
  | 'axis'
  | 'legend'
  | 'marker'
  | 'title'
  | 'label'
  | 'canvas';

/**
 * High-level target category used for scoped event handler namespaces
 * (`events.item`, `events.axis`, `events.legend`, `events.marker`, etc.).
 */
export type ChartEventCategory =
  | 'item'
  | 'axis'
  | 'legend'
  | 'marker'
  | 'title'
  | 'label'
  | 'canvas';

export interface AxisEventData {
  axis: 'x' | 'y' | 'radial';
  part: 'tick' | 'title' | 'line';
  value?: any;
  label?: string;
  index?: number;
  count?: number;
}

export interface LegendEventData {
  id: string;
  label: string;
  color: string;
  value?: number | string;
  index: number;
  count: number;
  total: number;
  kind: 'series' | 'marker';
  swatch: 'square' | 'line' | 'area';
  position: LegendPosition;
  datum: LegendItem;
}

export interface MarkerEventData {
  id: string;
  type: MarkerType;
  axis: 'x' | 'y';
  part: 'annotation' | 'line' | 'area';
  label?: string;
  value?: number | string;
  from?: number | string;
  to?: number | string;
  condition?: MarkerConfig['condition'];
  matchedCount: number;
  matchedItems: ThresholdMatchedItem[];
  marker: ResolvedMarker;
}

export interface TitleEventData {
  id: string;
  text: string;
}

export interface LabelEventData {
  id?: string;
  labelType: Exclude<LabelTargetType, 'all'>;
  text: string;
  datum?: unknown;
  index?: number;
  count?: number;
}

export interface ChartEventTargetRegistration<TData = any> {
  target: ChartEventTargetKind;
  category: ChartEventCategory;
  id?: string;
  data?: TData;
}

/**
 * Unified event payload emitted for every interaction anywhere inside a chart.
 * When interacting with empty chart area (`target: 'canvas'`), `data` is
 * explicitly `undefined`.
 */
export interface ChartEventPayload<TData = any> {
  type: ChartEventType;
  target: ChartEventTargetKind;
  category: ChartEventCategory;
  chartType: string;
  targetId?: string;
  data?: TData;
  element: Element;
  nativeEvent: Event;
  clientX: number;
  clientY: number;
  chartX: number;
  chartY: number;
}

export type ChartEventHandler<TData = any> = (
  event: ChartEventPayload<TData>
) => void;

export interface ChartEventHandlers<TData = any> {
  onClick?: ChartEventHandler<TData>;
  onDoubleClick?: ChartEventHandler<TData>;
  onContextMenu?: ChartEventHandler<TData>;
  onFocus?: ChartEventHandler<TData>;
  onBlur?: ChartEventHandler<TData>;
  onMouseOver?: ChartEventHandler<TData>;
  onMouseOut?: ChartEventHandler<TData>;
  onMouseEnter?: ChartEventHandler<TData>;
  onMouseLeave?: ChartEventHandler<TData>;
  onMouseMove?: ChartEventHandler<TData>;
  onPointerDown?: ChartEventHandler<TData>;
  onPointerUp?: ChartEventHandler<TData>;
  onKeyDown?: ChartEventHandler<TData>;
}

/**
 * Unified event configuration on `chart.config.events`: supports both top-level
 * global callbacks (fired for any target) and target-scoped handler maps
 * (`item`, `axis`, `legend`, `marker`, `title`, `label`, `canvas`).
 */
export interface ChartEventsConfig extends ChartEventHandlers<any> {
  item?: ChartEventHandlers<any>;
  axis?: ChartEventHandlers<AxisEventData>;
  legend?: ChartEventHandlers<LegendEventData>;
  marker?: ChartEventHandlers<MarkerEventData>;
  title?: ChartEventHandlers<TitleEventData>;
  label?: ChartEventHandlers<LabelEventData>;
  canvas?: ChartEventHandlers<undefined>;
}

export type ChartEventName =
  | ChartEventType
  | `${ChartEventCategory}:${ChartEventType}`
  | `${ChartEventTargetKind}:${ChartEventType}`
  | '*';
