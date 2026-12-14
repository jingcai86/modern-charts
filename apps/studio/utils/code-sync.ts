import type { ChartConfig, ThemeModePreference } from '../../../src/index';
import type { ChartAttributeSpec, ChartCatalogEntry } from '../catalog';
import { isValidJsIdentifier } from './js-identifiers';
import { isUnsafePathKey, setByPath } from './object-path';

export { parseConfigObjectLiteral } from './parse-config-object';

function formatJsString(str: string): string {
  let out = "'";
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '\\') out += '\\\\';
    else if (ch === "'") out += "\\'";
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (ch === '\u2028') out += '\\u2028';
    else if (ch === '\u2029') out += '\\u2029';
    else out += ch;
  }
  return `${out}'`;
}

function isSimplePrimitive(val: unknown): boolean {
  return (
    val === null ||
    typeof val === 'string' ||
    typeof val === 'number' ||
    typeof val === 'boolean'
  );
}

type FormatCallback = (callback: Function) => string | undefined;

/**
 * Config keys whose library-effective default is well known, mapped to that default value.
 * Studio appends a trailing `// default` comment to markup-preview values equal to these,
 * so clients can see which settings are merely restating the library default: omitting the
 * key behaves identically. Add entries only after verifying the value in the library core
 * (e.g. `animate` resolves to enabled via resolveMotionConfig -> createDefaultAnimationConfig).
 */
const LIBRARY_DEFAULT_CONFIG_VALUES: Readonly<Record<string, unknown>> = Object.freeze({
  animate: true
});

/**
 * Serializes a chart config as a JavaScript object literal.
 * By default, functions use a placeholder that restoreSerializedFunctions() can restore.
 * When `annotateDefaults` is provided, top-level entries whose value strictly equals the
 * mapped default get a trailing `// default` comment (config parsers here skip comments,
 * so annotated snippets still round-trip through the live editor).
 */
export function formatConfigAsJsObject(
  value: unknown,
  indent = 0,
  formatCallback?: FormatCallback,
  annotateDefaults?: Readonly<Record<string, unknown>>
): string {
  if (typeof value === 'function') {
    return formatCallback?.(value) ?? "'[Function]'";
  }
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : 'null';
  }
  if (typeof value === 'string') {
    return formatJsString(value);
  }

  const pad = ' '.repeat(indent);
  const nextPad = ' '.repeat(indent + 2);

  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';
    if (value.length <= 8 && value.every(isSimplePrimitive)) {
      const inline = `[${value
        .map((item) => formatConfigAsJsObject(item, 0))
        .join(', ')}]`;
      if (inline.length <= 72) {
        return inline;
      }
    }
    const items = value.map(
      (item) => `${nextPad}${formatConfigAsJsObject(item, indent + 2, formatCallback)}`
    );
    return `[\n${items.join(',\n')}\n${pad}]`;
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).filter(
      ([key, val]) => !isUnsafePathKey(key) && val !== undefined
    );
    if (entries.length === 0) return '{}';
    const props = entries.map(([key, val]) => {
      const formattedKey = isValidJsIdentifier(key) ? key : formatJsString(key);
      const rendered = formatConfigAsJsObject(val, indent + 2, formatCallback);
      const annotated =
        annotateDefaults !== undefined &&
        Object.hasOwn(annotateDefaults, key) &&
        val === annotateDefaults[key];
      return { line: `${nextPad}${formattedKey}: ${rendered}`, annotated };
    });
    // A `// default` comment must sit AFTER the property comma, or it would comment the comma out.
    const propLines = props.map((prop, idx) =>
      idx < props.length - 1
        ? `${prop.line},${prop.annotated ? ' // default' : ''}`
        : prop.line
    );
    return `{\n${propLines.join('\n')}\n${pad}}`;
  }

  return 'null';
}

export function formatConfigAssignment(
  config: Record<string, any>,
  assignPrefix = 'chart.config =',
  formatCallback?: FormatCallback
): string {
  const body = formatConfigAsJsObject(config, 0, formatCallback);
  const trimmedPrefix = assignPrefix.trim();
  return trimmedPrefix ? `${trimmedPrefix} ${body};` : body;
}

const CENTER_NOTES: Readonly<Record<string, readonly string[]>> = {
  sunburst: [
    '  // At the root, the center shows data.name and the total. Click the center after drilling down to go back.',
    "  // Set a formatter on the 'center' label to customize it. '{{text}}' keeps the automatic text."
  ],
  pie: [
    "  // Use separate 'center' and 'arc' entries to style the total and slice percentages.",
    '  // Set centerLabel for fixed text. The center stays blank without text or a formatter.'
  ]
};

