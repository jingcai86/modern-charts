import type { AriaItemType } from './aria-engine.types';
import type { ChartEventTargetKind } from './event-engine.types';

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
  /** Live SVG element for this item, or its WebGL2 selection outline if present. */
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
