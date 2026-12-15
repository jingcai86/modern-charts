import { BAR_COMPONENT_REGISTRY } from '../entries/bar';
import { BOXPLOT_COMPONENT_REGISTRY } from '../entries/boxplot';
import { BUMP_COMPONENT_REGISTRY } from '../entries/bump';
import { CANDLESTICK_COMPONENT_REGISTRY } from '../entries/candlestick';
import { CHORD_COMPONENT_REGISTRY } from '../entries/chord';
import { CIRCLE_PACKING_COMPONENT_REGISTRY } from '../entries/circle-packing';
import { FUNNEL_COMPONENT_REGISTRY } from '../entries/funnel';
import { GAUGE_COMPONENT_REGISTRY } from '../entries/gauge';
import { HEATMAP_COMPONENT_REGISTRY } from '../entries/heatmap';
import { LINE_COMPONENT_REGISTRY } from '../entries/line';
import { PIE_COMPONENT_REGISTRY } from '../entries/pie';
import { RADAR_COMPONENT_REGISTRY } from '../entries/radar';
import { RADIAL_BAR_COMPONENT_REGISTRY } from '../entries/radial-bar';
import { SANKEY_COMPONENT_REGISTRY } from '../entries/sankey';
import { SCATTER_COMPONENT_REGISTRY } from '../entries/scatter';
import { SUNBURST_COMPONENT_REGISTRY } from '../entries/sunburst';
import { TREE_COMPONENT_REGISTRY } from '../entries/tree';
import { TREEMAP_COMPONENT_REGISTRY } from '../entries/treemap';
import { registerChartComponents } from './registry';
import type { MCBaseChart } from './base-chart';

/**
 * JSON-driven chart generation (issue #216): accept a plain JSON document
 * with a required `type` field and chart settings, validate the settings
 * against the type's data schema, and render the matching chart. A document
 * without `type` is rejected with an explanatory error rather than guessed.
 */

export type ChartJsonType =
  | 'bar'
  | 'line'
  | 'scatter'
  | 'pie'
  | 'heatmap'
  | 'sankey'
  | 'tree'
  | 'treemap'
  | 'sunburst'
  | 'circle-packing'
  | 'gauge'
  | 'funnel'
  | 'candlestick'
  | 'chord'
  | 'radar'
  | 'boxplot'
  | 'bump'
  | 'radial-bar';

export const CHART_JSON_TYPES: readonly ChartJsonType[] = [
  'bar',
  'line',
  'scatter',
  'pie',
  'heatmap',
  'sankey',
  'tree',
  'treemap',
  'sunburst',
  'circle-packing',
  'gauge',
  'funnel',
  'candlestick',
  'chord',
  'radar',
  'boxplot',
  'bump',
  'radial-bar'
];

/** The JSON document shape accepted by `renderChartFromJson`. */
export interface ChartJsonDocument {
  /** Required chart type. Documents without it are rejected, never guessed. */
  type: ChartJsonType;
  /** Chart configuration (the same object you would assign to `chart.config`). */
  config?: Record<string, any>;
}

export interface ChartFromJsonResult {
  /** The mounted chart element (already attached to the target). */
  chart: MCBaseChart<any>;
  /** The chart type that was used. */
  type: ChartJsonType;
}

const TAG_BY_TYPE: Record<ChartJsonType, string> = {
  bar: 'mc-bar-chart',
  line: 'mc-line-chart',
  scatter: 'mc-scatter-chart',
  pie: 'mc-pie-chart',
  heatmap: 'mc-heatmap-chart',
  sankey: 'mc-sankey-chart',
  tree: 'mc-tree-chart',
  treemap: 'mc-treemap-chart',
  sunburst: 'mc-sunburst-chart',
  'circle-packing': 'mc-circle-packing-chart',
  gauge: 'mc-gauge-chart',
  funnel: 'mc-funnel-chart',
  candlestick: 'mc-candlestick-chart',
  chord: 'mc-chord-chart',
  radar: 'mc-radar-chart',
  boxplot: 'mc-boxplot-chart',
  bump: 'mc-bump-chart',
  'radial-bar': 'mc-radial-bar-chart'
};

