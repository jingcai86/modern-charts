import { HTMLElementBase } from '../../core/dom';
import type { ChartRenderContext } from '../../core/types';
import type { ComputedScatterNodeModel } from '../../models/scatter.model';

import {
  buildScatterEventRegistration,
  buildScatterSymbolPath,
  resolveScatterNodeFill,
  showScatterNodeTooltip
} from './scatter-presentation';

export { buildScatterSymbolPath, showScatterNodeTooltip } from './scatter-presentation';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Dumb Presentation Renderer for a single Scatter / Bubble Node Item.
 */
export function renderScatterNodeItem(
  node: ComputedScatterNodeModel,
  ctx: ChartRenderContext<any>,
  initial = true
): SVGElement {
  const isCircle = node.symbol === 'circle';
  const el: SVGElement = isCircle
    ? document.createElementNS(SVG_NS, 'circle')
    : document.createElementNS(SVG_NS, 'path');

  el.setAttribute('class', 'mc-scatter-node');
  el.setAttribute('data-item-component', 'mc-scatter-item');
  el.setAttribute('data-series', node.seriesId);
  el.setAttribute('data-node-index', String(node.index));
  el.setAttribute('data-symbol', node.symbol);
  el.setAttribute('cx', String(node.px));
  el.setAttribute('cy', String(node.py));
  el.setAttribute('r', String(node.radius));

  if (!isCircle) {
    el.setAttribute(
      'd',
      buildScatterSymbolPath(node.symbol, node.px, node.py, node.radius)
    );
  }
  if (node.symbolRotate !== 0) {
    el.setAttribute('data-symbol-rotate', String(node.symbolRotate));
    el.setAttribute(
      'transform',
      `rotate(${node.symbolRotate} ${node.px} ${node.py})`
    );
  }
  if (node.blendMode && node.blendMode !== 'normal') {
    el.setAttribute('data-blend-mode', node.blendMode);
    el.style.mixBlendMode = node.blendMode;
  }

  const scatterFill = resolveScatterNodeFill(node, ctx);
  const baseOpacity = String(node.threshold.style.opacity ?? 0.74);
  el.setAttribute('fill', scatterFill);
  el.setAttribute('fill-opacity', baseOpacity);
  el.setAttribute('data-base-opacity', baseOpacity);
  el.setAttribute('stroke', node.threshold.style.stroke || node.color);
  el.setAttribute('stroke-width', '1.8');
  if (node.threshold.matched) {
    el.setAttribute('data-threshold-matched', 'true');
    el.setAttribute(
      'data-under-threshold',
      String(node.threshold.isUnderThreshold)
    );
  }
  const interactive = ctx.isInteractive !== false;
  if (interactive) {
    el.style.cursor = 'pointer';
  }

  const fallbackAnchor = {
    left: ctx.margin.left + node.px - node.radius,
    top: ctx.margin.top + node.py - node.radius,
    width: node.radius * 2,
    height: node.radius * 2,
    relative: true
  };

  ctx.decorateAriaItem(el, {
    type: 'scatter-node',
    index: node.index,
    total: node.totalNodes,
    id: node.label || `${node.seriesId}-${node.index}`,
    label: node.label || node.seriesId,
    seriesId: node.seriesId,
    category: `x=${node.xValue}`,
    value: node.yValue,
    formattedValue: `(${ctx.i18n.formatNumber(node.xValue, { useGrouping: false })}, ${ctx.i18n.formatNumber(node.yValue, { useGrouping: false })})`,
    color: node.color,
    anchor: fallbackAnchor,
    datum: {
      seriesId: node.seriesId,
      label: node.label,
      x: node.xValue,
      y: node.yValue,
      size: node.sizeValue,
      symbol: node.symbol,
      symbolRotate: node.symbolRotate,
      isUnderThreshold: node.threshold.isUnderThreshold
    }
  });

  if (initial) {
    ctx.animateItem(el, {
      type: 'point-pop',
      index: node.index,
      originX: node.px,
      originY: node.py
    });
  } else {
    el.setAttribute('data-animated', 'false');
  }

  if (interactive) {
    el.addEventListener('mouseenter', (e) => {
      el.setAttribute('fill-opacity', '0.96');
      showScatterNodeTooltip(
        node,
        el,
        ctx,
        (e as MouseEvent).clientX,
        (e as MouseEvent).clientY
      );
    });
    el.addEventListener('mouseleave', () => {
      el.setAttribute('fill-opacity', baseOpacity);
      ctx.hideTooltip();
    });
  }

  ctx.registerEventTarget(el, buildScatterEventRegistration(node));

  return el;
}

export class MCScatterItem extends HTMLElementBase {}
