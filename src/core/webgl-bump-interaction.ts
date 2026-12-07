import type {
  BumpChartModel,
  ComputedBumpPointModel,
  ComputedBumpSeriesModel
} from '../models/bump.model';
import {
  applyBumpSeriesHighlight,
  buildBumpPointEventRegistration,
  buildBumpSeriesEventRegistration,
  clearBumpSeriesHighlight,
  renderBumpPointItem,
  showBumpPointTooltip
} from '../presentation/items/bump.item';
import type { BumpSeries, ChartRenderContext } from './types';
import type { BumpWebGLGeometry } from './webgl-bump-geometry';
import { resolvePlotCoords } from './webgl-pointer';
import { buildWebGLSelectionOutline, registerWebGLSelectionItems } from './webgl-selection';

const SVG_NS = 'http://www.w3.org/2000/svg';
const COLUMN_SIZE = 32;
const MAX_WEBGL_FOCUS_POINTS = 500;

interface BumpTrajectorySegment {
  series: ComputedBumpSeriesModel;
  points: readonly number[];
  offset: number;
}

type BumpHit =
  | { point: ComputedBumpPointModel; series?: never }
  | { point?: never; series: ComputedBumpSeriesModel };

function addToColumns<T>(
  columns: Map<number, T[]>,
  item: T,
  min: number,
  max: number,
  maxColumn: number
): void {
  const last = Math.min(maxColumn, Math.floor(max / COLUMN_SIZE));
  for (let col = Math.max(0, Math.floor(min / COLUMN_SIZE)); col <= last; col++) {
    const entries = columns.get(col);
    if (entries) entries.push(item);
    else columns.set(col, [item]);
  }
}

function distanceSquaredToSegment(segment: BumpTrajectorySegment, x: number, y: number): number {
  const { points, offset } = segment;
  const dx = points[offset + 2] - points[offset];
  const dy = points[offset + 3] - points[offset + 1];
  const vx = x - points[offset];
  const vy = y - points[offset + 1];
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, (vx * dx + vy * dy) / length));
  return (vx - t * dx) ** 2 + (vy - t * dy) ** 2;
}

function pickTopmost<T>(
  entries: readonly T[] | undefined,
  seriesId: (item: T) => string,
  contains: (item: T) => boolean,
  focusedId?: string
): T | undefined {
  let topmost: T | undefined;
  if (!entries) return undefined;
  for (let i = entries.length - 1; i >= 0; i--) {
    const item = entries[i];
    if (topmost && seriesId(item) !== focusedId) continue;
    if (!contains(item)) continue;
    if (seriesId(item) === focusedId) return item;
    topmost ??= item;
  }
  return topmost;
}

function createBumpPicker(
  geometry: BumpWebGLGeometry,
  model: BumpChartModel,
  innerWidth: number
) {
  const points = new Map<number, ComputedBumpPointModel[]>();
  const segments = new Map<number, BumpTrajectorySegment[]>();
  const maxColumn = Math.floor(innerWidth / COLUMN_SIZE);
  const maxPointSize = Math.max(model.activePointSize, model.inactivePointSize);
  const pointPad = (maxPointSize + model.pointBorderWidth) / 2;
  const linePad = Math.max(model.activeLineWidth, model.inactiveLineWidth) / 2;
  for (const item of geometry.series) {
    for (const point of item.points) {
      addToColumns(points, point, point.px - pointPad, point.px + pointPad, maxColumn);
    }
    for (let offset = 0; offset < item.segments.length; offset += 4) {
      const [left, right] = [item.segments[offset], item.segments[offset + 2]];
      addToColumns(
        segments,
        { series: item.model, points: item.segments, offset },
        Math.min(left, right) - linePad,
        Math.max(left, right) + linePad,
        maxColumn
      );
    }
  }

  return (x: number, y: number, focusedId?: string): BumpHit | null => {
    const column = Math.floor(x / COLUMN_SIZE);
    const point = pickTopmost(points.get(column), (entry) => entry.seriesId, (entry) => {
      const size = focusedId === undefined ? model.pointSize
        : entry.seriesId === focusedId ? model.activePointSize : model.inactivePointSize;
      const r = (size + entry.borderWidth) / 2;
      return size > 0 && (x - entry.px) ** 2 + (y - entry.py) ** 2 <= r * r;
    }, focusedId);
    if (point) return { point };

    const segment = pickTopmost(segments.get(column), (entry) => entry.series.id, (entry) => {
      const width = focusedId === undefined ? model.lineWidth
        : entry.series.id === focusedId ? model.activeLineWidth : model.inactiveLineWidth;
      return distanceSquaredToSegment(entry, x, y) <= (width / 2) ** 2;
    }, focusedId);
    return segment ? { series: segment.series } : null;
  };
}

function nearestPoint(series: ComputedBumpSeriesModel, x: number): ComputedBumpPointModel | undefined {
  let closest: ComputedBumpPointModel | undefined;
  for (const point of series.points) {
    if (point.defined && (!closest || Math.abs(point.px - x) < Math.abs(closest.px - x))) {
      closest = point;
    }
  }
  return closest;
}