/** Every chart's component registry, merged so any inferred type can mount. */
const CHART_JSON_COMPONENTS: Record<string, CustomElementConstructor> = Object.assign(
  {},
  BAR_COMPONENT_REGISTRY,
  BOXPLOT_COMPONENT_REGISTRY,
  BUMP_COMPONENT_REGISTRY,
  CANDLESTICK_COMPONENT_REGISTRY,
  CHORD_COMPONENT_REGISTRY,
  CIRCLE_PACKING_COMPONENT_REGISTRY,
  FUNNEL_COMPONENT_REGISTRY,
  GAUGE_COMPONENT_REGISTRY,
  HEATMAP_COMPONENT_REGISTRY,
  LINE_COMPONENT_REGISTRY,
  PIE_COMPONENT_REGISTRY,
  RADAR_COMPONENT_REGISTRY,
  RADIAL_BAR_COMPONENT_REGISTRY,
  SANKEY_COMPONENT_REGISTRY,
  SCATTER_COMPONENT_REGISTRY,
  SUNBURST_COMPONENT_REGISTRY,
  TREE_COMPONENT_REGISTRY,
  TREEMAP_COMPONENT_REGISTRY
);
function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isPlainObject(value: unknown): value is Record<string, any> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hasNumericField(row: Record<string, any>): boolean {
  return Object.values(row).some((v) => isNumber(v));
}

function validateHierarchy(value: unknown, type: ChartJsonType): string | null {
  if (!isPlainObject(value)) return `"${type}" data must be a { name, children? } hierarchy object.`;
  if (typeof value.name !== 'string') return `"${type}" hierarchy nodes must carry a string "name".`;
  if (value.value !== undefined && !isNumber(value.value)) {
    return `"${type}" hierarchy node "${value.name}" has a non-numeric "value".`;
  }
  if (value.children !== undefined) {
    if (!Array.isArray(value.children)) {
      return `"${type}" hierarchy node "${value.name}" has a non-array "children".`;
    }
    for (const child of value.children) {
      const err = validateHierarchy(child, type);
      if (err) return err;
    }
  }
  return null;
}

/**
 * Validates that `config` fits the given chart type's documented data schema.
 * Returns null when the configuration is acceptable, or a human-readable
 * explanation of the mismatch.
 */
