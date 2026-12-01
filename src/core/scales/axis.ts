import { scaleBand, scalePoint } from './categorical';
import {
  scaleLinear,
  scaleLog,
  scaleSqrt,
  scaleSymlog,
  type ContinuousNumericScale
} from './numeric';
import type { ScaleAxisConfig, ScaleConfig } from '../types/layout';

export function createDefaultScaleConfig(
  xType: ScaleAxisConfig['type'] = 'point',
  yType: ScaleAxisConfig['type'] = 'linear'
): ScaleConfig {
  return {
    x: {
      type: xType,
      min: 'auto',
      max: 'auto',
      padding: 0.25,
      nice: true
    },
    y: {
      type: yType,
      min: 'auto',
      max: 'auto',
      stacked: false,
      nice: true
    }
  };
}

export function buildAxisScale(
  config: ScaleAxisConfig,
  domainValues: any[],
  range: [number, number]
): any {
  const effectiveRange: [number, number] = config.reverse
    ? [range[1], range[0]]
    : range;

  if (config.type === 'point') {
    const unique = Array.from(new Set(domainValues.map((v) => String(v))));
    return scalePoint<string>()
      .domain(unique)
      .range(effectiveRange)
      .padding(config.padding ?? 0.5);
  }

  if (config.type === 'band') {
    const unique = Array.from(new Set(domainValues.map((v) => String(v))));
    return scaleBand<string>()
      .domain(unique)
      .range(effectiveRange)
      .paddingInner(config.innerPadding ?? config.padding ?? 0.25)
      .paddingOuter(config.outerPadding ?? (config.padding ?? 0.25) / 2);
  }

  if (config.type === 'time') {
    const timestamps = domainValues
      .map((d) => (d instanceof Date ? d.getTime() : new Date(d).getTime()))
      .filter((t) => Number.isFinite(t));
    const minMs = timestamps.length > 0 ? Math.min(...timestamps) : 0;
    const maxMs =
      timestamps.length > 0 ? Math.max(...timestamps) : Date.now();
    const safeMaxMs = maxMs === minMs ? minMs + 86_400_000 : maxMs;

    const inner = scaleLinear().domain([minMs, safeMaxMs]).range(effectiveRange);
    if (config.nice !== false) inner.nice();
    if (config.clamp) inner.clamp(true);

    const toMs = (v: Date | number | string): number =>
      v instanceof Date ? v.getTime() : typeof v === 'number' ? v : new Date(v).getTime();

    const makeTimeScale = (linear: ContinuousNumericScale): any => {
      const fn: any = (v: Date | number | string) => linear(toMs(v));
      fn.domain = (d?: Array<Date | number | string>) => {
        if (!d) return linear.domain().map((ms) => new Date(ms));
        linear.domain(d.map(toMs));
        return fn;
      };
      fn.range = (r?: [number, number]) => {
        if (!r) return linear.range();
        linear.range(r);
        return fn;
      };
      fn.ticks = (count = 6) => linear.ticks(count).map((ms) => new Date(ms));
      fn.invert = (px: number) => new Date(linear.invert(px));
      fn.nice = (count?: number) => {
        linear.nice(count);
        return fn;
      };
      fn.clamp = (c?: boolean) => {
        if (c === undefined) return linear.clamp();
        linear.clamp(c);
        return fn;
      };
      fn.copy = () => makeTimeScale(linear.copy());
      return fn;
    };

    return makeTimeScale(inner);
  }

  const nums = domainValues
    .map((v) => Number(v))
    .filter((v) => Number.isFinite(v));
  const rawMin = nums.length > 0 ? Math.min(...nums) : 0;
  const rawMax = nums.length > 0 ? Math.max(...nums) : 100;

  const minVal =
    config.min !== undefined && config.min !== 'auto'
      ? Number(config.min)
      : rawMin;
  const maxVal =
    config.max !== undefined && config.max !== 'auto'
      ? Number(config.max)
      : rawMax === minVal
      ? minVal + 10
      : rawMax;

  let scale: ContinuousNumericScale;
  if (config.type === 'log') {
    const safeMin = minVal <= 0 ? 1 : minVal;
    const safeMax = maxVal <= safeMin ? safeMin * 10 : maxVal;
    scale = scaleLog()
      .base(config.base ?? 10)
      .domain([safeMin, safeMax])
      .range(effectiveRange);
  } else if (config.type === 'symlog') {
    scale = scaleSymlog()
      .constant(config.constant ?? 1)
      .domain([minVal, maxVal])
      .range(effectiveRange);
  } else if (config.type === 'sqrt') {
    scale = scaleSqrt().domain([minVal, maxVal]).range(effectiveRange);
  } else {
    scale = scaleLinear().domain([minVal, maxVal]).range(effectiveRange);
  }

  if (config.nice !== false && typeof scale.nice === 'function') {
    scale.nice();
  }
  if (config.clamp && typeof scale.clamp === 'function') {
    scale.clamp(true);
  }
  return scale;
}

export function getScaleTicks(scale: any, count = 6): any[] {
  if (!scale) return [];
  if (typeof scale.ticks === 'function') {
    return scale.ticks(count);
  }
  if (typeof scale.domain === 'function') {
    return scale.domain();
  }
  return [];
}

export function getScalePosition(scale: any, value: any): number {
  if (!scale) return 0;
  const raw = scale(value);
  if (raw === undefined) return 0;
  if (typeof scale.bandwidth === 'function') {
    return Number(raw) + scale.bandwidth() / 2;
  }
  return Number(raw);
}