function registerBumpSelection(
  geometry: BumpWebGLGeometry,
  ctx: ChartRenderContext<BumpSeries[]>
): ComputedBumpPointModel[] {
  const points = geometry.series.flatMap((series) => series.points);
  // Match the SVG selection engine: when points are present, clicking a
  // trajectory selects the nearest point in that series.
  const lines = points.length ? [] : geometry.series.filter((series) => series.segments.length > 0);
  registerWebGLSelectionItems(
    ctx,
    lines,
    ({ model }) => model.id,
    ({ model }) => buildBumpSeriesEventRegistration(model),
    ({ model }) => buildWebGLSelectionOutline('path', { d: model.linePathD }),
    ({ model }) => ({ label: model.id, color: model.color })
  );
  registerWebGLSelectionItems(
    ctx,
    points,
    (point) => point.id,
    buildBumpPointEventRegistration,
    (point) => buildWebGLSelectionOutline('circle', { cx: point.px, cy: point.py, r: point.radius }),
    (point) => ({
      type: 'bump-point',
      label: `${point.seriesId} ${point.xValue}`,
      category: String(point.xValue)
    })
  );
  return points;
}

export function mountBumpWebGLInteraction(
  geometry: BumpWebGLGeometry,
  model: BumpChartModel,
  ctx: ChartRenderContext<BumpSeries[]>
): void {
  if (!ctx.isInteractive || geometry.buffers.segCount + geometry.buffers.pointCount === 0) return;
  const points = registerBumpSelection(geometry, ctx);
  const { layerGroup } = ctx;
  if (ctx.ariaConfig.isFocusable) {
    const count = Math.min(points.length, MAX_WEBGL_FOCUS_POINTS);
    const stride = (points.length - 1) / Math.max(1, count - 1);
    // Sample the entire point list so dense charts still expose later series.
    for (let i = 0; i < count; i++) {
      const point = points[Math.round(i * stride)];
      layerGroup.appendChild(renderBumpPointItem(point, ctx, false, true));
    }
  }

  const hitRect = document.createElementNS(SVG_NS, 'rect');
  hitRect.setAttribute('class', 'mc-bump-webgl-hit');
  hitRect.setAttribute('width', String(ctx.innerWidth));
  hitRect.setAttribute('height', String(ctx.innerHeight));
  hitRect.setAttribute('fill', 'transparent');
  hitRect.setAttribute('aria-hidden', 'true');
  layerGroup.appendChild(hitRect);

  const highlight = document.createElementNS(SVG_NS, 'circle');
  highlight.setAttribute('class', 'mc-bump-webgl-highlight');
  highlight.setAttribute('pointer-events', 'none');
  highlight.setAttribute('display', 'none');
  highlight.setAttribute('aria-hidden', 'true');
  layerGroup.appendChild(highlight);

  const pick = createBumpPicker(geometry, model, ctx.innerWidth);
  let focusedId: string | undefined;
  let previousPoint: ComputedBumpPointModel | undefined;
  let previousMark: ComputedBumpPointModel | undefined;
  ctx.registerEventTargetResolver?.(hitRect, (event) => {
    if (!(event instanceof MouseEvent)) return null;
    const { x, y } = resolvePlotCoords(event, ctx);
    const hit = pick(x, y, focusedId);
    if (hit?.point) return buildBumpPointEventRegistration(hit.point);
    return hit?.series ? buildBumpSeriesEventRegistration(hit.series) : null;
  });

  const clear = () => {
    if (focusedId === undefined) return;
    focusedId = previousPoint = previousMark = undefined;
    highlight.setAttribute('display', 'none');
    hitRect.style.cursor = 'default';
    clearBumpSeriesHighlight(ctx);
    ctx.hideTooltip();
  };
  const hover = (event: MouseEvent) => {
    const { x, y } = resolvePlotCoords(event, ctx);
    const hit = pick(x, y, focusedId);
    if (!hit) {
      clear();
      return;
    }
    const point = hit.point ? hit.point : nearestPoint(hit.series, x);
    const nextId = hit.point ? hit.point.seriesId : hit.series.id;
    if (nextId !== focusedId) {
      focusedId = nextId;
      hitRect.style.cursor = 'pointer';
      applyBumpSeriesHighlight(ctx, nextId);
    }

    if (hit.point !== previousMark) {
      previousMark = hit.point;
      if (hit.point) {
        highlight.setAttribute('cx', String(hit.point.px));
        highlight.setAttribute('cy', String(hit.point.py));
        highlight.setAttribute('r', String(model.activePointSize / 2));
        highlight.setAttribute('fill', hit.point.color);
        highlight.setAttribute('stroke', hit.point.color);
        highlight.setAttribute('stroke-width', String(hit.point.borderWidth));
        highlight.removeAttribute('display');
      } else {
        highlight.setAttribute('display', 'none');
      }
    }
    if (point && (point !== previousPoint || !hit.point)) {
      showBumpPointTooltip(
        point, hit.point ? highlight : null, ctx, event.clientX, event.clientY
      );
    }
    previousPoint = point;
  };
  hitRect.addEventListener('mouseenter', hover);
  hitRect.addEventListener('mousemove', hover);
  hitRect.addEventListener('mouseleave', clear);
}
