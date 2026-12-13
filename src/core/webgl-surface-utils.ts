export const SVG_NS = 'http://www.w3.org/2000/svg';
export type NormalizedRgba = readonly [number, number, number, number];

function parseAlpha(raw: string): number {
  const trimmed = raw.trim();
  if (trimmed.toLowerCase() === 'transparent') return 0;
  if (trimmed.startsWith('#')) {
    if (trimmed.length === 5) return Number.parseInt(trimmed[4].repeat(2), 16) / 255;
    if (trimmed.length === 9) return Number.parseInt(trimmed.slice(-2), 16) / 255;
    return 1;
  }
  const slashIdx = trimmed.indexOf('/');
  if (slashIdx >= 0) {
    const token = trimmed.slice(slashIdx + 1).replace(')', '').trim();
    const val = Number.parseFloat(token);
    if (Number.isFinite(val)) return Math.max(0, Math.min(1, token.includes('%') ? val / 100 : val));
  }
  const parts = trimmed.split(',');
  if (parts.length >= 4) {
    const token = parts[3].replace(')', '').trim();
    const val = Number.parseFloat(token);
    if (Number.isFinite(val)) return Math.max(0, Math.min(1, token.includes('%') ? val / 100 : val));
  }
  return 1;
}

function parseRgbChannels(raw: string): [number, number, number] | undefined {
  const s = raw.trim();
  if (s.startsWith('#')) {
    const hex = s.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      return [
        Number.parseInt(hex[0] + hex[0], 16),
        Number.parseInt(hex[1] + hex[1], 16),
        Number.parseInt(hex[2] + hex[2], 16)
      ];
    }
    if (hex.length === 6 || hex.length === 8) {
      return [
        Number.parseInt(hex.slice(0, 2), 16),
        Number.parseInt(hex.slice(2, 4), 16),
        Number.parseInt(hex.slice(4, 6), 16)
      ];
    }
  }
  const m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?=[\s/,)])/i.exec(s);
  if (m) return [+m[1], +m[2], +m[3]];
  const h = /^hsla?\(\s*([\d.]+)(?:deg)?[,\s]+([\d.]+)%[,\s]+([\d.]+)%/i.exec(s);
  if (h) {
    const hue = ((+h[1] % 360) + 360) % 360 / 60;
    const sat = +h[2] / 100;
    const lig = +h[3] / 100;
    const c = (1 - Math.abs(2 * lig - 1)) * sat;
    const x = c * (1 - Math.abs((hue % 2) - 1));
    const m0 = lig - c / 2;
    const [r, g, b] =
      hue < 1 ? [c, x, 0] : hue < 2 ? [x, c, 0] : hue < 3 ? [0, c, x] :
      hue < 4 ? [0, x, c] : hue < 5 ? [x, 0, c] : [c, 0, x];
    return [Math.round((r + m0) * 255), Math.round((g + m0) * 255), Math.round((b + m0) * 255)];
  }
  return undefined;
}

let colorContext: CanvasRenderingContext2D | null | undefined;

/**
 * Drops the cached offscreen 2D color-normalization context (used by test
 * teardown when Vitest workers are shared with `isolate: false`).
 */
export function resetWebGLColorContext(): void {
  colorContext = undefined;
}

function normalizeCanvasColor(color: string): string {
  if (colorContext === undefined && typeof document !== 'undefined') {
    colorContext = document.createElement('canvas').getContext('2d');
  }
  if (!colorContext) return color;

  // Invalid CSS leaves fillStyle unchanged. Reset it so colors cannot inherit a prior input.
  colorContext.fillStyle = '#64748b';
  colorContext.fillStyle = color;
  return colorContext.fillStyle;
}

export function resolveNormalizedRgba(
  rawColor: string,
  cache: Map<string, NormalizedRgba>,
  opacityMultiplier = 1
): NormalizedRgba {
  const key = opacityMultiplier === 1 ? rawColor : `${rawColor}|${opacityMultiplier}`;
  const cached = cache.get(key);
  if (cached) return cached;

  let base = cache.get(rawColor);
  if (!base) {
    let color = rawColor.trim();
    const lowerColor = color.toLowerCase();
    if (lowerColor === 'transparent' || lowerColor === 'none') {
      base = [0, 0, 0, 0];
    } else {
      let rgb = parseRgbChannels(color);
      if (!rgb) {
        color = normalizeCanvasColor(color);
        rgb = parseRgbChannels(color) ?? [100, 116, 139];
      }
      base = [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, parseAlpha(color)];
    }
    cache.set(rawColor, base);
  }

  if (opacityMultiplier === 1) return base;
  const scaled: NormalizedRgba = [
    base[0],
    base[1],
    base[2],
    Math.max(0, Math.min(1, base[3] * opacityMultiplier))
  ];
  cache.set(key, scaled);
  return scaled;
}

export function getOrAssignGroupId(map: Map<string, number>, key: string): number {
  let idx = map.get(key);
  if (idx === undefined) {
    idx = map.size;
    map.set(key, idx);
  }
  return idx;
}
