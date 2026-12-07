import { ARIA_DATA_TABLE_ROW_LIMIT } from './aria-engine';
import type { ComputedTreeNodeModel, TreeChartModel } from '../models/tree.model';
import {
  buildTreeLinkEventRegistration,
  buildTreeNodeEventRegistration,
  describeTreeNode,
  showTreeLinkTooltip,
  showTreeNodeTooltip
} from '../presentation/items/tree-item-details';
import type { ChartRenderContext, TreeNode } from './types';
import type { WebGLTreeRenderOptions } from './webgl-renderer.types';
import { resolvePlotCoords, trackWebGLHover } from './webgl-pointer';
import {
  TREE_LINK_HOVER_GROWTH,
  TREE_NODE_HOVER_GROWTH,
  type TreeWebGLGeometry,
  type TreeWebGLTarget
} from './webgl-tree-geometry';
import {
  buildWebGLSelectionOutline,
  registerWebGLSelectionItems
} from './webgl-selection';

const SVG_NS = 'http://www.w3.org/2000/svg';
const lastKeyboardNode = new WeakMap<SVGSVGElement, string>();

interface HitEntry {
  target: TreeWebGLTarget;
  segment?: number;
}

function pointSegmentDistanceSquared(
  x: number,
  y: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): number {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy)));
  return (x - x0 - t * dx) ** 2 + (y - y0 - t * dy) ** 2;
}

function nodeHitRadius(node: ComputedTreeNodeModel): number {
  return node.radius + (node.collapsed ? 1.25 : 1.1);
}

/** Index segments and circles into cells in their paint order. */
export function createTreeWebGLPicker(
  model: TreeChartModel,
  geom: TreeWebGLGeometry,
  options: WebGLTreeRenderOptions,
  width: number,
  height: number
): (x: number, y: number, active?: TreeWebGLTarget | null) => TreeWebGLTarget | null {
  const cellSize = Math.max(24, Math.max(width, height) / 128);
  const cells = new Map<string, HitEntry[]>();
  const cell = (coordinate: number) => Math.floor(coordinate / cellSize);
  function insert(entry: HitEntry, left: number, top: number, right: number, bottom: number) {
    for (let row = cell(top); row <= cell(bottom); row++) {
      for (let col = cell(left); col <= cell(right); col++) {
        const key = `${col}/${row}`;
        const bucket = cells.get(key);
        if (bucket) bucket.push(entry);
        else cells.set(key, [entry]);
      }
    }
  }

  function indexNodes() {
    if (!options.renderNodes) return;
    for (const [index, node] of model.nodes.entries()) {
      const r = nodeHitRadius(node) + TREE_NODE_HOVER_GROWTH;
      insert({ target: { kind: 'node', index } }, node.x - r, node.y - r, node.x + r, node.y + r);
    }
  }

  function indexLinks() {
    if (!options.renderLinks) return;
    const points = geom.segPoints;
    for (const [index, link] of model.links.entries()) {
      const target: TreeWebGLTarget = { kind: 'link', index };
      const r = (link.strokeWidth + TREE_LINK_HOVER_GROWTH) / 2;
      for (let i = geom.linkEnds[index]; i < geom.linkEnds[index + 1]; i++) {
        const segment = i * 4;
        const x0 = points[segment];
        const y0 = points[segment + 1];
        const x1 = points[segment + 2];
        const y1 = points[segment + 3];
        insert(
          { target, segment },
          Math.min(x0, x1) - r, Math.min(y0, y1) - r,
          Math.max(x0, x1) + r, Math.max(y0, y1) + r
        );
      }
    }
  }

  if (options.linksOnTop) {
    indexNodes();
    indexLinks();
  } else {
    indexLinks();
    indexNodes();
  }

  return (x, y, active) => {
    const candidates = cells.get(`${cell(x)}/${cell(y)}`);
    if (!candidates) return null;
    for (let i = candidates.length - 1; i >= 0; i--) {
      const { target, segment } = candidates[i];
      const emphasized = active?.kind === target.kind && active.index === target.index;
      if (segment === undefined) {
        const node = model.nodes[target.index];
        const r = nodeHitRadius(node) + (emphasized ? TREE_NODE_HOVER_GROWTH : 0);
        if ((node.x - x) ** 2 + (node.y - y) ** 2 <= r * r) return target;
      } else {
        const link = model.links[target.index];
        const r = (link.strokeWidth + (emphasized ? TREE_LINK_HOVER_GROWTH : 0)) / 2;
        const p = geom.segPoints;
        if (pointSegmentDistanceSquared(x, y, p[segment], p[segment + 1], p[segment + 2], p[segment + 3]) <= r * r) {
          return target;
        }
      }
    }
    return null;
  };
}

