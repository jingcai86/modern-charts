import { createWebGLSurfaceFactory, type WebGLSurfaceContext } from './webgl-surface';
import { buildWebGLSelectionOutline, registerWebGLSelectionItems } from './webgl-selection';
import type { ChartRenderContext, HierarchyNode } from './types';
import type { SunburstChartModel } from '../models/sunburst.model';
import type { SunburstWebGLCallbacks } from './webgl-renderer.types';
import { resolvePlotCoords } from './webgl-pointer';
import { bindInstancedFloatAttr } from './webgl-shader-program';
import { resolveNormalizedRgba } from './webgl-surface-utils';
import {
  buildSunburstArcEventReg, createSunburstProgram, destroySunburstProgram, drawSunburstInstances,
  mountSunburstInteraction, packSunburstInstances, uploadSunburstBuffers, uploadSunburstFillColors,
  type SunburstProgramHandles
} from './webgl-sunburst';

function ensureSunburstProgram(this: WebGLSurfaceContext, gl: WebGL2RenderingContext): SunburstProgramHandles | null {
  this.sunburst ??= createSunburstProgram(
    gl,
    (ctxGl, vert, frag) => this.acquireProgram('sunburst', ctxGl, vert, frag),
    bindInstancedFloatAttr
  );
  return this.sunburst;
}

function drawSunburstActive(this: WebGLSurfaceContext): void {
  const gl = this.gl;
  const h = this.sunburst;
  if (!gl || !h || !this.isAvailable) return;
  this.beginDraw(gl, 'normal');
  drawSunburstInstances(gl, h, this.dims, this.transform, this.lastCount, this.hoveredSunburstArc);
  this.endDraw();
}

function renderSunburstLayer(
  this: WebGLSurfaceContext,
  model: SunburstChartModel,
  ctx: ChartRenderContext<HierarchyNode>,
  callbacks?: SunburstWebGLCallbacks
): boolean {
  if (!this.isAvailable) return false;
  const gl = this.gl!;
  const handles = ensureSunburstProgram.call(this, gl);
  if (!handles) return false;

  const count = model.arcs.length;
  ctx.layerGroup.replaceChildren();

  this.lastMode = 'sunburst';
  this.hoveredSunburstArc = -1;
  this.lastCount = count;
  this.lastClip = false;
  this.lastBlendMode = 'normal';

  if (count === 0) {
    this.clear();
    return true;
  }

  const packed = packSunburstInstances(model, ctx, resolveNormalizedRgba);
  uploadSunburstBuffers(gl, handles, packed);

  drawSunburstActive.call(this);
  registerWebGLSelectionItems(
    ctx, model.arcs,
    arc => arc.name,
    buildSunburstArcEventReg,
    arc => buildWebGLSelectionOutline('path', {
      d: arc.pathD,
      transform: `translate(${model.cx}, ${model.cy})`
    }),
    arc => ({ type: 'sunburst-arc', label: arc.breadcrumb, category: arc.pathNames[0] || arc.name })
  );
  mountSunburstInteraction(model, ctx, {
    resolvePlotCoords,
    packed,
    onHoverChange: (index, focusFill) => {
      if (!this.isAvailable || !this.gl || !this.sunburst) return;
      this.hoveredSunburstArc = index;
      if (focusFill) uploadSunburstFillColors(this.gl, this.sunburst, focusFill);
      drawSunburstActive.call(this);
    },
    callbacks
  });
  return true;
}

export function installSunburstRenderer(surface: WebGLSurfaceContext): void {
  surface.renderSunburstLayer = renderSunburstLayer;
  surface.drawModes.sunburst = drawSunburstActive;
  surface.releaseResources((gl, ownsPrograms) => {
    if (surface.sunburst) {
      destroySunburstProgram(gl, surface.sunburst, ownsPrograms);
    }
  });
}

export const createWebGL2ChartSurface = createWebGLSurfaceFactory(
  installSunburstRenderer
);
