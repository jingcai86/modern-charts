import type { ComputedLinePointModel, LineChartModel } from '../models/line.model';
import {
  LINE_POINT_HOVER_GROWTH,
  setLinePointRadius,
  showLinePointTooltip
} from '../presentation/items/line-point-hover';
import { buildScatterSymbolPath } from '../presentation/items/scatter-presentation';
import {
  buildLineSliceEventReg,
  createLineCrosshairs,
  getLineSliceBounds,
  showLineSliceTooltip
} from '../presentation/layers/line-slice-interaction';
import { createPointHitTest } from './point-hit';
import type {
  ChartEventTargetRegistration,
  ChartRenderContext,
  LineSeries
} from './types';
import type { WebGLLineRenderOptions } from './webgl-renderer.types';
import {
  buildWebGLSelectionOutline,
  registerWebGLSelectionItems
} from './webgl-selection';

const SVG_NS = 'http://www.w3.org/2000/svg';

export type ResolvePlotCoordsFn = (
  e: MouseEvent,
  ctx: ChartRenderContext<any>
) => { x: number; y: number };

function isSortedByPx(points: readonly ComputedLinePointModel[]): boolean {
  for (let i = 1; i < points.length; i++) {
    if (points[i].px < points[i - 1].px) return false;
  }
  return true;
}