function mountTreeKeyboardTarget(
  model: TreeChartModel,
  ctx: ChartRenderContext<TreeNode>,
  activate: (node: ComputedTreeNodeModel) => void,
  onFocus: (target: TreeWebGLTarget | null) => void
): void {
  const aria = ctx.ariaConfig;
  if (!aria.enabled) return;
  if (aria.includeDataTable && ctx.registerVirtualAriaItem) {
    for (const node of model.nodes.slice(0, ARIA_DATA_TABLE_ROW_LIMIT)) {
      ctx.registerVirtualAriaItem(describeTreeNode(node, ctx));
    }
  }
  if (!aria.isFocusable || aria.itemHidden === true) return;
  const isHidden = aria.itemHidden;
  const accessibleNodes = model.nodes
    .map((node, index) => ({ node, index }))
    .filter(({ node }) => typeof isHidden !== 'function' || !isHidden(describeTreeNode(node, ctx)));
  if (accessibleNodes.length === 0) return;

  const layerGroup = ctx.layerGroup;
  const initial = accessibleNodes.findIndex(({ node }) => node.id === lastKeyboardNode.get(ctx.svg));
  let position = Math.max(0, initial);
  let previous: SVGCircleElement | undefined;

  function updateTarget(focus: boolean) {
    const { node, index } = accessibleNodes[position];
    const proxy = document.createElementNS(SVG_NS, 'circle');
    proxy.setAttribute('class', 'mc-tree-webgl-focus');
    proxy.setAttribute('cx', String(node.x));
    proxy.setAttribute('cy', String(node.y));
    proxy.setAttribute('r', String(node.radius));
    proxy.setAttribute('fill', 'none');
    proxy.setAttribute('pointer-events', 'none');
    ctx.decorateAriaItem(proxy, describeTreeNode(node, ctx), {
      virtual: true,
      navigateRelative(delta) {
        position = delta === 'first' ? 0 : delta === 'last' ? accessibleNodes.length - 1
          : (position + delta + accessibleNodes.length) % accessibleNodes.length;
        updateTarget(true);
      }
    });
    if (model.expandAndCollapse && node.hasChildren) {
      proxy.setAttribute('aria-expanded', String(!node.collapsed));
    }
    ctx.registerEventTarget(proxy, buildTreeNodeEventRegistration(node));
    proxy.addEventListener('focus', () => {
      lastKeyboardNode.set(ctx.svg, node.id);
      onFocus({ kind: 'node', index });
    });
    proxy.addEventListener('blur', () => onFocus(null));
    proxy.addEventListener('click', () => {
      if (ctx.isSelectionEnabled || !model.expandAndCollapse || !node.hasChildren) return;
      const root = proxy.getRootNode() as Document | ShadowRoot;
      const restoreFocus = root.activeElement === proxy;
      ctx.hideTooltip();
      activate(node);
      if (restoreFocus) {
        root.querySelectorAll<SVGElement>('.mc-aria-item[tabindex="0"]').forEach(element => {
          if (element.getAttribute('data-aria-id') === node.id) element.focus();
        });
      }
    });
    previous?.remove();
    previous = proxy;
    layerGroup.appendChild(proxy);
    if (focus) proxy.focus();
  }
  updateTarget(false);
}

export function mountTreeWebGLInteraction(
  model: TreeChartModel,
  ctx: ChartRenderContext<TreeNode>,
  geom: TreeWebGLGeometry,
  options: WebGLTreeRenderOptions,
  redraw: (next: TreeWebGLTarget | null, previous: TreeWebGLTarget | null) => void
): void {
  if (ctx.isInteractive === false) return;
  if (options.renderNodes) {
    registerWebGLSelectionItems(
      ctx,
      model.nodes,
      node => node.id,
      buildTreeNodeEventRegistration,
      node => buildWebGLSelectionOutline('circle', { cx: node.x, cy: node.y, r: node.radius }),
      node => describeTreeNode(node, ctx)
    );
  }

  const hitRect = document.createElementNS(SVG_NS, 'rect');
  hitRect.setAttribute('class', 'mc-tree-webgl-hit');
  const pad = Math.max(model.nodeSize, model.linkWidth) + TREE_NODE_HOVER_GROWTH;
  hitRect.setAttribute('x', String(-pad));
  hitRect.setAttribute('y', String(-pad));
  hitRect.setAttribute('width', String(ctx.innerWidth + pad * 2));
  hitRect.setAttribute('height', String(ctx.innerHeight + pad * 2));
  hitRect.setAttribute('fill', 'transparent');
  ctx.layerGroup.appendChild(hitRect);

  const pick = createTreeWebGLPicker(model, geom, options, ctx.innerWidth, ctx.innerHeight);
  let hovered: TreeWebGLTarget | null = null;
  let focused: TreeWebGLTarget | null = null;
  let active: TreeWebGLTarget | null = null;
  function updatePaint() {
    const next = hovered ?? focused;
    if (next?.kind === active?.kind && next?.index === active?.index) return;
    redraw(next, active);
    active = next;
  }
  function pickEvent(ev: Event): TreeWebGLTarget | null {
    if (typeof (ev as MouseEvent).clientX !== 'number') return null;
    const { x, y } = resolvePlotCoords(ev as MouseEvent, ctx);
    return pick(x, y, active);
  }
  ctx.registerEventTargetResolver?.(hitRect, ev => {
    const target = pickEvent(ev);
    if (!target) return null;
    return target.kind === 'node'
      ? buildTreeNodeEventRegistration(model.nodes[target.index])
      : buildTreeLinkEventRegistration(model.links[target.index]);
  });

  trackWebGLHover(hitRect, pickEvent, ctx.hideTooltip, (target, event) => {
    hovered = target;
    updatePaint();
    const node = target?.kind === 'node' ? model.nodes[target.index] : undefined;
    if (node) showTreeNodeTooltip(node, ctx, event);
    else if (target) showTreeLinkTooltip(model.links[target.index], ctx, event);
  }, target => {
    if (target?.kind !== 'node') return 'default';
    const canToggle = model.expandAndCollapse && model.nodes[target.index].hasChildren;
    return canToggle || ctx.isSelectionEnabled ? 'pointer' : 'default';
  });
  const activate = (node: ComputedTreeNodeModel) => options.onToggleNode?.(node);
  hitRect.addEventListener('click', event => {
    if (ctx.isSelectionEnabled || !model.expandAndCollapse) return;
    const target = pickEvent(event);
    if (target?.kind !== 'node') return;
    const node = model.nodes[target.index];
    if (!node.hasChildren) return;
    ctx.hideTooltip();
    activate(node);
  });
  if (options.renderNodes) {
    mountTreeKeyboardTarget(model, ctx, activate, next => {
      focused = next;
      updatePaint();
    });
  }
}
