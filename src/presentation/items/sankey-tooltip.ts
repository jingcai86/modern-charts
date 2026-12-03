import type { ChartI18n } from '../../core/i18n';
import { resolveChartPointAnchor, resolveElementAnchor } from '../../core/tooltip-anchor';
import type { ChartRenderContext, SankeyData } from '../../core/types';
import type { ComputedSankeyLinkModel, ComputedSankeyNodeModel } from '../../models/sankey.model';

function formatSankeyValue(value: number, i18n: ChartI18n): string {
  return Number.isFinite(value)
    ? i18n.formatNumber(value, { maximumFractionDigits: 20 })
    : String(value);
}

export function showSankeyNodeTooltip(
  node: ComputedSankeyNodeModel,
  ctx: ChartRenderContext<SankeyData>,
  event: MouseEvent,
  element?: SVGRectElement
): void {
  const width = Math.max(4, node.x1 - node.x0);
  const height = Math.max(4, node.y1 - node.y0);
  const anchor =
    (element && resolveElementAnchor(element)) ??
    resolveChartPointAnchor(ctx, node.x0 + width / 2, node.y0 + height / 2, width, height);
  ctx.showTooltip(
    {
      title: node.name,
      label: ctx.i18n.messages.totalFlow,
      value: node.value,
      formattedValue: formatSankeyValue(node.value, ctx.i18n),
      color: node.color,
      anchor,
      datum: { id: node.id, name: node.name, column: node.column, value: node.value }
    },
    event.clientX,
    event.clientY
  );
}

export function showSankeyLinkTooltip(
  link: ComputedSankeyLinkModel,
  ctx: ChartRenderContext<SankeyData>,
  event: MouseEvent
): void {
  const midX = (link.sx + link.tx) / 2;
  const midY = (link.sy + link.ty) / 2;
  const width = link.isVertical ? Math.max(8, link.width) : 16;
  const height = link.isVertical ? 16 : Math.max(8, link.width);
  ctx.showTooltip(
    {
      title: `${link.source.name} → ${link.target.name}`,
      label: ctx.i18n.messages.flow,
      value: link.value,
      formattedValue: formatSankeyValue(link.value, ctx.i18n),
      color: link.source.color,
      anchor: resolveChartPointAnchor(ctx, midX, midY, width, height),
      datum: {
        source: link.source.id,
        sourceName: link.source.name,
        target: link.target.id,
        targetName: link.target.name,
        value: link.value
      }
    },
    event.clientX,
    event.clientY
  );
}
