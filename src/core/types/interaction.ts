import type { ChartI18n } from '../i18n';
import type { ChartTheme } from './appearance';
import type { LabelTargetType } from './labels';
import type { LegendItem, LegendPosition } from './layout';
import type {
  MarkerConfig,
  MarkerType,
  ResolvedMarker,
  ThresholdEvaluationResult,
  ThresholdMatchedItem
} from './markers';

// ============================================================================
// Interactive Item Selection (Issue #124)
// ============================================================================

export type SelectionMode = 'single' | 'multiple';

export type SelectionAction = 'select' | 'deselect' | 'clear' | 'set';

export interface SelectedChartItem<TDatum = any> {
  /** Unique item identifier within the chart (e.g. `'Q1-Cloud'`, `'Mon-00:00'`, `'Compute'`). */
  id: string;
  /** Chart type (`'bar'`, `'line'`, `'pie'`, `'heatmap'`, `'radar'`, `'sunburst'`, `'sankey'`, `'scatter'`, `'treemap'`, `'gauge'`). */
  chartType: string;
  /** Event target kind (`'barItem'`, `'linePoint'`, `'pieSlice'`, `'heatmapCell'`, `'radarDot'`, `'sunburstArc'`, `'sankeyNode'`, `'sankeyLink'`, `'scatterPoint'`, `'treemapTile'`, `'gaugeArc'`, etc.). */
  target: ChartEventTargetKind;
  /** ARIA item type (`'bar'`, `'point'`, `'arc'`, `'cell'`, `'radar-point'`, `'sunburst-arc'`, `'sankey-node'`, `'sankey-link'`, `'scatter-node'`, `'treemap-tile'`, `'gauge-arc'`, etc.). */
  type?: AriaItemType;
  /** Human-readable item label. */
  label: string;
  /** Numeric or raw value of the item. */
  value?: number;
  /** Formatted value string. */
  formattedValue?: string;
  /** Series identifier (when applicable). */
  seriesId?: string;
  /** Category or index value (when applicable). */
  category?: string;
  /** Heatmap cell row identifier (populated for heatmap cells). */
  row?: string;
  /** Heatmap cell column identifier (populated for heatmap cells). */
  column?: string;
  /** Alias for `row` on heatmap cells. */
  rowId?: string;
  /** Alias for `column` on heatmap cells. */
  colId?: string;
  /** Source node name/id for Sankey links. */
  source?: string;
  /** Target node name/id for Sankey links. */
  targetNode?: string;
  /** Zero-based index of the item. */
  index: number;
  /** Resolved item color. */
  color?: string;
  /** Structured item data payload (includes `row`, `column`, and `value` for heatmap cells). */
  data: Record<string, any>;
  /** Original source datum for this item. */
  datum: TDatum;
  /** Live SVG element representing this item in the chart shadow DOM. */
  element?: SVGElement;
}

export interface SelectionChangeDetail<TDatum = any> {
  /** Currently selected items in selection order. */
  selectedItems: SelectedChartItem<TDatum>[];
  /** Currently selected item IDs in selection order. */
  selectedIds: string[];
  /** The item that was just selected or deselected (when triggered by an item interaction). */
  item?: SelectedChartItem<TDatum>;
  /** Action that caused the selection change (`'select'`, `'deselect'`, `'clear'`, or `'set'`). */
  action: SelectionAction;
  /** Active selection mode (`'single'` or `'multiple'`). */
  mode: SelectionMode;
  /** Chart type (`'bar'`, `'line'`, `'pie'`, `'heatmap'`, etc.). */
  chartType: string;
  /** Input source (`'pointer'`, `'keyboard'`, or `'api'`). */
  source: 'pointer' | 'keyboard' | 'api';
}

export interface SelectionConfig {
  /** Enables interactive item selection on this chart. Default `false`. */
  enabled?: boolean;
  /** Selection mode: `'single'` replaces the current selection; `'multiple'` adds or removes individual items. Default `'single'`. */
  mode?: SelectionMode;
  /** Initial or controlled list of selected item IDs. */
  selectedIds?: string[];
  /** Callback invoked whenever the chart selection changes. */
  onChange?: (detail: SelectionChangeDetail) => void;
}

export interface ResolvedSelectionConfig {
  enabled: boolean;
  mode: SelectionMode;
  selectedIds?: string[];
  onChange?: (detail: SelectionChangeDetail) => void;
}

export type AriaItemType =
  | 'bar'
  | 'point'
  | 'series'
  | 'arc'
  | 'cell'
  | 'radar-point'
  | 'radar-polygon'
  | 'sunburst-arc'
  | 'sankey-node'
  | 'sankey-link'
  | 'scatter-node'
  | 'treemap-tile'
  | 'gauge-arc';

export interface AriaItemDescriptor {
  type: AriaItemType;
  index: number;
  total?: number;
  id: string;
  label?: string;
  value?: number | string;
  formattedValue?: string;
  category?: string;
  seriesId?: string;
  percentage?: number;
  source?: string;
  target?: string;
  color?: string;
  /** Optional item anchor rect used for keyboard-focus tooltips (falls back to element bounds when omitted). */
  anchor?: TooltipAnchorRect;
  datum: Record<string, any>;
}

export type AriaItemLabelAccessor =
  | string
  | ((item: AriaItemDescriptor) => string);

