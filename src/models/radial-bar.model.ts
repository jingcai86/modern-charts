import { arc, type DefaultArcObject } from 'd3';
import { scaleBand, scaleLinear } from '../core/scales';
import { createOrdinalColorScale } from '../core/theme';
import type {
  ChartRenderContext,
  RadialBarDatum,
  RadialBarGroup,
  RadialBarGroupMode
} from '../core/types';

export interface RadialBarArcGeometry extends DefaultArcObject {
  cornerRadius: number;
  padAngle: number;
}

const radialArcGen = arc<RadialBarArcGeometry>().cornerRadius(
  (g) => g.cornerRadius
);

export function radialBarArcPath(geometry: RadialBarArcGeometry): string {
  return radialArcGen(geometry) ?? '';
}

export function radialBarArcCentroid(
  geometry: RadialBarArcGeometry
): [number, number] {
  return radialArcGen.centroid(geometry);
}

/**
 * Converts a D3 arc angle (radians, 0 at 12 o'clock, increasing clockwise)
 * and radius to Cartesian `[x, y]` relative to `(cx, cy)`.
 */
export function radialPolarPoint(
  angleRad: number,
  radius: number
): [number, number] {
  return [Math.sin(angleRad) * radius, -Math.cos(angleRad) * radius];
}

export interface ComputedRadialBarTrackModel {
  id: string;
  category: string;
  ringIndex: number;
  innerRadius: number;
  outerRadius: number;
  midRadius: number;
  geometry: RadialBarArcGeometry;
  pathD: string;
}

export interface ComputedRadialBarArcModel {
  id: string;
  transitionKey: string;
  index: number;
  totalCount: number;
  ringIndex: number;
  seriesIndex: number;
  category: string;
  seriesId: string;
  value: number;
  startValue: number;
  endValue: number;
  ringTotal: number;
  percentage: number;
  groupMode: RadialBarGroupMode;
  startAngle: number;
  endAngle: number;
  midAngle: number;
  innerRadius: number;
  outerRadius: number;
  midRadius: number;
  geometry: RadialBarArcGeometry;
  pathD: string;
  centroid: [number, number];
  color: string;
  datum: RadialBarDatum;
  group: RadialBarGroup;
}

export interface ComputedRadialBarRingModel {
  id: string;
  index: number;
  innerRadius: number;
  outerRadius: number;
  midRadius: number;
  total: number;
  labelPoint: [number, number];
  labelAnchor: 'start' | 'middle' | 'end';
}

export interface ComputedRadialBarValueTick {
  index: number;
  value: number;
  angle: number;
  innerPoint: [number, number];
  outerPoint: [number, number];
  tickEndPoint: [number, number];
  labelPoint: [number, number];
  labelAnchor: 'start' | 'middle' | 'end';
}

export interface ComputedRadialBarRadialGridLine {
  id: string;
  radius: number;
  pathD: string;
  isFullCircle: boolean;
}

export interface RadialBarGridModel {
  radialLines: ComputedRadialBarRadialGridLine[];
  circularSpokes: ComputedRadialBarValueTick[];
  valueTicks: ComputedRadialBarValueTick[];
}

export interface ComputedRadialBarLabelModel {
  kind: 'category' | 'value';
  id: string;
  text: string;
  x: number;
  y: number;
  anchor: 'start' | 'middle' | 'end';
  category: string;
  seriesId?: string;
  value?: number;
  percentage?: number;
  color?: string;
  arc?: ComputedRadialBarArcModel;
}

export interface RadialBarSeriesInfo {
  id: string;
  color: string;
  hidden: boolean;
  total: number;
}

export interface RadialBarChartModel {
  cx: number;
  cy: number;
  outerRadius: number;
  innerRadius: number;
  innerRadiusRatio: number;
  padding: number;
  padAngleDeg: number;
  cornerRadius: number;
  startAngleDeg: number;
  endAngleDeg: number;
  startAngleRad: number;
  endAngleRad: number;
  groupMode: RadialBarGroupMode;
  maxValue: number;
  dataMax: number;
  enableTracks: boolean;
  trackColor: string;
  trackOpacity: number;
  enableRadialGrid: boolean;
  enableCircularGrid: boolean;
  enableLabels: boolean;
  enableValueTicks: boolean;
  rings: ComputedRadialBarRingModel[];
  tracks: ComputedRadialBarTrackModel[];
  arcs: ComputedRadialBarArcModel[];
  grid: RadialBarGridModel;
  series: RadialBarSeriesInfo[];
  valueScale: (value: number) => number;
}

