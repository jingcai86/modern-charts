export type StudioCopyCatalog = Readonly<Record<string, string>>;

const excluded = [
  'script', 'style', 'svg', '[translate="no"]', '.event-inspector-row',
  'select:not([data-studio-localize-options]) :is(option, optgroup)',
  '.detail-chart-stage', '.overview-preview-stage', '.guide-chart-stage'
].join(', ');
const literal = 'code, kbd, pre, textarea, title, [data-studio-literal]';
const inlineTags = new Set(['A', 'B', 'CODE', 'EM', 'KBD', 'SAMP', 'STRONG', 'SUB', 'SUP']);
const rebuildable = 'h1, h2, h3, h4, p, td, th, li, figcaption, summary, .section-info-copy, [data-studio-message]';
const attributes = ['alt', 'aria-label', 'placeholder', 'title'];
const word = /[a-z]{2}/i;
const tokenPattern = /\{\{(\d+)\}\}/g;

/** Renders a translatable phrase while keeping interpolated values literal. */
export function setStudioCopyMessage(
  element: Element,
  source: string,
  values: readonly string[]
): void {
  element.setAttribute('data-studio-message', '');
  const parts = source.split(tokenPattern);
  const content = parts.map((part, index) => {
    if (index % 2 === 0) return part;
    const value = element.ownerDocument.createElement('bdi');
    value.setAttribute('translate', 'no');
    value.textContent = values[Number(part)];
    return value;
  });
  element.replaceChildren(...content);
}

