import { createWebGLSurfaceFactory, type WebGLSurfaceContext } from './webgl-surface';
import type { ChartEventTargetRegistration, ChartRenderContext } from './types';
import { buildWebGLRectOutline, registerWebGLSelectionItems } from './webgl-selection';
import { resolvePlotCoords, trackWebGLHover } from './webgl-pointer';
import { drawRectActive, ensureHeatmapProgram, installRectRenderer, uploadQuadBuffers } from './webgl-surface-rects';
import { showTreemapTileTooltip } from '../presentation/items/rect-tooltip';
import type { ComputedTreemapLeafModel, ComputedTreemapParentModel, TreemapChartModel } from '../models/treemap.model';
import type { HierarchyNode } from './types';
import { pointHitsRoundedRect } from './webgl-rect-hit';
import { SVG_NS, getOrAssignGroupId, resolveNormalizedRgba, type NormalizedRgba } from './webgl-surface-utils';

function buildTreemapTileEventReg(
  leaf: ComputedTreemapLeafModel
): ChartEventTargetRegistration {
  return {
    target: 'treemapTile',
    category: 'item',
    id: leaf.name,
    data: {
      id: leaf.name,
      name: leaf.name,
      category: leaf.category,
      value: leaf.value,
      index: leaf.index,
      count: leaf.totalLeaves,
      color: leaf.color,
      bounds: { x: leaf.x0, y: leaf.y0, width: leaf.width, height: leaf.height }
    }
  };
}

function createTreemapTilePicker(
  leaves: readonly ComputedTreemapLeafModel[],
  innerWidth: number,
  innerHeight: number
): (lx: number, ly: number) => number | null {
  const count = leaves.length;
  if (count === 0) return () => null;

  if (count <= 64) {
    return (lx: number, ly: number): number | null => {
      for (let i = count - 1; i >= 0; i--) {
        const leaf = leaves[i];
        if (pointHitsRoundedRect(leaf.x0, leaf.y0, leaf.width, leaf.height, leaf.rx, lx, ly)) {
          return i;
        }
      }
      return null;
    };
  }

  const cols = 24;
  const rows = 24;
  const cellW = Math.max(1, innerWidth / cols);
  const cellH = Math.max(1, innerHeight / rows);
  const buckets = new Array<number[] | undefined>(cols * rows);

  for (let i = 0; i < count; i++) {
    const leaf = leaves[i];
    const xStart = Math.max(0, Math.min(cols - 1, Math.floor(leaf.x0 / cellW)));
    const xEnd = Math.max(
      0,
      Math.min(cols - 1, Math.floor((leaf.x0 + leaf.width) / cellW))
    );
    const yStart = Math.max(0, Math.min(rows - 1, Math.floor(leaf.y0 / cellH)));
    const yEnd = Math.max(
      0,
      Math.min(rows - 1, Math.floor((leaf.y0 + leaf.height) / cellH))
    );
    for (let gy = yStart; gy <= yEnd; gy++) {
      const rowOffset = gy * cols;
      for (let gx = xStart; gx <= xEnd; gx++) {
        const idx = rowOffset + gx;
        let bucket = buckets[idx];
        if (!bucket) {
          bucket = [];
          buckets[idx] = bucket;
        }
        bucket.push(i);
      }
    }
  }

  return (lx: number, ly: number): number | null => {
    const gx = Math.floor(lx / cellW);
    const gy = Math.floor(ly / cellH);
    if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) return null;
    const bucket = buckets[gy * cols + gx];
    if (!bucket) return null;
    for (let b = bucket.length - 1; b >= 0; b--) {
      const leaf = leaves[bucket[b]];
      if (pointHitsRoundedRect(leaf.x0, leaf.y0, leaf.width, leaf.height, leaf.rx, lx, ly)) {
        return bucket[b];
      }
    }
    return null;
  };
}

function findTreemapParentAt(
  parents: readonly ComputedTreemapParentModel[],
  lx: number,
  ly: number
): ComputedTreemapParentModel | null {
  for (let i = parents.length - 1; i >= 0; i--) {
    const parent = parents[i];
    if (
      parent.width > 2 &&
      parent.height > 2 &&
      pointHitsRoundedRect(parent.x0, parent.y0, parent.width, parent.height, parent.rx, lx, ly)
    ) {
      return parent;
    }
  }
  return null;
}

