/// <reference types="vite/client" />
import { afterEach, expect, it, vi } from 'vitest';
import { collectStudioCopy, createStudioCopyTranslator, type StudioCopyCatalog } from '../apps/studio/state/interface-copy';
import { createStudioInterfaceLocalizer } from '../apps/studio/state/interface-language';

const richSource = 'Describe {{0}} with {{1}}';
const sourceHeading = 'Scatter & Bubble Chart';
const titleSource = 'Composable Web Component Charts';
const dictionaries = import.meta.glob<StudioCopyCatalog>('../apps/studio/state/interface-messages/*.json', { import: 'default' });

function mount(html: string): HTMLElement {
  const root = document.createElement('main');
  root.innerHTML = html;
  document.body.append(root);
  return root;
}

afterEach(() => {
  document.body.replaceChildren();
});

it('collects prose, rich strings, and accessible attributes outside sample content', () => {
  const root = mount(`
    <h2>Describe <code>chart.config</code> with <a href="/guide">the guide</a></h2>
    <p>  This is explanatory copy. </p>
    <button aria-label="Show menu" title="Open guide">Documentation</button>
    <img src="" alt="Example diagram">
    <input placeholder="Filter charts">
    <select aria-label="Theme" data-studio-localize-options><option value="dark">Dark</option></select>
    <select aria-label="Chart type">
      <optgroup label="Cartesian charts"><option>Scatter chart</option></optgroup>
    </select>
    <section translate="no"><h2>Live example</h2><button title="Keep this title">Run example</button></section>
    <textarea>Editable source</textarea>
    <pre><code>const title = 'Sample code';</code></pre>
    <div class="event-inspector-row">{"type":"point click"}</div>
    <mc-pie-chart>Customer data labels</mc-pie-chart>
  `);

  expect(collectStudioCopy(root)).toEqual([
    richSource, 'Chart type', 'Dark', 'Documentation', 'Example diagram', 'Filter charts', 'Open guide',
    'Show menu', 'Theme', 'This is explanatory copy.', 'the guide'
  ].sort((a, b) => a.localeCompare(b, 'en-US')));
});

it('switches language in place while keeping example content and inline elements intact', () => {
  const root = mount(`
    <h2>Describe <code>chart.config</code> with <a href="/guide">the guide</a></h2>
    <button title="Open guide" aria-label="Show documentation">Documentation</button>
    <select data-studio-localize-options><option value="dark">Dark</option></select>
    <select aria-label="Chart type"><option value="scatter">Scatter chart</option></select>
    <section translate="no"><h3>Live example</h3><textarea>const example = 1;</textarea></section>
    <pre><code>const title = 'Sample code';</code></pre>
    <div class="event-inspector-row">{"type":"point click"}</div>
  `);
  const apply = createStudioCopyTranslator(root);
  const heading = root.querySelector('h2')!;
  const initialHeadingNodes = Array.from(heading.childNodes);
  const inlineCode = heading.querySelector('code')!;
  const link = heading.querySelector('a')!;
  const guideClick = vi.fn((event: Event) => event.preventDefault());
  link.addEventListener('click', guideClick);
  const button = root.querySelector('button')!;
  const themeSelect = root.querySelector<HTMLSelectElement>('select[data-studio-localize-options]')!;
  const select = root.querySelector<HTMLSelectElement>('select[aria-label]')!;
  const option = select.options[0];
  const editor = root.querySelector('textarea')!;
  editor.value = 'const pending = 2;';

  try {
    apply({
      [richSource]: 'Mit {{1}} wird {{0}} erklärt',
      'the guide': 'dem Leitfaden',
      'Open guide': 'Leitfaden öffnen',
      'Show documentation': 'Dokumentation anzeigen',
      Documentation: 'Dokumentation',
      Dark: 'Dunkel',
      'Chart type': 'Diagrammtyp',
      'Scatter chart': 'Streudiagramm',
      'Live example': 'Changed example',
      'chart.config': 'Changed inline code',
      "const title = 'Sample code';": 'Changed code sample',
      '{"type":"point click"}': 'Changed event data'
    });

    expect(heading.textContent).toBe('Mit dem Leitfaden wird chart.config erklärt');
    expect(heading.children[0]).toBe(link);
    expect(heading.children[1]).toBe(inlineCode);
    link.click();
    expect(guideClick).toHaveBeenCalledOnce();
    expect(button.textContent).toBe('Dokumentation');
    expect(button.title).toBe('Leitfaden öffnen');
    expect(button.getAttribute('aria-label')).toBe('Dokumentation anzeigen');
    expect(themeSelect.selectedOptions[0].text).toBe('Dunkel');
    expect(themeSelect.value).toBe('dark');
    expect(select.getAttribute('aria-label')).toBe('Diagrammtyp');
    expect(option.textContent).toBe('Scatter chart');
    expect(select.value).toBe('scatter');
    expect(root.querySelector('h3')!.textContent).toBe('Live example');
    expect(root.querySelector('textarea')).toBe(editor);
    expect(editor.value).toBe('const pending = 2;');
    expect(root.querySelector('pre')!.textContent).toBe("const title = 'Sample code';");
    expect(root.querySelector('.event-inspector-row')!.textContent).toBe('{"type":"point click"}');

    apply({ [richSource]: 'Repeated placeholder {{0}} {{0}}' });
    expect(heading.textContent).toBe('Describe chart.config with the guide');
    expect(Array.from(heading.childNodes).every((node, index) => node === initialHeadingNodes[index])).toBe(true);
    expect(button.textContent).toBe('Documentation');
    expect(button.title).toBe('Open guide');
    expect(button.getAttribute('aria-label')).toBe('Show documentation');
    expect(themeSelect.selectedOptions[0].text).toBe('Dark');
    expect(themeSelect.value).toBe('dark');
  } finally {
    apply({});
  }
});

