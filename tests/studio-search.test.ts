import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CHART_CATALOG } from '../apps/studio/catalog';
import { GUIDES_CATALOG } from '../apps/studio/guides/types';
import { createStudioCopyTranslator } from '../apps/studio/state/interface-copy';
import zhCN from '../apps/studio/state/interface-messages/zh-CN.json';
import arEG from '../apps/studio/state/interface-messages/ar-EG.json';
import {
  searchStudioItems,
  STUDIO_SEARCH_ITEMS,
  STUDIO_SEARCH_TAGS,
  type StudioSearchItem
} from '../apps/studio/search/search-index';
import {
  initStudioSearch,
  type StudioSearchController
} from '../apps/studio/search/studio-search';

let activeController: StudioSearchController | null = null;

afterEach(() => {
  activeController?.destroy();
  activeController = null;
  document.body.replaceChildren();
});

describe('Studio search index & tag system', () => {
  it('indexes every chart type, guide, and AI context resource with non-empty tags', () => {
    expect(STUDIO_SEARCH_ITEMS).toHaveLength(CHART_CATALOG.length + GUIDES_CATALOG.length + 1);

    const chartItems = STUDIO_SEARCH_ITEMS.filter((item) => item.kind === 'chart');
    const guideItems = STUDIO_SEARCH_ITEMS.filter((item) => item.kind === 'guide');
    expect(chartItems).toHaveLength(CHART_CATALOG.length);
    expect(guideItems).toHaveLength(GUIDES_CATALOG.length + 1);

    for (const entry of CHART_CATALOG) {
      const indexed = chartItems.find((item) => item.id === entry.id);
      expect(indexed).toBeDefined();
      expect(indexed!.href).toBe(`#/chart/${entry.id}`);
      expect(indexed!.tags).toContain(entry.status);
      expect(indexed!.tags.length).toBeGreaterThanOrEqual(2);
    }

    for (const guide of GUIDES_CATALOG) {
      const indexed = guideItems.find((item) => item.id === guide.id);
      expect(indexed).toBeDefined();
      expect(indexed!.href).toBe(`#/guide/${guide.id}`);
      expect(indexed!.tags.length).toBeGreaterThanOrEqual(1);
    }

    for (const tag of STUDIO_SEARCH_TAGS) {
      const actualCount = STUDIO_SEARCH_ITEMS.filter((item) => item.tags.includes(tag.id)).length;
      expect(tag.count).toBe(actualCount);
      expect(tag.count).toBeGreaterThan(0);
    }
  });

  it('matches charts and guides by title, tag name, synonyms, and multi-term queries', () => {
    expect(searchStudioItems({ query: 'donut' }).items[0]?.id).toBe('pie');
    expect(searchStudioItems({ query: 'ohlc' }).items[0]?.id).toBe('candlestick');
    expect(searchStudioItems({ query: 'png' }).items[0]?.id).toBe('image-export');
    expect(searchStudioItems({ query: 'rtl' }).items[0]?.id).toBe('i18n');
    expect(searchStudioItems({ query: 'mc-sankey-chart' }).items[0]?.id).toBe('sankey');
    expect(searchStudioItems({ query: 'controlsPosition' }).items[0]?.id).toBe('view-zoom');

    const betaHierarchy = searchStudioItems({ query: 'beta hierarchy' });
    expect(betaHierarchy.items.map((item) => item.id).sort()).toEqual([
      'circle-packing',
      'tree'
    ]);
  });

  it('supports cross-cutting tag filtering, inline #tag syntax, and scope counts', () => {
    const webgl = searchStudioItems({ tags: ['webgl'] });
    expect(webgl.counts.chart).toBeGreaterThanOrEqual(7);
    expect(webgl.counts.guide).toBeGreaterThanOrEqual(1);
    expect(webgl.counts.all).toBe(webgl.counts.chart + webgl.counts.guide);

    const webglChartsOnly = searchStudioItems({ tags: ['webgl'], scope: 'chart' });
    expect(webglChartsOnly.items.every((item) => item.kind === 'chart')).toBe(true);
    expect(webglChartsOnly.counts.guide).toBe(webgl.counts.guide);

    const radialHierarchy = searchStudioItems({ tags: ['hierarchy', 'radial'] });
    expect(radialHierarchy.items.map((item) => item.id)).toEqual(['sunburst']);

    const inlineTagQuery = searchStudioItems({ query: '#hierarchy #beta' });
    expect(inlineTagQuery.items.map((item) => item.id).sort()).toEqual([
      'circle-packing',
      'tree'
    ]);
  });
});

