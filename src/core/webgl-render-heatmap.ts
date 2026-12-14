import { createWebGLSurfaceFactory, type WebGLSurfaceContext } from './webgl-surface';
import type { ChartEventTargetRegistration, ChartRenderContext } from './types';
import { resolvePlotCoords, trackWebGLHover } from './webgl-pointer';
import { showHeatmapCellTooltip } from '../presentation/items/rect-tooltip';
import type { ComputedHeatmapCellModel, HeatmapChartModel } from '../models/heatmap.model';
import type { HeatmapRow } from './types';
import { buildWebGLRectOutline, buildWebGLSelectionOutline, registerWebGLSelectionItems } from './webgl-selection';
import { pointHitsRoundedRect } from './webgl-rect-hit';
import { SVG_NS, getOrAssignGroupId, resolveNormalizedRgba, type NormalizedRgba } from './webgl-surface-utils';
import { drawRectActive, ensureHeatmapProgram, installRectRenderer, uploadQuadBuffers } from './webgl-surface-rects';
import { runQuadBufferTransition, type QuadFrameSnapshot } from './webgl-quad-animation';

function buildHeatmapCellEventReg(
  cell: ComputedHeatmapCellModel
): ChartEventTargetRegistration {
  return {
    target: 'heatmapCell',
    category: 'item',
    id: `${cell.rowId}-${cell.colId}`,
    data: {
      id: `${cell.rowId}-${cell.colId}`,
      row: cell.rowId,
      column: cell.colId,
      rowId: cell.rowId,
      colId: cell.colId,
      x: cell.colId,
      y: cell.rowId,
      value: cell.value,
      index: cell.index,
      count: cell.totalCount,
      color: cell.color,
      bounds: { x: cell.x, y: cell.y, width: cell.width, height: cell.height }
    }
  };
}

function pointHitsHeatmapCell(
  cell: ComputedHeatmapCellModel,
  lx: number,
  ly: number
): boolean {
  if (cell.shape === 'circle') {
    const cx = cell.x + cell.width / 2;
    const cy = cell.y + cell.height / 2;
    const r = cell.width / 2;
    const dx = lx - cx;
    const dy = ly - cy;
    return dx * dx + dy * dy <= r * r;
  }
  return pointHitsRoundedRect(cell.x, cell.y, cell.width, cell.height, cell.rx, lx, ly);
}

function createHeatmapGridPicker(
  model: HeatmapChartModel,
  ctx: ChartRenderContext<HeatmapRow[]>
): (lx: number, ly: number) => ComputedHeatmapCellModel | null {
  const rowCount = model.rowIds.length;
  const colCount = model.colIds.length;
  if (rowCount === 0 || colCount === 0 || model.cells.length === 0) {
    return () => null;
  }

  const bandW = typeof ctx.xScale?.bandwidth === 'function' ? ctx.xScale.bandwidth() : 36;
  const bandH = typeof ctx.yScale?.bandwidth === 'function' ? ctx.yScale.bandwidth() : 36;
  const firstColX = Number(ctx.xScale?.(model.colIds[0]) ?? 0);
  const lastColX = Number(ctx.xScale?.(model.colIds[colCount - 1]) ?? firstColX);
  const firstRowY = Number(ctx.yScale?.(model.rowIds[0]) ?? 0);
  const lastRowY = Number(ctx.yScale?.(model.rowIds[rowCount - 1]) ?? firstRowY);
  const colStep = colCount > 1 ? (lastColX - firstColX) / (colCount - 1) : bandW;
  const rowStep = rowCount > 1 ? (lastRowY - firstRowY) / (rowCount - 1) : bandH;

  return (lx: number, ly: number): ComputedHeatmapCellModel | null => {
    const estCol =
      colCount > 1 && Math.abs(colStep) > 1e-6
        ? Math.round((lx - firstColX - bandW / 2) / colStep)
        : 0;
    const estRow =
      rowCount > 1 && Math.abs(rowStep) > 1e-6
        ? Math.round((ly - firstRowY - bandH / 2) / rowStep)
        : 0;

    const c0 = Math.max(0, Math.min(colCount - 1, estCol));
    const r0 = Math.max(0, Math.min(rowCount - 1, estRow));

    const direct = model.cells[r0 * colCount + c0];
    if (direct && pointHitsHeatmapCell(direct, lx, ly)) return direct;

    for (let dr = -1; dr <= 1; dr++) {
      const r = r0 + dr;
      if (r < 0 || r >= rowCount) continue;
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const c = c0 + dc;
        if (c < 0 || c >= colCount) continue;
        const candidate = model.cells[r * colCount + c];
        if (candidate && pointHitsHeatmapCell(candidate, lx, ly)) return candidate;
      }
    }
    return null;
  };
}

