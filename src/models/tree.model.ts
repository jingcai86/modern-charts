import { hierarchy as d3Hierarchy, tree as d3Tree } from 'd3';
import { createOrdinalColorScale } from '../core/theme';
import type {
  ChartRenderContext,
  TreeEdgeShape,
  TreeFocusMode,
  TreeLayout,
  TreeNode,
  TreeOrient
} from '../core/types';

export interface TreeLinkGeometry {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  c1x: number;
  c1y: number;
  c2x: number;
  c2y: number;
  p1x: number;
  p1y: number;
  p2x: number;
  p2y: number;
  edgeShape: TreeEdgeShape;
  radialArcRadius?: number;
  radialLargeArc?: 0 | 1;
  radialSweep?: 0 | 1;
}

export function treeLinkPath(geometry: TreeLinkGeometry): string {
  const { sx, sy, tx, ty, edgeShape } = geometry;
  if (edgeShape === 'polyline') {
    const { p1x, p1y, p2x, p2y, radialArcRadius, radialLargeArc, radialSweep } =
      geometry;
    if (radialArcRadius && radialArcRadius > 0.5) {
      return `M ${sx} ${sy} L ${p1x} ${p1y} A ${radialArcRadius} ${radialArcRadius} 0 ${radialLargeArc ?? 0} ${radialSweep ?? 1} ${p2x} ${p2y} L ${tx} ${ty}`;
    }
    return `M ${sx} ${sy} L ${p1x} ${p1y} L ${p2x} ${p2y} L ${tx} ${ty}`;
  }
  return `M ${sx} ${sy} C ${geometry.c1x} ${geometry.c1y}, ${geometry.c2x} ${geometry.c2y}, ${tx} ${ty}`;
}

export interface ComputedTreeNodeModel {
  id: string;
  index: number;
  totalNodes: number;
  name: string;
  breadcrumb: string;
  pathNames: string[];
  pathKey: string;
  parentId: string | null;
  ancestorIds: string[];
  branchName: string;
  depth: number;
  x: number;
  y: number;
  angle: number;
  radialRadius: number;
  radius: number;
  color: string;
  value?: number;
  hasValue: boolean;
  hasChildren: boolean;
  collapsed: boolean;
  visibleChildCount: number;
  childCount: number;
  descendantCount: number;
  labelX: number;
  labelY: number;
  labelAnchor: 'start' | 'middle' | 'end';
  labelBaseline: 'middle' | 'auto' | 'hanging';
  labelRotation: number;
  labelMaxWidth: number;
}

export interface ComputedTreeLinkModel {
  id: string;
  index: number;
  totalLinks: number;
  source: ComputedTreeNodeModel;
  target: ComputedTreeNodeModel;
  color: string;
  strokeWidth: number;
  opacity: number;
  geometry: TreeLinkGeometry;
  pathD: string;
}

export interface TreeChartModel {
  layout: TreeLayout;
  orient: TreeOrient;
  edgeShape: TreeEdgeShape;
  edgeForkPosition: number;
  initialTreeDepth: number;
  expandAndCollapse: boolean;
  nodeSize: number;
  linkWidth: number;
  linkOpacity: number;
  curveness: number;
  inheritColorFromParent: boolean;
  focusMode: TreeFocusMode;
  enableLabels: boolean;
  cx: number;
  cy: number;
  radialRadius: number;
  maxDepth: number;
  nodes: ComputedTreeNodeModel[];
  links: ComputedTreeLinkModel[];
  topBranches: { id: string; label: string; color: string }[];
  allBranchKeys: string[];
  expandedBranchKeys: string[];
  collapsedBranchKeys: string[];
}

export interface TreeModelInput {
  layout?: TreeLayout;
  orient?: TreeOrient;
  edgeShape?: TreeEdgeShape;
  edgeForkPosition?: number;
  initialTreeDepth?: number;
  expandAndCollapse?: boolean;
  nodeSize?: number;
  linkWidth?: number;
  linkOpacity?: number;
  curveness?: number;
  inheritColorFromParent?: boolean;
  focusMode?: TreeFocusMode;
  enableLabels?: boolean;
  expandedOverrides?: ReadonlyMap<string, boolean>;
}