export interface AriaConfig {
  enabled: boolean;
  role: string;
  label?: string;
  labelledBy?: string;
  describedBy?: string;
  description?: string;
  isFocusable: boolean;
  announceOnFocus: boolean;
  includeDataTable: boolean;
  itemRole?: string | ((item: AriaItemDescriptor) => string);
  itemRoleDescription?: string | ((item: AriaItemDescriptor) => string);
  itemLabel?: AriaItemLabelAccessor;
  itemDescription?: AriaItemLabelAccessor;
  itemLabelledBy?: string | ((item: AriaItemDescriptor) => string);
  itemDescribedBy?: string | ((item: AriaItemDescriptor) => string);
  itemHidden?: boolean | ((item: AriaItemDescriptor) => boolean);
  itemAttributes?: (
    item: AriaItemDescriptor
  ) => Record<string, string | number | boolean | undefined>;
}

export interface TooltipItemEntry {
  id?: string;
  label: string;
  value: number | string;
  formattedValue?: string;
  color?: string;
  percentage?: number;
  badge?: string;
  datum?: Record<string, any>;
}

export type TooltipPositionMode = 'follow' | 'item';

export type TooltipTarget = 'item' | 'legend';

export interface TooltipHideDetail {
  target: TooltipTarget;
  chartType: string;
}

export interface CustomTooltipElement extends HTMLElement {
  show?: (
    payload: TooltipPayload<any>,
    theme: ChartTheme,
    containerRect: DOMRect,
    config: TooltipConfig<any>,
    i18n: ChartI18n
  ) => boolean | void;
  moveToPointer?: (
    clientX: number,
    clientY: number,
    containerRect: DOMRect
  ) => void;
  hide?: (target?: TooltipTarget) => void;
}

export interface TooltipAnchorRect {
  /** Anchor left coordinate (viewport client px, or container-relative px when `relative: true`). */
  left: number;
  /** Anchor top coordinate (viewport client px, or container-relative px when `relative: true`). */
  top: number;
  /** Anchor width in pixels. */
  width: number;
  /** Anchor height in pixels. */
  height: number;
  /** When true, `left`/`top` are relative to `.mc-chart-container` instead of viewport client coords. */
  relative?: boolean;
}

/**
 * Unified structured payload passed to `<mc-tooltip>`, custom elements in `slot="tooltip"`,
 * and client `tooltip.formatter` / `tooltip.renderer` callbacks across all 10 charts.
 */
export interface TooltipPayload<TDatum = any> {
  chartType: string;
  /** Distinguishes chart item tooltip requests (`'item'`) from legend tooltip requests (`'legend'`). */
  target?: TooltipTarget;
  title?: string;
  label?: string;
  seriesId?: string;
  category?: string;
  value?: number | string;
  formattedValue?: string;
  color?: string;
  percentage?: number;
  badge?: string;
  items?: TooltipItemEntry[];
  datum?: TDatum;
  data?: unknown;
  threshold?: ThresholdEvaluationResult;
  clientX: number;
  clientY: number;
  /** Optional item bounding box or point anchor used when `tooltip.position` is `'item'` (or on keyboard focus). */
  anchor?: TooltipAnchorRect;
  /** Resolved positioning mode applied for this tooltip display (`'item'` or `'follow'`). */
  positionMode?: TooltipPositionMode;
  /** Trigger source (`'pointer'` hover/move vs `'keyboard'` focus navigation). */
  source?: 'pointer' | 'keyboard';
  defaultHtml?: string;
}

export type TooltipInput<TDatum = any> =
  | string
  | Omit<TooltipPayload<TDatum>, 'chartType' | 'clientX' | 'clientY' | 'data'>;

export type TooltipRenderer<TDatum = any> = (
  payload: TooltipPayload<TDatum>,
  defaultRender: () => HTMLElement
) => HTMLElement | DocumentFragment | string | null | undefined;

export interface TooltipConfig<TDatum = any> {
  /** Enable or disable the unified chart tooltip. Default `true`. */
  enabled?: boolean;
  /**
   * Tooltip positioning mode:
   * - `'item'`: anchors centered on top of the active item (flips below when near the top edge).
   * - `'follow'`: follows the mouse/pointer with edge flipping and boundary clamping.
   * Defaults to a per-chart sensible mode (`'item'` for bar/scatter/radar/gauge; `'follow'` for line/pie/sunburst/heatmap/treemap/sankey).
   */
  position?: TooltipPositionMode;
  /** Gap in pixels between the anchored item and the tooltip in `'item'` mode. Default `10`. */
  anchorGap?: number;
  /** Horizontal pixel offset from pointer in `'follow'` mode. Default `14`. */
  offsetX?: number;
  /** Vertical pixel offset from pointer in `'follow'` mode. Default `14`. */
  offsetY?: number;
  /** Optional custom CSS class added to `<mc-tooltip>`. */
  className?: string;
  /** Custom formatter returning an HTML/text string (or null to hide). */
  formatter?: (payload: TooltipPayload<TDatum>) => string | null | undefined;
  /**
   * Full custom renderer returning an `HTMLElement`, `DocumentFragment`,
   * HTML string, or `null` (to suppress). Receives `defaultRender()` to
   * wrap or extend the default structured tooltip DOM.
   */
  renderer?: TooltipRenderer<TDatum>;
  /** Optional declarative HTML template string (populated from `<mc-tooltip><template>...</template></mc-tooltip>`). */
  templateHtml?: string;
}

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
  | 'linePoint'
  | 'lineSeries'
  | 'lineSlice'
  | 'pieSlice'
  | 'sunburstArc'
  | 'sunburstCenter'
  | 'heatmapCell'
  | 'treemapTile'
  | 'radarDot'
  | 'radarPolygon'
  | 'scatterPoint'
  | 'sankeyNode'
  | 'sankeyLink'
  | 'gaugeArc'
  | 'gaugeNeedle'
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