export function validateChartJsonConfig(
  type: ChartJsonType,
  config: Record<string, any> | undefined
): string | null {
  const data = config?.data;
  if (data === undefined || data === null) {
    return `"${type}" requires "config.data".`;
  }
  const rows = Array.isArray(data) ? data : null;
  switch (type) {
    case 'bar':
    case 'radar': {
      if (!rows || rows.length === 0) return `"${type}" data must be a non-empty array of rows.`;
      if (!rows.every(isPlainObject)) return `"${type}" rows must be objects.`;
      if (!rows.some((row) => hasNumericField(row as Record<string, any>))) {
        return `"${type}" rows must contain at least one numeric field.`;
      }
      return null;
    }
    case 'line':
    case 'scatter': {
      if (!rows || rows.length === 0) return `"${type}" data must be a non-empty array.`;
      const numericX = type === 'scatter';
      for (const row of rows) {
        if (!isPlainObject(row)) return `"${type}" data must be series objects or { x, y } rows.`;
        const inner = (row as any).data;
        if (Array.isArray(inner)) {
          if (inner.length === 0) return `"${type}" series "${(row as any).id ?? '?'}" is empty.`;
          for (const point of inner) {
            if (!isPlainObject(point) || !('x' in point) || !isNumber(point.y)) {
              return `"${type}" points must carry "x" and a numeric "y".`;
            }
            if (numericX && !isNumber(point.x)) {
              return `"scatter" points must carry a numeric "x" (got ${JSON.stringify(point.x)}).`;
            }
          }
        } else if ('x' in (row as any) && 'y' in (row as any)) {
          if (numericX && !isNumber((row as any).x)) {
            return `"scatter" rows must carry a numeric "x".`;
          }
          if (!isNumber((row as any).y)) return `"${type}" rows must carry a numeric "y".`;
        } else {
          return `"${type}" data must be { id, data: [{ x, y }] } series or { x, y } rows.`;
        }
      }
      return null;
    }
    case 'pie':
    case 'funnel': {
      if (!rows || rows.length === 0) return `"${type}" data must be a non-empty array.`;
      for (const row of rows) {
        if (!isPlainObject(row) || !isNumber((row as any).value)) {
          return `"${type}" rows must carry a numeric "value" (and usually an "id" or "label").`;
        }
      }
      return null;
    }
    case 'heatmap':
    case 'radial-bar': {
      if (!rows || rows.length === 0) return `"${type}" data must be a non-empty array of groups.`;
      for (const row of rows) {
        if (!isPlainObject(row) || !Array.isArray((row as any).data)) {
          return `"${type}" groups must be { id, data: [{ x, y }] } objects.`;
        }
        for (const cell of (row as any).data) {
          if (!isPlainObject(cell) || !('x' in cell) || !isNumber(cell.y)) {
            return `"${type}" cells must carry "x" and a numeric "y".`;
          }
        }
      }
      return null;
    }
    case 'sankey': {
      if (!isPlainObject(data)) return '"sankey" data must be a { nodes, links } object.';
      if (
        !Array.isArray(data.nodes) ||
        !data.nodes.every((n: any) => isPlainObject(n) && typeof n.id === 'string')
      ) {
        return '"sankey" nodes must be objects with string "id" values.';
      }
      if (!Array.isArray(data.links)) return '"sankey" data must carry a "links" array.';
      const ids = new Set(data.nodes.map((n: any) => n.id));
      for (const link of data.links) {
        if (
          !isPlainObject(link) ||
          typeof link.source !== 'string' ||
          typeof link.target !== 'string' ||
          !isNumber(link.value)
        ) {
          return '"sankey" links must carry string "source"/"target" and a numeric "value".';
        }
        if (!ids.has(link.source) || !ids.has(link.target)) {
          return `"sankey" link ${link.source} → ${link.target} references an unknown node id.`;
        }
      }
      return null;
    }
    case 'tree':
    case 'treemap':
    case 'sunburst':
    case 'circle-packing': {
      const root = Array.isArray(data) ? data[0] : data;
      return validateHierarchy(root, type);
    }
    case 'gauge': {
      if (!isPlainObject(data) || !isNumber(data.value)) {
        return '"gauge" data must be an object with a numeric "value".';
      }
      return null;
    }
    case 'candlestick': {
      if (!rows || rows.length === 0) return '"candlestick" data must be a non-empty array.';
      for (const row of rows) {
        if (
          !isPlainObject(row) ||
          !('date' in row) ||
          !isNumber(row.open) ||
          !isNumber(row.high) ||
          !isNumber(row.low) ||
          !isNumber(row.close)
        ) {
          return '"candlestick" rows must carry date, open, high, low, and close.';
        }
      }
      return null;
    }
    case 'chord': {
      if (!isPlainObject(data)) return '"chord" data must be a { keys, matrix } object.';
      if (!Array.isArray(data.keys) || !data.keys.every((k: any) => typeof k === 'string')) {
        return '"chord" keys must be an array of strings.';
      }
      if (data.keys.length === 0) {
        return '"chord" requires at least one key.';
      }
      if (
        !Array.isArray(data.matrix) ||
        !data.matrix.every((row: any) => Array.isArray(row) && row.every(isNumber))
      ) {
        return '"chord" matrix must be a numeric 2D array.';
      }
      if (data.matrix.length !== data.keys.length) {
        return (
          `"chord" matrix must be square: ${data.keys.length} keys but ${data.matrix.length} ` +
          `matrix rows.`
        );
      }
      for (let i = 0; i < data.matrix.length; i++) {
        const row = data.matrix[i] as number[];
        if (row.length !== data.keys.length) {
          return (
            `"chord" matrix row ${i} has ${row.length} entries but there are ${data.keys.length} ` +
            `keys — the matrix must be ${data.keys.length}×${data.keys.length}.`
          );
        }
        if (row.some((v) => v < 0)) {
          return `"chord" matrix row ${i} contains a negative value; flow weights must be non-negative.`;
        }
      }
      return null;
    }
    case 'boxplot': {
      if (!rows || rows.length === 0) return '"boxplot" data must be a non-empty array.';
      for (const row of rows) {
        if (
          !isPlainObject(row) ||
          typeof row.category !== 'string' ||
          !isNumber(row.min) ||
          !isNumber(row.q1) ||
          !isNumber(row.median) ||
          !isNumber(row.q3) ||
          !isNumber(row.max)
        ) {
          return '"boxplot" rows must carry category, min, q1, median, q3, and max.';
        }
      }
      return null;
    }
    case 'bump': {
      if (!rows || rows.length === 0) return '"bump" data must be a non-empty array of series.';
      for (const row of rows) {
        if (!isPlainObject(row) || !Array.isArray((row as any).data)) {
          return '"bump" series must be { id, data: [{ x, y? }] } objects.';
        }
      }
      return null;
    }
    default:
      return `Unknown chart type "${String(type)}".`;
  }
}
/**
 * Renders a chart from a plain JSON document.
 *
 * ```ts
 * // The "type" field is required and validated against the type's schema:
 * await renderChartFromJson(
 *   { type: 'bar', config: { indexBy: 'quarter', keys: ['sales'], data: rows } },
 *   document.getElementById('host')!
 * );
 * ```
 *
 * Event hookup fields cannot be expressed in JSON (callbacks are functions),
 * so any `config.events` content is ignored rather than interpreted. When
 * neither `width`/`height` nor `autoSize` is supplied, a 640×400 default
 * size is applied. Throws an `Error` describing exactly what is wrong — a
 * missing `type` never falls back to a guess.
 */