interface AnnotatedTreeNode {
  raw: TreeNode;
  name: string;
  pathKey: string;
  pathNames: string[];
  breadcrumb: string;
  branchName: string;
  depth: number;
  hasChildren: boolean;
  collapsed: boolean;
  childCount: number;
  descendantCount: number;
  value?: number;
  hasValue: boolean;
  children: AnnotatedTreeNode[];
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function normalizeLayout(raw: unknown): TreeLayout {
  if (raw === 'vertical' || raw === 'radial') return raw;
  return 'horizontal';
}

function resolveOrient(layout: TreeLayout, rawOrient: unknown): TreeOrient {
  if (layout === 'vertical') {
    return rawOrient === 'BT' ? 'BT' : 'TB';
  }
  return rawOrient === 'RL' ? 'RL' : 'LR';
}

function normalizeEdgeShape(raw: unknown): TreeEdgeShape {
  return raw === 'polyline' ? 'polyline' : 'curve';
}

function normalizeFocusMode(raw: unknown): TreeFocusMode {
  if (raw === 'ancestor' || raw === 'descendant') return raw;
  return 'none';
}

function normalizeAngleDeg(deg: number): number {
  let angle = ((deg % 360) + 360) % 360;
  if (angle > 90 && angle < 270) {
    angle -= 180;
  }
  if (angle > 180) angle -= 360;
  return angle;
}

/** Preserves ordinary names while reserving delimiters for paths, duplicate siblings, and links. */
export function encodeTreePathSegment(name: string): string {
  return name
    .replaceAll('~', '~0')
    .replaceAll('/', '~1')
    .replaceAll('#', '~2')
    .replaceAll('>', '~3') || '~4';
}

function annotateHierarchy(
  raw: TreeNode,
  parentPathNames: string[],
  parentKey: string,
  depth: number,
  branchName: string,
  initialTreeDepth: number,
  overrides: ReadonlyMap<string, boolean>,
  allBranchKeys: string[],
  expandedBranchKeys: string[],
  collapsedBranchKeys: string[],
  siblingSegment: string
): AnnotatedTreeNode {
  const name = String(raw.name ?? '');
  const pathNames = [...parentPathNames, name];
  const pathKey = parentKey ? `${parentKey}/${siblingSegment}` : siblingSegment;
  const resolvedBranch = depth === 0 ? name : depth === 1 ? name : branchName;
  const rawChildren = Array.isArray(raw.children)
    ? raw.children.filter((c): c is TreeNode => Boolean(c && typeof c === 'object'))
    : [];
  const hasChildren = rawChildren.length > 0;

  let collapsed = false;
  if (hasChildren) {
    allBranchKeys.push(pathKey);
    if (overrides.has(pathKey)) {
      collapsed = !overrides.get(pathKey);
    } else if (typeof raw.collapsed === 'boolean') {
      collapsed = raw.collapsed;
    } else if (initialTreeDepth >= 0 && depth >= initialTreeDepth) {
      collapsed = true;
    }
    if (collapsed) collapsedBranchKeys.push(pathKey);
    else expandedBranchKeys.push(pathKey);
  }

  const nameCounts = new Map<string, number>();
  const children = rawChildren.map((child) => {
    const childName = String(child.name ?? '');
    const count = (nameCounts.get(childName) ?? 0) + 1;
    nameCounts.set(childName, count);
    const encodedName = encodeTreePathSegment(childName);
    const seg = count === 1 ? encodedName : `${encodedName}#${count}`;
    return annotateHierarchy(
      child,
      pathNames,
      pathKey,
      depth + 1,
      resolvedBranch,
      initialTreeDepth,
      overrides,
      allBranchKeys,
      expandedBranchKeys,
      collapsedBranchKeys,
      seg
    );
  });

  const descendantCount = children.reduce(
    (acc, child) => acc + 1 + child.descendantCount,
    0
  );

  const ownNumeric =
    raw.value !== undefined && raw.value !== null && Number.isFinite(Number(raw.value))
      ? Number(raw.value)
      : undefined;
  let value: number | undefined = ownNumeric;
  let hasValue = ownNumeric !== undefined;

  if (hasChildren) {
    const valuedChildren = children.filter((c) => c.hasValue && c.value !== undefined);
    if (valuedChildren.length > 0 && ownNumeric === undefined) {
      value = valuedChildren.reduce((sum, c) => sum + (c.value ?? 0), 0);
      hasValue = true;
    }
  }

  return {
    raw,
    name,
    pathKey,
    pathNames,
    breadcrumb: pathNames.join(' › '),
    branchName: resolvedBranch,
    depth,
    hasChildren,
    collapsed,
    childCount: children.length,
    descendantCount,
    value,
    hasValue,
    children
  };
}

function buildLinkGeometry(
  source: ComputedTreeNodeModel,
  target: ComputedTreeNodeModel,
  layout: TreeLayout,
  edgeShape: TreeEdgeShape,
  curveness: number,
  edgeForkPosition: number,
  cx: number,
  cy: number
): TreeLinkGeometry {
  const sx = source.x;
  const sy = source.y;
  const tx = target.x;
  const ty = target.y;

  if (layout === 'radial') {
    const sr = source.radialRadius;
    const tr = target.radialRadius;
    const sa = sr < 0.001 ? target.angle : source.angle;
    const ta = target.angle;
    const mr1 = sr + (tr - sr) * curveness;
    const mr2 = tr - (tr - sr) * curveness;
    const c1x = cx + mr1 * Math.cos(sa);
    const c1y = cy + mr1 * Math.sin(sa);
    const c2x = cx + mr2 * Math.cos(ta);
    const c2y = cy + mr2 * Math.sin(ta);

    const fr = sr + (tr - sr) * edgeForkPosition;
    const p1x = cx + fr * Math.cos(sa);
    const p1y = cy + fr * Math.sin(sa);
    const p2x = cx + fr * Math.cos(ta);
    const p2y = cy + fr * Math.sin(ta);

    let angleDelta = ta - sa;
    while (angleDelta > Math.PI) angleDelta -= 2 * Math.PI;
    while (angleDelta < -Math.PI) angleDelta += 2 * Math.PI;

    return {
      sx,
      sy,
      tx,
      ty,
      c1x,
      c1y,
      c2x,
      c2y,
      p1x,
      p1y,
      p2x,
      p2y,
      edgeShape,
      radialArcRadius: sr < 0.001 ? 0 : fr,
      radialLargeArc: Math.abs(angleDelta) > Math.PI ? 1 : 0,
      radialSweep: angleDelta >= 0 ? 1 : 0
    };
  }

  if (layout === 'vertical') {
    const dy = ty - sy;
    const c1y = sy + dy * curveness;
    const c2y = ty - dy * curveness;
    const forkY = sy + dy * edgeForkPosition;
    return {
      sx,
      sy,
      tx,
      ty,
      c1x: sx,
      c1y,
      c2x: tx,
      c2y,
      p1x: sx,
      p1y: forkY,
      p2x: tx,
      p2y: forkY,
      edgeShape
    };
  }

  // Horizontal layout
  const dx = tx - sx;
  const c1x = sx + dx * curveness;
  const c2x = tx - dx * curveness;
  const forkX = sx + dx * edgeForkPosition;
  return {
    sx,
    sy,
    tx,
    ty,
    c1x,
    c1y: sy,
    c2x,
    c2y: ty,
    p1x: forkX,
    p1y: sy,
    p2x: forkX,
    p2y: ty,
    edgeShape
  };
}

/**
 * Pure Model Layer for `<mc-tree-chart>`.
 * Computes horizontal, vertical, and radial node-link layouts via `d3-hierarchy` + `d3-tree`,
 * with Apache ECharts-style branch expand/collapse, configurable `initialTreeDepth`,
 * curved or orthogonal polyline edges, branch/depth coloring, and label placement.
 */
export function computeTreeChartModel(
  ctx: ChartRenderContext<TreeNode>,
  input: TreeModelInput = {}
): TreeChartModel {
  const layout = normalizeLayout(input.layout);
  const orient = resolveOrient(layout, input.orient);
  const edgeShape = normalizeEdgeShape(input.edgeShape);
  const edgeForkPosition = Number.isFinite(input.edgeForkPosition)
    ? clamp(Number(input.edgeForkPosition), 0.05, 0.95)
    : 0.5;
  const initialTreeDepth =
    input.initialTreeDepth !== undefined && Number.isFinite(input.initialTreeDepth)
      ? Math.floor(Number(input.initialTreeDepth))
      : 2;
  const expandAndCollapse = input.expandAndCollapse !== false;
  const nodeSize = Number.isFinite(input.nodeSize)
    ? clamp(Number(input.nodeSize), 4, 40)
    : 10;
  const nodeRadius = nodeSize / 2;
  const linkWidth = Number.isFinite(input.linkWidth)
    ? clamp(Number(input.linkWidth), 0.5, 10)
    : 1.75;
  const linkOpacity = Number.isFinite(input.linkOpacity)
    ? clamp(Number(input.linkOpacity), 0.05, 1)
    : 0.65;
  const curveness = Number.isFinite(input.curveness)
    ? clamp(Number(input.curveness), 0, 1)
    : 0.5;
  const inheritColorFromParent = input.inheritColorFromParent !== false;
  const focusMode = normalizeFocusMode(input.focusMode);
  const enableLabels = input.enableLabels !== false;
  const overrides = input.expandedOverrides ?? new Map<string, boolean>();

  const rawRoot = ctx.data ?? { name: ctx.i18n.messages.root, children: [] };
  const allBranchKeys: string[] = [];
  const expandedBranchKeys: string[] = [];
  const collapsedBranchKeys: string[] = [];

  const annotatedRoot = annotateHierarchy(
    rawRoot,
    [],
    '',
    0,
    String(rawRoot.name ?? ''),
    initialTreeDepth,
    overrides,
    allBranchKeys,
    expandedBranchKeys,
    collapsedBranchKeys,
    encodeTreePathSegment(String(rawRoot.name ?? ctx.i18n.messages.root))
  );

  const rootHierarchy = d3Hierarchy<AnnotatedTreeNode>(annotatedRoot, (node) =>
    node.collapsed || node.children.length === 0 ? null : node.children
  );

  const visibleDescendants = rootHierarchy.descendants();
  const maxDepth = visibleDescendants.reduce(
    (maxD, node) => Math.max(maxD, node.depth),
    0
  );

  const topBranchNames = annotatedRoot.children.map((c) => c.name);
  const depthLabels = Array.from(
    { length: Math.max(1, maxDepth + 1) },
    (_, i) => `depth-${i}`
  );
  ctx.colorScale = createOrdinalColorScale(
    ctx.theme,
    inheritColorFromParent
      ? topBranchNames.length > 0
        ? topBranchNames
        : [annotatedRoot.name]
      : depthLabels
  );

  const cx = ctx.innerWidth / 2;
  const cy = ctx.innerHeight / 2;
  const labelGap = nodeRadius + 7;
  const labelFontSize = Math.max(10, ctx.theme.fontSize - 1);
  const measureNodeLabelWidth = (info: AnnotatedTreeNode): number => {
    const text =
      info.hasChildren && info.collapsed
        ? `${info.name} (+${ctx.i18n.formatNumber(info.childCount)})`
        : info.name;
    return ctx.measureText(text, {
      type: 'node',
      fontSize: labelFontSize,
      fontWeight: info.depth === 0 || info.collapsed ? 600 : 500,
      background: 'transparent'
    }).boxWidth;
  };
  let radialRadius = 0;

  // Compute node positions for the active layout
  const rawPositions = new Map<
    string,
    { x: number; y: number; angle: number; radialRadius: number }
  >();

  const normalizeBreadth = (
    nodes: readonly { x: number }[],
    pad: number,
    usable: number,
    fallback: number
  ): ((x: number) => number) => {
    let min = Infinity;
    let max = -Infinity;
    for (const d of nodes) {
      if (d.x < min) min = d.x;
      if (d.x > max) max = d.x;
    }
    const span = max - min;
    return (x: number) => (span > 0.001 ? pad + ((x - min) / span) * usable : fallback);
  };

  if (visibleDescendants.length <= 1) {
    rawPositions.set(annotatedRoot.pathKey, {
      x: cx,
      y: cy,
      angle: -Math.PI / 2,
      radialRadius: 0
    });
  } else if (layout === 'radial') {
    const labelReserve = enableLabels
      ? clamp(Math.min(ctx.innerWidth, ctx.innerHeight) * 0.18, 36, 78)
      : Math.max(12, nodeRadius + 6);
    radialRadius = Math.max(
      36,
      Math.min(ctx.innerWidth, ctx.innerHeight) / 2 - labelReserve
    );
    const radialLayout = d3Tree<AnnotatedTreeNode>()
      .size([2 * Math.PI, radialRadius])
      .separation((a, b) => (a.parent === b.parent ? 1 : 2) / Math.max(1, a.depth));
    const laidOut = radialLayout(rootHierarchy);
    for (const d of laidOut.descendants()) {
      const angle = d.x - Math.PI / 2;
      const r = d.y;
      rawPositions.set(d.data.pathKey, {
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
        angle,
        radialRadius: r
      });
    }
  } else if (layout === 'vertical') {
    const topPad = enableLabels
      ? Math.max(22, nodeRadius + labelFontSize + 8)
      : Math.max(12, nodeRadius + 6);
    const bottomPad = enableLabels
      ? Math.max(24, nodeRadius + labelFontSize + 10)
      : Math.max(12, nodeRadius + 6);
    const hPad = enableLabels
      ? clamp(ctx.innerWidth * 0.08, 24, 54)
      : Math.max(12, nodeRadius + 6);
    const usableW = Math.max(40, ctx.innerWidth - hPad * 2);
    const usableH = Math.max(40, ctx.innerHeight - topPad - bottomPad);
    const isBT = orient === 'BT';

    const laidOutNodes = d3Tree<AnnotatedTreeNode>().size([usableW, usableH])(rootHierarchy).descendants();
    const mapX = normalizeBreadth(laidOutNodes, hPad, usableW, cx);
    for (const d of laidOutNodes) {
      rawPositions.set(d.data.pathKey, {
        x: mapX(d.x),
        y: isBT ? topPad + usableH - d.y : topPad + d.y,
        angle: isBT ? -Math.PI / 2 : Math.PI / 2,
        radialRadius: 0
      });
    }
  } else {
    // Horizontal layout (LR or RL)
    const rootLabelW = enableLabels ? measureNodeLabelWidth(annotatedRoot) : 0;
    const visibleLeaves = visibleDescendants.filter(
      (d) => !d.children || d.children.length === 0
    );
    const maxLeafLabelW = enableLabels
      ? visibleLeaves.reduce(
          (maxW, d) => Math.max(maxW, measureNodeLabelWidth(d.data)),
          0
        )
      : 0;
    const startPad = enableLabels
      ? clamp(
          Math.ceil(rootLabelW) + labelGap + 4,
          30,
          Math.max(48, ctx.innerWidth * 0.24)
        )
      : Math.max(12, nodeRadius + 6);
    const endPad = enableLabels
      ? clamp(
          Math.ceil(maxLeafLabelW) + labelGap + 4,
          44,
          Math.max(64, ctx.innerWidth * 0.34)
        )
      : Math.max(12, nodeRadius + 6);
    const vPad = enableLabels
      ? Math.max(14, nodeRadius + 8)
      : Math.max(10, nodeRadius + 6);
    const isRL = orient === 'RL';
    const leftPad = isRL ? endPad : startPad;
    const rightPad = isRL ? startPad : endPad;
    const usableW = Math.max(40, ctx.innerWidth - leftPad - rightPad);
    const usableH = Math.max(40, ctx.innerHeight - vPad * 2);

    const laidOutNodes = d3Tree<AnnotatedTreeNode>().size([usableH, usableW])(rootHierarchy).descendants();
    const mapY = normalizeBreadth(laidOutNodes, vPad, usableH, cy);
    for (const d of laidOutNodes) {
      rawPositions.set(d.data.pathKey, {
        x: isRL ? leftPad + usableW - d.y : leftPad + d.y,
        y: mapY(d.x),
        angle: isRL ? Math.PI : 0,
        radialRadius: 0
      });
    }
  }

  const levelStepHorizontal =
    maxDepth > 0 ? Math.max(60, (ctx.innerWidth * 0.7) / maxDepth) : 140;
  const nodeById = new Map<string, ComputedTreeNodeModel>();

  const nodes: ComputedTreeNodeModel[] = visibleDescendants.map((d, index) => {
    const info = d.data;
    const pos = rawPositions.get(info.pathKey) ?? {
      x: cx,
      y: cy,
      angle: 0,
      radialRadius: 0
    };
    const visibleChildCount = d.children?.length ?? 0;
    const isExpandedInternal = visibleChildCount > 0;

    // Resolve color
    const topBranchAncestor =
      d.depth > 1
        ? d.ancestors().find((a) => a.depth === 1)?.data
        : d.depth === 1
          ? info
          : undefined;
    let color: string;
    if (info.raw.color) {
      color = info.raw.color;
    } else if (inheritColorFromParent) {
      color = topBranchAncestor
        ? topBranchAncestor.raw.color || ctx.colorScale(topBranchAncestor.name)
        : ctx.theme.colors[0] || '#2563eb';
    } else {
      color = ctx.colorScale(`depth-${d.depth}`);
    }

    // Resolve label placement
    let labelX = pos.x;
    let labelY = pos.y;
    let labelAnchor: 'start' | 'middle' | 'end' = 'start';
    let labelBaseline: 'middle' | 'auto' | 'hanging' = 'middle';
    let labelRotation = 0;
    let labelMaxWidth = 120;

    if (layout === 'radial') {
      if (d.depth === 0) {
        labelX = pos.x;
        labelY = pos.y - labelGap - 2;
        labelAnchor = 'middle';
        labelBaseline = 'auto';
        labelRotation = 0;
        labelMaxWidth = 110;
      } else {
        const isRightSide = Math.cos(pos.angle) >= 0;
        const offsetDir = isExpandedInternal ? -1 : 1;
        const rLabel = Math.max(0, pos.radialRadius + offsetDir * labelGap);
        labelX = cx + rLabel * Math.cos(pos.angle);
        labelY = cy + rLabel * Math.sin(pos.angle);
        labelRotation = normalizeAngleDeg((pos.angle * 180) / Math.PI);
        labelBaseline = 'middle';
        if (isRightSide) {
          labelAnchor = isExpandedInternal ? 'end' : 'start';
        } else {
          labelAnchor = isExpandedInternal ? 'start' : 'end';
        }
        labelMaxWidth = clamp(radialRadius * 0.45, 52, 110);
      }
    } else if (layout === 'vertical') {
      const isBT = orient === 'BT';
      const placeAbove = isBT ? !isExpandedInternal : isExpandedInternal;
      labelX = pos.x;
      labelY = placeAbove ? pos.y - labelGap : pos.y + labelGap;
      labelAnchor = 'middle';
      labelBaseline = placeAbove ? 'auto' : 'hanging';
      labelMaxWidth = clamp(ctx.innerWidth / Math.max(3, visibleDescendants.length * 0.65), 64, 130);
    } else {
      const isRL = orient === 'RL';
      const placeLeft = isRL ? !isExpandedInternal : isExpandedInternal;
      labelX = placeLeft ? pos.x - labelGap : pos.x + labelGap;
      labelY = pos.y;
      labelAnchor = placeLeft ? 'end' : 'start';
      labelBaseline = 'middle';
      labelMaxWidth = clamp(
        isExpandedInternal
          ? d.depth === 0
            ? Math.max(56, (isRL ? ctx.innerWidth - pos.x : pos.x) - labelGap)
            : levelStepHorizontal * 0.72
          : Math.max(56, (isRL ? pos.x : ctx.innerWidth - pos.x) - labelGap),
        48,
        220
      );
    }

    const ancestorIds = d
      .ancestors()
      .map((a) => a.data.pathKey)
      .reverse();

    const computed: ComputedTreeNodeModel = {
      id: info.pathKey,
      index,
      totalNodes: visibleDescendants.length,
      name: info.name,
      breadcrumb: info.breadcrumb,
      pathNames: info.pathNames,
      pathKey: info.pathKey,
      parentId: d.parent?.data.pathKey ?? null,
      ancestorIds,
      branchName: info.branchName,
      depth: d.depth,
      x: pos.x,
      y: pos.y,
      angle: pos.angle,
      radialRadius: pos.radialRadius,
      radius: nodeRadius,
      color,
      value: info.value,
      hasValue: info.hasValue,
      hasChildren: info.hasChildren,
      collapsed: info.collapsed,
      visibleChildCount,
      childCount: info.childCount,
      descendantCount: info.descendantCount,
      labelX,
      labelY,
      labelAnchor,
      labelBaseline,
      labelRotation,
      labelMaxWidth
    };
    nodeById.set(computed.id, computed);
    return computed;
  });

  const rawLinks = rootHierarchy.links();
  const links: ComputedTreeLinkModel[] = rawLinks.map((link, index) => {
    const source = nodeById.get(link.source.data.pathKey)!;
    const target = nodeById.get(link.target.data.pathKey)!;
    const geometry = buildLinkGeometry(
      source,
      target,
      layout,
      edgeShape,
      curveness,
      edgeForkPosition,
      cx,
      cy
    );
    return {
      id: `${source.id}->${target.id}`,
      index,
      totalLinks: rawLinks.length,
      source,
      target,
      color: target.color,
      strokeWidth: linkWidth,
      opacity: linkOpacity,
      geometry,
      pathD: treeLinkPath(geometry)
    };
  });

  const topBranches = annotatedRoot.children.map((branch) => ({
    id: branch.name,
    label: branch.name,
    color: branch.raw.color || ctx.colorScale(inheritColorFromParent ? branch.name : 'depth-1')
  }));

  return {
    layout,
    orient,
    edgeShape,
    edgeForkPosition,
    initialTreeDepth,
    expandAndCollapse,
    nodeSize,
    linkWidth,
    linkOpacity,
    curveness,
    inheritColorFromParent,
    focusMode,
    enableLabels,
    cx,
    cy,
    radialRadius,
    maxDepth,
    nodes,
    links,
    topBranches,
    allBranchKeys,
    expandedBranchKeys,
    collapsedBranchKeys
  };
}

/**
 * Computes the set of highlighted node IDs and link IDs for a hovered/focused node
 * under `focusMode: 'ancestor' | 'descendant'`.
 */
export function computeTreeFocusSet(
  model: TreeChartModel,
  activeNodeId: string,
  focusMode: TreeFocusMode
): { activeNodeIds: Set<string>; activeLinkIds: Set<string> } | null {
  if (focusMode === 'none') return null;
  const target = model.nodes.find((n) => n.id === activeNodeId);
  if (!target) return null;

  const activeNodeIds = new Set<string>();
  const activeLinkIds = new Set<string>();

  if (focusMode === 'ancestor') {
    for (const id of target.ancestorIds) activeNodeIds.add(id);
    for (const link of model.links) {
      if (activeNodeIds.has(link.source.id) && activeNodeIds.has(link.target.id)) {
        activeLinkIds.add(link.id);
      }
    }
  } else if (focusMode === 'descendant') {
    for (const node of model.nodes) {
      if (node.ancestorIds.includes(activeNodeId)) {
        activeNodeIds.add(node.id);
      }
    }
    for (const link of model.links) {
      if (activeNodeIds.has(link.source.id) && activeNodeIds.has(link.target.id)) {
        activeLinkIds.add(link.id);
      }
    }
  }

  return { activeNodeIds, activeLinkIds };
}
