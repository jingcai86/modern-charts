/**
 * Strict allowlist of CSS color formats that may be substituted into
 * developer-supplied raw SVG markup (see PatternEngine). Hex colors
 * (#RGB/#RGBA/#RRGGBB/#RRGGBAA), CSS color functions (rgb/rgba/hsl/hsla/hwb/
 * lab/lch/oklab/oklch/color), CSS custom properties (`var(--name[, fallback])`),
 * or bare CSS keywords pass; anything containing quotes, angle brackets, `=`,
 * `;`, or other markup-significant characters is rejected in favor of a safe
 * keyword, so a malformed theme color can never corrupt or inject into
 * generated SVG (Issue #309).
 */
const HEX_COLOR = '#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})';
const FUNC_COLOR = '(?:rgba?|hsla?|hwb|ok?(?:lab|lch)|color)\\([0-9a-zA-Z#%.,\\s/+-]+\\)';
const SAFE_COLOR_RE = new RegExp(
  `^(?:${HEX_COLOR}|${FUNC_COLOR}|var\\(--[a-zA-Z0-9_-]+(?:\\s*,\\s*(?:${HEX_COLOR}|${FUNC_COLOR}|[a-zA-Z]+))?\\)|[a-zA-Z]+)$`
);

const SAFE_COLOR_FALLBACK = 'currentColor';

export function sanitizeBaseColor(value: string): string {
  if (typeof value !== 'string') return SAFE_COLOR_FALLBACK;
  const trimmed = value.trim();
  return SAFE_COLOR_RE.test(trimmed) ? trimmed : SAFE_COLOR_FALLBACK;
}
