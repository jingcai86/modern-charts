import { resolveSequentialColorRamp } from './theme-palette';

export interface SequentialColorScale {
  (value: number): string;
  domain(): [number, number];
  domain(values: [number, number]): this;
  clamp(): boolean;
  clamp(enabled: boolean): this;
  copy(): SequentialColorScale;
}

function parseHexRgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function sampleRamp(ramp: readonly string[], t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (ramp.length - 1);
  const idx = Math.min(ramp.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const [r0, g0, b0] = parseHexRgb(ramp[idx]);
  const [r1, g1, b1] = parseHexRgb(ramp[idx + 1]);
  const r = Math.round(r0 + (r1 - r0) * frac);
  const g = Math.round(g0 + (g1 - g0) * frac);
  const b = Math.round(b0 + (b1 - b0) * frac);
  return `rgb(${r}, ${g}, ${b})`;
}

export function normalizeSequentialDomain(value: number, min: number, max: number): number {
  const span = max - min;
  if (span === 0) return 0.5;
  if (!Number.isFinite(span) && Number.isFinite(min) && Number.isFinite(max)) {
    // Halve finite endpoints first when subtracting them would overflow.
    return (value / 2 - min / 2) / (max / 2 - min / 2);
  }
  return (value - min) / span;
}

/** Creates a scale from explicit stops or a ramp generated from the default palette. */
export function createSequentialColorScale(
  schemeOrRamp: string | readonly string[] = 'theme',
  domain: [number, number] = [0, 100]
): SequentialColorScale {
  const ramp = typeof schemeOrRamp !== 'string' && schemeOrRamp.length >= 2
    ? schemeOrRamp
    : resolveSequentialColorRamp();
  let dom: [number, number] = [domain[0], domain[1]];
  let clamped = false;

  const scale = ((value: number): string =>
    sampleRamp(ramp, normalizeSequentialDomain(Number(value), dom[0], dom[1]))
  ) as SequentialColorScale;

  scale.domain = ((values?: [number, number]) => {
    if (!values) return [dom[0], dom[1]];
    dom = [Number(values[0]), Number(values[1])];
    return scale;
  }) as SequentialColorScale['domain'];

  scale.clamp = ((enabled?: boolean) => {
    if (enabled === undefined) return clamped;
    clamped = Boolean(enabled);
    return scale;
  }) as SequentialColorScale['clamp'];

  scale.copy = () =>
    createSequentialColorScale(ramp, [dom[0], dom[1]]).clamp(clamped);

  return scale;
}
