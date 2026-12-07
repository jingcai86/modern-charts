import {
  packTreeWebGLGeometry,
  TREE_NODE_STROKE,
  updateTreeWebGLHover
} from '../../core/webgl-tree-geometry';
import { mountTreeWebGLInteraction } from '../../core/webgl-tree-interaction';
import type { WebGLTreeRenderOptions } from '../../core/webgl-renderer.types';
import type { ChartRenderContext, TreeNode } from '../../core/types';
import type { TreeChartModel } from '../../models/tree.model';

export function renderTreeWebGL(
  model: TreeChartModel,
  ctx: ChartRenderContext<TreeNode>,
  options: WebGLTreeRenderOptions
): boolean {
  const batch = ctx.webgl?.renderTreeLayer?.(
    resolve => packTreeWebGLGeometry(model, ctx, options, resolve),
    options.linksOnTop === true,
    TREE_NODE_STROKE
  );
  if (!batch) return false;
  ctx.layerGroup.replaceChildren();
  mountTreeWebGLInteraction(model, ctx, batch.geometry, options, (next, previous) => {
    batch.update(updateTreeWebGLHover(batch.geometry, model, previous, next));
  });
  return true;
}
