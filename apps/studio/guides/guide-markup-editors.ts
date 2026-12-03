import { isUnsafePathKey } from '../utils/object-path';
import { createLiveCodeEditor, type LiveCodeEditorHandle } from './guide-live-editor';

// ============================================================================
// Live Scoped CSS Editor (Constructable CSSStyleSheet — zero innerHTML)
// ============================================================================
const scopedSheets = new Map<string, CSSStyleSheet>();

function getOrCreateAdoptedSheet(scopeKey: string): CSSStyleSheet | null {
  if (
    typeof CSSStyleSheet === 'undefined' ||
    !('replaceSync' in CSSStyleSheet.prototype) ||
    typeof document === 'undefined' ||
    !('adoptedStyleSheets' in document)
  ) {
    return null;
  }
  let sheet = scopedSheets.get(scopeKey);
  if (!sheet) {
    sheet = new CSSStyleSheet();
    scopedSheets.set(scopeKey, sheet);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  }
  return sheet;
}

export interface LiveCssEditorOptions {
  title: string;
  scopeKey: string;
  /** Selector written by user in the editor (e.g. `mc-bar-chart`). */
  hostSelector: string;
  /** Scoped selector targeting strictly this demo chart (e.g. `mc-bar-chart.guide-css-part-bar`). */
  scopedSelector: string;
  initialCss: string;
  hint?: string;
  onReset?: () => void;
}

export function createLiveCssEditor(
  options: LiveCssEditorOptions
): LiveCodeEditorHandle {
  const applyScopedCss = (rawCss: string): string | void => {
    // Reject obvious unbalanced braces while typing so partial edits fail gracefully
    let depth = 0;
    for (const ch of rawCss) {
      if (ch === '{') depth++;
      else if (ch === '}') depth--;
      if (depth < 0) return 'Waiting for valid CSS: unexpected "}"';
    }
    if (depth !== 0) return 'Waiting for valid CSS: unclosed "{" block';

    // Scope host selector occurrences (e.g. `mc-bar-chart` -> `mc-bar-chart.guide-css-part-bar`)
    const escapedHost = options.hostSelector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const hostRegex = new RegExp(`(?<![\\w-])${escapedHost}(?![\\w-])`, 'g');
    const scopedCss = rawCss.replace(hostRegex, options.scopedSelector);

    const sheet = getOrCreateAdoptedSheet(options.scopeKey);
    if (sheet) {
      sheet.replaceSync(scopedCss);
    }
  };

  applyScopedCss(options.initialCss.trim());

  const editor = createLiveCodeEditor({
    title: options.title,
    language: 'css',
    initialValue: options.initialCss,
    hint:
      options.hint ??
      'Live editable CSS — edit ::part() or --mc-* variables to restyle the chart immediately.',
    onReset: options.onReset,
    onApply: applyScopedCss
  });

  return editor;
}

// ============================================================================
// Live Declarative Web Component HTML Editor (DOMParser + strict allowlist)
// ============================================================================
const SVG_NS = 'http://www.w3.org/2000/svg';

const SAFE_HTML_TAGS = new Set([
  'div',
  'span',
  'p',
  'strong',
  'em',
  'b',
  'i',
  'small',
  'br',
  'button',
  'dashboard-tooltip',
  'mc-tooltip',
  'mc-def',
  'mc-label',
  'mc-truncate',
  'mc-view-layer',
  'template'
]);

const SAFE_SVG_TAGS = new Set([
  'svg',
  'g',
  'rect',
  'path',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'stop',
  'lineargradient',
  'radialgradient',
  'pattern'
]);

const SVG_CAMEL_TAGS: Record<string, string> = {
  lineargradient: 'linearGradient',
  radialgradient: 'radialGradient'
};

const SAFE_ATTR_NAMES = new Set([
  'slot',
  'style',
  'class',
  'id',
  'type',
  'role',
  'aria-hidden',
  'aria-label',
  'focusable',
  // <mc-def>
  'def-id',
  'match',
  'colors',
  'angle',
  'size',
  'padding',
  'spacing',
  'rotation',
  'line-width',
  'stagger',
  'background',
  'color',
  'opacity',
  'width',
  'height',
  // <mc-tooltip>
  'offset-x',
  'offset-y',
  'position',
  'anchor-gap',
  'enabled',
  // <mc-label> / <mc-truncate>
  'for',
  'mode',
  'text',
  'format',
  'strategy',
  'max-width',
  'max-chars',
  'max-lines',
  'max-rotation',
  'ellipsis',
  'enable-tooltip',
  'font-size',
  'font-weight',
  'text-style',
  'text-part',
  'bg-color',
  'border-color',
  'border-radius',
  // <mc-view-layer>
  'zoomable',
  'pannable',
  'brush',
  'slider',
  'start',
  'end',
  'min-zoom',
  'max-zoom',
  'direction',
  'show-controls',
  'initial-zoom',
  'initial-pan-x',
  'initial-pan-y',
  // SVG geometry attributes
  'd',
  'x',
  'y',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'x1',
  'y1',
  'x2',
  'y2',
  'fill',
  'fill-opacity',
  'stroke',
  'stroke-width',
  'stroke-dasharray',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-opacity',
  'viewbox',
  'points',
  'transform',
  'offset',
  'stop-color',
  'stop-opacity'
]);

