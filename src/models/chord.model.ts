import {
  arc,
  ascending,
  chord,
  chordDirected,
  descending,
  ribbon,
  ribbonArrow,
  type Chord as D3Chord,
  type ChordGroup as D3ChordGroup
} from 'd3';
import { createOrdinalColorScale } from '../core/theme';
import { allocateUniqueSvgId } from '../core/threshold-clip';
import type {
  ChartRenderContext,
  ChordData,
  ChordRibbonColorMode,
  ChordSortOrder
} from '../core/types';

export interface ChordArcGeometry {
  startAngle: number;
  endAngle: number;
  innerRadius: number;
  outerRadius: number;
}

export interface ChordRibbonGeometry {
  sourceStartAngle: number;
  sourceEndAngle: number;
  targetStartAngle: number;
  targetEndAngle: number;
  radius: number;
  directed: boolean;
}

export interface ComputedChordArcModel {
  index: number;
  groupIndex: number;
  totalArcs: number;
  id: string;
  key: string;
  color: string;
  /** Group total used by the active D3 chord layout (outgoing in paired mode, outgoing + incoming in directed mode). */
  value: number;
  outgoingTotal: number;
  incomingTotal: number;
  startAngle: number;
  endAngle: number;
  midAngle: number;
  percentage: number;
  geometry: ChordArcGeometry;
  pathD: string;
  centroid: [number, number];
  labelPoint: [number, number];
  isRightSide: boolean;
  borderWidth: number;
}

export interface ComputedChordRibbonModel {
  index: number;
  totalRibbons: number;
  id: string;
  transitionKey: string;
  source: ComputedChordArcModel;
  target: ComputedChordArcModel;
  /** Weight from `source` to `target` (`matrix[source.groupIndex][target.groupIndex]`). */
  sourceValue: number;
  /** Reverse weight from `target` to `source` in paired mode (`0` in directed mode). */
  targetValue: number;
  /** Combined bilateral weight in paired mode (or `sourceValue` for self-loops and directed ribbons). */
  value: number;
  isAsymmetric: boolean;
  isSelfLoop: boolean;
  directed: boolean;
  geometry: ChordRibbonGeometry;
  pathD: string;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  midPoint: [number, number];
  color: string;
  gradientId: string;
  colorMode: ChordRibbonColorMode;
  opacity: number;
}

export interface ChordChartModel {
  cx: number;
  cy: number;
  outerRadius: number;
  innerRadius: number;
  ribbonRadius: number;
  padAngle: number;
  innerRadiusRatio: number;
  innerRadiusOffset: number;
  ribbonOpacity: number;
  activeRibbonOpacity: number;
  inactiveRibbonOpacity: number;
  ribbonColorMode: ChordRibbonColorMode;
  directed: boolean;
  sortGroups: ChordSortOrder;
  arcBorderWidth: number;
  enableLabels: boolean;
  total: number;
  arcs: ComputedChordArcModel[];
  ribbons: ComputedChordRibbonModel[];
}

export interface ChordModelInput {
  padAngle?: number;
  innerRadiusRatio?: number;
  innerRadiusOffset?: number;
  ribbonOpacity?: number;
  activeRibbonOpacity?: number;
  inactiveRibbonOpacity?: number;
  ribbonColorMode?: ChordRibbonColorMode;
  directed?: boolean;
  sortGroups?: ChordSortOrder;
  arcBorderWidth?: number;
  enableLabels: boolean;
}

const arcGen = arc<ChordArcGeometry>()
  .startAngle((d) => d.startAngle)
  .endAngle((d) => d.endAngle)
  .innerRadius((d) => d.innerRadius)
  .outerRadius((d) => d.outerRadius);

const ribbonGen = ribbon();
const ribbonArrowGen = ribbonArrow();

export function chordArcPath(geometry: ChordArcGeometry): string {
  return arcGen(geometry) || '';
}

export function chordArcCentroid(geometry: ChordArcGeometry): [number, number] {
  return arcGen.centroid(geometry);
}

export function chordRibbonPath(geometry: ChordRibbonGeometry): string {
  const datum = {
    source: {
      startAngle: geometry.sourceStartAngle,
      endAngle: geometry.sourceEndAngle,
      radius: geometry.radius
    },
    target: {
      startAngle: geometry.targetStartAngle,
      endAngle: geometry.targetEndAngle,
      radius: geometry.radius
    }
  };
  const path = geometry.directed
    ? (ribbonArrowGen as unknown as (d: typeof datum) => string | null)(datum)
    : (ribbonGen as unknown as (d: typeof datum) => string | null)(datum);
  return typeof path === 'string' ? path : '';
}

