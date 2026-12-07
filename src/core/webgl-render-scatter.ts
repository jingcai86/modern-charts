import { createWebGLSurfaceFactory, type WebGLSurfaceContext } from './webgl-surface';
import { buildWebGLSelectionOutline, registerWebGLSelectionItems } from './webgl-selection';
import { resolvePlotCoords, trackWebGLHover } from './webgl-pointer';
import type { ChartRenderContext, ScatterSeries } from './types';
import type { ComputedScatterNodeModel, ScatterChartModel } from '../models/scatter.model';
import {
  buildScatterEventRegistration, buildScatterSymbolPath, resolveScatterNodeFill, showScatterNodeTooltip
} from '../presentation/items/scatter-presentation';
import { createScatterSpatialIndex } from './webgl-scatter-hit';
import { ensureScatterProgram, installPointRenderer, SCATTER_SYMBOL_CODES } from './webgl-surface-points';
import { SVG_NS, getOrAssignGroupId, resolveNormalizedRgba, type NormalizedRgba } from './webgl-surface-utils';

function mountScatterInteraction(
  this: WebGLSurfaceContext,
  model: ScatterChartModel,
  ctx: ChartRenderContext<ScatterSeries[]>,
  paints: readonly string[],
  colorCache: Map<string, NormalizedRgba>
): void {
  if (ctx.isInteractive === false || model.nodes.length === 0) return;

  const hitRect = document.createElementNS(SVG_NS, 'rect');
  hitRect.setAttribute('class', 'mc-scatter-webgl-hit');
  hitRect.setAttribute('x', '0');
  hitRect.setAttribute('y', '0');
  hitRect.setAttribute('width', String(Math.max(0, ctx.innerWidth)));
  hitRect.setAttribute('height', String(Math.max(0, ctx.innerHeight)));
  hitRect.setAttribute('fill', 'transparent');
  if (model.useMesh) hitRect.style.cursor = 'crosshair';

  const highlight = document.createElementNS(SVG_NS, 'path');
  highlight.setAttribute('class', 'mc-scatter-webgl-highlight');
  highlight.setAttribute('aria-hidden', 'true');
  highlight.setAttribute('pointer-events', 'none');
  highlight.setAttribute('display', 'none');

  ctx.layerGroup.appendChild(hitRect);
  ctx.layerGroup.appendChild(highlight);

  const pick = createScatterSpatialIndex(
    model.nodes,
    model.clip,
    ctx.innerWidth,
    ctx.innerHeight
  );
  const pickFromEvent = (ev: Event): ComputedScatterNodeModel | null => {
    if (typeof (ev as MouseEvent).clientX !== 'number') return null;
    const { x, y } = resolvePlotCoords(ev as MouseEvent, ctx);
    return pick(x, y, model.useMesh);
  };

  ctx.registerEventTargetResolver?.(hitRect, (ev) => {
    const node = pickFromEvent(ev);
    return node ? buildScatterEventRegistration(node) : null;
  });

  trackWebGLHover(hitRect, pickFromEvent, ctx.hideTooltip, (node, event) => {
    if (!node) {
      highlight.setAttribute('display', 'none');
      highlight.removeAttribute('data-active-index');
      this.setMarkHover(-1, 0);
      return;
    }

    highlight.setAttribute('d', buildScatterSymbolPath(node.symbol, node.px, node.py, node.radius));
    if (node.symbolRotate) {
      highlight.setAttribute('transform', `rotate(${node.symbolRotate} ${node.px} ${node.py})`);
    } else {
      highlight.removeAttribute('transform');
    }
    const paint = paints[node.index] ?? node.color;
    const usesPaintServer = /^\s*url\(/i.test(paint);
    highlight.setAttribute('fill', usesPaintServer ? paint : 'none');
    highlight.setAttribute('fill-opacity', '0.96');
    highlight.setAttribute('stroke', usesPaintServer ? node.threshold.style.stroke || node.color : 'none');
    highlight.setAttribute('stroke-width', '1.8');
    highlight.setAttribute('data-active-index', String(node.index));
    highlight.removeAttribute('display');

    const alpha = usesPaintServer ? -1 : 0.96 * resolveNormalizedRgba(paint, colorCache)[3];
    this.setMarkHover(node.index, alpha);
    showScatterNodeTooltip(node, highlight, ctx, event.clientX, event.clientY);
  }, model.useMesh ? () => 'crosshair' : undefined);
}

function drawScatterActive(this: WebGLSurfaceContext): void {
  const gl = this.gl;
  const h = this.scatter;
  if (!gl || !h || !this.isAvailable) return;
  this.beginDraw(gl, this.lastBlendMode);

  gl.useProgram(h.program);
  gl.uniform2f(h.uCanvasSize, this.dims.width, this.dims.height);
  gl.uniform2f(h.uMargin, this.dims.marginLeft, this.dims.marginTop);
  gl.uniform2f(h.uInnerSize, this.dims.innerWidth, this.dims.innerHeight);
  gl.uniform3f(h.uZoom, this.transform.x, this.transform.y, this.transform.k);
  gl.uniform1f(h.uClip, this.lastClip ? 1 : 0);
  gl.uniform1f(h.uStrokeWidth, 1.8);
  this.applyInteractionUniforms(gl, h);

  gl.bindVertexArray(h.vao);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.lastCount);
  gl.bindVertexArray(null);
  this.endDraw();
}