const SVG_CAMEL_ATTRS: Record<string, string> = {
  viewbox: 'viewBox'
};

function isSafeStyleValue(val: string): boolean {
  const lower = val.toLowerCase();
  return (
    !lower.includes('url(') &&
    !lower.includes('expression(') &&
    !lower.includes('javascript:') &&
    !lower.includes('@import')
  );
}

function cloneSanitizedNode(node: Node, inSvg = false): Node | null {
  if (node.nodeType === Node.TEXT_NODE) {
    return document.createTextNode(node.textContent ?? '');
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const srcEl = node as Element;
  const tagLower = srcEl.tagName.toLowerCase();

  const isSvg = inSvg || tagLower === 'svg' || SAFE_SVG_TAGS.has(tagLower);
  if (!isSvg && !SAFE_HTML_TAGS.has(tagLower)) {
    return null;
  }
  if (isSvg && !SAFE_SVG_TAGS.has(tagLower)) {
    return null;
  }

  const targetEl = isSvg
    ? document.createElementNS(SVG_NS, SVG_CAMEL_TAGS[tagLower] ?? tagLower)
    : document.createElement(tagLower);

  for (const attr of Array.from(srcEl.attributes)) {
    const attrLower = attr.name.toLowerCase();
    if (attrLower.startsWith('on')) continue;
    const allowed =
      SAFE_ATTR_NAMES.has(attrLower) || attrLower.startsWith('data-');
    if (!allowed) continue;
    if ((attrLower === 'style' || attrLower === 'text-style') && !isSafeStyleValue(attr.value)) continue;
    const outName = isSvg ? SVG_CAMEL_ATTRS[attrLower] ?? attrLower : attrLower;
    targetEl.setAttribute(outName, attr.value);
  }

  if (tagLower === 'template') {
    const srcTpl = srcEl as HTMLTemplateElement;
    const dstTpl = targetEl as HTMLTemplateElement;
    for (const child of Array.from(srcTpl.content.childNodes)) {
      const safeChild = cloneSanitizedNode(child, false);
      if (safeChild) dstTpl.content.appendChild(safeChild);
    }
    return dstTpl;
  }

  for (const child of Array.from(srcEl.childNodes)) {
    const safeChild = cloneSanitizedNode(child, isSvg);
    if (safeChild) targetEl.appendChild(safeChild);
  }
  return targetEl;
}

export interface ParsedSafeChartMarkup {
  chartAttrs: Record<string, string>;
  children: Node[];
}

export function sanitizeChartChildren(root: ParentNode): Node[] {
  return Array.from(root.childNodes, (child) => cloneSanitizedNode(child))
    .filter((node): node is Node => node !== null);
}

export interface LiveHtmlEditorOptions {
  title: string;
  chartTag: string;
  initialMarkup: string;
  hint?: string;
  onMarkupApply: (parsed: ParsedSafeChartMarkup) => void | string;
  onReset?: () => void;
}

export function createLiveHtmlEditor(
  options: LiveHtmlEditorOptions
): LiveCodeEditorHandle {
  const applyMarkup = (rawMarkup: string): string | void => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawMarkup, 'text/html');
    const rootChart = doc.body.querySelector(options.chartTag);
    if (!rootChart) {
      return `Waiting for <${options.chartTag}> root element in markup.`;
    }

    const chartAttrs: Record<string, string> = {};
    for (const attr of Array.from(rootChart.attributes)) {
      const lower = attr.name.toLowerCase();
      if (lower.startsWith('on') || isUnsafePathKey(lower)) continue;
      chartAttrs[lower] = attr.value;
    }

    return options.onMarkupApply({ chartAttrs, children: sanitizeChartChildren(rootChart) });
  };

  return createLiveCodeEditor({
    title: options.title,
    language: 'html',
    initialValue: options.initialMarkup,
    hint:
      options.hint ??
      `Live editable <${options.chartTag}> markup — changes reflect on the chart immediately.`,
    onReset: options.onReset,
    onApply: applyMarkup
  });
}
