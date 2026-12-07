import type {
  ChartConfig,
  LegendPosition,
  MCBaseChart,
  ThemeModePreference,
  ViewControlsPosition
} from '../../../src/index';
import {
  CHART_CATALOG,
  getAllAttributesForChart,
  type ChartAttributeSpec,
  type ChartCatalogEntry
} from '../../studio/catalog';
import { setByPath } from '../../studio/utils/object-path';

export { CHART_CATALOG as TESTBED_CHARTS, getAllAttributesForChart as getTestbedAttributes };
export type { ChartAttributeSpec, ChartCatalogEntry };

export const WEBGL_CAPABLE_CHART_IDS = new Set<string>([
  'bar',
  'line',
  'scatter',
  'heatmap',
  'treemap',
  'sunburst',
  'sankey',
  'tree',
  'candlestick',
  'bump'
]);

export const TESTBED_PALETTES = ['shadcn', 'antd', 'bootstrap', 'material', 'neutral'] as const;

export const TESTBED_LOCALES = [
  { code: 'en-US', label: 'English (US)', direction: 'ltr' as const, currency: 'USD', timeZone: 'America/New_York' },
  { code: 'de-DE', label: 'Deutsch (DE)', direction: 'ltr' as const, currency: 'EUR', timeZone: 'Europe/Berlin' },
  { code: 'es-ES', label: 'Español (ES)', direction: 'ltr' as const, currency: 'EUR', timeZone: 'Europe/Madrid' },
  { code: 'fr-FR', label: 'Français (FR)', direction: 'ltr' as const, currency: 'EUR', timeZone: 'Europe/Paris' },
  { code: 'it-IT', label: 'Italiano (IT)', direction: 'ltr' as const, currency: 'EUR', timeZone: 'Europe/Rome' },
  { code: 'pt-BR', label: 'Português (BR)', direction: 'ltr' as const, currency: 'BRL', timeZone: 'America/Sao_Paulo' },
  { code: 'ja-JP', label: '日本語 (JP)', direction: 'ltr' as const, currency: 'JPY', timeZone: 'Asia/Tokyo' },
  { code: 'ko-KR', label: '한국어 (KR)', direction: 'ltr' as const, currency: 'KRW', timeZone: 'Asia/Seoul' },
  { code: 'zh-CN', label: '中文 (CN)', direction: 'ltr' as const, currency: 'CNY', timeZone: 'Asia/Shanghai' },
  { code: 'ar-EG', label: 'العربية (EG / RTL)', direction: 'rtl' as const, currency: 'EGP', timeZone: 'Africa/Cairo' }
] as const;

export const LEGEND_POSITIONS: readonly LegendPosition[] = ['top', 'right', 'bottom', 'left'];

export const VIEW_CONTROL_POSITIONS: readonly ViewControlsPosition[] = [
  'top-left',
  'top-center',
  'top-right',
  'right-center',
  'bottom-right',
  'bottom-center',
  'bottom-left',
  'left-center'
];

export function getTestbedChart(id: string): ChartCatalogEntry {
  return CHART_CATALOG.find((entry) => entry.id === id) ?? CHART_CATALOG[0];
}

export function createTestbedDefaultConfig(
  entry: ChartCatalogEntry,
  themeMode: ThemeModePreference = 'dark',
  palette = 'shadcn'
): ChartConfig<any> {
  return {
    ...entry.createDefaultConfig(themeMode),
    palette,
    animate: false
  };
}

export interface AttributeSweepFailure {
  readonly configPath: string;
  readonly value: unknown;
  readonly error: string;
}

export interface AttributeSweepReport {
  readonly chartId: string;
  readonly totalAttributes: number;
  readonly totalChecks: number;
  readonly passedChecks: number;
  readonly failures: AttributeSweepFailure[];
  readonly durationMs: number;
}

function cloneConfigValue<T>(value: T): T {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((item) => cloneConfigValue(item)) as unknown as T;
  if (value instanceof Date) return new Date(value.getTime()) as unknown as T;
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    out[key] = cloneConfigValue(val);
  }
  return out as T;
}

function sampleValuesForAttribute(spec: ChartAttributeSpec): unknown[] {
  if (spec.configPath.startsWith('__')) return [];
  switch (spec.control) {
    case 'boolean':
      return [true, false];
    case 'select':
      return (spec.options ?? []).map((opt) => (opt.value === '' ? undefined : opt.value));
    case 'range':
    case 'number': {
      const min = spec.min ?? 0;
      const max = spec.max ?? 100;
      const mid = Math.round(((min + max) / 2) * 100) / 100;
      return [...new Set([min, mid, max])];
    }
    case 'color':
      return ['#6366f1', '#10b981'];
    case 'text':
      if (spec.configPath === 'i18n.locale') return ['en-US', 'de-DE', 'ar-EG'];
      if (spec.configPath === 'i18n.timeZone') return ['UTC', 'Asia/Tokyo'];
      return ['', 'Testbed Value'];
    default:
      return [];
  }
}

export interface AttributeSweepOptions {
  /** 'all' sweeps every chart-specific + shared attribute; 'specific' sweeps chart-specific attributes only. */
  scope?: 'all' | 'specific';
}

/**
 * Exhaustively sweeps ChartAttributeSpec values on a mounted chart instance,
 * verifying that setting each config path and rendering never throws and always leaves
 * a valid SVG or WebGL canvas inside Shadow DOM.
 */
export function sweepChartAttributes(
  chart: MCBaseChart<any>,
  entry: ChartCatalogEntry,
  baseConfig: ChartConfig<any>,
  options: AttributeSweepOptions = {}
): AttributeSweepReport {
  const t0 = performance.now();
  const sourceSpecs =
    options.scope === 'specific'
      ? entry.specificAttributes
      : getAllAttributesForChart(entry);
  const attributes = sourceSpecs.filter(
    (spec) => !spec.configPath.startsWith('__') && spec.control !== 'markup'
  );
  const failures: AttributeSweepFailure[] = [];
  let totalChecks = 0;
  let passedChecks = 0;

  for (const spec of attributes) {
    const values = sampleValuesForAttribute(spec);
    for (const val of values) {
      totalChecks += 1;
      try {
        const nextConfig: ChartConfig<any> = cloneConfigValue(baseConfig);
        nextConfig.animate = false;
        setByPath(nextConfig, spec.configPath, val);
        chart.setConfig(nextConfig);
        if (!chart.isConnected) chart.render();

        const shadow = chart.shadowRoot;
        const hasSurface = Boolean(shadow?.querySelector('svg, canvas'));
        if (!hasSurface) {
          failures.push({
            configPath: spec.configPath,
            value: val,
            error: 'Missing SVG/Canvas surface in Shadow DOM after render'
          });
        } else {
          passedChecks += 1;
        }
      } catch (err) {
        failures.push({
          configPath: spec.configPath,
          value: val,
          error: err instanceof Error ? err.message : String(err)
        });
      }
    }
  }

  // Restore base config cleanly
  chart.setConfig({ ...cloneConfigValue(baseConfig), animate: false });
  if (!chart.isConnected) chart.render();

  return {
    chartId: entry.id,
    totalAttributes: attributes.length,
    totalChecks,
    passedChecks,
    failures,
    durationMs: Math.round((performance.now() - t0) * 10) / 10
  };
}
