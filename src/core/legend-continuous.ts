import { recordLayerItem } from './chart-layers';
import { getLegendAlignmentOffset, getLegendMarginSide, getLegendPlacementAlign } from './legend-layout';
import { allocateUniqueSvgId } from './threshold-clip';
import type { SequentialColorScale } from './color-schemes';
import type { ChartRenderContext, ResolvedLegendConfig } from './types';

const SVG_NS = 'http://www.w3.org/2000/svg';

export function renderContinuousLegend(
  ctx: ChartRenderContext<any>,
  cfg: ResolvedLegendConfig,
  minVal: number,
  maxVal: number,
  seqScale: SequentialColorScale
): void {
  const defs = ctx.svg.querySelector('.mc-chart-defs');
  const gradId = allocateUniqueSvgId('mc-legend-continuous-grad');
  const side = getLegendMarginSide(cfg.position);
  const isVertical = side === 'left' || side === 'right';
  if (defs) {
    const grad = document.createElementNS(SVG_NS, 'linearGradient');
    grad.setAttribute('id', gradId);
    grad.setAttribute('x1', '0%');
    grad.setAttribute('y1', isVertical ? '100%' : '0%');
    grad.setAttribute('x2', isVertical ? '0%' : '100%');
    grad.setAttribute('y2', '0%');
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const stop = document.createElementNS(SVG_NS, 'stop');
      stop.setAttribute('offset', `${t * 100}%`);
      stop.setAttribute(
        'stop-color',
        seqScale(minVal + t * (maxVal - minVal))
      );
      grad.appendChild(stop);
    }
    defs.appendChild(grad);
  }

  const barLen = isVertical
    ? Math.min(130, Math.max(60, ctx.innerHeight * 0.45))
    : Math.min(140, Math.max(70, ctx.innerWidth * 0.36));
  const barThick = 10;

  let originX = 0;
  let originY = 0;
  if (side === 'top' || side === 'bottom') {
    const spareWidth = ctx.innerWidth - barLen;
    // The bare top position historically places this legend near the right edge.
    const align = getLegendPlacementAlign(cfg.position, cfg.position === 'top' ? 'end' : 'middle');
    const edgeInset = cfg.position === 'top' ? 28 : Math.min(28, Math.max(0, spareWidth / 4));
    originX = edgeInset + getLegendAlignmentOffset(spareWidth - 2 * edgeInset, align);
    if (side === 'top') {
      originY = -22;
    } else {
      const hasBottomAxis = Boolean(ctx.xScale);
      const hasXTitle = hasBottomAxis && Boolean(ctx.config.xTitle);
      originY = ctx.innerHeight + (hasBottomAxis ? (hasXTitle ? 46 : 28) : 12);
    }
  } else {
    originX = side === 'right' ? ctx.innerWidth + 16 : -Math.max(36, ctx.margin.left - 18);
    const spareHeight = ctx.innerHeight - barLen;
    const edgeInset = Math.min(18, Math.max(0, spareHeight / 4));
    const align = getLegendPlacementAlign(cfg.position);
    originY = edgeInset + getLegendAlignmentOffset(spareHeight - 2 * edgeInset, align);
  }

  const legendG = document.createElementNS(SVG_NS, 'g');
  legendG.setAttribute(
    'class',
    `mc-legend mc-legend--continuous mc-legend--${cfg.position}`
  );
  legendG.setAttribute('data-legend-type', 'continuous');
  legendG.setAttribute('data-legend-position', cfg.position);
  legendG.setAttribute('data-min', String(minVal));
  legendG.setAttribute('data-max', String(maxVal));
  legendG.setAttribute(
    'transform',
    `translate(${Math.round(originX)}, ${Math.round(originY)})`
  );

  const barRect = document.createElementNS(SVG_NS, 'rect');
  barRect.setAttribute('class', 'mc-legend-gradient-bar');
  barRect.setAttribute('x', '0');
  barRect.setAttribute('y', '0');
  barRect.setAttribute('width', String(isVertical ? barThick : barLen));
  barRect.setAttribute('height', String(isVertical ? barLen : barThick));
  barRect.setAttribute('rx', '4');
  barRect.setAttribute('fill', defs ? `url(#${gradId})` : seqScale(maxVal));
  legendG.appendChild(barRect);

  if (cfg.calculable) {
    legendG.setAttribute('data-calculable', 'true');
    const minHandle = document.createElementNS(SVG_NS, 'circle');
    minHandle.setAttribute(
      'class',
      'mc-legend-handle mc-legend-handle--min'
    );
    minHandle.setAttribute('data-handle', 'min');
    minHandle.setAttribute('cx', isVertical ? String(barThick / 2) : '0');
    minHandle.setAttribute('cy', isVertical ? String(barLen) : String(barThick / 2));
    minHandle.setAttribute('r', '6');
    minHandle.setAttribute('fill', seqScale(minVal));
    minHandle.setAttribute('stroke', '#ffffff');
    minHandle.setAttribute('stroke-width', '2');

    const maxHandle = document.createElementNS(SVG_NS, 'circle');
    maxHandle.setAttribute(
      'class',
      'mc-legend-handle mc-legend-handle--max'
    );
    maxHandle.setAttribute('data-handle', 'max');
    maxHandle.setAttribute('cx', isVertical ? String(barThick / 2) : String(barLen));
    maxHandle.setAttribute('cy', isVertical ? '0' : String(barThick / 2));
    maxHandle.setAttribute('r', '6');
    maxHandle.setAttribute('fill', seqScale(maxVal));
    maxHandle.setAttribute('stroke', '#ffffff');
    maxHandle.setAttribute('stroke-width', '2');

    legendG.append(minHandle, maxHandle);
  }

  ctx.renderLabel(legendG, {
    id: 'legend-continuous-min',
    text: String(minVal),
    x: isVertical ? barThick / 2 : -6,
    y: isVertical ? barLen + 12 : barThick / 2,
    type: 'legend',
    anchor: isVertical ? 'middle' : 'end',
    baseline: 'middle',
    fontSize: cfg.fontSize ?? 10,
    color: ctx.theme.mutedTextColor
  });

  ctx.renderLabel(legendG, {
    id: 'legend-continuous-max',
    text: String(maxVal),
    x: isVertical ? barThick / 2 : barLen + 6,
    y: isVertical ? -10 : barThick / 2,
    type: 'legend',
    anchor: isVertical ? 'middle' : 'start',
    baseline: 'middle',
    fontSize: cfg.fontSize ?? 10,
    color: ctx.theme.mutedTextColor
  });

  ctx.layerGroup.appendChild(legendG);
  recordLayerItem(
    ctx,
    {
      id: 'continuous',
      label: `${minVal}–${maxVal}`,
      color: seqScale(maxVal),
      value: `${minVal}–${maxVal}`
    },
    barRect,
    legendG
  );
}
