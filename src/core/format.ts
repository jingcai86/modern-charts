import { createChartI18n, type ChartI18n } from './i18n';

const SI_SUFFIXES: ReadonlyArray<readonly [number, string]> = [
  [1e12, 'T'],
  [1e9, 'G'],
  [1e6, 'M'],
  [1e3, 'k']
];

/** Formats a number with locale-aware thousands grouping separators. */
export function formatGroupedNumber(value: number, i18n: ChartI18n = createChartI18n()): string {
  if (!Number.isFinite(value)) return String(value);
  return i18n.formatNumber(value, { maximumFractionDigits: 20 });
}

/** Formats numeric axis ticks with SI prefixes and up to two decimal places. */
export function formatAxisNumber(value: number, i18n: ChartI18n = createChartI18n()): string {
  if (!Number.isFinite(value)) return String(value);
  const abs = Math.abs(value);
  if (abs >= 1000 && value % 1000 === 0) {
    for (const [threshold, suffix] of SI_SUFFIXES) {
      if (abs >= threshold) {
        const scaled = Number((value / threshold).toFixed(2));
        return `${i18n.formatNumber(scaled === 0 ? 0 : scaled, { useGrouping: false })}${suffix}`;
      }
    }
  }
  const rounded = Number.isInteger(value) ? value : Number(value.toFixed(2));
  return i18n.formatNumber(rounded === 0 ? 0 : rounded, { useGrouping: false });
}

const ONE_YEAR_MS = 365 * 86_400_000;

/** Returns true when a set of dates spans more than one year (`max - min > 1 year`). */
export function isMultiYearDateSpan(dates: readonly unknown[]): boolean {
  let min = Infinity;
  let max = -Infinity;
  for (const d of dates) {
    if (d instanceof Date) {
      const ms = d.getTime();
      if (ms < min) min = ms;
      if (ms > max) max = ms;
    }
  }
  return max - min > ONE_YEAR_MS;
}

/** Formats an axis date tick in the configured locale and time zone, showing month/year for multi-year spans. */
export function formatAxisDate(
  value: Date,
  i18n: ChartI18n = createChartI18n(),
  includeYear = false
): string {
  if (Number.isNaN(value.getTime())) return '';
  return i18n.formatDate(
    value,
    includeYear
      ? { year: 'numeric', month: 'short' }
      : { month: 'short', day: '2-digit' }
  );
}

/** Formats display text while leaving raw datum values and identifiers unchanged. */
export function formatDisplayValue(value: unknown, i18n: ChartI18n = createChartI18n()): string {
  if (value instanceof Date) return formatAxisDate(value, i18n);
  if (typeof value === 'number') return i18n.formatNumber(value, { useGrouping: false });
  return value == null ? '' : String(value);
}