function normalize(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function isExcluded(element: Element): boolean {
  return element.matches(excluded) || element.localName.startsWith('mc-');
}

interface RichSource {
  source: string;
  parts: Element[];
  original: Node[];
  rendered: Node[];
}

function readRichSource(element: Element): RichSource | undefined {
  const isMessage = element.hasAttribute('data-studio-message');
  if (!element.matches(rebuildable) || !element.children.length ||
      !Array.from(element.children).every(child =>
        inlineTags.has(child.tagName) || (isMessage && child.matches('[translate="no"]'))
      )) return;
  const original = Array.from(element.childNodes);
  const parts = Array.from(element.children);
  const source = normalize(original.map(node => {
    if (node instanceof Text) return node.data;
    return node instanceof Element ? `{{${parts.indexOf(node)}}}` : '';
  }).join(''));
  if (word.test(source)) return { source, parts, original, rendered: original };
}

function sameNodes(nodes: Node[], element: Element): boolean {
  return nodes.length === element.childNodes.length &&
    nodes.every((node, index) => node === element.childNodes[index]);
}

function makeRichTranslation(
  source: RichSource,
  phrase: string,
  document: Document
): Node[] | undefined {
  const ids = [...phrase.matchAll(tokenPattern)].map(match => Number(match[1]));
  if (ids.length !== source.parts.length || new Set(ids).size !== ids.length ||
      ids.some(id => !source.parts[id])) return;
  const nodes: Node[] = [];
  let offset = 0;
  for (const match of phrase.matchAll(tokenPattern)) {
    if (match.index > offset) nodes.push(document.createTextNode(phrase.slice(offset, match.index)));
    nodes.push(source.parts[Number(match[1])]);
    offset = match.index + match[0].length;
  }
  if (offset < phrase.length) nodes.push(document.createTextNode(phrase.slice(offset)));
  return nodes;
}

type CopyVisitor = (source: string) => void;

/** Lists the English source phrases for translation catalogs and coverage checks. */
export function collectStudioCopy(root: Element): string[] {
  const messages = new Set<string>();
  const add: CopyVisitor = (source) => {
    const key = normalize(source);
    if (word.test(key)) messages.add(key);
  };
  const visit = (node: Node): void => {
    if (node instanceof Text) {
      add(node.data);
      return;
    }
    if (!(node instanceof Element) || isExcluded(node)) return;
    for (const attr of attributes) add(node.getAttribute(attr) ?? '');
    if (node.matches(literal)) return;
    const rich = readRichSource(node);
    if (rich) {
      add(rich.source);
      rich.parts.forEach(visit);
    } else {
      node.childNodes.forEach(visit);
    }
  };
  visit(root);
  return [...messages].sort((a, b) => a.localeCompare(b, 'en-US'));
}

type AppliedCopy = { original: string; translated: string };

export function createStudioCopyTranslator(root: Element): (catalog: StudioCopyCatalog) => void {
  const plainSources = new WeakMap<Text, AppliedCopy>();
  const attributeSources = new WeakMap<Element, Map<string, AppliedCopy>>();
  const richSources = new WeakMap<Element, RichSource>();
  let catalog: StudioCopyCatalog = {};
  let hasCatalog = false;

  function translate(source: string): string | undefined {
    const key = normalize(source);
    return Object.hasOwn(catalog, key) ? catalog[key] : undefined;
  }

  function restoreOrTranslate(current: string, previous?: AppliedCopy): AppliedCopy {
    const original = previous?.translated === current ? previous.original : current;
    const phrase = translate(original);
    if (phrase === undefined) return { original, translated: original };
    const start = original.length - original.trimStart().length;
    const end = original.trimEnd().length;
    const translated = original.slice(0, start) + phrase + original.slice(end);
    return { original, translated };
  }

  function applyAttributes(element: Element): void {
    let state = attributeSources.get(element);
    for (const name of attributes) {
      const current = element.getAttribute(name);
      if (current === null) continue;
      const copy = restoreOrTranslate(current, state?.get(name));
      if (current === copy.translated && !state?.has(name)) continue;
      if (!state) attributeSources.set(element, state = new Map());
      state.set(name, copy);
      if (current !== copy.translated) element.setAttribute(name, copy.translated);
    }
  }

  function apply(node: Node): void {
    if (node instanceof Text) {
      const previous = plainSources.get(node);
      const copy = restoreOrTranslate(node.data, previous);
      if (copy.translated !== node.data) node.data = copy.translated;
      if (previous || copy.original !== copy.translated) plainSources.set(node, copy);
      return;
    }
    if (!(node instanceof Element) || isExcluded(node)) return;
    applyAttributes(node);
    if (node.matches(literal)) return;

    const previous = richSources.get(node);
    const rich = previous && sameNodes(previous.rendered, node) ? previous : readRichSource(node);
    const phrase = rich && translate(rich.source);
    if (rich && (phrase !== undefined || previous === rich)) {
      const translated = phrase && makeRichTranslation(rich, phrase, node.ownerDocument);
      const next = translated || rich.original;
      if (!sameNodes(next, node)) node.replaceChildren(...next);
      rich.rendered = next;
      richSources.set(node, rich);
      rich.parts.forEach(apply);
    } else {
      node.childNodes.forEach(apply);
    }
  }

  function observe(): void {
    if (hasCatalog) {
      observer.observe(root, { subtree: true, childList: true, characterData: true, attributeFilter: attributes });
    }
  }
  const observer = new MutationObserver(changes => {
    observer.disconnect();
    const changed = new Set<Node>();
    for (const change of changes) {
      if (change.type === 'childList') {
        if (change.target instanceof Element && change.target.matches(rebuildable)) {
          changed.add(change.target);
        } else {
          change.addedNodes.forEach(node => changed.add(node));
        }
      } else {
        changed.add(change.target);
      }
    }
    for (const node of changed) {
      const element = node instanceof Element ? node : node.parentElement;
      if (element && root.contains(element) && !element.parentElement?.closest(excluded) &&
          !(node instanceof Text && element.closest(literal)) &&
          !element.parentElement?.closest(literal) &&
          !isExcluded(element)) apply(node);
    }
    observe();
  });

  return next => {
    observer.disconnect();
    catalog = next;
    hasCatalog = Object.keys(catalog).length > 0;
    apply(root);
    observe();
  };
}
