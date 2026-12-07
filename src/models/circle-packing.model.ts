import {
  hierarchy as d3Hierarchy,
  pack as d3Pack,
  type HierarchyCircularNode,
  type HierarchyNode as D3HierarchyNode
} from 'd3';
import { createOrdinalColorScale } from '../core/theme';
import type {
  ChartRenderContext,
  CirclePackingColorBy,
  HierarchyNode
} from '../core/types';

export interface CirclePackingGeometry {
  cx: number;
  cy: number;
  r: number;
}

export interface ComputedCirclePackingNodeModel extends CirclePackingGeometry {
  index: number;
  totalCount: number;
  name: string;
  category: string;
  breadcrumb: string;
  pathNames: string[];
  pathKey: string;
  depth: number;
  relativeDepth: number;
  value: number;
  percentage: number;
  rootPercentage: number;
  color: string;
  fillOpacity: number;
  strokeColor: string;
  strokeWidth: number;
  strokeOpacity: number;
  hasChildren: boolean;
  isFocused: boolean;
  showLabel: boolean;
}

export interface CirclePackingChartModel {
  cx: number;
  cy: number;
  viewRadius: number;
  rootCircle: CirclePackingGeometry & { name: string; value: number };
  padding: number;
  leavesOnly: boolean;
  colorBy: CirclePackingColorBy;
  inheritColorFromParent: boolean;
  nodeOpacity: number;
  minRadiusForLabel: number;
  enableLabels: boolean;
  interactiveDrilldown: boolean;
  focusPath: string[];
  focusPathKey?: string;
  isDrilledDown: boolean;
  activeRootName: string;
  breadcrumbText: string;
  breadcrumbHeight: number;
  total: number;
  rootTotal: number;
  nodes: ComputedCirclePackingNodeModel[];
  topCategories: { id: string; label: string; color: string }[];
}

export interface CirclePackingModelInput {
  focusPath?: string[];
  focusPathKey?: string;
  padding?: number;
  leavesOnly?: boolean;
  colorBy?: CirclePackingColorBy | 'parent' | 'name';
  inheritColorFromParent?: boolean;
  nodeOpacity?: number;
  minRadiusForLabel?: number;
  enableLabels: boolean;
  interactiveDrilldown: boolean;
}

function finiteLeafWeight(value: number | undefined): number {
  const weight = Number(value);
  return Number.isFinite(weight) ? Math.max(0, weight) : 0;
}

function normalizeColorBy(
  rawColorBy: CirclePackingModelInput['colorBy'],
  inheritColorFromParent: boolean
): CirclePackingColorBy {
  if (rawColorBy === 'depth') return 'depth';
  if (rawColorBy === 'node' || rawColorBy === 'name') return 'node';
  if (rawColorBy === 'branch' || rawColorBy === 'parent') return 'branch';
  return inheritColorFromParent ? 'branch' : 'node';
}

function encodePackingName(name: string): string {
  return String(name ?? '').replaceAll('~', '~0').replaceAll('/', '~1').replaceAll('#', '~2') || '~3';
}

function collectPathKeys(root: D3HierarchyNode<HierarchyNode>) {
  const keys = new Map<D3HierarchyNode<HierarchyNode>, string>([[root, '']]);
  // Count duplicate names in source order before sorting the tree by value.
  root.eachBefore((node) => {
    const parentKey = keys.get(node)!;
    const counts = new Map<string, number>();
    for (const child of node.children ?? []) {
      const name = encodePackingName(child.data.name);
      const count = (counts.get(name) ?? 0) + 1;
      counts.set(name, count);
      const segment = count === 1 ? name : name + '#' + count;
      keys.set(child, parentKey ? parentKey + '/' + segment : segment);
    }
  });
  return keys;
}

function resolveFocusNode(
  packedRoot: HierarchyCircularNode<HierarchyNode>,
  path: string[],
  pathKeys: ReadonlyMap<D3HierarchyNode<HierarchyNode>, string>,
  focusPathKey?: string
): { focusNode: HierarchyCircularNode<HierarchyNode>; focusPath: string[] } {
  let curr = packedRoot;
  const resolvedPath: string[] = [];
  const segments = focusPathKey?.split('/') ?? [];
  for (const [index, name] of path.entries()) {
    const targetKey = segments.slice(0, index + 1).join('/');
    const child = curr.children?.find((c) =>
      targetKey ? pathKeys.get(c) === targetKey : c.data.name === name
    );
    if (!child || !child.children || child.children.length === 0) break;
    curr = child;
    resolvedPath.push(child.data.name);
  }
  return { focusNode: curr, focusPath: resolvedPath };
}

function buildPathNames(node: HierarchyCircularNode<HierarchyNode>): string[] {
  return node
    .ancestors()
    .reverse()
    .slice(1)
    .map((a) => a.data.name);
}

