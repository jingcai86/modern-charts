import { createWebGLSurfaceFactory, type WebGLSurfaceContext } from './webgl-surface';
import type { ChartEventTargetRegistration, ChartRenderContext } from './types';
import { buildWebGLRectOutline, registerWebGLSelectionItems } from './webgl-selection';
import { resolvePlotCoords, trackWebGLHover } from './webgl-pointer';
import { showBarTooltip, type BarThresholdMeta } from '../presentation/items/rect-tooltip';
import {
  renderBarPaint, resolveBarItemFill, resolveBarItemPaint, resolveBarMatchStyleFill
} from '../presentation/items/bar-paint';
import type { BarChartModel, ComputedBarItemModel } from '../models/bar.model';
import type { BarDatum } from './types';
import { SVG_NS, getOrAssignGroupId, resolveNormalizedRgba, type NormalizedRgba } from './webgl-surface-utils';
import { pointHitsRoundedRect } from './webgl-rect-hit';
import { drawRectActive, ensureHeatmapProgram, installRectRenderer, uploadQuadBuffers } from './webgl-surface-rects';
import { runQuadBufferTransition, type QuadFrameSnapshot } from './webgl-quad-animation';

interface BarCategoryStats {
  count: number;
  absTotal: number;
  stackTotal: number;
}

export interface BarSvgPaint {
  element: SVGElement;
  bar: ComputedBarItemModel;
  groupId: number;
}

const DEFAULT_BAR_META: BarThresholdMeta = { coverage: 'none', markerIds: [] };

function isDirectCssColor(raw: string | undefined): raw is string {
  if (!raw) return false;
  const trimmed = raw.trim().toLowerCase();
  return (
    trimmed === 'transparent' ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('rgb') ||
    trimmed.startsWith('hsl')
  );
}

function buildBarBuffers(
  bars: readonly ComputedBarItemModel[],
  ctx: ChartRenderContext<BarDatum[]>
): {
  rects: Float32Array;
  fillColors: Float32Array;
  cornerAndShape: Float32Array;
  groupIds: Float32Array;
  groupMap: Map<string, number>;
  instanceCount: number;
  metaByIndex: BarThresholdMeta[];
  svgPaints: BarSvgPaint[];
  hoverPaintByIndex: (number | SVGElement)[];
} {
  const colorCache = new Map<string, NormalizedRgba>();
  const groupMap = new Map<string, number>();
  const count = bars.length;
  const rects = new Float32Array(count * 4);
  const fillColors = new Float32Array(count * 4);
  const cornerAndShape = new Float32Array(count * 2);
  const groupIds = new Float32Array(count);
  const metaByIndex = new Array<BarThresholdMeta>(count);
  const hasMarkers = ctx.markers.length > 0;
  const svgPaints: BarSvgPaint[] = [];
  const hoverPaintByIndex: (number | SVGElement)[] = [];
  let instanceCount = 0;

  for (const bar of bars) {
    const baseFill = resolveBarItemFill(bar, ctx);
    const paint = hasMarkers ? resolveBarItemPaint(bar, ctx, baseFill) : undefined;
    const { plan, hasItemScopeMatch, fullStyle } = paint ?? {};
    const fill = fullStyle
      ? resolveBarMatchStyleFill(fullStyle, bar.color, ctx)
      : baseFill;
    const isPartial = plan?.isPartial && !hasItemScopeMatch;
    const coverage = isPartial ? 'partial' : fullStyle ? 'full' : 'none';
    if (coverage !== 'none') {
      metaByIndex[bar.index] = {
        coverage,
        markerIds: plan?.matchedMarkerIds.length
          ? plan.matchedMarkerIds
          : bar.threshold.matchedMarkerIds
      };
    }
    const groupId = getOrAssignGroupId(groupMap, bar.key);

    // Paint SVG-only styles as sparse visual overlays. A shared hit area
    // still handles interactions in the same order for both kinds of marks.
    if (isPartial || fullStyle?.stroke || !isDirectCssColor(fill)) {
      const { element } = renderBarPaint(bar, ctx, paint ?? resolveBarItemPaint(bar, ctx, baseFill));
      element.setAttribute('aria-hidden', 'true');
      element.setAttribute('pointer-events', 'none');
      element.classList.add('mc-bar-webgl-paint');
      ctx.layerGroup.appendChild(element);
      svgPaints.push({ element, bar, groupId });
      hoverPaintByIndex[bar.index] = element;
      continue;
    }

    const o4 = instanceCount * 4;
    rects[o4] = bar.x;
    rects[o4 + 1] = bar.y;
    rects[o4 + 2] = bar.width;
    rects[o4 + 3] = bar.height;
    const opacity = bar.width > 0 && bar.height > 0 ? (fullStyle?.opacity ?? 1) : 0;
    fillColors.set(resolveNormalizedRgba(fill, colorCache, opacity), o4);
    cornerAndShape[instanceCount * 2] = bar.rx;
    groupIds[instanceCount] = groupId;
    hoverPaintByIndex[bar.index] = instanceCount++;
  }

  return {
    rects: rects.subarray(0, instanceCount * 4),
    fillColors: fillColors.subarray(0, instanceCount * 4),
    cornerAndShape: cornerAndShape.subarray(0, instanceCount * 2),
    groupIds: groupIds.subarray(0, instanceCount),
    groupMap,
    instanceCount,
    metaByIndex,
    svgPaints,
    hoverPaintByIndex
  };
}