it('translates mounted routes and updated copy without observing sample output', async () => {
  const root = mount('<div id="route"></div><div class="event-inspector-row"></div>');
  const view = root.querySelector('#route')!;
  const inspector = root.querySelector('.event-inspector-row')!;
  const apply = createStudioCopyTranslator(root);
  try {
    apply({
      Ready: 'Bereit',
      Loading: 'Lädt',
      'Preview chart': 'Diagrammvorschau',
      'Cartesian charts': 'Kartesische Diagramme',
      'Bar chart': 'Balkendiagramm',
      'Scatter chart': 'Streudiagramm',
      '{"type":"hover"}': 'Changed JSON'
    });
    view.innerHTML = '<p>Ready</p><select></select><section translate="no"><p>Ready</p></section>';
    const status = view.querySelector('p')!;
    await vi.waitFor(() => expect(status.textContent).toBe('Bereit'));

    const statusText = status.firstChild!;
    statusText.nodeValue = 'Loading';
    status.setAttribute('aria-label', 'Preview chart');
    inspector.textContent = '{"type":"hover"}';
    const select = view.querySelector('select')!;
    const group = document.createElement('optgroup');
    group.label = 'Cartesian charts';
    const option = document.createElement('option');
    option.value = 'scatter';
    option.textContent = 'Scatter chart';
    const optionText = option.firstChild!;
    group.append(option);
    select.append(group);
    await vi.waitFor(() => {
      expect(status.textContent).toBe('Lädt');
      expect(status.getAttribute('aria-label')).toBe('Diagrammvorschau');
    });
    expect(status.firstChild).toBe(statusText);
    expect(view.querySelector('section p')!.textContent).toBe('Ready');
    expect(inspector.textContent).toBe('{"type":"hover"}');
    expect(group.label).toBe('Cartesian charts');
    expect(optionText.nodeValue).toBe('Scatter chart');
    expect(select.value).toBe('scatter');

    optionText.nodeValue = 'Bar chart';
    status.setAttribute('aria-label', 'Ready');
    await vi.waitFor(() => expect(status.getAttribute('aria-label')).toBe('Bereit'));
    expect(option.text).toBe('Bar chart');

    apply({});
    expect(status.textContent).toBe('Loading');
    expect(status.getAttribute('aria-label')).toBe('Ready');
  } finally {
    apply({});
  }
});

it('loads Studio interface catalogs, updates page direction, and honors the latest requested language', async () => {
  const heading = mount(`<h2>${sourceHeading}</h2>`).querySelector('h2')!;
  const page = document.documentElement;
  const initialLang = page.lang;
  const initialDir = page.dir;
  const initialTitle = document.title;
  page.lang = 'en';
  page.dir = '';
  const localize = createStudioInterfaceLocalizer(document, '0.2.0');
  const german = await dictionaries['../apps/studio/state/interface-messages/de-DE.json']();
  const arabic = await dictionaries['../apps/studio/state/interface-messages/ar-EG.json']();

  try {
    await localize('de-DE');
    expect(german[sourceHeading]).not.toBe(sourceHeading);
    expect(heading.textContent).toBe(german[sourceHeading]);
    expect(page.lang).toBe('de-DE');
    expect(document.title).toBe(`modern-charts v0.2.0 — ${german[titleSource]}`);

    await localize('ar-EG');
    expect(heading.textContent).toBe(arabic[sourceHeading]);
    expect(page.lang).toBe('ar-EG');
    expect(page.dir).toBe('rtl');

    await Promise.all([localize('de-DE'), localize('en-US')]);
    expect(heading.textContent).toBe(sourceHeading);
    expect(page.lang).toBe('en');
    expect(page.dir).toBe('');
    expect(document.title).toBe(`modern-charts v0.2.0 — ${titleSource}`);
  } finally {
    await localize('en-US');
    page.lang = initialLang;
    page.dir = initialDir;
    document.title = initialTitle;
  }
});

it('provides the same Studio phrases and preserves every placeholder in all nine catalogs', async () => {
  const catalogs = await Promise.all(Object.values(dictionaries).map(load => load()));
  const sources = Object.keys(catalogs[0]).sort();
  const placeholders = (text: string) => text.match(/\{\{(?:\d+|[A-Za-z]\w*)\}\}/g)?.sort() ?? [];
  expect(catalogs).toHaveLength(9);
  expect(sources).toContain('Universal Label Architecture ({{0}} & {{1}})');
  expect(sources).toContain('Latest Event');
  expect(sources).toContain('Shared Label Overflow Config (Live)');
  expect(sources).toContain('Example 2: Overflow on Axis and Bar Labels');
  expect(sources).toContain('Full-text tooltip');
  expect(sources).toContain('Color:');
  expect(sources).toContain('Color and Theme are independent');
  expect(sources).toContain('The {{0}} menu sets the default chart palette. {{1}} switches Studio and chart surfaces between System, Light, and Dark.');
  for (const chart of ['Bar', 'Pie', 'Line', 'Heatmap', 'Radar', 'Sunburst', 'Sankey', 'Scatter', 'Treemap', 'Gauge']) {
    const title = `${chart} Live Dataset (Live)`;
    expect(sources).toContain(chart);
    expect(sources).toContain(title);
    expect(sources).toContain(`Live editable ${title}`);
  }
  for (const catalog of catalogs) {
    expect(Object.keys(catalog).sort()).toEqual(sources);
    for (const source of sources) {
      expect(catalog[source].trim(), source).toBeTruthy();
      expect(placeholders(catalog[source]), source).toEqual(placeholders(source));
    }
  }
});
