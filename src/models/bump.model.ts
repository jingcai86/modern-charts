import { curveBumpX, curveLinear, line } from 'd3';
import { scaleLinear, scalePoint } from '../core/scales';
import { createOrdinalColorScale } from '../core/theme';
import type {
  BumpInterpolation,
  BumpLabelLayerItem,
  BumpPoint,
  BumpSeries,
  ChartRenderContext
} from '../core/types';

export interface BumpPathCoord {
  px: number;
  py: number;
  defined: boolean;
}

export interface ComputedBumpPointModel {
  id: string;
  globalIndex: number;
  pointIndex: number;
  totalPoints: number;
  seriesId: string;
  seriesIndex: number;
  color: string;
  xValue: string | number;
  xKey: string;
  rank: number | null;
  px: number;
  py: number;
  radius: number;
  borderWidth: number;
  defined: boolean;
  isTied: boolean;
  tiedSeriesIds: string[];
  tieIndex: number;
  tieCount: number;
  label: string;
  raw?: BumpPoint;
}

export interface ComputedBumpSeriesModel {
  id: string;
  index: number;
  color: string;
  linePathD: string;
  strokeWidth: number;
  activeStrokeWidth: number;
  inactiveStrokeWidth: number;
  inactiveOpacity: number;
  definedCount: number;
  gapCount: number;
  points: ComputedBumpPointModel[];
  firstDefinedPoint: ComputedBumpPointModel | null;
  lastDefinedPoint: ComputedBumpPointModel | null;
}

export interface BumpChartModel {
  series: ComputedBumpSeriesModel[];
  steps: Array<string | number>;
  stepKeys: string[];
  stepWidth: number;
  minRank: number;
  maxRank: number;
  reverse: boolean;
  interpolation: BumpInterpolation;
  lineWidth: number;
  activeLineWidth: number;
  inactiveLineWidth: number;
  inactiveOpacity: number;
  enablePoints: boolean;
  pointSize: number;
  activePointSize: number;
  inactivePointSize: number;
  pointBorderWidth: number;
  enableLabels: boolean;
  startLabel: boolean;
  endLabel: boolean;
  xPadding: number;
  xOuterPadding: number;
  yOuterPadding: number;
  hasTies: boolean;
  hasGaps: boolean;
  startLabels: BumpLabelLayerItem[];
  endLabels: BumpLabelLayerItem[];
  xTitle?: string;
  yTitle?: string;
}

export interface BumpModelInput {
  interpolation: BumpInterpolation;
  lineWidth: number;
  activeLineWidth: number;
  inactiveLineWidth: number;
  inactiveOpacity: number;
  enablePoints: boolean;
  pointSize: number;
  activePointSize: number;
  inactivePointSize: number;
  pointBorderWidth: number;
  enableLabels: boolean;
  startLabel: boolean;
  endLabel: boolean;
  reverse: boolean;
  xPadding: number;
  xOuterPadding: number;
  yOuterPadding: number;
  xTitle?: string;
  yTitle?: string;
}

