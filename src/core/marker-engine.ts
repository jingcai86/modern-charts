import { getScalePosition } from './scale-manager';
import { renderMarkersLayer } from './marker-renderer';
import type {
  ChartRenderContext,
  MarkerCondition,
  MarkerConfig,
  MarkerMatchStyle,
  ResolvedMarker,
  ThresholdContextInfo,
  ThresholdEvaluationResult,
  ThresholdMatchedItem
} from './types';

export { resolveMarkerAnnotation } from './marker-annotation';
export type { ResolvedMarkerAnnotation } from './marker-annotation';
export { buildMarkerLegendItems } from './marker-renderer';

interface ExtractedDataStats {
  xNums: number[];
  yNums: number[];
  points: { x: any; y: number }[];
}

function extractChartDataStats(data: any): ExtractedDataStats {
  const xNums: number[] = [];
  const yNums: number[] = [];
  const points: { x: any; y: number }[] = [];

  if (!data) return { xNums, yNums, points };

  if (Array.isArray(data)) {
    for (const item of data) {
      if (!item || typeof item !== 'object') continue;
      if (Array.isArray(item.data)) {
        for (const pt of item.data) {
          if (!pt || typeof pt !== 'object') continue;
          const xNum = Number(pt.x);
          const yNum = Number(pt.y);
          if (Number.isFinite(xNum)) xNums.push(xNum);
          if (Number.isFinite(yNum)) {
            yNums.push(yNum);
            points.push({ x: pt.x ?? item.id, y: yNum });
          }
        }
      } else if ('value' in item && Number.isFinite(Number(item.value))) {
        const v = Number(item.value);
        yNums.push(v);
        points.push({ x: item.id ?? item.label ?? 0, y: v });
      } else {
        let catVal: any;
        for (const [k, v] of Object.entries(item)) {
          if (typeof v === 'string' && catVal === undefined) {
            catVal = v;
          } else if (typeof v === 'number' && Number.isFinite(v)) {
            yNums.push(v);
            points.push({ x: catVal ?? k, y: v });
          }
        }
      }
    }
  } else if (typeof data === 'object' && 'value' in data) {
    const v = Number((data as any).value);
    if (Number.isFinite(v)) yNums.push(v);
  }

  return { xNums, yNums, points };
}

function resolveStatPresetValue(
  raw: number | string | undefined,
  nums: number[],
  scale?: any
): number | string | undefined {
  if (typeof raw !== 'string') return raw;
  const key = raw.trim().toLowerCase();
  if (
    key !== 'min' &&
    key !== 'max' &&
    key !== 'average' &&
    key !== 'mean' &&
    key !== 'median'
  ) {
    return raw;
  }

  let pool = nums;
  if (pool.length === 0 && scale && typeof scale.domain === 'function') {
    const dom = scale
      .domain()
      .map((d: any) => Number(d))
      .filter((n: number) => Number.isFinite(n));
    if (dom.length > 0) pool = dom;
  }
  if (pool.length === 0) return 0;

  if (key === 'min') return Math.min(...pool);
  if (key === 'max') return Math.max(...pool);
  if (key === 'average' || key === 'mean') {
    const sum = pool.reduce((a, b) => a + b, 0);
    return Number((sum / pool.length).toFixed(2));
  }
  const sorted = pool.toSorted((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]
    : Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(2));
}