export function generateWebComponentHtmlSnippet(
  entry: ChartCatalogEntry,
  config: ChartConfig<any>,
  fallbackThemeMode: ThemeModePreference,
  bootstrap: string,
  formatCallback?: FormatCallback,
  options?: { beforeConfig?: string; afterConfig?: string; imageExport?: boolean }
): string {
  const themeMode = config.themeMode ?? fallbackThemeMode;
  const palette = config.palette ?? 'shadcn';
  const motion =
    typeof config.motionConfig === 'string' ? config.motionConfig : 'default';
  const exportId = options?.imageExport ? `export-${entry.id}-image` : undefined;
  const centerNotes = CENTER_NOTES[entry.id];
  const { layers, ...configFields } = config;
  const snippetConfig = centerNotes ? { layers: layers ?? entry.defaultLayers, ...configFields } : config;

  const indentScript = (code: string) => code.split('\n').map(line => line ? `  ${line}` : '');

  const lines: string[] = [
    `<!-- 1. Place the Web Component tag in HTML -->`,
    `<${entry.tagName}`,
    `  id="my-${entry.id}-chart"`,
    `  auto-size="${config.autoSize !== false}"`,
    `  theme-mode="${themeMode}"`,
    `  palette="${palette}"`,
    `  motion-config="${motion}"`,
    `  aria-label="${config.ariaLabel ?? entry.title}"`,
    `  is-interactive="${config.isInteractive !== false}"`,
    `  is-focusable="${config.isFocusable !== false}"`,
    ...(config.loading ? [`  loading="true"`] : []),
    `></${entry.tagName}>`,
    ...(exportId ? [`<button id="${exportId}" type="button">Export Image</button>`] : []),
    ``,
    `<!-- 2. Or configure everything via a single chart.config object -->`,
    `<!-- Values annotated with "// default" restate a library default: deleting the line behaves identically. -->`,
    `<script type="module">`,
    ...indentScript(bootstrap),
    ``,
    `  const chart = document.getElementById('my-${entry.id}-chart');`,
    ...(options?.beforeConfig ? indentScript(options.beforeConfig) : []),
    ...(centerNotes ?? []),
    `  chart.config = ${formatConfigAsJsObject(snippetConfig, 0, formatCallback, LIBRARY_DEFAULT_CONFIG_VALUES)
      .split('\n')
      .map((l, idx) => (idx === 0 ? l : `  ${l}`))
      .join('\n')};`,
    ...(options?.afterConfig ? indentScript(options.afterConfig) : []),
    ...(exportId ? [
      '',
      `  document.getElementById('${exportId}').addEventListener('click', async () => {`,
      '    await chart.exportSvg({ download: true });',
      '  });'
    ] : []),
    `</script>`
  ];
  return lines.join('\n');
}

export function restoreSerializedFunctions(parsed: any, prev: any): any {
  if (parsed === '[Function]' && typeof prev === 'function') {
    return prev;
  }
  if (Array.isArray(parsed)) {
    return parsed.map((item, idx) =>
      restoreSerializedFunctions(item, Array.isArray(prev) ? prev[idx] : undefined)
    );
  }
  if (parsed && typeof parsed === 'object') {
    const out: Record<string, any> = {};
    for (const key of Object.keys(parsed)) {
      if (isUnsafePathKey(key)) continue;
      const prevVal =
        prev &&
        typeof prev === 'object' &&
        Object.prototype.hasOwnProperty.call(prev, key)
          ? prev[key]
          : undefined;
      out[key] = restoreSerializedFunctions(parsed[key], prevVal);
    }
    return out;
  }
  return parsed;
}

/**
 * Finds the `{ ... }` object literal assigned to `chart.config` and its end offset in the source.
 * Safely skips single-quoted, double-quoted, and template strings as well as `//` and `/* *\/` comments.
 */
export function findChartConfigBlock(markup: string): { literal: string; end: number } | null {
  const assignMatch = /\bchart\.config\s*=\s*\{/.exec(markup);
  if (!assignMatch) return null;
  const startIdx = assignMatch.index + assignMatch[0].length - 1;

  let depth = 0;
  let quoteChar: string | null = null;
  let escaped = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = startIdx; i < markup.length; i++) {
    const ch = markup[i];
    const next = markup[i + 1];

    if (inLineComment) {
      if (ch === '\n' || ch === '\r') inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i++;
      }
      continue;
    }
    if (quoteChar !== null) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === quoteChar) {
        quoteChar = null;
      }
      continue;
    }

    if (ch === '/' && next === '/') {
      inLineComment = true;
      i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i++;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quoteChar = ch;
      continue;
    }
    if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) {
        const end = i + 1;
        return { literal: markup.slice(startIdx, end), end };
      }
    }
  }
  return null;
}

