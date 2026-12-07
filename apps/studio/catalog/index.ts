import type {
  ChartAttributeSpec,
  ChartCatalogEntry,
  ChartMaturityStatus
} from './types';
import { escapeHtmlAttribute } from '../utils/html';
import {
  COMMON_ATTRIBUTES,
  LEGEND_ATTRIBUTES,
  MARKER_THRESHOLD_ATTRIBUTES,
  VIEW_ZOOM_ATTRIBUTES
} from './shared-attributes';
import { LINE_CHART_ENTRY } from './charts/line';
import { BAR_CHART_ENTRY } from './charts/bar';
import { CANDLESTICK_CHART_ENTRY } from './charts/candlestick';
import { PIE_CHART_ENTRY } from './charts/pie';
import { HEATMAP_CHART_ENTRY } from './charts/heatmap';
import { RADAR_CHART_ENTRY } from './charts/radar';
import { SUNBURST_CHART_ENTRY } from './charts/sunburst';
import { SANKEY_CHART_ENTRY } from './charts/sankey';
import { CHORD_CHART_ENTRY } from './charts/chord';
import { SCATTER_CHART_ENTRY } from './charts/scatter';
import { TREEMAP_CHART_ENTRY } from './charts/treemap';
import { TREE_CHART_ENTRY } from './charts/tree';
import { CIRCLE_PACKING_CHART_ENTRY } from './charts/circle-packing';
import { GAUGE_CHART_ENTRY } from './charts/gauge';
import { FUNNEL_CHART_ENTRY } from './charts/funnel';
import { BUMP_CHART_ENTRY } from './charts/bump';
import { BOXPLOT_CHART_ENTRY } from './charts/boxplot';
import { RADIAL_BAR_CHART_ENTRY } from './charts/radial-bar';

export * from './types';
export * from './shared-attributes';
export * from './attribute-dependencies';

export const CHART_CATALOG: ChartCatalogEntry[] = [
  // Stable charts
  BAR_CHART_ENTRY,
  LINE_CHART_ENTRY,
  PIE_CHART_ENTRY,
  HEATMAP_CHART_ENTRY,
  RADAR_CHART_ENTRY,
  SUNBURST_CHART_ENTRY,
  SANKEY_CHART_ENTRY,
  SCATTER_CHART_ENTRY,
  TREEMAP_CHART_ENTRY,
  GAUGE_CHART_ENTRY,
  // Beta charts
  CANDLESTICK_CHART_ENTRY,
  TREE_CHART_ENTRY,
  FUNNEL_CHART_ENTRY,
  CHORD_CHART_ENTRY,
  CIRCLE_PACKING_CHART_ENTRY,
  BUMP_CHART_ENTRY,
  BOXPLOT_CHART_ENTRY,
  RADIAL_BAR_CHART_ENTRY
];

export function renderChartStatusTag(
  status: ChartMaturityStatus,
  id?: string
): string {
  const label = status === 'beta' ? 'Beta' : 'Stable';
  const idAttr = id ? ` id="${escapeHtmlAttribute(id)}"` : '';
  return `<span${idAttr} class="chart-status-tag chart-status-tag--${status}" data-chart-status="${status}">${label}</span>`;
}

export function getAllAttributesForChart(
  entry: ChartCatalogEntry
): ChartAttributeSpec[] {
  const list: ChartAttributeSpec[] = [...entry.specificAttributes];
  if (entry.defaultLayers.includes('legends') && entry.id !== 'heatmap') {
    list.push(...LEGEND_ATTRIBUTES);
  }
  if (entry.supportsMarkers) {
    list.push(...MARKER_THRESHOLD_ATTRIBUTES);
  }
  if (entry.supportsViewZoom) {
    list.push(...VIEW_ZOOM_ATTRIBUTES);
  }
  list.push(...COMMON_ATTRIBUTES);
  return list;
}