export class MarkerEngine {
  /**
   * Resolves raw `MarkerConfig[]` into `ResolvedMarker[]` using the chart's active D3 scales.
   */
  public resolveMarkers(
    rawMarkers: MarkerConfig[],
    xScale: any,
    yScale: any,
    innerWidth: number,
    innerHeight: number,
    data?: any
  ): ResolvedMarker[] {
    const stats = extractChartDataStats(data);
    return rawMarkers.map((m, idx) => {
      const axis = m.axis ?? 'y';
      const scale = axis === 'x' ? xScale : yScale;
      const axisNums =
        axis === 'x' && stats.xNums.length > 0 ? stats.xNums : stats.yNums;
      const hasPointCoords = m.x !== undefined || m.y !== undefined;
      const type =
        m.type ??
        (hasPointCoords
          ? 'point'
          : m.from !== undefined && m.to !== undefined
          ? 'area'
          : 'line');
      const id = m.id || `marker-${type}-${idx}`;

      const resolvedValue = resolveStatPresetValue(m.value, axisNums, scale);
      const resolvedFrom = resolveStatPresetValue(m.from, axisNums, scale);
      const resolvedTo = resolveStatPresetValue(m.to, axisNums, scale);

      let pixelPos: number | undefined;
      let pixelFrom: number | undefined;
      let pixelTo: number | undefined;
      let pixelX: number | undefined;
      let pixelY: number | undefined;
      let resolvedX = m.x;
      let resolvedY = m.y;

      if (type === 'point') {
        const presetCandidate = String(m.y ?? m.value ?? '').toLowerCase();
        if (
          m.x === undefined &&
          stats.points.length > 0 &&
          (presetCandidate === 'max' || presetCandidate === 'min')
        ) {
          const targetPt = stats.points.reduce(
            (best, point) => {
              const isBetter = presetCandidate === 'max'
                ? point.y > best.y
                : point.y < best.y;
              return isBetter ? point : best;
            },
            stats.points[0]
          );
          resolvedX = targetPt.x;
          resolvedY = targetPt.y;
        } else {
          resolvedX = resolveStatPresetValue(
            m.x ?? (axis === 'x' ? m.value : undefined),
            stats.xNums,
            xScale
          );
          resolvedY = resolveStatPresetValue(
            m.y ?? (axis === 'y' ? m.value : undefined),
            stats.yNums,
            yScale
          );
        }
        pixelX =
          xScale && resolvedX !== undefined
            ? getScalePosition(xScale, resolvedX)
            : innerWidth / 2;
        pixelY =
          yScale && resolvedY !== undefined
            ? getScalePosition(yScale, resolvedY)
            : innerHeight / 2;
        pixelPos = axis === 'x' ? pixelX : pixelY;
      } else if (type === 'line') {
        const targetVal = resolvedValue ?? resolvedTo ?? resolvedFrom ?? 0;
        pixelPos = scale ? getScalePosition(scale, targetVal) : 0;
      } else {
        const fromVal = resolvedFrom ?? 0;
        const toVal = resolvedTo ?? resolvedValue ?? 0;
        pixelFrom = scale
          ? getScalePosition(scale, fromVal)
          : axis === 'y'
          ? innerHeight
          : 0;
        pixelTo = scale
          ? getScalePosition(scale, toVal)
          : axis === 'y'
          ? 0
          : innerWidth;
      }

      return {
        ...m,
        value:
          type === 'point'
            ? resolvedY ?? resolvedValue
            : resolvedValue ?? m.value,
        from: resolvedFrom ?? m.from,
        to: resolvedTo ?? m.to,
        x: resolvedX,
        y: resolvedY,
        id,
        type,
        axis,
        pixelPos,
        pixelFrom,
        pixelTo,
        pixelX,
        pixelY,
        matchedItems: []
      };
    });
  }