/**
 * Pure Model Layer for `<mc-circle-packing-chart>`.
 * Uses `d3.hierarchy` + `d3.pack` to size leaf circles by value and enclose each group
 * inside its parent circle, supporting smooth focus-group zoom-in / zoom-out,
 * `padding`, `leavesOnly`, `colorBy` (`'branch' | 'depth' | 'node'`),
 * depth-based fill opacity & border styling, and radius-aware label thresholds (`minRadiusForLabel`).
 */
export function computeCirclePackingChartModel(
  ctx: ChartRenderContext<HierarchyNode>,
  input: CirclePackingModelInput
): CirclePackingChartModel {
  const rawRoot = ctx.data ?? { name: ctx.i18n.messages.root, children: [] };
  const padding = Number.isFinite(input.padding)
    ? Math.max(0, Number(input.padding))
    : 4;
  const leavesOnly = Boolean(input.leavesOnly);
  const inheritColorFromParent = input.inheritColorFromParent !== false;
  const colorBy = normalizeColorBy(input.colorBy, inheritColorFromParent);
  const nodeOpacity = Number.isFinite(input.nodeOpacity)
    ? Math.max(0.15, Math.min(1, Number(input.nodeOpacity)))
    : 0.9;
  const minRadiusForLabel = Number.isFinite(input.minRadiusForLabel)
    ? Math.max(0, Number(input.minRadiusForLabel))
    : 20;

  const hierarchy = d3Hierarchy<HierarchyNode>(rawRoot);
  const pathKeys = collectPathKeys(hierarchy);
  hierarchy
    .sum((d) =>
      d.children && d.children.length > 0
        ? 0
        : finiteLeafWeight(d.value)
    )
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

  const rootTotal = hierarchy.value ?? 0;
  const baseDiameter = Math.max(
    40,
    Math.min(ctx.innerWidth, ctx.innerHeight) - 16
  );

  const packLayout = d3Pack<HierarchyNode>()
    .size([baseDiameter, baseDiameter])
    .padding(padding);

  const packedRoot = packLayout(hierarchy);
  const { focusNode, focusPath } = resolveFocusNode(
    packedRoot,
    input.focusPath ?? [],
    pathKeys,
    input.focusPathKey
  );
  const isDrilledDown = focusPath.length > 0;
  const rootLabel = rawRoot.name || ctx.i18n.messages.root;
  const breadcrumbText = [rootLabel, ...focusPath].join(' › ');
  const breadcrumbHeight = isDrilledDown ? 28 : 0;

  const availHeight = Math.max(40, ctx.innerHeight - breadcrumbHeight);
  const viewRadius = Math.max(20, Math.min(ctx.innerWidth, availHeight) / 2 - 8);
  const cx = ctx.innerWidth / 2;
  const cy = breadcrumbHeight + availHeight / 2;

  const focusTotal = focusNode.value || rootTotal || 1;
  const safeRootTotal = rootTotal || 1;

  // Build stable full-tree color domains so focusing into a group preserves branch & depth hues.
  const allNonRoot = packedRoot.descendants().filter((d) => d.depth > 0);
  const branchNames = (packedRoot.children ?? []).map((c) => c.data.name);
  const depthNumbers = Array.from(new Set(allNonRoot.map((d) => d.depth))).sort(
    (a, b) => a - b
  );
  const depthKeys = depthNumbers.map((depth) => `Depth ${depth}`);
  const nodeNames = (allNonRoot.length > 0 ? allNonRoot : [packedRoot]).map(
    (d) => d.data.name
  );

  const domainKeys =
    colorBy === 'depth'
      ? depthKeys
      : colorBy === 'node'
        ? nodeNames
        : branchNames.length > 0
          ? branchNames
          : [rootLabel];

  ctx.colorScale = createOrdinalColorScale(ctx.theme, domainKeys);

  const scale =
    focusNode.r > 0 ? viewRadius / focusNode.r : 1;

  const mapNodeGeometry = (
    node: HierarchyCircularNode<HierarchyNode>
  ): CirclePackingGeometry => ({
    cx: cx + (node.x - focusNode.x) * scale,
    cy: cy + (node.y - focusNode.y) * scale,
    r: Math.max(0, node.r * scale)
  });

  const rootCircleGeom = mapNodeGeometry(packedRoot);

  // Collect visible nodes within the focused subtree in ascending depth order (parents behind children).
  let candidates = focusNode.descendants();
  if (!isDrilledDown) {
    candidates =
      packedRoot.children && packedRoot.children.length > 0
        ? candidates.filter((d) => d.depth > 0)
        : [packedRoot];
  }
  if (leavesOnly) {
    candidates = candidates.filter((d) => !d.children || d.children.length === 0);
  }
  candidates = candidates
    .filter((d) => d.r * scale > 0.5 && (d.value ?? 0) > 0)
    .sort((a, b) => a.depth - b.depth);

  // Precompute which ancestor groups already contain a labeled descendant so group labels never collide with leaf labels.
  const hasLabeledDescendant = new Set<HierarchyCircularNode<HierarchyNode>>();
  for (const d of candidates) {
    const isLeaf = !d.children || d.children.length === 0;
    if (isLeaf && d.r * scale >= minRadiusForLabel) {
      let ancestor = d.parent;
      while (ancestor) {
        hasLabeledDescendant.add(ancestor);
        ancestor = ancestor.parent;
      }
    }
  }

  const leafStrokeColor =
    ctx.theme.mode === 'dark'
      ? 'rgba(15, 23, 42, 0.55)'
      : 'rgba(255, 255, 255, 0.78)';

  const nodes: ComputedCirclePackingNodeModel[] = candidates.map((d, index) => {
    let topBranch = d;
    while (topBranch.depth > 1 && topBranch.parent) {
      topBranch = topBranch.parent;
    }
    const category = topBranch.data.name || rootLabel;
    const hasChildren = Boolean(d.children && d.children.length > 0);
    const isFocused = isDrilledDown && d === focusNode;
    const pathNames = buildPathNames(d);
    const pathKey = pathKeys.get(d) || encodePackingName(d.data.name);
    const breadcrumb =
      pathNames.length > 0
        ? [rootLabel, ...pathNames].join(' › ')
        : rootLabel;

    const colorKey =
      colorBy === 'depth'
        ? `Depth ${Math.max(1, d.depth)}`
        : colorBy === 'node'
          ? d.data.name
          : category;

    const color =
      d.data.color ||
      (colorBy === 'branch' ? topBranch.data.color : undefined) ||
      ctx.colorScale(colorKey);

    const geom = mapNodeGeometry(d);
    const depthStep = Math.max(0, d.depth - 1);
    const parentOpacityScale = Math.min(1, nodeOpacity / 0.9);
    const fillOpacity = hasChildren
      ? Number(
          Math.min(0.38, (0.12 + depthStep * 0.08) * parentOpacityScale).toFixed(
            3
          )
        )
      : nodeOpacity;

    const strokeColor = hasChildren ? color : leafStrokeColor;
    const strokeWidth = hasChildren
      ? isFocused
        ? 2
        : Number(Math.max(1.1, 1.8 - depthStep * 0.25).toFixed(2))
      : 1.2;
    const strokeOpacity = hasChildren ? (isFocused ? 0.88 : 0.68) : 0.85;

    const showLabel = !hasChildren
      ? geom.r >= minRadiusForLabel
      : !isFocused &&
        geom.r >= minRadiusForLabel &&
        !hasLabeledDescendant.has(d);

    const value = d.value ?? 0;

    return {
      index,
      totalCount: candidates.length,
      name: d.data.name,
      category,
      breadcrumb,
      pathNames,
      pathKey,
      depth: d.depth,
      relativeDepth: d.depth - focusNode.depth,
      value,
      percentage: (value / focusTotal) * 100,
      rootPercentage: (value / safeRootTotal) * 100,
      cx: geom.cx,
      cy: geom.cy,
      r: geom.r,
      color,
      fillOpacity,
      strokeColor,
      strokeWidth,
      strokeOpacity,
      hasChildren,
      isFocused,
      showLabel
    };
  });

  const topCategories =
    colorBy === 'depth'
      ? depthKeys.map((key, index) => ({
          id: key,
          label: ctx.i18n.message('circlePackingDepth', {
            depth: ctx.i18n.formatNumber(depthNumbers[index])
          }),
          color: ctx.colorScale(key)
        }))
      : (focusNode.children ?? []).map((child) => {
          let topBranch = child;
          while (topBranch.depth > 1 && topBranch.parent) {
            topBranch = topBranch.parent;
          }
          const color =
            child.data.color ||
            (colorBy === 'branch' ? topBranch.data.color : undefined) ||
            ctx.colorScale(
              colorBy === 'node' ? child.data.name : topBranch.data.name
            );
          return {
            id: child.data.name,
            label: child.data.name,
            color
          };
        });

  return {
    cx,
    cy,
    viewRadius,
    rootCircle: {
      ...rootCircleGeom,
      name: rootLabel,
      value: rootTotal
    },
    padding,
    leavesOnly,
    colorBy,
    inheritColorFromParent,
    nodeOpacity,
    minRadiusForLabel,
    enableLabels: input.enableLabels,
    interactiveDrilldown: input.interactiveDrilldown,
    focusPath,
    focusPathKey: pathKeys.get(focusNode) || undefined,
    isDrilledDown,
    activeRootName: focusNode.data.name || rootLabel,
    breadcrumbText,
    breadcrumbHeight,
    total: focusTotal,
    rootTotal,
    nodes,
    topCategories
  };
}