function renderScatterLayer(
  this: WebGLSurfaceContext,
  model: ScatterChartModel,
  ctx: ChartRenderContext<ScatterSeries[]>
): boolean {
  if (!this.isAvailable) return false;
  const gl = this.gl!;
  const handles = ensureScatterProgram.call(this, gl);
  if (!handles) return false;

  const nodes = model.nodes;
  const count = nodes.length;

  ctx.layerGroup.replaceChildren();
  ctx.layerGroup.removeAttribute('clip-path');
  ctx.layerGroup.removeAttribute('data-clipped');
  if (model.clip) ctx.layerGroup.setAttribute('data-clipped', 'true');

  this.lastMode = 'scatter';
  this.markHover[0] = -1;
  this.lastCount = count;
  this.lastClip = model.clip;
  this.lastBlendMode = model.blendMode || 'normal';

  if (count === 0) {
    this.clear();
    return true;
  }

  const posRadRot = new Float32Array(count * 4);
  const fillColors = new Float32Array(count * 4);
  const paints: string[] | undefined = ctx.isInteractive === false ? undefined : new Array(count);
  const strokeColors = new Float32Array(count * 4);
  const symbolTypes = new Float32Array(count);
  const groupIds = new Float32Array(count);
  const groupMap = new Map<string, number>();
  const colorCache = new Map<string, NormalizedRgba>();

  for (let i = 0; i < count; i++) {
    const node = nodes[i];
    const o4 = i * 4;
    posRadRot[o4] = node.px;
    posRadRot[o4 + 1] = node.py;
    posRadRot[o4 + 2] = node.radius;
    posRadRot[o4 + 3] = (node.symbolRotate * Math.PI) / 180;

    const resolvedFill = resolveScatterNodeFill(node, ctx);
    // Keep SVG paint servers on the hover overlay. The GPU renders solid paints.
    const fill = /^\s*url\(/i.test(resolvedFill) ? node.color : resolvedFill;
    if (paints) paints[i] = resolvedFill;
    const fillCol = resolveNormalizedRgba(
      fill,
      colorCache,
      node.threshold.style.opacity ?? 0.74
    );
    fillColors[o4] = fillCol[0];
    fillColors[o4 + 1] = fillCol[1];
    fillColors[o4 + 2] = fillCol[2];
    fillColors[o4 + 3] = fillCol[3];

    const strokeCol = resolveNormalizedRgba(
      node.threshold.style.stroke || node.color,
      colorCache,
      1
    );
    strokeColors[o4] = strokeCol[0];
    strokeColors[o4 + 1] = strokeCol[1];
    strokeColors[o4 + 2] = strokeCol[2];
    strokeColors[o4 + 3] = strokeCol[3];

    symbolTypes[i] = SCATTER_SYMBOL_CODES[node.symbol] ?? 0;
    groupIds[i] = getOrAssignGroupId(groupMap, node.seriesId);
  }

  this.groupNameToIndex = groupMap;

  gl.bindVertexArray(handles.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, handles.posRadRotVbo);
  gl.bufferData(gl.ARRAY_BUFFER, posRadRot, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, handles.fillVbo);
  gl.bufferData(gl.ARRAY_BUFFER, fillColors, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, handles.strokeVbo);
  gl.bufferData(gl.ARRAY_BUFFER, strokeColors, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, handles.symbolVbo);
  gl.bufferData(gl.ARRAY_BUFFER, symbolTypes, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, handles.groupVbo);
  gl.bufferData(gl.ARRAY_BUFFER, groupIds, gl.DYNAMIC_DRAW);
  gl.bindVertexArray(null);

  registerWebGLSelectionItems(
    ctx, nodes,
    node => node.label || `${node.seriesId}-${node.index}`,
    buildScatterEventRegistration,
    node => buildWebGLSelectionOutline('path', {
      d: buildScatterSymbolPath(node.symbol, node.px, node.py, node.radius),
      transform: `rotate(${node.symbolRotate} ${node.px} ${node.py})`
    }),
    node => ({ type: 'scatter-node', label: node.label || node.seriesId, category: `x=${node.xValue}` })
  );
  drawScatterActive.call(this);
  if (paints) mountScatterInteraction.call(this, model, ctx, paints, colorCache);
  return true;
}

export function installScatterRenderer(surface: WebGLSurfaceContext): void {
  surface.renderScatterLayer = renderScatterLayer;
  surface.drawModes.scatter = drawScatterActive;
}

export const createWebGL2ChartSurface = createWebGLSurfaceFactory(
  installPointRenderer,
  installScatterRenderer
);