  /**
   * Creates the `ThresholdContextInfo` object attached to `ctx.thresholds` and `ctx.evaluateThresholds`,
   * ensuring both built-in chart layers (bars, lines, points) and client custom layers have full access
   * to threshold state and matched items.
   */
  public createThresholdContext(
    resolvedMarkers: ResolvedMarker[]
  ): ThresholdContextInfo & {
    recordMatchedItem: (
      item: Omit<
        ThresholdMatchedItem,
        | 'effectiveColor'
        | 'isUnderThreshold'
        | 'isAboveThreshold'
        | 'matchedMarkerIds'
        | 'style'
      >,
      evalResult: ThresholdEvaluationResult
    ) => ThresholdMatchedItem;
  } {
    const matchedItems: ThresholdMatchedItem[] = [];
    const underThresholdItems: ThresholdMatchedItem[] = [];
    const aboveThresholdItems: ThresholdMatchedItem[] = [];

    const evaluate = (
      value: number,
      datum?: any,
      axis: 'x' | 'y' = 'y',
      defaultColor?: string
    ): ThresholdEvaluationResult => {
      const matchedMarkerIds: string[] = [];
      const matchedMarkers: MarkerConfig[] = [];
      let mergedStyle: MarkerMatchStyle = {};
      let isUnderThreshold = false;
      let isAboveThreshold = false;

      for (const marker of resolvedMarkers) {
        if (marker.axis !== axis) continue;
        if (!marker.condition) continue;

        const { matches, isUnder, isAbove } = this.checkCondition(
          value,
          datum,
          marker
        );

        if (matches) {
          matchedMarkerIds.push(marker.id);
          matchedMarkers.push(marker);
          if (isUnder) isUnderThreshold = true;
          if (isAbove) isAboveThreshold = true;

          const fallbackThresholdColor =
            marker.matchStyle?.color ||
            marker.matchStyle?.fill ||
            marker.stroke ||
            '#ef4444';

          mergedStyle = {
            ...mergedStyle,
            color: fallbackThresholdColor,
            fill: marker.matchStyle?.fill || fallbackThresholdColor,
            stroke:
              marker.matchStyle?.stroke ||
              marker.stroke ||
              fallbackThresholdColor,
            ...(marker.matchStyle ?? {})
          };
        }
      }

      const matched = matchedMarkerIds.length > 0;
      const effectiveColor = matched
        ? mergedStyle.fill || mergedStyle.color || defaultColor
        : defaultColor;

      return {
        matched,
        isUnderThreshold,
        isAboveThreshold,
        matchedMarkerIds,
        matchedMarkers,
        style: mergedStyle,
        effectiveColor
      };
    };

    const recordMatchedItem = (
      item: Omit<
        ThresholdMatchedItem,
        | 'effectiveColor'
        | 'isUnderThreshold'
        | 'isAboveThreshold'
        | 'matchedMarkerIds'
        | 'style'
      >,
      evalResult: ThresholdEvaluationResult
    ): ThresholdMatchedItem => {
      const fullItem: ThresholdMatchedItem = {
        ...item,
        effectiveColor: evalResult.effectiveColor || item.originalColor,
        isUnderThreshold: evalResult.isUnderThreshold,
        isAboveThreshold: evalResult.isAboveThreshold,
        matchedMarkerIds: evalResult.matchedMarkerIds,
        style: evalResult.style
      };

      if (evalResult.matched) {
        matchedItems.push(fullItem);
        if (evalResult.isUnderThreshold) underThresholdItems.push(fullItem);
        if (evalResult.isAboveThreshold) aboveThresholdItems.push(fullItem);

        for (const m of resolvedMarkers) {
          if (evalResult.matchedMarkerIds.includes(m.id)) {
            m.matchedItems.push(fullItem);
          }
        }
      }

      return fullItem;
    };

    return {
      markers: resolvedMarkers,
      matchedItems,
      underThresholdItems,
      aboveThresholdItems,
      evaluate,
      recordMatchedItem
    };
  }

  private checkCondition(
    value: number,
    datum: any,
    marker: ResolvedMarker
  ): { matches: boolean; isUnder: boolean; isAbove: boolean } {
    const cond: MarkerCondition | undefined = marker.condition;
    if (!cond) return { matches: false, isUnder: false, isAbove: false };

    const rawThreshold =
      marker.value !== undefined
        ? Number(marker.value)
        : marker.to !== undefined
        ? Number(marker.to)
        : Number(marker.from ?? 0);

    if (typeof cond === 'function') {
      const matches = Boolean(cond(value, datum));
      return {
        matches,
        isUnder: matches && value < rawThreshold,
        isAbove: matches && value > rawThreshold
      };
    }

    const fromNum = Number(marker.from ?? marker.value ?? 0);
    const toNum = Number(marker.to ?? marker.value ?? 0);
    const low = Math.min(fromNum, toNum);
    const high = Math.max(fromNum, toNum);

    switch (cond) {
      case 'below':
      case 'under':
        return {
          matches: value < rawThreshold,
          isUnder: value < rawThreshold,
          isAbove: false
        };
      case 'lte':
        return {
          matches: value <= rawThreshold,
          isUnder: value <= rawThreshold,
          isAbove: false
        };
      case 'above':
      case 'over':
        return {
          matches: value > rawThreshold,
          isUnder: false,
          isAbove: value > rawThreshold
        };
      case 'gte':
        return {
          matches: value >= rawThreshold,
          isUnder: false,
          isAbove: value >= rawThreshold
        };
      case 'between':
        return {
          matches: value >= low && value <= high,
          isUnder: value <= high && low <= 0,
          isAbove: value >= low && low > 0
        };
      case 'outside':
        return {
          matches: value < low || value > high,
          isUnder: value < low,
          isAbove: value > high
        };
      default:
        return { matches: false, isUnder: false, isAbove: false };
    }
  }

  /**
   * Renders the built-in `'markers'` layer (both marker areas and marker lines,
   * with labels rendered through `<mc-label>` / `ctx.renderLabel`).
   */
  public renderMarkersLayer(ctx: ChartRenderContext<any>): void {
    renderMarkersLayer(ctx);
  }
}