function mountTreemapInteraction(
  this: WebGLSurfaceContext,
  model: TreemapChartModel,
  leaves: readonly ComputedTreemapLeafModel[],
  parentCount: number,
  ctx: ChartRenderContext<HierarchyNode>,
  onDrilldown?: (pathNames: string[]) => void
): void {
  if (ctx.isInteractive === false || leaves.length === 0) return;

  const hitY =
    model.isDrilledDown && model.breadcrumbHeight > 0
      ? model.breadcrumbHeight
      : 0;
  const hitRect = document.createElementNS(SVG_NS, 'rect');
  hitRect.setAttribute('class', 'mc-treemap-webgl-hit');
  hitRect.setAttribute('x', '0');
  hitRect.setAttribute('y', String(hitY));
  hitRect.setAttribute('width', String(Math.max(0, ctx.innerWidth)));
  hitRect.setAttribute('height', String(Math.max(0, ctx.innerHeight - hitY)));
  hitRect.setAttribute('fill', 'transparent');

  ctx.layerGroup.appendChild(hitRect);

  const pickLeaf = createTreemapTilePicker(
    leaves,
    ctx.innerWidth,
    ctx.innerHeight
  );
  const pickFromEvent = (ev: Event): number | null => {
    if (typeof (ev as MouseEvent).clientX !== 'number') return null;
    const { x, y } = resolvePlotCoords(ev as MouseEvent, ctx);
    return pickLeaf(x, y);
  };

  ctx.registerEventTargetResolver?.(hitRect, (ev) => {
    const index = pickFromEvent(ev);
    return index === null ? null : buildTreemapTileEventReg(leaves[index]);
  });

  const parentCursor = model.interactiveDrilldown && onDrilldown
    ? (index: number | null, event: MouseEvent): string => {
        if (index !== null) return 'pointer';
        const { x, y } = resolvePlotCoords(event, ctx);
        return findTreemapParentAt(model.parents, x, y) ? 'pointer' : 'default';
      }
    : undefined;
  trackWebGLHover(hitRect, pickFromEvent, ctx.hideTooltip, (index, event) => {
    this.setMarkHover(index === null ? -1 : index + parentCount, 1.1);
    if (index !== null) showTreemapTileTooltip(leaves[index], ctx, event);
  }, parentCursor);

  if (model.interactiveDrilldown && onDrilldown) {
    hitRect.addEventListener('click', (e) => {
      if (ctx.isSelectionEnabled) return;
      const { x, y } = resolvePlotCoords(e as MouseEvent, ctx);
      const index = pickLeaf(x, y);
      if (index !== null) {
        const leaf = leaves[index];
        if (leaf.drillPathNames && leaf.drillPathNames.length > 0) {
          ctx.hideTooltip();
          onDrilldown(leaf.drillPathNames);
        }
        return;
      }
      const parent = findTreemapParentAt(model.parents, x, y);
      if (parent) {
        ctx.hideTooltip();
        onDrilldown(parent.pathNames);
      }
    });
  }
}

function renderTreemapLayer(
  this: WebGLSurfaceContext,
  model: TreemapChartModel,
  ctx: ChartRenderContext<HierarchyNode>,
  callbacks?: { onDrilldown?: (pathNames: string[]) => void }
): boolean {
  if (!this.isAvailable) return false;
  const gl = this.gl!;
  const handles = ensureHeatmapProgram.call(this, gl);
  if (!handles) return false;

  const leaves = model.leaves.filter(
    (leaf) => leaf.width > 1 && leaf.height > 1
  );
  const parents = model.parents.filter(
    (parent) => parent.width > 2 && parent.height > 2
  );
  const tiles = [...parents, ...leaves];
  const count = tiles.length;

  ctx.layerGroup.replaceChildren();
  ctx.state.renderedLeaves = leaves;

  this.lastMode = 'treemap';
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
    const tile = tiles[i];
    const o4 = i * 4;
    const o2 = i * 2;
    rects[o4] = tile.x0;
    rects[o4 + 1] = tile.y0;
    rects[o4 + 2] = tile.width;
    rects[o4 + 3] = tile.height;

    const col = resolveNormalizedRgba(tile.color, colorCache, tile.opacity);
    fillColors[o4] = col[0];
    fillColors[o4 + 1] = col[1];
    fillColors[o4 + 2] = col[2];
    fillColors[o4 + 3] = col[3];

    cornerAndShape[o2] = tile.rx;
    groupIds[i] = getOrAssignGroupId(groupMap, tile.pathNames[0] || tile.name);
  }

  this.groupNameToIndex = groupMap;
  uploadQuadBuffers.call(this, gl, handles, rects, fillColors, cornerAndShape, groupIds);
  registerWebGLSelectionItems(
    ctx, leaves,
    leaf => leaf.name,
    buildTreemapTileEventReg,
    leaf => buildWebGLRectOutline(leaf.x0, leaf.y0, leaf.width, leaf.height, leaf.rx),
    leaf => ({ type: 'treemap-tile', label: leaf.name })
  );
  drawRectActive.call(this);
  mountTreemapInteraction.call(this, model, leaves, parents.length, ctx, callbacks?.onDrilldown);
  return true;
}

export function installTreemapRenderer(surface: WebGLSurfaceContext): void {
  surface.renderTreemapLayer = renderTreemapLayer;
  surface.drawModes.treemap = drawRectActive;
}

export const createWebGL2ChartSurface = createWebGLSurfaceFactory(
  installRectRenderer,
  installTreemapRenderer
);