function lowerBoundPx(
  points: readonly ComputedLinePointModel[],
  targetX: number,
  afterEqual = false
): number {
  let lo = 0;
  let hi = points.length;
  while (lo < hi) {
    const mid = Math.trunc((lo + hi) / 2);
    if (points[mid].px < targetX || (afterEqual && points[mid].px === targetX)) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function getLinePointStrokeWidth(point: ComputedLinePointModel): number {
  return point.threshold.style.strokeWidth ?? point.borderWidth;
}

function createLinePointPicker(model: LineChartModel) {
  let offset = 0;
  const indexedSeries = model.series.map(({ points }) => {
    const visible = points.filter(
      (p) => p.defined && p.radius > 0 && Number.isFinite(p.px) && Number.isFinite(p.py)
    );
    const maxHitR = visible.reduce(
      (max, point) => Math.max(max, point.radius * 1.12 + getLinePointStrokeWidth(point) * 2),
      0
    );
    const firstIndex = offset;
    offset += visible.length;
    return { points: visible, sorted: isSortedByPx(visible), maxHitR, firstIndex };
  });
  const hitsPoint = createPointHitTest();

  return (x: number, y: number, activePoint: ComputedLinePointModel | null) => {
    // In SVG, the last painted point receives the event when points overlap.
    for (let seriesIdx = indexedSeries.length - 1; seriesIdx >= 0; seriesIdx--) {
      const { points, sorted, maxHitR, firstIndex } = indexedSeries[seriesIdx];
      const maxRadius = maxHitR + (activePoint ? LINE_POINT_HOVER_GROWTH * 1.12 : 0);
      const start = sorted ? lowerBoundPx(points, x - maxRadius) : 0;
      const end = sorted ? lowerBoundPx(points, x + maxRadius, true) : points.length;
      for (let i = end - 1; i >= start; i--) {
        const point = points[i];
        const radius = point.radius + (point === activePoint ? LINE_POINT_HOVER_GROWTH : 0);
        if (
          hitsPoint(point.symbol, radius, getLinePointStrokeWidth(point), x - point.px, y - point.py)
        ) {
          return { point, gpuIndex: firstIndex + i };
        }
      }
    }
    return null;
  };
}

function createLineSlicePicker(model: LineChartModel, width: number) {
  const points = model.series[0].points;
  const step = width / points.length;
  const ordered = points.every((point) => Number.isFinite(point.px)) && isSortedByPx(points);
  return (x: number): number => {
    let idx = ordered ? lowerBoundPx(points, x + step / 2, true) - 1 : points.length - 1;
    for (; idx >= 0; idx--) {
      const bounds = getLineSliceBounds(points[idx].px, width, step);
      if (x >= bounds.left && x <= bounds.left + bounds.width) return idx;
      if (ordered && x > bounds.left + bounds.width) break;
    }
    return -1;
  };
}

function buildLinePointEventReg(pt: ComputedLinePointModel): ChartEventTargetRegistration {
  return {
    target: 'linePoint',
    category: 'item',
    id: pt.id,
    data: {
      id: pt.id,
      seriesId: pt.seriesId,
      x: pt.xValue,
      y: pt.yValue,
      value: pt.yValue,
      index: pt.globalIndex,
      pointIndex: pt.pointIndex,
      count: pt.totalPoints,
      total: pt.totalPoints,
      color: pt.color,
      position: { x: pt.px, y: pt.py },
      threshold: pt.threshold,
      datum: pt.raw
    }
  };
}

export function registerLineWebGLSelection(
  model: LineChartModel,
  ctx: ChartRenderContext<LineSeries[]>,
  options: WebGLLineRenderOptions
): void {
  if (!ctx.registerWebGLSelectionItem || options.renderPoints === false) return;
  for (const series of model.series) {
    registerWebGLSelectionItems(
      ctx,
      series.points.filter((point) => point.defined && point.radius > 0),
      (point) => point.id,
      buildLinePointEventReg,
      (point) =>
        buildWebGLSelectionOutline('path', {
          d: buildScatterSymbolPath(point.symbol, point.px, point.py, point.radius)
        }),
      (point) => ({
        type: 'point',
        label: `${point.seriesId} ${point.xValue}`,
        category: String(point.xValue)
      })
    );
  }
}

export function mountLineWebGLInteraction(
  model: LineChartModel,
  ctx: ChartRenderContext<LineSeries[]>,
  options: WebGLLineRenderOptions,
  resolvePlotCoords: ResolvePlotCoordsFn,
  updateHover: (gpuIndex: number) => void
): void {
  if (ctx.isInteractive === false || model.series.length === 0) return;
  const enableSlices =
    (options.enableSlices ?? model.enableSlices) && model.series[0].points.length > 0;
  const pickSlice = enableSlices ? createLineSlicePicker(model, ctx.innerWidth) : undefined;
  const pickPoint = options.renderPoints === false ? undefined : createLinePointPicker(model);
  if (!pickPoint && !pickSlice) return;

  const crosshairs = enableSlices ? createLineCrosshairs(model, ctx) : null;

  const hitRect = document.createElementNS(SVG_NS, 'rect');
  hitRect.setAttribute('class', 'mc-line-webgl-hit');
  hitRect.setAttribute('x', '0');
  hitRect.setAttribute('y', '0');
  hitRect.setAttribute('width', String(Math.max(0, ctx.innerWidth)));
  hitRect.setAttribute('height', String(Math.max(0, ctx.innerHeight)));
  hitRect.setAttribute('fill', 'transparent');
  ctx.layerGroup.appendChild(hitRect);

  const highlight = document.createElementNS(SVG_NS, 'path');
  highlight.setAttribute('class', 'mc-line-webgl-highlight');
  highlight.setAttribute('pointer-events', 'none');
  highlight.setAttribute('display', 'none');
  ctx.layerGroup.appendChild(highlight);

  let activePoint: ComputedLinePointModel | null = null;
  let activeSlice: number | undefined;
  const pick = (event: MouseEvent) => {
    const { x, y } = resolvePlotCoords(event, ctx);
    const slice = pickSlice?.(x) ?? -1;
    const mark = slice < 0 || options.pointsAboveSlices ? pickPoint?.(x, y, activePoint) : null;
    return { slice: mark ? -1 : slice, point: mark?.point ?? null, gpuIndex: mark?.gpuIndex ?? -1 };
  };

  ctx.registerEventTargetResolver?.(hitRect, (event) => {
    if (typeof (event as MouseEvent).clientX !== 'number') return null;
    const { point, slice } = pick(event as MouseEvent);
    if (point) return buildLinePointEventReg(point);
    return slice >= 0 ? buildLineSliceEventReg(model, slice) : null;
  });

  const clearHover = () => {
    activePoint = null;
    activeSlice = -1;
    highlight.setAttribute('display', 'none');
    highlight.removeAttribute('data-series-id');
    highlight.removeAttribute('data-point-index');
    crosshairs?.hide();
    hitRect.style.cursor = 'default';
    ctx.hideTooltip();
  };

  hitRect.addEventListener('mousemove', (event) => {
    const { point, slice, gpuIndex } = pick(event);
    if (point === activePoint && slice === activeSlice) return;
    clearHover();
    activePoint = point;
    activeSlice = slice;
    updateHover(gpuIndex);
    if (point) {
      setLinePointRadius(highlight, point, point.radius + LINE_POINT_HOVER_GROWTH);
      highlight.setAttribute('fill', point.color);
      highlight.setAttribute('stroke', point.threshold.style.stroke || point.color);
      highlight.setAttribute('stroke-width', String(getLinePointStrokeWidth(point)));
      highlight.setAttribute('opacity', String(point.threshold.style.opacity ?? 1));
      if (point.threshold.style.strokeDasharray) {
        highlight.setAttribute('stroke-dasharray', point.threshold.style.strokeDasharray);
      } else {
        highlight.removeAttribute('stroke-dasharray');
      }
      highlight.setAttribute('data-series-id', point.seriesId);
      highlight.setAttribute('data-point-index', String(point.pointIndex));
      highlight.removeAttribute('display');
      hitRect.style.cursor = 'pointer';
      showLinePointTooltip(point, highlight, ctx, event);
    } else if (slice >= 0 && crosshairs) {
      hitRect.style.cursor = 'crosshair';
      showLineSliceTooltip(model, slice, ctx, event, crosshairs);
    }
  });

  hitRect.addEventListener('mouseleave', () => {
    clearHover();
    updateHover(-1);
  });
}