export interface RadialBarModelInput {
  startAngle?: number;
  endAngle?: number;
  innerRadius?: number;
  padding?: number;
  padAngle?: number;
  cornerRadius?: number;
  groupMode?: RadialBarGroupMode;
  maxValue?: number | 'auto';
  enableTracks?: boolean;
  trackColor?: string;
  trackOpacity?: number;
  enableRadialGrid?: boolean;
  enableCircularGrid?: boolean;
  enableLabels?: boolean;
  enableValueTicks?: boolean;
  hiddenSeries?: ReadonlySet<string>;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function finiteOr(val: unknown, fallback: number): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function resolveAnchorForX(dx: number): 'start' | 'middle' | 'end' {
  if (dx > 0.15) return 'start';
  if (dx < -0.15) return 'end';
  return 'middle';
}

/**
 * Pure Model Layer for `<mc-radial-bar-chart>`.
 * Computes concentric category rings, stacked or grouped bar arcs on a common
 * angular value scale, full-sweep background tracks, radial & circular grid lines,
 * outer value ticks, and ring category label placements.
 */
export function computeRadialBarChartModel(
  ctx: ChartRenderContext<RadialBarGroup[]>,
  input: RadialBarModelInput
): RadialBarChartModel {
  const rawGroups = Array.isArray(ctx.data)
    ? ctx.data.filter(
        (g): g is RadialBarGroup =>
          Boolean(g && typeof g === 'object' && Array.isArray(g.data))
      )
    : [];

  const hiddenSeries = input.hiddenSeries ?? new Set<string>();
  const groupMode: RadialBarGroupMode =
    input.groupMode === 'grouped' ? 'grouped' : 'stacked';

  const startAngleDeg = finiteOr(input.startAngle, 0);
  const endAngleDeg = finiteOr(input.endAngle, 270);
  const startAngleRad = (startAngleDeg * Math.PI) / 180;
  const endAngleRad = (endAngleDeg * Math.PI) / 180;
  const totalSweepRad = endAngleRad - startAngleRad;
  const sweepDir = totalSweepRad >= 0 ? 1 : -1;
  const isFullCircle = Math.abs(endAngleDeg - startAngleDeg) >= 359.5;

  const innerRadiusRatio = clamp(finiteOr(input.innerRadius, 0.3), 0, 0.9);
  const padding = clamp(finiteOr(input.padding, 0.28), 0, 0.8);
  const padAngleDeg = Math.max(0, finiteOr(input.padAngle, 1));
  const padAngleRad = (padAngleDeg * Math.PI) / 180;
  const cornerRadius = Math.max(0, finiteOr(input.cornerRadius, 3));

  const enableTracks = input.enableTracks !== false;
  const trackColor =
    input.trackColor && String(input.trackColor).trim().length > 0
      ? String(input.trackColor)
      : ctx.theme.gridColor;
  const trackOpacity = clamp(
    finiteOr(input.trackOpacity, ctx.theme.mode === 'dark' ? 0.35 : 0.45),
    0,
    1
  );
  const enableRadialGrid = input.enableRadialGrid !== false;
  const enableCircularGrid = input.enableCircularGrid !== false;
  const enableLabels = input.enableLabels !== false;
  const enableValueTicks = input.enableValueTicks !== false;

  const cx = ctx.innerWidth / 2;
  const cy = ctx.innerHeight / 2;
  const tickPad = enableValueTicks ? 26 : 12;
  const plotRadius = Math.min(ctx.innerWidth, ctx.innerHeight) / 2;
  const outerRadius = Math.min(plotRadius, Math.max(36, plotRadius - tickPad));
  const innerRadius = outerRadius * innerRadiusRatio;

  // Collect ordered unique series keys and totals across all rings
  const seriesKeys: string[] = [];
  const seriesSet = new Set<string>();
  const seriesTotals = new Map<string, number>();

  for (const group of rawGroups) {
    for (const datum of group.data) {
      if (!datum || typeof datum !== 'object') continue;
      const key = String(datum.x ?? '');
      if (!key) continue;
      if (!seriesSet.has(key)) {
        seriesSet.add(key);
        seriesKeys.push(key);
      }
      const val = Math.max(0, finiteOr(datum.y, 0));
      seriesTotals.set(key, (seriesTotals.get(key) ?? 0) + val);
    }
  }

  ctx.colorScale = createOrdinalColorScale(ctx.theme, seriesKeys);

  const series: RadialBarSeriesInfo[] = seriesKeys.map((key) => ({
    id: key,
    color: ctx.colorScale(key),
    hidden: hiddenSeries.has(key),
    total: seriesTotals.get(key) ?? 0
  }));

  const activeSeriesKeys = seriesKeys.filter((k) => !hiddenSeries.has(k));

  // Compute common value scale ceiling across all rings
  let dataMax = 0;
  const ringActiveTotals = rawGroups.map((group) => {
    let sum = 0;
    let maxInRing = 0;
    for (const datum of group.data) {
      if (!datum || typeof datum !== 'object') continue;
      const key = String(datum.x ?? '');
      if (!key || hiddenSeries.has(key)) continue;
      const v = Math.max(0, finiteOr(datum.y, 0));
      sum += v;
      if (v > maxInRing) maxInRing = v;
    }
    const candidate = groupMode === 'grouped' ? maxInRing : sum;
    if (candidate > dataMax) dataMax = candidate;
    return sum;
  });

  const explicitMax =
    input.maxValue !== undefined &&
    input.maxValue !== 'auto' &&
    Number.isFinite(Number(input.maxValue)) &&
    Number(input.maxValue) > 0
      ? Number(input.maxValue)
      : undefined;

  const baseScale = scaleLinear().domain([
    0,
    explicitMax ?? Math.max(dataMax, 1)
  ]);
  if (explicitMax === undefined) {
    baseScale.nice(5);
  }
  const scaleMax = baseScale.domain()[1] || 1;
  const valueScale = scaleLinear()
    .domain([0, scaleMax])
    .range([startAngleRad, endAngleRad])
    .clamp(true);

  // Band scale for concentric category rings
  const ringIds = rawGroups.map((g, idx) => `${g.id}\0${idx}`);
  const ringScale = scaleBand<string>()
    .domain(ringIds)
    .range([innerRadius, outerRadius])
    .paddingInner(rawGroups.length > 1 ? padding : 0)
    .paddingOuter(0);
  const ringThickness = ringScale.bandwidth();

  // Category label backward tangent from startAngle
  const backDx = -sweepDir * Math.cos(startAngleRad);
  const backDy = -sweepDir * Math.sin(startAngleRad);
  const labelOffset = 10;
  const categoryLabelAnchor = resolveAnchorForX(backDx);

  const rings: ComputedRadialBarRingModel[] = [];
  const tracks: ComputedRadialBarTrackModel[] = [];
  const arcs: ComputedRadialBarArcModel[] = [];
  const idOccurrences = new Map<string, number>();

  rawGroups.forEach((group, ringIndex) => {
    const bandKey = ringIds[ringIndex];
    const r0 = ringScale(bandKey) ?? innerRadius;
    const r1 = r0 + ringThickness;
    const midR = (r0 + r1) / 2;
    const [sx, sy] = radialPolarPoint(startAngleRad, midR);
    const labelPoint: [number, number] = [
      sx + backDx * labelOffset,
      sy + backDy * labelOffset
    ];
    const ringTotal = ringActiveTotals[ringIndex];

    rings.push({
      id: group.id,
      index: ringIndex,
      innerRadius: r0,
      outerRadius: r1,
      midRadius: midR,
      total: ringTotal,
      labelPoint,
      labelAnchor: categoryLabelAnchor
    });

    const trackGeometry: RadialBarArcGeometry = {
      startAngle: startAngleRad,
      endAngle: endAngleRad,
      innerRadius: r0,
      outerRadius: r1,
      cornerRadius: Math.min(cornerRadius, ringThickness / 2),
      padAngle: 0
    };
    tracks.push({
      id: `track-${group.id}-${ringIndex}`,
      category: group.id,
      ringIndex,
      innerRadius: r0,
      outerRadius: r1,
      midRadius: midR,
      geometry: trackGeometry,
      pathD: radialBarArcPath(trackGeometry)
    });

    // Collect positive active datums in this ring
    const activeDatums: Array<{
      datum: RadialBarDatum;
      seriesId: string;
      seriesIndex: number;
      value: number;
    }> = [];

    for (const datum of group.data) {
      if (!datum || typeof datum !== 'object') continue;
      const seriesId = String(datum.x ?? '');
      if (!seriesId || hiddenSeries.has(seriesId)) continue;
      const value = Math.max(0, finiteOr(datum.y, 0));
      if (value <= 0) continue;
      activeDatums.push({
        datum,
        seriesId,
        seriesIndex: seriesKeys.indexOf(seriesId),
        value
      });
    }

    if (groupMode === 'grouped') {
      const subDomain =
        activeSeriesKeys.length > 0
          ? activeSeriesKeys
          : activeDatums.map((d) => d.seriesId);
      const subScale = scaleBand<string>()
        .domain(subDomain)
        .range([r0, r1])
        .paddingInner(subDomain.length > 1 ? 0.16 : 0)
        .paddingOuter(0);
      const subThickness = subScale.bandwidth();
      const effectiveCorner = Math.min(cornerRadius, subThickness / 2);

      for (const entry of activeDatums) {
        const subR0 = subScale(entry.seriesId) ?? r0;
        const subR1 = subR0 + subThickness;
        const a0 = valueScale(0);
        const a1 = valueScale(entry.value);
        if (a0 === a1) continue;
        const geom: RadialBarArcGeometry = {
          startAngle: a0,
          endAngle: a1,
          innerRadius: subR0,
          outerRadius: subR1,
          cornerRadius: effectiveCorner,
          padAngle: 0
        };
        const baseKey = `${group.id}.${entry.seriesId}`;
        const occ = idOccurrences.get(baseKey) ?? 0;
        idOccurrences.set(baseKey, occ + 1);
        const id = occ === 0 ? baseKey : `${baseKey}#${occ}`;
        const color =
          entry.datum.color ||
          group.color ||
          ctx.colorScale(entry.seriesId);
        const percentage = ringTotal > 0 ? (entry.value / ringTotal) * 100 : 0;

        arcs.push({
          id,
          transitionKey: id,
          index: arcs.length,
          totalCount: 0,
          ringIndex,
          seriesIndex: entry.seriesIndex,
          category: group.id,
          seriesId: entry.seriesId,
          value: entry.value,
          startValue: 0,
          endValue: entry.value,
          ringTotal,
          percentage,
          groupMode,
          startAngle: a0,
          endAngle: a1,
          midAngle: (a0 + a1) / 2,
          innerRadius: subR0,
          outerRadius: subR1,
          midRadius: (subR0 + subR1) / 2,
          geometry: geom,
          pathD: radialBarArcPath(geom),
          centroid: radialBarArcCentroid(geom),
          color,
          datum: entry.datum,
          group
        });
      }
    } else {
      // Stacked mode: place each active segment end-to-end around the ring
      let cumulative = 0;
      const effectiveCorner = Math.min(cornerRadius, ringThickness / 2);
      const halfPad = activeDatums.length > 1 ? padAngleRad / 2 : 0;

      activeDatums.forEach((entry, segIdx) => {
        const startValue = cumulative;
        const endValue = cumulative + entry.value;
        cumulative = endValue;

        const rawStart = valueScale(startValue);
        const rawEnd = valueScale(endValue);
        const segSpan = Math.abs(rawEnd - rawStart);
        if (segSpan === 0) return;
        const trim = Math.min(halfPad, segSpan * 0.35);
        const hasFollowingArc = segIdx < activeDatums.length - 1 && endValue < scaleMax;

        const a0 = rawStart + (segIdx > 0 ? sweepDir * trim : 0);
        const a1 = rawEnd - (hasFollowingArc ? sweepDir * trim : 0);

        const geom: RadialBarArcGeometry = {
          startAngle: a0,
          endAngle: a1,
          innerRadius: r0,
          outerRadius: r1,
          cornerRadius: effectiveCorner,
          padAngle: 0
        };
        const baseKey = `${group.id}.${entry.seriesId}`;
        const occ = idOccurrences.get(baseKey) ?? 0;
        idOccurrences.set(baseKey, occ + 1);
        const id = occ === 0 ? baseKey : `${baseKey}#${occ}`;
        const color =
          entry.datum.color ||
          group.color ||
          ctx.colorScale(entry.seriesId);
        const percentage = ringTotal > 0 ? (entry.value / ringTotal) * 100 : 0;

        arcs.push({
          id,
          transitionKey: id,
          index: arcs.length,
          totalCount: 0,
          ringIndex,
          seriesIndex: entry.seriesIndex,
          category: group.id,
          seriesId: entry.seriesId,
          value: entry.value,
          startValue,
          endValue,
          ringTotal,
          percentage,
          groupMode,
          startAngle: a0,
          endAngle: a1,
          midAngle: (a0 + a1) / 2,
          innerRadius: r0,
          outerRadius: r1,
          midRadius: midR,
          geometry: geom,
          pathD: radialBarArcPath(geom),
          centroid: radialBarArcCentroid(geom),
          color,
          datum: entry.datum,
          group
        });
      });
    }
  });

  const totalCount = arcs.length;
  for (const item of arcs) {
    item.totalCount = totalCount;
  }

  // Radial grid arcs (concentric rings along active angular sweep)
  const radialRadii: Array<{ id: string; radius: number }> = rings.map(
    (ring) => ({
      id: `ring-${ring.index}`,
      radius: ring.midRadius
    })
  );
  if (rings.length > 0) {
    radialRadii.push({ id: 'outer-boundary', radius: outerRadius });
  }
  const radialLines: ComputedRadialBarRadialGridLine[] = radialRadii.map(
    ({ id, radius }) => {
      const pathD = isFullCircle
        ? ''
        : radialBarArcPath({
            startAngle: startAngleRad,
            endAngle: endAngleRad,
            innerRadius: radius,
            outerRadius: radius,
            cornerRadius: 0,
            padAngle: 0
          });
      return { id, radius, pathD, isFullCircle };
    }
  );

  // Circular spoke grid & outer value ticks
  const rawTicks = valueScale.ticks(5);
  const filteredTicks = isFullCircle
    ? rawTicks.filter((v, idx) => !(idx === rawTicks.length - 1 && v === scaleMax))
    : rawTicks;

  const valueTicks: ComputedRadialBarValueTick[] = filteredTicks.map(
    (value, index) => {
      const angle = valueScale(value);
      const innerPoint = radialPolarPoint(angle, innerRadius);
      const outerPoint = radialPolarPoint(angle, outerRadius);
      const tickEndPoint = radialPolarPoint(angle, outerRadius + 5);
      const labelPoint = radialPolarPoint(angle, outerRadius + 14);
      const labelAnchor = resolveAnchorForX(Math.sin(angle));
      return {
        index,
        value,
        angle,
        innerPoint,
        outerPoint,
        tickEndPoint,
        labelPoint,
        labelAnchor
      };
    }
  );

  return {
    cx,
    cy,
    outerRadius,
    innerRadius,
    innerRadiusRatio,
    padding,
    padAngleDeg,
    cornerRadius,
    startAngleDeg,
    endAngleDeg,
    startAngleRad,
    endAngleRad,
    groupMode,
    maxValue: scaleMax,
    dataMax,
    enableTracks,
    trackColor,
    trackOpacity,
    enableRadialGrid,
    enableCircularGrid,
    enableLabels,
    enableValueTicks,
    rings,
    tracks,
    arcs,
    grid: {
      radialLines,
      circularSpokes: valueTicks,
      valueTicks
    },
    series,
    valueScale
  };
}
