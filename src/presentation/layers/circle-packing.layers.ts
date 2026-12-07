import { joinChartItems, type ItemMotion } from '../../core/chart-item-join';
import { recordLayerItem } from '../../core/chart-layers';
import { formatGroupedNumber } from '../../core/format';
import { physicalTextAnchor } from '../../core/i18n';
import { renderLegendLayer } from '../../core/scale-manager';
import type { ChartRenderContext, HierarchyNode } from '../../core/types';
import type {
  CirclePackingChartModel,
  CirclePackingGeometry,
  ComputedCirclePackingNodeModel
} from '../../models/circle-packing.model';
import { renderCirclePackingNodeItem } from '../items/circle-packing.item';

const SVG_NS = 'http://www.w3.org/2000/svg';
const nodeContainers = new WeakMap<SVGGElement, SVGGElement>();
const displayed = new WeakMap<SVGGElement, CirclePackingGeometry>();
const moving = new WeakMap<
  ComputedCirclePackingNodeModel,
  { frame: CirclePackingGeometry; motion: ItemMotion }
>();

function morphCircle(
  group: SVGGElement,
  circle: SVGCircleElement,
  from: CirclePackingGeometry,
  to: CirclePackingGeometry,
  motion: ItemMotion,
  targetOpacity: number
): CirclePackingGeometry {
  const frame: CirclePackingGeometry = { ...from };
  const fromOpacity = Number(group.style.opacity || 1);
  displayed.set(group, frame);
  motion(
    (t) => {
      frame.cx = from.cx + (to.cx - from.cx) * t;
      frame.cy = from.cy + (to.cy - from.cy) * t;
      frame.r = Math.max(0, from.r + (to.r - from.r) * t);
      circle.setAttribute('cx', String(frame.cx));
      circle.setAttribute('cy', String(frame.cy));
      circle.setAttribute('r', String(frame.r));
      group.style.opacity = String(
        fromOpacity + (targetOpacity - fromOpacity) * t
      );
    },
    () => {
      displayed.set(group, to);
      circle.removeAttribute('data-item-transition');
      group.style.removeProperty('opacity');
    }
  );
  return frame;
}

function renderCirclePackingBreadcrumb(
  model: CirclePackingChartModel,
  ctx: ChartRenderContext<HierarchyNode>,
  onZoomOut?: () => void
): void {
  if (!model.isDrilledDown || model.breadcrumbHeight <= 0) return;

  const bcG = document.createElementNS(SVG_NS, 'g');
  bcG.setAttribute('class', 'mc-circle-packing-breadcrumb');
  bcG.setAttribute('pointer-events', 'auto');
  bcG.style.pointerEvents = 'auto';

  const bcRect = document.createElementNS(SVG_NS, 'rect');
  bcRect.setAttribute('x', '2');
  bcRect.setAttribute('y', '0');
  bcRect.setAttribute('width', String(Math.max(40, ctx.innerWidth - 4)));
  bcRect.setAttribute('height', String(model.breadcrumbHeight - 4));
  bcRect.setAttribute('rx', '6');
  bcRect.setAttribute(
    'fill',
    ctx.theme.mode === 'dark' ? '#1e293b' : '#f1f5f9'
  );
  bcRect.setAttribute('stroke', ctx.theme.axisColor);
  bcRect.setAttribute('stroke-width', '1');
  const interactive = ctx.isInteractive !== false && model.interactiveDrilldown;
  if (interactive && onZoomOut) {
    bcG.style.cursor = 'pointer';
    bcG.setAttribute('role', 'button');
    bcG.setAttribute('aria-label', `${ctx.i18n.message('zoomOut')}: ${model.breadcrumbText}`);
    const activate = () => {
      const root = bcG.getRootNode() as Document | ShadowRoot;
      const hadFocus = root.activeElement === bcG;
      ctx.hideTooltip();
      onZoomOut();
      if (!hadFocus) return;
      const next = root.querySelector<SVGGElement>('.mc-circle-packing-breadcrumb[tabindex="0"]') ??
        root.querySelector<SVGCircleElement>('.mc-circle-packing-node[tabindex="0"]');
      next?.focus();
    };
    bcG.addEventListener('click', activate);
    if (ctx.ariaConfig.enabled && ctx.ariaConfig.isFocusable) {
      bcG.setAttribute('tabindex', '0');
      bcG.addEventListener('keydown', (event) => {
        if (event.isComposing) return;
        if (event.key === 'Enter') {
          event.preventDefault();
          activate();
        } else if (event.key === ' ') {
          event.preventDefault();
        }
      });
      bcG.addEventListener('keyup', (event) => {
        if (event.key !== ' ' || event.isComposing) return;
        event.preventDefault();
        activate();
      });
    }
  }
  bcG.appendChild(bcRect);

  ctx.renderLabel(bcG, {
    id: 'circle-packing-breadcrumb-label',
    text: interactive && onZoomOut ? `↩ ${model.breadcrumbText}` : model.breadcrumbText,
    x: 12,
    y: (model.breadcrumbHeight - 4) / 2,
    type: 'title',
    anchor: physicalTextAnchor('start', ctx.i18n.direction),
    baseline: 'middle',
    maxWidth: Math.max(80, ctx.innerWidth - 28),
    fontSize: Math.max(11, ctx.theme.fontSize - 1),
    fontWeight: 700,
    color: ctx.theme.textColor,
    datum: { name: model.activeRootName, focusPath: model.focusPath }
  });

  ctx.layerGroup.appendChild(bcG);
}