function isDefinedRank(value: unknown): value is number {
  return (
    value !== null &&
    value !== undefined &&
    value !== '' &&
    Number.isFinite(Number(value))
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Generates an SVG path string for a Bump chart series using `d3.line().defined(...)`
 * so missing ranks (`defined: false`) create clean visible breaks instead of
 * interpolating across absent steps.
 */
export function buildBumpPathD(
  points: readonly BumpPathCoord[],
  interpolation: BumpInterpolation,
  stepWidth: number,
  xPadding: number
): string {
  const definedCount = points.reduce((acc, pt) => acc + (pt.defined ? 1 : 0), 0);
  if (definedCount < 2) return '';

  const clampedPad = clamp(Number.isFinite(xPadding) ? xPadding : 0.6, 0, 0.9);
  const halfPlateau =
    stepWidth > 0 && clampedPad > 0 ? (stepWidth * clampedPad) / 2 : 0;

  const expanded: BumpPathCoord[] = [];
  for (let i = 0; i < points.length; i += 1) {
    const pt = points[i];
    if (!pt.defined) {
      expanded.push({ px: pt.px, py: pt.py, defined: false });
      continue;
    }

    const prevDefined = i > 0 && points[i - 1].defined;
    const nextDefined = i < points.length - 1 && points[i + 1].defined;

    if (!prevDefined && !nextDefined) {
      expanded.push(pt);
      continue;
    }

    if (halfPlateau > 0) {
      if (prevDefined) {
        const prev = points[i - 1];
        const maxLeft = Math.abs(pt.px - prev.px) * 0.45;
        const leftDx =
          Math.min(halfPlateau, maxLeft) * (pt.px >= prev.px ? 1 : -1);
        expanded.push({ px: pt.px - leftDx, py: pt.py, defined: true });
      }
      expanded.push({ px: pt.px, py: pt.py, defined: true });
      if (nextDefined) {
        const next = points[i + 1];
        const maxRight = Math.abs(next.px - pt.px) * 0.45;
        const rightDx =
          Math.min(halfPlateau, maxRight) * (next.px >= pt.px ? 1 : -1);
        expanded.push({ px: pt.px + rightDx, py: pt.py, defined: true });
      }
    } else {
      expanded.push(pt);
    }
  }

  const curveFactory = interpolation === 'linear' ? curveLinear : curveBumpX;
  const lineGen = line<BumpPathCoord>()
    .defined((d) => d.defined)
    .x((d) => d.px)
    .y((d) => d.py)
    .curve(curveFactory);

  return lineGen(expanded) || '';
}

function buildRankYScale(
  minRank: number,
  maxRank: number,
  innerHeight: number,
  yOuterPadding: number,
  reverse: boolean
): any {
  const pad = Math.max(0, yOuterPadding);
  const effectivePad = minRank === maxRank ? Math.max(0.5, pad) : pad;
  const domainMin = minRank - effectivePad;
  const domainMax = maxRank + effectivePad;
  const range: [number, number] = reverse ? [innerHeight, 0] : [0, innerHeight];

  const linear = scaleLinear().domain([domainMin, domainMax]).range(range);
  const integerRanks: number[] = [];
  const startInt = Math.ceil(minRank);
  const endInt = Math.floor(maxRank);
  if (endInt >= startInt && endInt - startInt <= 30) {
    for (let r = startInt; r <= endInt; r += 1) {
      integerRanks.push(r);
    }
  }

  const scale: any = (v: number) => linear(Number(v));
  scale.domain = (d?: number[]) => {
    if (!d) return linear.domain();
    linear.domain(d);
    return scale;
  };
  scale.range = (r?: [number, number]) => {
    if (!r) return linear.range();
    linear.range(r);
    return scale;
  };
  scale.invert = (px: number) => linear.invert(px);
  scale.clamp = (c?: boolean) => {
    if (c === undefined) return linear.clamp();
    linear.clamp(c);
    return scale;
  };
  scale.ticks = (count = 5) =>
    integerRanks.length > 0 ? integerRanks : linear.ticks(count);
  scale.copy = () =>
    buildRankYScale(minRank, maxRank, innerHeight, yOuterPadding, reverse);

  return scale;
}

function resolveNonOverlappingLabels(
  rawLabels: BumpLabelLayerItem[],
  labelSpacing: number
): BumpLabelLayerItem[] {
  const groups = new Map<string, BumpLabelLayerItem[]>();
  for (const item of rawLabels) {
    const key = `${item.step}\0${item.rank}`;
    const list = groups.get(key) ?? [];
    list.push(item);
    groups.set(key, list);
  }

  const adjusted = new Map<string, number>();
  for (const list of groups.values()) {
    if (list.length <= 1) continue;
    list.forEach((item, idx) => {
      const offset = (idx - (list.length - 1) / 2) * labelSpacing;
      adjusted.set(item.id, item.y + offset);
    });
  }

  return rawLabels.map((item) => {
    const nextY = adjusted.get(item.id);
    return nextY !== undefined ? { ...item, y: nextY } : item;
  });
}

/**
 * Pure Model Layer for `<mc-bump-chart>`.
 * Computes ordered X step point scale, rank Y scale (with rank 1 at top by default),
 * gap-preserving smooth/linear paths, tie metadata, and start/end label anchors.
 */
export function computeBumpChartModel(
  ctx: ChartRenderContext<BumpSeries[]>,
  input: BumpModelInput
): BumpChartModel {
  const seriesList = Array.isArray(ctx.data) ? ctx.data : [];

  const steps: Array<string | number> = [];
  const stepKeys: string[] = [];
  const seenSteps = new Set<string>();
  const allRanks: number[] = [];

  for (const s of seriesList) {
    for (const pt of s?.data ?? []) {
      if (!pt || pt.x === undefined || pt.x === null) continue;
      const key = String(pt.x);
      if (!seenSteps.has(key)) {
        seenSteps.add(key);
        steps.push(pt.x);
        stepKeys.push(key);
      }
      if (isDefinedRank(pt.y)) {
        allRanks.push(Number(pt.y));
      }
    }
  }

  const xOuterPadding = clamp(
    Number.isFinite(input.xOuterPadding) ? input.xOuterPadding : 0.5,
    0,
    1
  );
  const yOuterPadding = clamp(
    Number.isFinite(input.yOuterPadding) ? input.yOuterPadding : 0.5,
    0,
    2
  );
  const xPadding = clamp(
    Number.isFinite(input.xPadding) ? input.xPadding : 0.6,
    0,
    0.9
  );
  const reverse = Boolean(input.reverse || ctx.scaleConfig?.y?.reverse);
  const interpolation: BumpInterpolation =
    input.interpolation === 'linear' ? 'linear' : 'smooth';

  const reverseX = ctx.scaleConfig?.x?.reverse;
  const xRange: [number, number] = reverseX
    ? [ctx.innerWidth, 0]
    : [0, ctx.innerWidth];
  const xScale = scalePoint<string>()
    .domain(stepKeys)
    .range(xRange)
    .padding(xOuterPadding);

  const rawMinRank = allRanks.length > 0 ? Math.min(...allRanks) : 1;
  const rawMaxRank =
    allRanks.length > 0 ? Math.max(...allRanks) : Math.max(1, seriesList.length);
  const minRank =
    ctx.scaleConfig?.y?.min !== undefined && ctx.scaleConfig.y.min !== 'auto'
      ? Number(ctx.scaleConfig.y.min)
      : rawMinRank;
  const maxRank =
    ctx.scaleConfig?.y?.max !== undefined && ctx.scaleConfig.y.max !== 'auto'
      ? Number(ctx.scaleConfig.y.max)
      : rawMaxRank;

  const yScale = buildRankYScale(
    minRank,
    maxRank,
    ctx.innerHeight,
    yOuterPadding,
    reverse
  );

  ctx.xScale = xScale;
  ctx.yScale = yScale;
  ctx.colorScale = createOrdinalColorScale(
    ctx.theme,
    seriesList.map((s) => s.id)
  );

  const stepWidth =
    stepKeys.length > 1
      ? Math.abs((xScale(stepKeys[1]) ?? 0) - (xScale(stepKeys[0]) ?? 0))
      : ctx.innerWidth;

  // Map each series' points by step key and collect ties at each (step, rank)
  const seriesPointMaps = seriesList.map((s) => {
    const map = new Map<string, BumpPoint>();
    for (const pt of s?.data ?? []) {
      if (!pt || pt.x === undefined || pt.x === null) continue;
      map.set(String(pt.x), pt);
    }
    return map;
  });

  const tieLookup = new Map<string, string[]>();
  let totalDefinedPoints = 0;

  seriesList.forEach((s, sIdx) => {
    const map = seriesPointMaps[sIdx];
    for (const stepKey of stepKeys) {
      const pt = map.get(stepKey);
      if (pt && isDefinedRank(pt.y)) {
        const rank = Number(pt.y);
        totalDefinedPoints += 1;
        const tieKey = `${stepKey}\0${rank}`;
        const list = tieLookup.get(tieKey) ?? [];
        list.push(s.id);
        tieLookup.set(tieKey, list);
      }
    }
  });

  const lineWidth = Math.max(0.5, Number(input.lineWidth) || 3);
  const activeLineWidth = Math.max(
    lineWidth,
    Number.isFinite(input.activeLineWidth) ? Number(input.activeLineWidth) : 5
  );
  const inactiveLineWidth = Math.max(
    0.5,
    Number.isFinite(input.inactiveLineWidth)
      ? Number(input.inactiveLineWidth)
      : 1.5
  );
  const inactiveOpacity = clamp(
    Number.isFinite(input.inactiveOpacity) ? Number(input.inactiveOpacity) : 0.2,
    0.05,
    1
  );
  const enablePoints = input.enablePoints !== false;
  const pointSize = Math.max(0, Number.isFinite(input.pointSize) ? Number(input.pointSize) : 10);
  const activePointSize = Math.max(
    pointSize,
    Number.isFinite(input.activePointSize) ? Number(input.activePointSize) : 14
  );
  const inactivePointSize = Math.max(
    0,
    Number.isFinite(input.inactivePointSize)
      ? Number(input.inactivePointSize)
      : 6
  );
  const pointBorderWidth = Math.max(
    0,
    Number.isFinite(input.pointBorderWidth) ? Number(input.pointBorderWidth) : 2.5
  );

  let globalIndex = 0;
  let hasTies = false;
  let hasGaps = false;

  const rawStartLabels: BumpLabelLayerItem[] = [];
  const rawEndLabels: BumpLabelLayerItem[] = [];
  const labelOffset = Math.max(10, pointSize / 2 + 8) * (reverseX ? -1 : 1);

  const series: ComputedBumpSeriesModel[] = seriesList.map((s, sIdx) => {
    const color = s.color || ctx.colorScale(s.id);
    const pointMap = seriesPointMaps[sIdx];
    let definedCount = 0;
    let gapCount = 0;

    const points: ComputedBumpPointModel[] = stepKeys.map((stepKey, ptIdx) => {
      const stepValue = steps[ptIdx];
      const rawPt = pointMap.get(stepKey);
      const defined = Boolean(rawPt && isDefinedRank(rawPt.y));
      const rank = defined ? Number(rawPt!.y) : null;
      const px = xScale(stepKey) ?? 0;
      const py = defined ? Number(yScale(rank!)) : Number.NaN;

      const tieKey = defined ? `${stepKey}\0${rank}` : '';
      const tiedSeriesIds = defined ? tieLookup.get(tieKey) ?? [s.id] : [];
      const isTied = tiedSeriesIds.length > 1;
      const tieIndex = isTied ? Math.max(0, tiedSeriesIds.indexOf(s.id)) : 0;

      if (defined) {
        definedCount += 1;
        if (isTied) hasTies = true;
      } else {
        gapCount += 1;
        hasGaps = true;
      }

      return {
        id: `${s.id}-${stepKey}`,
        globalIndex: defined ? globalIndex++ : -1,
        pointIndex: ptIdx,
        totalPoints: totalDefinedPoints,
        seriesId: s.id,
        seriesIndex: sIdx,
        color,
        xValue: stepValue,
        xKey: stepKey,
        rank,
        px,
        py,
        radius: defined && enablePoints ? pointSize / 2 : 0,
        borderWidth: pointBorderWidth,
        defined,
        isTied,
        tiedSeriesIds,
        tieIndex,
        tieCount: tiedSeriesIds.length,
        label:
          rawPt?.label !== undefined
            ? String(rawPt.label)
            : defined
              ? `#${rank}`
              : '',
        raw: rawPt
      };
    });

    const definedPoints = points.filter((p) => p.defined);
    const firstDefinedPoint = definedPoints[0] ?? null;
    const lastDefinedPoint = definedPoints[definedPoints.length - 1] ?? null;

    if (firstDefinedPoint) {
      rawStartLabels.push({
        id: `bump-start-label-${s.id}`,
        seriesId: s.id,
        position: 'start',
        x: firstDefinedPoint.px - labelOffset,
        y: firstDefinedPoint.py,
        rank: firstDefinedPoint.rank!,
        step: firstDefinedPoint.xValue,
        color,
        text: s.id
      });
    }

    if (lastDefinedPoint) {
      rawEndLabels.push({
        id: `bump-end-label-${s.id}`,
        seriesId: s.id,
        position: 'end',
        x: lastDefinedPoint.px + labelOffset,
        y: lastDefinedPoint.py,
        rank: lastDefinedPoint.rank!,
        step: lastDefinedPoint.xValue,
        color,
        text: s.id
      });
    }

    const linePathD = buildBumpPathD(points, interpolation, stepWidth, xPadding);

    return {
      id: s.id,
      index: sIdx,
      color,
      linePathD,
      strokeWidth: lineWidth,
      activeStrokeWidth: activeLineWidth,
      inactiveStrokeWidth: inactiveLineWidth,
      inactiveOpacity,
      definedCount,
      gapCount,
      points,
      firstDefinedPoint,
      lastDefinedPoint
    };
  });

  const labelSpacing = Math.max(13, ctx.theme.fontSize + 2);
  const startLabels = resolveNonOverlappingLabels(rawStartLabels, labelSpacing);
  const endLabels = resolveNonOverlappingLabels(rawEndLabels, labelSpacing);

  return {
    series,
    steps,
    stepKeys,
    stepWidth,
    minRank,
    maxRank,
    reverse,
    interpolation,
    lineWidth,
    activeLineWidth,
    inactiveLineWidth,
    inactiveOpacity,
    enablePoints,
    pointSize,
    activePointSize,
    inactivePointSize,
    pointBorderWidth,
    enableLabels: input.enableLabels !== false,
    startLabel: Boolean(input.startLabel),
    endLabel: input.endLabel !== false,
    xPadding,
    xOuterPadding,
    yOuterPadding,
    hasTies,
    hasGaps,
    startLabels,
    endLabels,
    xTitle: input.xTitle,
    yTitle: input.yTitle
  };
}
