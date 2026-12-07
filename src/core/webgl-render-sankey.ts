import { createWebGLSurfaceFactory, type WebGLSurfaceContext } from './webgl-surface';
import { buildWebGLRectOutline, buildWebGLSelectionOutline, registerWebGLSelectionItems } from './webgl-selection';
import type { ChartRenderContext, SankeyData } from './types';
import type { SankeyChartModel } from '../models/sankey.model';
import type { WebGLSankeyRenderOptions } from './webgl-renderer.types';
import { resolvePlotCoords } from './webgl-pointer';
import { bindInstancedFloatAttr } from './webgl-shader-program';
import { ensureHeatmapProgram, installRectRenderer } from './webgl-surface-rects';
import { resolveNormalizedRgba } from './webgl-surface-utils';
import {
  SANKEY_RIBBON_VERTEX_COUNT, buildSankeyLinkEventReg, buildSankeyNodeEventReg,
  computeSankeyFocusColorArrays, createSankeyRibbonProgram, destroySankeyRibbonProgram,
  mountSankeyInteraction, packSankeyGpuBuffers, type SankeyGpuBufferSet,
  type SankeyHoverTarget, type SankeyRibbonProgramHandles
} from './webgl-sankey';

const DEFAULT_RENDER_OPTIONS: Readonly<WebGLSankeyRenderOptions> = {
  renderLinks: true,
  renderNodes: true
};

function drawSankeyLinks(this: WebGLSurfaceContext, gl: WebGL2RenderingContext): void {
  const handles = this.sankey;
  if (!handles || this.lastLinkCount === 0) return;
  gl.useProgram(handles.program);
  gl.uniform2f(handles.uCanvasSize, this.dims.width, this.dims.height);
  gl.uniform2f(handles.uMargin, this.dims.marginLeft, this.dims.marginTop);
  gl.uniform3f(handles.uZoom, this.transform.x, this.transform.y, this.transform.k);
  gl.bindVertexArray(handles.vao);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, SANKEY_RIBBON_VERTEX_COUNT, this.lastLinkCount);
  gl.bindVertexArray(null);
}

function drawSankeyNodes(this: WebGLSurfaceContext, gl: WebGL2RenderingContext): void {
  const handles = this.heatmap;
  if (!handles || this.lastNodeCount === 0) return;
  gl.useProgram(handles.program);
  gl.uniform2f(handles.uCanvasSize, this.dims.width, this.dims.height);
  gl.uniform2f(handles.uMargin, this.dims.marginLeft, this.dims.marginTop);
  gl.uniform3f(handles.uZoom, this.transform.x, this.transform.y, this.transform.k);
  this.applyInteractionUniforms(gl, handles);
  gl.bindVertexArray(handles.vao);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.lastNodeCount);
  gl.bindVertexArray(null);
}

function drawSankeyActive(this: WebGLSurfaceContext): void {
  const gl = this.gl;
  if (!gl || !this.isAvailable) return;
  this.beginDraw(gl, 'normal');

  if (this.sankeyLinksOnTop) {
    drawSankeyNodes.call(this, gl);
    drawSankeyLinks.call(this, gl);
  } else {
    drawSankeyLinks.call(this, gl);
    drawSankeyNodes.call(this, gl);
  }

  this.endDraw();
}

function applySankeyFocus(
  this: WebGLSurfaceContext,
  model: SankeyChartModel,
  baseBuffers: SankeyGpuBufferSet,
  target: SankeyHoverTarget | null
): void {
  const gl = this.gl;
  if (!gl || !this.isAvailable || this.lastMode !== 'sankey') return;
  const { linkSourceColors, linkTargetColors, nodeColors } =
    computeSankeyFocusColorArrays(model, baseBuffers, target);

  if (this.lastLinkCount > 0 && this.sankey) {
    gl.bindVertexArray(this.sankey.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.sankey.sourceColorVbo);
    gl.bufferData(gl.ARRAY_BUFFER, linkSourceColors, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.sankey.targetColorVbo);
    gl.bufferData(gl.ARRAY_BUFFER, linkTargetColors, gl.DYNAMIC_DRAW);
    gl.bindVertexArray(null);
  }

  if (this.lastNodeCount > 0 && this.heatmap) {
    gl.bindVertexArray(this.heatmap.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.heatmap.fillVbo);
    gl.bufferData(gl.ARRAY_BUFFER, nodeColors, gl.DYNAMIC_DRAW);
    gl.bindVertexArray(null);
  }

  drawSankeyActive.call(this);
}