function buildBarCategoryStats(
  bars: readonly ComputedBarItemModel[]
): Map<string, BarCategoryStats> {
  const stats = new Map<string, BarCategoryStats>();
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    let entry = stats.get(b.indexValue);
    if (!entry) {
      entry = { count: 0, absTotal: 0, stackTotal: 0 };
      stats.set(b.indexValue, entry);
    }
    entry.count += 1;
    entry.absTotal += Math.abs(b.value);
    entry.stackTotal += b.value;
  }
  return stats;
}

function buildBarEventReg(
  bar: ComputedBarItemModel,
  model: BarChartModel,
  meta: BarThresholdMeta,
  categoryStats: Map<string, BarCategoryStats>
): ChartEventTargetRegistration {
  const stats = categoryStats.get(bar.indexValue);
  const absTotal = stats?.absTotal ?? Math.abs(bar.value);
  const stackTotal = stats?.stackTotal ?? bar.value;
  const percentage = absTotal > 0 ? (Math.abs(bar.value) / absTotal) * 100 : 0;
  const effectiveColor = meta.coverage === 'full' ? bar.color : bar.originalColor;

  return {
    target: 'barItem',
    category: 'item',
    id: bar.id,
    data: {
      id: bar.id,
      key: bar.key,
      seriesId: bar.key,
      category: bar.indexValue,
      indexValue: bar.indexValue,
      value: bar.value,
      index: bar.index,
      count: bar.total,
      total: bar.total,
      seriesCount: model.activeKeys.length || 1,
      categoryBarCount: stats?.count ?? 1,
      stackTotal,
      percentage,
      color: effectiveColor,
      originalColor: bar.originalColor,
      layout: model.layout,
      groupMode: model.groupMode,
      isHorizontal: bar.isHorizontal,
      bounds: { x: bar.x, y: bar.y, width: bar.width, height: bar.height },
      threshold: bar.threshold,
      thresholdCoverage: meta.coverage,
      matchedMarkerIds: meta.markerIds,
      datum: bar.datum
    }
  };
}

function pointHitsBar(
  bar: ComputedBarItemModel,
  lx: number,
  ly: number
): boolean {
  if (bar.width >= 1 && bar.height >= 1) {
    return pointHitsRoundedRect(bar.x, bar.y, bar.width, bar.height, bar.rx, lx, ly);
  }
  const halfPadX = bar.width < 1 ? (1 - bar.width) / 2 : 0;
  const halfPadY = bar.height < 1 ? (1 - bar.height) / 2 : 0;
  return (
    lx >= bar.x - halfPadX &&
    lx <= bar.x + bar.width + halfPadX &&
    ly >= bar.y - halfPadY &&
    ly <= bar.y + bar.height + halfPadY
  );
}

