import { resolveChartPointAnchor, resolveElementAnchor } from '../../core/tooltip-anchor';
import type { BarDatum, ChartRenderContext, HeatmapRow, HierarchyNode } from '../../core/types';
import type { ComputedBarItemModel } from '../../models/bar.model';
import type { ComputedHeatmapCellModel } from '../../models/heatmap.model';
import type { ComputedTreemapLeafModel } from '../../models/treemap.model';

export interface BarThresholdMeta {
  coverage: 'none' | 'partial' | 'full';
  markerIds: string[];
}

function resolveQuadAnchor(
  ctx: ChartRenderContext<any>,
  x: number,
  y: number,
  width: number,
  height: number,
  element?: SVGElement
) {
  return (element && resolveElementAnchor(element)) ??
    resolveChartPointAnchor(ctx, x + width / 2, y + height / 2, width, height);
}

export function showTreemapTileTooltip(
  leaf: ComputedTreemapLeafModel,
  ctx: ChartRenderContext<HierarchyNode>,
  event: MouseEvent,
  element?: SVGElement
): void {
  ctx.showTooltip(
    {
      title: `${leaf.category} › ${leaf.name}`,
      label: ctx.i18n.messages.value,
      category: leaf.category,
      value: leaf.value,
      formattedValue: Number.isFinite(leaf.value)
        ? ctx.i18n.formatNumber(leaf.value, { maximumFractionDigits: 20 })
        : String(leaf.value),
      color: leaf.color,
      anchor: resolveQuadAnchor(ctx, leaf.x0, leaf.y0, leaf.width, leaf.height, element),
      datum: { name: leaf.name, category: leaf.category, value: leaf.value }
    },
    event.clientX,
    event.clientY
  );
}

export function showBarTooltip(
  bar: ComputedBarItemModel,
  meta: BarThresholdMeta,
  ctx: ChartRenderContext<BarDatum[]>,
  event: MouseEvent,
  element?: SVGElement
): void {
  const badge =
    meta.coverage === 'partial'
      ? `⚡ ${ctx.i18n.messages.crossesThreshold} (${meta.markerIds.join(', ')})`
      : bar.threshold.isUnderThreshold
      ? `⚠ ${ctx.i18n.messages.underThreshold} (${meta.markerIds.join(', ')})`
      : undefined;
  ctx.showTooltip(
    {
      title: bar.indexValue,
      label: bar.key,
      seriesId: bar.key,
      category: bar.indexValue,
      value: bar.value,
      formattedValue: ctx.i18n.formatNumber(bar.value, { useGrouping: false }),
      color: meta.coverage === 'full' ? bar.color : bar.originalColor,
      badge,
      threshold: bar.threshold,
      anchor: resolveQuadAnchor(ctx, bar.x, bar.y, bar.width, bar.height, element),
      datum: {
        key: bar.key,
        indexValue: bar.indexValue,
        value: bar.value,
        thresholdCoverage: meta.coverage,
        matchedMarkerIds: meta.markerIds,
        ...bar.datum
      }
    },
    event.clientX,
    event.clientY
  );
}

export function showHeatmapCellTooltip(
  cell: ComputedHeatmapCellModel,
  ctx: ChartRenderContext<HeatmapRow[]>,
  event: MouseEvent,
  element?: SVGElement
): void {
  ctx.showTooltip(
    {
      title: `${cell.rowId} × ${cell.colId}`,
      label: ctx.i18n.messages.value,
      seriesId: cell.rowId,
      category: cell.colId,
      value: cell.value,
      formattedValue: ctx.i18n.formatNumber(cell.value, { useGrouping: false }),
      color: cell.color,
      anchor: resolveQuadAnchor(ctx, cell.x, cell.y, cell.width, cell.height, element),
      datum: {
        row: cell.rowId,
        column: cell.colId,
        rowId: cell.rowId,
        colId: cell.colId,
        x: cell.colId,
        y: cell.value,
        value: cell.value
      }
    },
    event.clientX,
    event.clientY
  );
}