function mountHeatmapInteraction(
  this: WebGLSurfaceContext,
  model: HeatmapChartModel,
  ctx: ChartRenderContext<HeatmapRow[]>
): void {
  if (ctx.isInteractive === false || model.cells.length === 0) return;

  const hitRect = document.createElementNS(SVG_NS, 'rect');
  hitRect.setAttribute('class', 'mc-heatmap-webgl-hit');
  hitRect.setAttribute('x', '0');
  hitRect.setAttribute('y', '0');
  hitRect.setAttribute('width', String(Math.max(0, ctx.innerWidth)));
  hitRect.setAttribute('height', String(Math.max(0, ctx.innerHeight)));
  hitRect.setAttribute('fill', 'transparent');

  ctx.layerGroup.appendChild(hitRect);

  const pickCell = createHeatmapGridPicker(model, ctx);
  const pickFromEvent = (ev: Event): ComputedHeatmapCellModel | null => {
    if (typeof (ev as MouseEvent).clientX !== 'number') return null;
    const { x, y } = resolvePlotCoords(ev as MouseEvent, ctx);
    return pickCell(x, y);
  };

  ctx.registerEventTargetResolver?.(hitRect, (ev) => {
    const cell = pickFromEvent(ev);
    return cell ? buildHeatmapCellEventReg(cell) : null;
  });

  trackWebGLHover(hitRect, pickFromEvent, ctx.hideTooltip, (cell, event) => {
    this.setMarkHover(cell?.index ?? -1, 1.12);
    if (!cell) return;
    showHeatmapCellTooltip(cell, ctx, event);
  });
}

function renderHeatmapLayer(
  this: WebGLSurfaceContext,
  model: HeatmapChartModel,
  ctx: ChartRenderContext<HeatmapRow[]>
): boolean {
  if (!this.isAvailable) return false;
  const gl = this.gl!;
  const handles = ensureHeatmapProgram.call(this, gl);
  if (!handles) return false;

  const cells = model.cells;
  const count = cells.length;

  ctx.layerGroup.replaceChildren();

  this.lastMode = 'heatmap';
  this.markHover[0] = -1;
  this.lastCount = count;
  this.lastClip = false;
  this.lastBlendMode = 'normal';

  if (count === 0) {
    this.clear();
    return true;
  }

  const rects = new Float32Array(count * 4);
  const fillColors = new Float32Array(count * 4);
  const cornerAndShape = new Float32Array(count * 2);
  const groupIds = new Float32Array(count);
  const groupMap = new Map<string, number>();
  const colorCache = new Map<string, NormalizedRgba>();

  for (let i = 0; i < count; i++) {
    const cell = cells[i];
    const o4 = i * 4;
    const o2 = i * 2;
    rects[o4] = cell.x;
    rects[o4 + 1] = cell.y;
    rects[o4 + 2] = cell.width;
    rects[o4 + 3] = cell.height;

    const col = resolveNormalizedRgba(cell.color, colorCache, 1);
    fillColors[o4] = col[0];
    fillColors[o4 + 1] = col[1];
    fillColors[o4 + 2] = col[2];
    fillColors[o4 + 3] = col[3];

    cornerAndShape[o2] = cell.rx;
    cornerAndShape[o2 + 1] = cell.shape === 'circle' ? 1 : 0;
    groupIds[i] = getOrAssignGroupId(groupMap, cell.rowId);
  }

  this.groupNameToIndex = groupMap;
  const snapshot: QuadFrameSnapshot = {
    rects,
    fillColors,
    cornerAndShape,
    groupIds,
    count,
    mode: 'heatmap'
  };
  const animated = runQuadBufferTransition({
    surface: this,
    prev: this.quadAnimPrev,
    next: snapshot,
    config: ctx.animationConfig,
    entranceKind: 'fade',
    upload: (frame) =>
      uploadQuadBuffers.call(this, gl, handles, frame.rects, frame.fillColors, frame.cornerAndShape, frame.groupIds),
    draw: () => drawRectActive.call(this)
  });
  this.quadAnimPrev = animated ? snapshot : null;
  if (!animated) {
    uploadQuadBuffers.call(this, gl, handles, rects, fillColors, cornerAndShape, groupIds);
  }
  drawRectActive.call(this);
  registerWebGLSelectionItems(
    ctx, cells,
    cell => `${cell.rowId}-${cell.colId}`,
    buildHeatmapCellEventReg,
    cell => cell.shape === 'circle'
      ? buildWebGLSelectionOutline('circle', {
          cx: cell.x + cell.width / 2, cy: cell.y + cell.height / 2, r: cell.width / 2
        })
      : buildWebGLRectOutline(cell.x, cell.y, cell.width, cell.height, cell.rx),
    cell => ({ type: 'cell', label: `${cell.rowId} × ${cell.colId}`, seriesId: cell.rowId, category: cell.colId })
  );
  mountHeatmapInteraction.call(this, model, ctx);
  return true;
}

export function installHeatmapRenderer(surface: WebGLSurfaceContext): void {
  surface.renderHeatmapLayer = renderHeatmapLayer;
}

export const createWebGL2ChartSurface = createWebGLSurfaceFactory(
  installRectRenderer,
  installHeatmapRenderer
);