function createBarPicker(
  model: BarChartModel
): (lx: number, ly: number) => ComputedBarItemModel | null {
  const bars = model.bars;
  if (bars.length === 0) return () => null;

  const isHorizontal = model.layout === 'horizontal';
  const bandSpan = Math.max(1, isHorizontal ? model.innerHeight : model.innerWidth);
  const bucketSize = Math.max(4, bandSpan / Math.min(bars.length, 512));
  const buckets = new Map<number, number[]>();

  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    if (!Number.isFinite(b.x) || !Number.isFinite(b.y) || b.width <= 0 || b.height <= 0) {
      continue;
    }
    const bandExtent = isHorizontal ? b.height : b.width;
    const halfPad = bandExtent < 1 ? (1 - bandExtent) / 2 : 0;
    const start = (isHorizontal ? b.y : b.x) - halfPad;
    const end = (isHorizontal ? b.y + b.height : b.x + b.width) + halfPad;
    const b0 = Math.floor(start / bucketSize);
    const b1 = Math.floor(end / bucketSize);
    for (let bi = b0; bi <= b1; bi++) {
      let list = buckets.get(bi);
      if (!list) {
        list = [];
        buckets.set(bi, list);
      }
      list.push(i);
    }
  }

  return (lx: number, ly: number): ComputedBarItemModel | null => {
    const coord = isHorizontal ? ly : lx;
    const bucket = buckets.get(Math.floor(coord / bucketSize));
    if (!bucket) return null;
    for (let k = bucket.length - 1; k >= 0; k--) {
      const candidate = bars[bucket[k]];
      if (pointHitsBar(candidate, lx, ly)) return candidate;
    }
    return null;
  };
}

function mountBarInteraction(
  this: WebGLSurfaceContext,
  model: BarChartModel,
  ctx: ChartRenderContext<BarDatum[]>,
  metaByIndex: BarThresholdMeta[],
  hoverPaintByIndex: readonly (number | SVGElement)[]
): void {
  if (ctx.isInteractive === false || model.bars.length === 0) return;

  const hitRect = document.createElementNS(SVG_NS, 'rect');
  hitRect.setAttribute('class', 'mc-bar-webgl-hit');
  hitRect.setAttribute('x', '0');
  hitRect.setAttribute('y', '0');
  hitRect.setAttribute('width', String(Math.max(0, ctx.innerWidth)));
  hitRect.setAttribute('height', String(Math.max(0, ctx.innerHeight)));
  hitRect.setAttribute('fill', 'transparent');

  ctx.layerGroup.appendChild(hitRect);

  const pickBar = createBarPicker(model);
  const categoryStats = buildBarCategoryStats(model.bars);
  const pickFromEvent = (ev: Event): ComputedBarItemModel | null => {
    if (typeof (ev as MouseEvent).clientX !== 'number') return null;
    const { x, y } = resolvePlotCoords(ev as MouseEvent, ctx);
    return pickBar(x, y);
  };
  const metaOf = (bar: ComputedBarItemModel): BarThresholdMeta =>
    metaByIndex[bar.index] ?? DEFAULT_BAR_META;

  ctx.registerEventTargetResolver?.(hitRect, (ev) => {
    const bar = pickFromEvent(ev);
    return bar ? buildBarEventReg(bar, model, metaOf(bar), categoryStats) : null;
  });

  let hoveredSvg: SVGElement | undefined;
  trackWebGLHover(hitRect, pickFromEvent, ctx.hideTooltip, (bar, event) => {
    hoveredSvg?.style.removeProperty('filter');
    const paint = bar ? hoverPaintByIndex[bar.index] : -1;
    hoveredSvg = typeof paint === 'number' ? undefined : paint;
    if (hoveredSvg) hoveredSvg.style.filter = 'brightness(1.1)';
    this.setMarkHover(typeof paint === 'number' ? paint : -1, 1.1);
    if (bar) showBarTooltip(bar, metaOf(bar), ctx, event, hoveredSvg);
  });
}