export function polarPoint(angle: number, radius: number): [number, number] {
  return [Math.sin(angle) * radius, -Math.cos(angle) * radius];
}

export function computeChordRibbonEndpoints(
  geometry: ChordRibbonGeometry
): { sx: number; sy: number; tx: number; ty: number; midPoint: [number, number] } {
  const sourceMid = (geometry.sourceStartAngle + geometry.sourceEndAngle) / 2;
  const targetMid = (geometry.targetStartAngle + geometry.targetEndAngle) / 2;
  const [sx, sy] = polarPoint(sourceMid, geometry.radius);
  const [tx, ty] = polarPoint(targetMid, geometry.radius);
  const isSameEndpoint = Math.abs(sx - tx) < 1e-4 && Math.abs(sy - ty) < 1e-4;
  const midPoint: [number, number] = isSameEndpoint
    ? [sx * 0.55, sy * 0.55]
    : [(sx + tx) / 4, (sy + ty) / 4];
  return { sx, sy, tx, ty, midPoint };
}

/**
 * Computes the set of active (non-dimmed) category arc IDs and ribbon IDs when
 * hovering or focusing a chord category arc or ribbon.
 */
export function computeChordFocusSet(
  model: ChordChartModel,
  target: { kind: 'arc' | 'ribbon'; id: string }
): { activeArcIds: Set<string>; activeRibbonIds: Set<string> } {
  const activeArcIds = new Set<string>();
  const activeRibbonIds = new Set<string>();

  if (target.kind === 'arc') {
    activeArcIds.add(target.id);
    for (const r of model.ribbons) {
      if (r.source.id === target.id || r.target.id === target.id) {
        activeRibbonIds.add(r.id);
        activeArcIds.add(r.source.id);
        activeArcIds.add(r.target.id);
      }
    }
  } else {
    const ribbonItem = model.ribbons.find((r) => r.id === target.id);
    if (ribbonItem) {
      activeRibbonIds.add(ribbonItem.id);
      activeArcIds.add(ribbonItem.source.id);
      activeArcIds.add(ribbonItem.target.id);
    }
  }

  return { activeArcIds, activeRibbonIds };
}

