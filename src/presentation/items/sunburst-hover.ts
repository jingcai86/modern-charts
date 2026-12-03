import { resolveChartPointAnchor } from '../../core/tooltip-anchor';
import type { ChartRenderContext, HierarchyNode } from '../../core/types';
import type { ComputedSunburstArcModel } from '../../models/sunburst.model';

export const SUNBURST_HOVER_BRIGHTNESS = 1.12;

export function showSunburstArcTooltip(
  arc: ComputedSunburstArcModel,
  ctx: ChartRenderContext<HierarchyNode>,
  centerX: number,
  centerY: number,
  event: MouseEvent
): void {
  const value = ctx.i18n.formatNumber(arc.value, { useGrouping: false });
  const share = ctx.i18n.formatPercent(arc.percentage / 100, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  });
  ctx.showTooltip(
    {
      title: arc.breadcrumb,
      label: arc.name,
      category: arc.pathNames[0] || arc.name,
      value: arc.value,
      formattedValue: `${value} (${share})`,
      color: arc.color,
      percentage: arc.percentage,
      anchor: resolveChartPointAnchor(
        ctx,
        centerX + arc.centroid[0],
        centerY + arc.centroid[1],
        16,
        16
      ),
      datum: {
        name: arc.name,
        breadcrumb: arc.breadcrumb,
        pathNames: arc.pathNames,
        depth: arc.depth,
        value: arc.value,
        percentage: arc.percentage
      }
    },
    event.clientX,
    event.clientY
  );
}