function syncBarSvgPaints(this: WebGLSurfaceContext): void {
  const { k, x, y } = this.transform;
  const [left, top, right, bottom] = this.brushRect;
  const brushing = right > left && bottom > top;
  for (const { element, bar, groupId } of this.barSvgPaints) {
    const cx = (bar.x + bar.width / 2 + this.dims.marginLeft) * k + x;
    const cy = (bar.y + bar.height / 2 + this.dims.marginTop) * k + y;
    const dimmed = (this.focusedGroup >= 0 && groupId !== this.focusedGroup) ||
      (brushing && (cx < left || cx > right || cy < top || cy > bottom));
    if (dimmed) element.style.opacity = String(this.dimAlpha);
    else element.style.removeProperty('opacity');
  }
}

function drawBarActive(this: WebGLSurfaceContext): void {
  syncBarSvgPaints.call(this);
  if (this.lastCount === 0) {
    this.clear();
    return;
  }
  drawRectActive.call(this);
}

function renderBarLayer(
  this: WebGLSurfaceContext,
  model: BarChartModel,
  ctx: ChartRenderContext<BarDatum[]>
): boolean {
  if (!this.isAvailable) return false;
  const gl = this.gl!;
  const handles = ensureHeatmapProgram.call(this, gl);
  if (!handles) return false;

  ctx.layerGroup.replaceChildren();

  this.lastMode = 'bar';
  this.markHover[0] = -1;
  this.barSvgPaints = [];
  this.lastClip = false;
  this.lastBlendMode = 'normal';

  if (model.bars.length === 0) {
    this.lastCount = 0;
    this.clear();
    return true;
  }

  const { rects, fillColors, cornerAndShape, groupIds, groupMap, instanceCount, metaByIndex, svgPaints, hoverPaintByIndex } =
    buildBarBuffers(model.bars, ctx);
  this.lastCount = instanceCount;
  this.barSvgPaints = svgPaints;

  this.groupNameToIndex = groupMap;
  if (instanceCount > 0) {
    const snapshot: QuadFrameSnapshot = {
      rects,
      fillColors,
      cornerAndShape,
      groupIds,
      count: instanceCount,
      mode: 'bar'
    };
    const animated = runQuadBufferTransition({
      surface: this,
      prev: this.quadAnimPrev,
      next: snapshot,
      config: ctx.animationConfig,
      entranceKind: model.layout === 'horizontal' ? 'bars-horizontal' : 'bars-vertical',
      upload: (frame) =>
        uploadQuadBuffers.call(this, gl, handles, frame.rects, frame.fillColors, frame.cornerAndShape, frame.groupIds),
      draw: () => drawBarActive.call(this)
    });
    this.quadAnimPrev = animated ? snapshot : null;
    if (!animated) {
      uploadQuadBuffers.call(this, gl, handles, rects, fillColors, cornerAndShape, groupIds);
    }
  } else {
    this.quadAnimPrev = null;
  }
  if (ctx.registerWebGLSelectionItem) {
    const categoryStats = buildBarCategoryStats(model.bars);
    registerWebGLSelectionItems(
      ctx, model.bars,
      bar => bar.id,
      bar => buildBarEventReg(bar, model, metaByIndex?.[bar.index] ?? DEFAULT_BAR_META, categoryStats),
      bar => buildWebGLRectOutline(bar.x, bar.y, bar.width, bar.height, bar.rx),
      bar => ({ type: 'bar', label: `${bar.key} in ${bar.indexValue}` })
    );
  }
  drawBarActive.call(this);
  mountBarInteraction.call(this, model, ctx, metaByIndex, hoverPaintByIndex);
  return true;
}

export function installBarRenderer(surface: WebGLSurfaceContext): void {
  surface.renderBarLayer = renderBarLayer;
  surface.drawModes.bar = drawBarActive;
}

export const createWebGL2ChartSurface = createWebGLSurfaceFactory(
  installRectRenderer,
  installBarRenderer
);