function renderCirclePackingBackdrop(
  model: CirclePackingChartModel,
  ctx: ChartRenderContext<HierarchyNode>,
  onZoomOut?: () => void
): void {
  if (model.isDrilledDown && model.interactiveDrilldown && onZoomOut) {
    const backdrop = document.createElementNS(SVG_NS, 'rect');
    backdrop.setAttribute('class', 'mc-circle-packing-backdrop');
    backdrop.setAttribute('x', '0');
    backdrop.setAttribute('y', String(model.breadcrumbHeight));
    backdrop.setAttribute('width', String(Math.max(0, ctx.innerWidth)));
    backdrop.setAttribute(
      'height',
      String(Math.max(0, ctx.innerHeight - model.breadcrumbHeight))
    );
    backdrop.setAttribute('fill', 'transparent');
    if (ctx.isInteractive !== false) {
      backdrop.style.cursor = 'zoom-out';
      backdrop.addEventListener('click', (e) => {
        if (e.target !== backdrop || ctx.isSelectionEnabled) return;
        ctx.hideTooltip();
        onZoomOut();
      });
    }
    ctx.layerGroup.appendChild(backdrop);
  }

  if (!model.leavesOnly && !model.isDrilledDown && model.rootCircle.r > 2) {
    const rootRing = document.createElementNS(SVG_NS, 'circle');
    rootRing.setAttribute('class', 'mc-circle-packing-root-ring');
    rootRing.setAttribute('cx', String(model.rootCircle.cx));
    rootRing.setAttribute('cy', String(model.rootCircle.cy));
    rootRing.setAttribute('r', String(model.rootCircle.r));
    rootRing.setAttribute(
      'fill',
      ctx.theme.mode === 'dark'
        ? 'rgba(148, 163, 184, 0.05)'
        : 'rgba(15, 23, 42, 0.03)'
    );
    rootRing.setAttribute('stroke', ctx.theme.axisColor);
    rootRing.setAttribute('stroke-opacity', '0.38');
    rootRing.setAttribute('stroke-width', '1.25');
    rootRing.setAttribute('pointer-events', 'none');
    ctx.layerGroup.appendChild(rootRing);
  }
}