describe('Studio search dialog UI', () => {
  function mountSearch(onNavigate?: (item: StudioSearchItem) => void): {
    trigger: HTMLButtonElement;
    controller: StudioSearchController;
  } {
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.id = 'studio-search-trigger';
    trigger.innerHTML = '<span>Search</span><kbd class="studio-search-kbd">⌘K</kbd>';
    document.body.appendChild(trigger);

    const controller = initStudioSearch({ trigger, onNavigate });
    activeController = controller;
    return { trigger, controller };
  }

  it('opens a native modal dialog with closedby="any" via trigger click, Ctrl/Cmd+K, and "/"', () => {
    const { trigger, controller } = mountSearch();
    expect(controller.dialog.getAttribute('closedby')).toBe('any');
    expect(controller.dialog.getAttribute('role')).toBeNull();
    expect(controller.dialog.getAttribute('aria-modal')).toBeNull();

    trigger.click();
    expect(controller.dialog.open).toBe(true);
    expect(controller.dialog.querySelectorAll('.studio-search-item')).toHaveLength(
      STUDIO_SEARCH_ITEMS.length
    );

    // Ctrl+K toggles closed when open
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
    expect(controller.dialog.open).toBe(false);

    // '/' opens when not in an editable field
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }));
    expect(controller.dialog.open).toBe(true);
    controller.close();

    // '/' inside a text input must NOT open search
    const externalInput = document.createElement('input');
    document.body.appendChild(externalInput);
    externalInput.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }));
    expect(controller.dialog.open).toBe(false);
  });

  it('filters live on typing, highlights matches, toggles tags from bar and result pills, and resets empty state', () => {
    const { controller } = mountSearch();
    controller.open();

    // Expand all tags
    const toggleBtn = controller.dialog.querySelector<HTMLButtonElement>('.studio-search-tags-toggle')!;
    const initialTagCount = controller.dialog.querySelectorAll('.studio-search-tag-chip:not([hidden])').length;
    expect(initialTagCount).toBeLessThan(STUDIO_SEARCH_TAGS.length);
    toggleBtn.click();
    expect(controller.dialog.querySelectorAll('.studio-search-tag-chip:not([hidden])')).toHaveLength(
      STUDIO_SEARCH_TAGS.length
    );

    // Filter by clicking a tag chip
    const exportTag = controller.dialog.querySelector<HTMLButtonElement>(
      '.studio-search-tag-chip[data-tag="export"]'
    )!;
    exportTag.click();
    expect(exportTag.getAttribute('aria-pressed')).toBe('true');
    const exportItems = Array.from(
      controller.dialog.querySelectorAll<HTMLElement>('.studio-search-item')
    ).map((el) => el.dataset.itemKey);
    expect(exportItems).toEqual(['guide:csv-export', 'guide:image-export']);

    // Clicking a tag pill inside a result toggles that tag without closing the dialog
    const webglPill = controller.dialog.querySelector<HTMLButtonElement>(
      '.studio-search-tag-pill[data-tag="webgl"]'
    )!;
    webglPill.click();
    expect(controller.dialog.open).toBe(true);
    expect(
      Array.from(controller.dialog.querySelectorAll<HTMLElement>('.studio-search-item')).map(
        (el) => el.dataset.itemKey
      )
    ).toEqual(['guide:image-export']);

    // Clear resets everything
    controller.dialog.querySelector<HTMLButtonElement>('.studio-search-clear')!.click();
    expect(controller.dialog.querySelectorAll('.studio-search-item')).toHaveLength(
      STUDIO_SEARCH_ITEMS.length
    );

    // Typing highlights matched terms
    controller.input.value = 'sunburst';
    controller.input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(controller.dialog.querySelector('.studio-search-item-title mark')?.textContent).toBe(
      'Sunburst'
    );

    // Empty state + reset
    controller.input.value = 'zzzz-no-such-chart-or-guide';
    controller.input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(controller.dialog.querySelector('.studio-search-empty')).not.toBeNull();
    controller.dialog.querySelector<HTMLButtonElement>('.studio-search-reset-btn')!.click();
    expect(controller.input.value).toBe('');
    expect(controller.dialog.querySelectorAll('.studio-search-item')).toHaveLength(
      STUDIO_SEARCH_ITEMS.length
    );
  });

  it('supports keyboard Arrow navigation and IME-safe Enter to open the highlighted item', () => {
    const onNavigate = vi.fn();
    const { controller } = mountSearch(onNavigate);
    controller.open('export');

    const items = controller.dialog.querySelectorAll<HTMLElement>('.studio-search-item');
    expect(items).toHaveLength(2);
    expect(controller.input.getAttribute('aria-activedescendant')).toBe('studio-search-option-0');

    // Move selection down to the second item
    controller.input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })
    );
    expect(controller.input.getAttribute('aria-activedescendant')).toBe('studio-search-option-1');

    // IME composing Enter must NOT navigate or close
    controller.input.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        isComposing: true,
        bubbles: true,
        cancelable: true
      })
    );
    expect(onNavigate).not.toHaveBeenCalled();
    expect(controller.dialog.open).toBe(true);

    // Normal Enter opens the highlighted result and closes the dialog
    controller.input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    );
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(onNavigate.mock.calls[0][0].id).toBe('image-export');
    expect(controller.dialog.open).toBe(false);
  });

  it('keeps the English option literal in #global-language-select across translated locales', () => {
    const html = readFileSync(resolve(process.cwd(), 'apps/studio/index.html'), 'utf8');
    const selectMatch = html.match(/<select id="global-language-select"[\s\S]*?<\/select>/);
    expect(selectMatch).not.toBeNull();

    const host = document.createElement('div');
    host.innerHTML = selectMatch![0];
    document.body.appendChild(host);

    const englishOpt = host.querySelector<HTMLOptionElement>('option[value="en-US"]')!;
    const germanOpt = host.querySelector<HTMLOptionElement>('option[value="de-DE"]')!;
    expect(englishOpt.getAttribute('translate')).toBe('no');

    const applyCopy = createStudioCopyTranslator(host);
    applyCopy(zhCN);
    expect(englishOpt.textContent).toBe('English');
    expect(germanOpt.textContent).toBe(zhCN.German);

    applyCopy(arEG);
    expect(englishOpt.textContent).toBe('English');
    expect(germanOpt.textContent).toBe(arEG.German);
  });
});