export async function renderChartFromJson(
  input: string | ChartJsonDocument,
  target: HTMLElement
): Promise<ChartFromJsonResult> {
  let doc: ChartJsonDocument;
  if (typeof input === 'string') {
    try {
      doc = JSON.parse(input) as ChartJsonDocument;
    } catch (err) {
      throw new Error(`Invalid JSON input: ${(err as Error).message}`, { cause: err });
    }
  } else {
    doc = input;
  }
  if (!isPlainObject(doc)) {
    throw new Error('JSON input must be an object with "type" and "config" fields.');
  }
  if (doc.type === undefined || doc.type === null) {
    throw new Error(
      `Missing required "type" field. Set it to one of: ${CHART_JSON_TYPES.join(', ')}.`
    );
  }
  if (!CHART_JSON_TYPES.includes(doc.type)) {
    throw new Error(
      `Unknown chart type "${String(doc.type)}". Valid types: ${CHART_JSON_TYPES.join(', ')}.`
    );
  }

  const type = doc.type;
  const rawConfig = isPlainObject(doc.config) ? doc.config : {};
  // JSON cannot carry callback functions; event hookup fields are ignored.
  const { events: _ignoredEvents, ...config } = rawConfig as Record<string, any>;

  const invalid = validateChartJsonConfig(type, config);
  if (invalid) {
    throw new Error(invalid);
  }

  // Sensible default size when the document specifies none.
  if (config.width === undefined && config.height === undefined && config.autoSize === undefined) {
    config.width = 640;
    config.height = 400;
  }

  await registerChartComponents(CHART_JSON_COMPONENTS);

  const chart = document.createElement(TAG_BY_TYPE[type]) as MCBaseChart<any>;
  chart.config = config as any;
  target.appendChild(chart);
  return { chart, type };
}