export function renderCirclePackingCirclesLayer(
  model: CirclePackingChartModel,
  ctx: ChartRenderContext<HierarchyNode>,
  onFocusGroup?: (pathNames: string[], pathKey: string) => void,
  onZoomOut?: () => void
): void {
  let nodesGroup = nodeContainers.get(ctx.layerGroup);
  if (!nodesGroup) {
    nodesGroup = document.createElementNS(SVG_NS, 'g');
    nodesGroup.setAttribute('class', 'mc-circle-packing-nodes');
    nodeContainers.set(ctx.layerGroup, nodesGroup);
  }

  ctx.layerGroup.replaceChildren();
  renderCirclePackingBackdrop(model, ctx, onZoomOut);
  ctx.layerGroup.appendChild(nodesGroup);
  renderCirclePackingBreadcrumb(model, ctx, onZoomOut);

  const withoutEntrance: ChartRenderContext<HierarchyNode> = {
    ...ctx,
    animateItem: (element: SVGElement) =>
      element.setAttribute('data-animated', 'false')
  };

  joinChartItems(
    nodesGroup,
    model.nodes,
    (node) => node.pathKey || node.name,
    ctx.animationConfig,
    (group, node, { initial, entered, motion }) => {
      const circle = renderCirclePackingNodeItem(
        node,
        initial ? ctx : withoutEntrance,
        model.interactiveDrilldown,
        onFocusGroup,
        onZoomOut
      );
      group.replaceChildren(circle);
      recordLayerItem(ctx, node, circle, group);

      const target: CirclePackingGeometry = {
        cx: node.cx,
        cy: node.cy,
        r: node.r
      };
      const from = displayed.get(group) ?? { cx: node.cx, cy: node.cy, r: 0 };
      const unchanged =
        Math.abs(from.cx - target.cx) < 0.01 &&
        Math.abs(from.cy - target.cy) < 0.01 &&
        Math.abs(from.r - target.r) < 0.01;

      if (!motion || (unchanged && !group.style.opacity)) {
        displayed.set(group, target);
        group.style.removeProperty('opacity');
        return;
      }

      if (entered) group.style.opacity = '0';
      circle.setAttribute('data-animated', 'true');
      circle.setAttribute('data-item-transition', entered ? 'enter' : 'update');
      const frame = morphCircle(group, circle, from, target, motion, 1);
      moving.set(node, { frame, motion });
    },
    (group, motion) => {
      const from = displayed.get(group);
      const circle = group.querySelector<SVGCircleElement>(
        '.mc-circle-packing-node'
      );
      if (from && circle) {
        morphCircle(
          group,
          circle,
          from,
          { cx: from.cx, cy: from.cy, r: 0 },
          motion,
          0
        );
      }
    }
  );
}

export function renderCirclePackingLabelsLayer(
  model: CirclePackingChartModel,
  ctx: ChartRenderContext<HierarchyNode>
): void {
  if (!model.enableLabels) return;
  ctx.layerGroup.setAttribute('pointer-events', 'none');

  for (const node of model.nodes) {
    if (!node.showLabel) continue;

    const showValueLine =
      !node.hasChildren && node.r >= Math.max(model.minRadiusForLabel, 44);
    const text = showValueLine
      ? `${node.name}\n${formatGroupedNumber(node.value, ctx.i18n)}`
      : node.name;
    const fontSize = Math.max(
      10,
      Math.min(ctx.theme.fontSize, Math.round(node.r / 2.6))
    );

    const label = ctx.renderLabel(ctx.layerGroup, {
      id: `circle-packing-label-${node.index}`,
      text,
      x: node.cx,
      y: node.cy,
      type: 'node',
      anchor: 'middle',
      baseline: 'middle',
      maxWidth: Math.max(16, node.r * 1.65),
      maxHeight: Math.max(14, node.r * 1.15),
      fontSize,
      fontWeight: node.hasChildren ? 700 : 600,
      color: node.hasChildren ? ctx.theme.textColor : '#ffffff',
      datum: {
        id: node.pathKey || node.name,
        name: node.name,
        category: node.category,
        breadcrumb: node.breadcrumb,
        depth: node.depth,
        value: node.value,
        percentage: Math.round(node.percentage)
      }
    });
    if (!label) continue;

    if (
      ctx.isSelectionEnabled &&
      label.classList.contains('mc-label--interactive')
    ) {
      label.setAttribute('data-selection-id', node.pathKey || node.name);
    }

    recordLayerItem(ctx, node, label, ctx.layerGroup);

    const transition = moving.get(node);
    if (!transition) continue;
    const baseTransform = label.getAttribute('transform') ?? '';
    transition.motion(
      () => {
        const dx = transition.frame.cx - node.cx;
        const dy = transition.frame.cy - node.cy;
        label.setAttribute(
          'transform',
          `translate(${dx}, ${dy}) ${baseTransform}`.trim()
        );
        label.style.visibility =
          transition.frame.r < model.minRadiusForLabel ? 'hidden' : '';
      },
      () => {
        if (baseTransform) label.setAttribute('transform', baseTransform);
        else label.removeAttribute('transform');
        label.style.visibility = '';
      }
    );
  }
}

export function renderCirclePackingLegendsLayer(
  model: CirclePackingChartModel,
  ctx: ChartRenderContext<HierarchyNode>
): void {
  renderLegendLayer(ctx, model.topCategories, 'bottom');
}