function clamp(value: number, min: number, max: number, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function normalizeSortOrder(value: unknown): ChordSortOrder {
  if (value === 'asc' || value === 'desc') return value;
  return 'none';
}

function escapeRibbonEndpointId(id: string): string {
  return id.replaceAll('%', '%25').replaceAll('-', '%2D').replaceAll('>', '%3E');
}

function normalizeColorMode(value: unknown): ChordRibbonColorMode {
  if (value === 'source' || value === 'target' || value === 'gradient') {
    return value;
  }
  return 'gradient';
}

/**
 * Pure Model Layer for `<mc-chord-chart>`.
 *
 * Asymmetric weight representation:
 * - Paired mode (`directed: false`, default): uses `d3.chord()` + `d3.ribbon()`.
 *   For every pair `{i, j}` with non-zero flow, one ribbon spans between group `i`
 *   and group `j` where the source end width is proportional to `matrix[source][target]`
 *   and the target end width is proportional to `matrix[target][source]`, visibly
 *   tapering whenever `matrix[i][j] !== matrix[j][i]`.
 * - Directed mode (`directed: true`): uses `d3.chordDirected()` + `d3.ribbonArrow()`.
 *   Each non-zero entry `matrix[i][j]` renders as its own directional arrow ribbon
 *   pointing from `keys[i]` into `keys[j]`.
 */
export function computeChordChartModel(
  ctx: ChartRenderContext<ChordData>,
  input: ChordModelInput
): ChordChartModel {
  const rawKeys = Array.isArray(ctx.data?.keys) ? ctx.data.keys : [];
  const rawMatrix = Array.isArray(ctx.data?.matrix) ? ctx.data.matrix : [];
  const rawColors = Array.isArray(ctx.data?.colors) ? ctx.data.colors : [];
  const n = rawKeys.length;

  const cx = ctx.innerWidth / 2;
  const cy = ctx.innerHeight / 2;
  const outerRadius = Math.max(
    24,
    Math.min(ctx.innerWidth, ctx.innerHeight) / 2 - 14
  );
  const innerRadiusRatio = clamp(input.innerRadiusRatio ?? 0.88, 0.35, 0.96, 0.88);
  const innerRadiusOffset = clamp(input.innerRadiusOffset ?? 0.02, 0, 0.25, 0.02);
  const innerRadius = Math.max(12, outerRadius * innerRadiusRatio);
  const ribbonRadius = Math.max(
    8,
    Math.min(innerRadius, outerRadius * Math.max(0.1, innerRadiusRatio - innerRadiusOffset))
  );
  const maxSafePad = n > 1 ? (Math.PI * 1.6) / n : 0;
  const padAngle = Math.min(
    clamp(input.padAngle ?? 0.04, 0, 0.5, 0.04),
    maxSafePad
  );
  const ribbonOpacity = clamp(input.ribbonOpacity ?? 0.55, 0.05, 1, 0.55);
  const activeRibbonOpacity = clamp(
    input.activeRibbonOpacity ?? 0.85,
    0.1,
    1,
    0.85
  );
  const inactiveRibbonOpacity = clamp(
    input.inactiveRibbonOpacity ?? 0.12,
    0,
    1,
    0.12
  );
  const ribbonColorMode = normalizeColorMode(input.ribbonColorMode);
  const directed = Boolean(input.directed);
  const sortGroups = normalizeSortOrder(input.sortGroups);
  const arcBorderWidth = clamp(input.arcBorderWidth ?? 1, 0, 6, 1);

  const keys = rawKeys.map((k, idx) => String(k ?? `Category ${idx + 1}`));
  const reservedKeys = new Set(keys);
  const seenKeys = new Map<string, number>();
  const arcIds = keys.map((key) => {
    const previousSuffix = seenKeys.get(key);
    if (previousSuffix === undefined) {
      seenKeys.set(key, 1);
      return key;
    }
    let suffix = previousSuffix + 1;
    while (reservedKeys.has(`${key}-${suffix}`)) suffix++;
    seenKeys.set(key, suffix);
    return `${key}-${suffix}`;
  });

  ctx.colorScale = createOrdinalColorScale(ctx.theme, arcIds);

  const matrix: number[][] = [];
  const outgoingTotals = new Array<number>(n).fill(0);
  const incomingTotals = new Array<number>(n).fill(0);
  let matrixTotal = 0;

  for (let i = 0; i < n; i++) {
    const srcRow = Array.isArray(rawMatrix[i]) ? rawMatrix[i] : [];
    const row = new Array<number>(n).fill(0);
    for (let j = 0; j < n; j++) {
      const v = Number(srcRow[j] ?? 0);
      const clean = Number.isFinite(v) && v > 0 ? v : 0;
      row[j] = clean;
      outgoingTotals[i] += clean;
      incomingTotals[j] += clean;
      matrixTotal += clean;
    }
    matrix.push(row);
  }

  if (n === 0 || matrixTotal <= 0) {
    return {
      cx,
      cy,
      outerRadius,
      innerRadius,
      ribbonRadius,
      padAngle,
      innerRadiusRatio,
      innerRadiusOffset,
      ribbonOpacity,
      activeRibbonOpacity,
      inactiveRibbonOpacity,
      ribbonColorMode,
      directed,
      sortGroups,
      arcBorderWidth,
      enableLabels: input.enableLabels,
      total: 0,
      arcs: [],
      ribbons: []
    };
  }

  const layout = (directed ? chordDirected() : chord())
    .padAngle(padAngle)
    .sortChords(descending);

  if (sortGroups === 'asc') {
    layout.sortGroups(ascending);
  } else if (sortGroups === 'desc') {
    layout.sortGroups(descending);
  } else {
    layout.sortGroups(null);
  }

  const chords = layout(matrix);
  const totalGroupValue =
    chords.groups.reduce((sum, g) => sum + g.value, 0) || matrixTotal;

  // Order arcs in visual clockwise layout order for intuitive Tab/Arrow navigation
  const orderedGroups: D3ChordGroup[] = chords.groups.toSorted(
    (a, b) => a.startAngle - b.startAngle || a.index - b.index
  );

  const labelRadius = outerRadius + 10;
  const arcByGroupIndex = new Map<number, ComputedChordArcModel>();

  const arcs: ComputedChordArcModel[] = orderedGroups.map((group, renderIndex) => {
    const groupIndex = group.index;
    const key = keys[groupIndex] ?? `Category ${groupIndex + 1}`;
    const id = arcIds[groupIndex] ?? key;
    const overrideColor = rawColors[groupIndex];
    const color =
      typeof overrideColor === 'string' && overrideColor.trim().length > 0
        ? overrideColor
        : ctx.colorScale(id);
    const geometry: ChordArcGeometry = {
      startAngle: group.startAngle,
      endAngle: group.endAngle,
      innerRadius,
      outerRadius
    };
    const midAngle = (group.startAngle + group.endAngle) / 2;
    const labelPoint = polarPoint(midAngle, labelRadius);
    const arcModel: ComputedChordArcModel = {
      index: renderIndex,
      groupIndex,
      totalArcs: orderedGroups.length,
      id,
      key,
      color,
      value: group.value,
      outgoingTotal: outgoingTotals[groupIndex] ?? 0,
      incomingTotal: incomingTotals[groupIndex] ?? 0,
      startAngle: group.startAngle,
      endAngle: group.endAngle,
      midAngle,
      percentage: totalGroupValue > 0 ? (group.value / totalGroupValue) * 100 : 0,
      geometry,
      pathD: chordArcPath(geometry),
      centroid: chordArcCentroid(geometry),
      labelPoint,
      isRightSide: Math.sin(midAngle) >= -1e-6,
      borderWidth: arcBorderWidth
    };
    arcByGroupIndex.set(groupIndex, arcModel);
    return arcModel;
  });

  const chordList: D3Chord[] = Array.from(chords);
  const ribbons: ComputedChordRibbonModel[] = [];

  chordList.forEach((c) => {
    const source = arcByGroupIndex.get(c.source.index);
    const target = arcByGroupIndex.get(c.target.index);
    if (!source || !target) return;

    const isSelfLoop = c.source.index === c.target.index;
    const sourceValue = c.source.value;
    const targetValue = directed || isSelfLoop ? 0 : c.target.value;
    const value =
      directed || isSelfLoop ? sourceValue : sourceValue + targetValue;
    if (value <= 0) return;

    const reverseMatrixValue =
      matrix[c.target.index]?.[c.source.index] ?? 0;
    const isAsymmetric = !isSelfLoop && sourceValue !== reverseMatrixValue;

    const geometry: ChordRibbonGeometry = {
      sourceStartAngle: c.source.startAngle,
      sourceEndAngle: c.source.endAngle,
      targetStartAngle: c.target.startAngle,
      targetEndAngle: c.target.endAngle,
      radius: ribbonRadius,
      directed
    };
    const { sx, sy, tx, ty, midPoint } = computeChordRibbonEndpoints(geometry);
    const color =
      ribbonColorMode === 'target' ? target.color : source.color;
    // D3 can change the dominant source of a paired flow without changing
    // which categories it connects. Use the same pair identity for selection
    // and hover that the renderer uses for its keyed transition.
    const endpoints = directed || source.id <= target.id
      ? [source.id, target.id]
      : [target.id, source.id];
    const transitionKey = JSON.stringify([directed ? 'dir' : 'pair', ...endpoints]);
    const id = `chord-ribbon-${endpoints.map(escapeRibbonEndpointId).join(directed ? '->' : '-')}`;

    ribbons.push({
      index: ribbons.length,
      totalRibbons: 0,
      id,
      transitionKey,
      source,
      target,
      sourceValue,
      targetValue,
      value,
      isAsymmetric,
      isSelfLoop,
      directed,
      geometry,
      pathD: chordRibbonPath(geometry),
      sx,
      sy,
      tx,
      ty,
      midPoint,
      color,
      gradientId: allocateUniqueSvgId('mc-chord-grad'),
      colorMode: ribbonColorMode,
      opacity: ribbonOpacity
    });
  });

  for (const r of ribbons) {
    r.totalRibbons = ribbons.length;
  }

  return {
    cx,
    cy,
    outerRadius,
    innerRadius,
    ribbonRadius,
    padAngle,
    innerRadiusRatio,
    innerRadiusOffset,
    ribbonOpacity,
    activeRibbonOpacity,
    inactiveRibbonOpacity,
    ribbonColorMode,
    directed,
    sortGroups,
    arcBorderWidth,
    enableLabels: input.enableLabels,
    total: matrixTotal,
    arcs,
    ribbons
  };
}