export function extractChartConfigBlock(markup: string): string | null {
  return findChartConfigBlock(markup)?.literal ?? null;
}

export function extractTagAttributes(
  markup: string,
  tagName: string
): Map<string, string> {
  const attrs = new Map<string, string>();
  // HTML tag names fold ASCII only; Unicode case conversion can change source offsets.
  const lower = markup.replace(/[A-Z]/g, (char) => char.toLowerCase());
  const openToken = `<${tagName.toLowerCase()}`;
  let idx = lower.indexOf(openToken);
  while (idx !== -1) {
    const nextCh = lower[idx + openToken.length];
    if (!nextCh || /\s|>|\//.test(nextCh)) {
      break;
    }
    idx = lower.indexOf(openToken, idx + openToken.length);
  }
  if (idx === -1) return attrs;

  let i = idx + openToken.length;
  const len = markup.length;
  while (i < len) {
    while (i < len && /\s/.test(markup[i])) i++;
    if (i >= len || markup[i] === '>' || markup[i] === '/') break;

    const nameStart = i;
    while (i < len && !/[\s=/>]/.test(markup[i])) i++;
    const name = markup.slice(nameStart, i).toLowerCase();
    if (!name) break;

    while (i < len && /\s/.test(markup[i])) i++;
    if (markup[i] !== '=') {
      if (!isUnsafePathKey(name)) attrs.set(name, 'true');
      continue;
    }
    i++;
    while (i < len && /\s/.test(markup[i])) i++;

    let val = '';
    const quote = markup[i];
    if (quote === '"' || quote === "'") {
      i++;
      const valStart = i;
      while (i < len && markup[i] !== quote) i++;
      val = markup.slice(valStart, i);
      if (i < len) i++;
    } else {
      const valStart = i;
      while (i < len && !/[\s>]/.test(markup[i])) i++;
      val = markup.slice(valStart, i);
    }

    if (!isUnsafePathKey(name)) {
      attrs.set(name, val);
    }
  }
  return attrs;
}

const STANDARD_HTML_ATTR_TO_CONFIG: Record<
  string,
  { path: string; type: 'boolean' | 'string' }
> = {
  'auto-size': { path: 'autoSize', type: 'boolean' },
  'theme-mode': { path: 'themeMode', type: 'string' },
  palette: { path: 'palette', type: 'string' },
  'motion-config': { path: 'motionConfig', type: 'string' },
  'aria-label': { path: 'ariaLabel', type: 'string' },
  'is-interactive': { path: 'isInteractive', type: 'boolean' },
  'is-focusable': { path: 'isFocusable', type: 'boolean' },
  loading: { path: 'loading', type: 'boolean' },
  'loading-text': { path: 'loadingText', type: 'string' },
  'empty-text': { path: 'emptyText', type: 'string' },
  selectable: { path: 'selection.enabled', type: 'boolean' },
  'selection-mode': { path: 'selection.mode', type: 'string' }
};

export function applyHtmlAttributeToConfig(
  targetConfig: ChartConfig<any>,
  attrName: string,
  rawVal: string,
  allAttributes: ChartAttributeSpec[]
): void {
  if (Object.hasOwn(STANDARD_HTML_ATTR_TO_CONFIG, attrName)) {
    const std = STANDARD_HTML_ATTR_TO_CONFIG[attrName];
    const coerced =
      std.type === 'boolean' ? rawVal !== 'false' && rawVal !== '0' : rawVal;
    setByPath(targetConfig, std.path, coerced);
    return;
  }

  const spec = allAttributes.find(
    (s) => s.attrName && s.attrName.toLowerCase() === attrName
  );
  if (!spec || spec.configPath.startsWith('__')) return;

  if (spec.control === 'boolean') {
    setByPath(
      targetConfig,
      spec.configPath,
      rawVal !== 'false' && rawVal !== '0'
    );
  } else if (spec.control === 'number' || spec.control === 'range') {
    const trimmed = rawVal.trim();
    if (trimmed === '' || trimmed === 'auto') {
      setByPath(targetConfig, spec.configPath, 'auto');
    } else {
      const n = Number(trimmed);
      if (!Number.isNaN(n)) setByPath(targetConfig, spec.configPath, n);
    }
  } else {
    setByPath(targetConfig, spec.configPath, rawVal);
  }
}