function ensureSankeyProgram(
  this: WebGLSurfaceContext,
  gl: WebGL2RenderingContext
): SankeyRibbonProgramHandles | null {
  this.sankey ??= createSankeyRibbonProgram(gl, {
    linkProgram: (ctxGl, vert, frag) =>
      this.acquireProgram('sankey', ctxGl, vert, frag),
    bindInstancedFloatAttr
  });
  return this.sankey;
}

function renderSankeyLayer(
  this: WebGLSurfaceContext,
  model: SankeyChartModel,
  ctx: ChartRenderContext<SankeyData>,
  options: Readonly<WebGLSankeyRenderOptions> = DEFAULT_RENDER_OPTIONS
): boolean {
  if (!this.isAvailable) return false;
  const gl = this.gl!;
  const linkCount = options.renderLinks ? model.links.length : 0;
  const nodeCount = options.renderNodes ? model.nodes.length : 0;
  const sankeyHandles = linkCount > 0 ? ensureSankeyProgram.call(this, gl) : null;
  const nodeHandles = nodeCount > 0 ? ensureHeatmapProgram.call(this, gl) : null;
  if ((linkCount > 0 && !sankeyHandles) || (nodeCount > 0 && !nodeHandles)) return false;

  ctx.layerGroup.replaceChildren();

  this.lastMode = 'sankey';
  this.sankeyLinksOnTop = options.linksOnTop === true;
  this.lastLinkCount = linkCount;
  this.lastNodeCount = nodeCount;
  this.lastCount = linkCount + nodeCount;
  this.lastClip = false;
  this.lastBlendMode = 'normal';

  if (this.lastCount === 0) {
    this.clear();
    return true;
  }

  const buffers = packSankeyGpuBuffers(model, ctx, resolveNormalizedRgba, options);

  if (sankeyHandles) {
    gl.bindVertexArray(sankeyHandles.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, sankeyHandles.endpointsVbo);
    gl.bufferData(gl.ARRAY_BUFFER, buffers.linkEndpoints, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, sankeyHandles.paramsVbo);
    gl.bufferData(gl.ARRAY_BUFFER, buffers.linkParams, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, sankeyHandles.sourceColorVbo);
    gl.bufferData(gl.ARRAY_BUFFER, buffers.linkSourceColors, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, sankeyHandles.targetColorVbo);
    gl.bufferData(gl.ARRAY_BUFFER, buffers.linkTargetColors, gl.DYNAMIC_DRAW);
    gl.bindVertexArray(null);
  }

  if (nodeHandles) {
    const nodeGroupIds = new Float32Array(nodeCount).fill(-1);
    gl.bindVertexArray(nodeHandles.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, nodeHandles.rectVbo);
    gl.bufferData(gl.ARRAY_BUFFER, buffers.nodeRects, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, nodeHandles.fillVbo);
    gl.bufferData(gl.ARRAY_BUFFER, buffers.nodeColors, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, nodeHandles.cornerShapeVbo);
    gl.bufferData(gl.ARRAY_BUFFER, buffers.nodeCornerShape, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, nodeHandles.groupVbo);
    gl.bufferData(gl.ARRAY_BUFFER, nodeGroupIds, gl.DYNAMIC_DRAW);
    gl.bindVertexArray(null);
  }

  drawSankeyActive.call(this);
  if (options.renderLinks) {
    registerWebGLSelectionItems(
      ctx, model.links,
      link => link.id,
      buildSankeyLinkEventReg,
      link => buildWebGLSelectionOutline('path', { d: link.pathD }),
      link => ({
        type: 'sankey-link', label: `${link.source.name} → ${link.target.name}`,
        source: link.source.name, target: link.target.name
      })
    );
  }
  if (options.renderNodes) {
    registerWebGLSelectionItems(
      ctx, model.nodes,
      node => node.id,
      buildSankeyNodeEventReg,
      node => buildWebGLRectOutline(
        node.x0, node.y0, Math.max(4, node.x1 - node.x0), Math.max(4, node.y1 - node.y0), node.borderRadius
      ),
      node => ({ type: 'sankey-node', label: node.name })
    );
  }
  mountSankeyInteraction(
    model,
    ctx,
    resolvePlotCoords,
    options,
    (target) => applySankeyFocus.call(this, model, buffers, target)
  );
  return true;
}

export function installSankeyRenderer(surface: WebGLSurfaceContext): void {
  surface.renderSankeyLayer = renderSankeyLayer;
  surface.drawModes.sankey = drawSankeyActive;
  surface.releaseResources((gl, ownsPrograms) => {
    if (surface.sankey) {
      destroySankeyRibbonProgram(gl, surface.sankey, ownsPrograms);
    }
  });
}

export const createWebGL2ChartSurface = createWebGLSurfaceFactory(
  installRectRenderer,
  installSankeyRenderer
);
