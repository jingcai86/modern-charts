import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { registerModernCharts } from '../src/index';
import { CHART_CATALOG } from '../apps/studio/catalog';
import { renderChartDetailPage } from '../apps/studio/pages/chart-detail';
import { getOrInitChartConfig, setStoredChartConfig } from '../apps/studio/state/config-store';
import { extractChartConfigBlock, formatConfigAssignment, parseConfigObjectLiteral } from '../apps/studio/utils/code-sync';

describe('Chart Detail Page Layout — Event Inspector beside HTML Markup', () => {
  beforeAll(() => {
    registerModernCharts();
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('places Live Unified Event Inspector to the right of Web Component HTML Markup in .detail-bottom-grid and streams live events', () => {
    const root = document.createElement('div');
    document.body.appendChild(root);

    const heatmapEntry = CHART_CATALOG.find((c) => c.id === 'heatmap')!;
    const chartEl = renderChartDetailPage(root, heatmapEntry);

    const topGrid = root.querySelector('.detail-studio-grid');
    const bottomGrid = root.querySelector('.detail-bottom-grid');
    expect(topGrid).not.toBeNull();
    expect(bottomGrid).not.toBeNull();

    // Event inspector is no longer inside the top chart card
    expect(topGrid!.querySelector('#detail-aria-readout')).toBeNull();

    // Bottom grid has Web Component HTML Markup on the left, Live Unified Event Inspector on the right
    expect(bottomGrid!.children.length).toBe(2);
    expect(bottomGrid!.children[0].querySelector('#detail-html-preview')).not.toBeNull();
    expect(bottomGrid!.children[1].classList.contains('event-inspector-card')).toBe(true);
    expect(bottomGrid!.children[1].querySelector('#detail-aria-readout')).not.toBeNull();

    const displayCard = topGrid!.firstElementChild!;
    const header = displayCard.querySelector('.panel-header')!;
    const actions = header.querySelector('.chart-display-actions')!;
    expect(Array.from(actions.querySelectorAll('button'), (button) => button.id)).toEqual([
      'btn-detail-randomize-data',
      'btn-reset-config',
      'btn-detail-ai-stream',
      'btn-detail-replay-anim',
      'btn-copy-ai-context'
    ]);
    const randomize = actions.querySelector<HTMLButtonElement>('#btn-detail-randomize-data')!;
    const reset = actions.querySelector<HTMLButtonElement>('#btn-reset-config')!;
    const pickers = bottomGrid!.children[0].querySelector('.markup-pickers')!;
    expect(pickers.querySelector('.layer-picker')).not.toBeNull();
    expect(pickers.querySelector('.feature-picker')).not.toBeNull();
    expect(reset).not.toBeNull();
    expect(bottomGrid!.querySelector('#btn-detail-randomize-data, #btn-reset-config')).toBeNull();

    // Clicking a heatmap cell populates both Latest Event and Recent Event Stream
    const cell = chartEl.shadowRoot?.querySelector(
      '[data-event-target="heatmapCell"]'
    ) as Element | null;
    expect(cell).not.toBeNull();
    cell!.dispatchEvent(
      new MouseEvent('click', { bubbles: true, clientX: 80, clientY: 80 })
    );

    const readout = bottomGrid!.querySelector('#detail-aria-readout')!;
    expect(readout.textContent).toContain('click → target="heatmapCell"');

    const rows = bottomGrid!.querySelectorAll('.event-inspector-row');
    expect(rows.length).toBeGreaterThanOrEqual(1);

    // Clear button resets the log and readout
    const clearBtn = bottomGrid!.querySelector(
      '#btn-detail-clear-events'
    ) as HTMLButtonElement;
    clearBtn.click();
    expect(bottomGrid!.querySelectorAll('.event-inspector-row').length).toBe(0);
    expect(bottomGrid!.querySelector('.event-inspector-empty')).not.toBeNull();

    const initialData = chartEl.data;
    const editor = bottomGrid!.querySelector<HTMLTextAreaElement>('#detail-html-preview')!;
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.5);
    randomize.click();
    random.mockRestore();
    expect(displayCard.querySelector('mc-heatmap-chart')).toBe(chartEl);
    expect(chartEl.data).not.toEqual(initialData);
    const randomizedConfig = parseConfigObjectLiteral(extractChartConfigBlock(editor.value)!);
    expect(randomizedConfig.data).toEqual(chartEl.data);

    reset.click();
    const resetConfig = parseConfigObjectLiteral(extractChartConfigBlock(editor.value)!);
    expect(resetConfig.data).toEqual(initialData);
    expect(displayCard.querySelector<typeof chartEl>('mc-heatmap-chart')?.data).toEqual(initialData);
  });

  it('copies AI Context without mutating button text or shifting layout', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true
    });
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      text: async () => '# <mc-bar-chart>'
    } as Response);

    try {
      const root = document.createElement('div');
      document.body.appendChild(root);
      const barEntry = CHART_CATALOG.find((c) => c.id === 'bar')!;
      renderChartDetailPage(root, barEntry);

      const copyBtn = root.querySelector<HTMLButtonElement>('#btn-copy-ai-context')!;
      const statusEl = root.querySelector<HTMLElement>('.chart-display-header .chart-copy-banner[role="status"]')!;
      const initialLabel = copyBtn.textContent;

      copyBtn.click();
      await vi.waitFor(() => expect(writeText).toHaveBeenCalledWith('# <mc-bar-chart>'));
      expect(copyBtn.textContent).toBe(initialLabel);
      expect(copyBtn.hasAttribute('data-copied')).toBe(true);
      expect(statusEl.textContent).toBe('✓ Copied AI Context');

      vi.advanceTimersByTime(3000);
      expect(copyBtn.hasAttribute('data-copied')).toBe(false);
      expect(statusEl.textContent).toBe('');
    } finally {
      vi.restoreAllMocks();
      vi.useRealTimers();
    }
  });

  it('syncs the markup layer picker while preserving layer order and custom renderers', () => {
    const root = document.createElement('div');
    document.body.appendChild(root);
    const entry = CHART_CATALOG.find(chart => chart.id === 'bar')!;
    const previous = getOrInitChartConfig(entry);
    const defaults = entry.createDefaultConfig('light');
    const annotation = { name: 'annotation', render: () => undefined };
    const overlay = () => undefined;
    const layers = ['legends', annotation, 'bars', overlay, 'axes'];
    setStoredChartConfig(entry.id, { ...defaults, layers });

    try {
      const chart = renderChartDetailPage(root, entry);
      const markup = root.querySelector('.detail-bottom-grid')!.firstElementChild!;
      const picker = markup.querySelector<HTMLDetailsElement>('.layer-picker')!;
      const editor = markup.querySelector<HTMLTextAreaElement>('#detail-html-preview')!;
      const option = (name: string) => picker.querySelector<HTMLInputElement>(`input[value="${name}"]`)!;
      const readCode = () => parseConfigObjectLiteral(extractChartConfigBlock(editor.value)!);
      const editCode = (source: string) => {
        editor.value = source;
        editor.dispatchEvent(new Event('input', { bubbles: true }));
      };

      expect(root.querySelector('.detail-studio-grid .layer-picker, #detail-layer-chips')).toBeNull();
      expect(option('bars').checked).toBe(true);
      expect(option('grid').checked).toBe(false);
      picker.open = true;
      option('bars').focus();
      option('bars').dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
      expect(picker.open).toBe(true);
      option('bars').closest('label')!.querySelector('code')!.click();
      option('axes').click();
      expect(chart.getActiveLayers()).toEqual(['legends', 'annotation', 'overlay']);
      expect(chart.config.layers?.[1]).toBe(annotation);
      expect(chart.config.layers?.[2]).toBe(overlay);
      expect(readCode().layers).toEqual(['legends', { name: 'annotation', render: '[Function]' }, '[Function]']);
      expect(picker.open).toBe(true);
      expect(document.activeElement).toBe(option('bars'));

      option('bars').click();
      option('axes').click();
      expect(chart.config.layers).toEqual(layers);
      expect(chart.getActiveLayers()).toEqual(['legends', 'annotation', 'bars', 'overlay', 'axes']);
      option('bars').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      expect(picker.open).toBe(false);
      expect(document.activeElement).toBe(picker.querySelector('summary'));

      picker.open = true;
      picker.querySelector('fieldset')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      expect(picker.open).toBe(true);
      editor.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      expect(picker.open).toBe(false);

      picker.open = true;
      option('bars').dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: editor }));
      expect(picker.open).toBe(false);

      editCode(formatConfigAssignment({ ...defaults, layers: ['grid', 'bars'] }));
      expect(option('grid').checked).toBe(true);
      expect(option('axes').checked).toBe(false);
      expect(chart.getActiveLayers()).toEqual(['grid', 'bars']);

      const unfinished = 'chart.config = { layers: [';
      editCode(unfinished);
      expect(picker.querySelector('fieldset')!.disabled).toBe(true);
      expect(editor.value).toBe(unfinished);
      expect(chart.getActiveLayers()).toEqual(['grid', 'bars']);

      editCode("chart.config = { layers: 'bars' }");
      expect(picker.querySelector('fieldset')!.disabled).toBe(true);
      expect(chart.getActiveLayers()).toEqual(['grid', 'bars']);

      editCode(formatConfigAssignment({ ...defaults, layers: [] }));
      expect(picker.querySelector('fieldset')!.disabled).toBe(false);
      expect(chart.getActiveLayers()).toEqual([]);
      expect(option('bars').checked).toBe(false);
      editCode(formatConfigAssignment(defaults));
      expect(chart.getActiveLayers()).toEqual(chart.defaultLayers);
      expect(option('bars').checked).toBe(true);
    } finally {
      setStoredChartConfig(entry.id, previous);
    }
  });

  it('keeps picker guide links available on focus and clears help when a menu opens', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const root = document.createElement('div');
      document.body.appendChild(root);
      renderChartDetailPage(root, CHART_CATALOG.find((entry) => entry.id === 'bar')!);
      const pickers = root.querySelectorAll<HTMLDetailsElement>('.markup-pickers details');
      const guideUrls = ['#/guide/custom-layers', '#/guide/bootstrapping'];
      expect(pickers).toHaveLength(guideUrls.length);

      for (const [index, picker] of pickers.entries()) {
        const trigger = picker.querySelector('summary')!;
        const tooltip = picker.nextElementSibling!;
        const guideLink = tooltip.querySelector('a')!;
        const option = picker.querySelector('input')!;
        expect(trigger.getAttribute('aria-describedby')).toBe(tooltip.querySelector('p')!.id);
        expect(guideLink.getAttribute('href')).toBe(guideUrls[index]);
        expect(tooltip.classList.contains('is-open')).toBe(false);

        trigger.dispatchEvent(new MouseEvent('mouseenter'));
        expect(tooltip.classList.contains('is-open')).toBe(true);
        trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(tooltip.classList.contains('is-open')).toBe(false);

        trigger.focus();
        expect(tooltip.classList.contains('is-open')).toBe(true);
        guideLink.focus();
        tooltip.dispatchEvent(new MouseEvent('mouseleave'));
        vi.advanceTimersByTime(250);
        expect(document.activeElement).toBe(guideLink);
        expect(tooltip.classList.contains('is-open')).toBe(true);
        guideLink.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(document.activeElement).toBe(trigger);
        expect(tooltip.classList.contains('is-open')).toBe(false);

        trigger.dispatchEvent(new MouseEvent('mouseenter'));
        trigger.click();
        expect(tooltip.classList.contains('is-open')).toBe(false);
        picker.open = true;
        trigger.dispatchEvent(new MouseEvent('mouseenter'));
        expect(tooltip.classList.contains('is-open')).toBe(false);

        option.focus();
        option.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(picker.open).toBe(false);
        expect(document.activeElement).toBe(trigger);
        expect(tooltip.classList.contains('is-open')).toBe(false);
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it('minimizes subtext into 4 hoverable info icon tooltips next to the 4 section titles on all 10 chart pages', () => {
    const root = document.createElement('div');
    document.body.appendChild(root);

    for (const entry of CHART_CATALOG) {
      renderChartDetailPage(root, entry);

      // Verify no persistent inline subtext paragraphs remain visible
      expect(root.querySelector('.event-inspector-desc')).toBeNull();
      const editorError = root.querySelector<HTMLElement>('#editor-helper-desc');
      expect(editorError?.hidden).toBe(true);

      // Verify all 4 sections have a .panel-title-group with an info icon button and popover tooltip
      const infoButtons = Array.from(
        root.querySelectorAll<HTMLButtonElement>('.panel-title-group .section-info-btn')
      );
      const infoPopovers = Array.from(
        root.querySelectorAll<HTMLElement>('.panel-title-group .section-info-popover')
      );
      expect(infoButtons, entry.id).toHaveLength(4);
      expect(infoPopovers, entry.id).toHaveLength(4);
      const reset = root.querySelector<HTMLButtonElement>(
        '.attributes-header-actions #btn-reset-default-attrs'
      )!;
      const resetTooltip = reset.nextElementSibling!;
      expect(reset.textContent?.trim(), entry.id).toBe('↺');
      expect(reset.getAttribute('aria-label'), entry.id).toBe('Reset Default');
      expect(reset.getAttribute('aria-describedby'), entry.id).toBe(resetTooltip.id);
      expect(resetTooltip.textContent?.trim(), entry.id).toBe('Restore default chart settings and sample data');
      expect(resetTooltip.nextElementSibling?.id, entry.id).toBe('attr-search-input');
      reset.focus();
      expect(resetTooltip.classList.contains('is-open'), entry.id).toBe(true);
      reset.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      expect(resetTooltip.classList.contains('is-open'), entry.id).toBe(false);
      expect(root.querySelector('#btn-expand-all-attrs, #btn-collapse-all-attrs'), entry.id).toBeNull();

      expect(infoPopovers[0].textContent).toContain(entry.summary);
      expect(infoPopovers[1].textContent).toContain('Interactive controls for chart-specific options');
      expect(infoPopovers[2].textContent).toContain('Live-editable Web Component HTML markup');
      expect(infoPopovers[3].textContent).toContain('Click, hover, or Tab-focus anywhere');

      // Hovering each info icon opens its tooltip popover and sets aria-expanded="true"
      infoButtons.forEach((btn, idx) => {
        const pop = infoPopovers[idx];
        expect(btn.getAttribute('aria-expanded')).toBe('false');
        expect(pop.classList.contains('is-open')).toBe(false);

        btn.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
        expect(btn.getAttribute('aria-expanded')).toBe('true');
        expect(pop.classList.contains('is-open')).toBe(true);

        btn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(btn.getAttribute('aria-expanded')).toBe('false');
        expect(pop.classList.contains('is-open')).toBe(false);
      });
    }
  });

  it('unifies top-right Studio dropdowns (#nav-pages-trigger, #global-palette-select, #global-appearance-select) with matching branded-select styling', async () => {
    const fsModule = 'node:fs';
    const { readFileSync } = await import(/* @vite-ignore */ fsModule);
    const html = readFileSync('apps/studio/index.html', 'utf8');
    const css = readFileSync('apps/studio/styles/layout.css', 'utf8');

    expect(html).toContain('id="global-palette-select" name="palette" class="studio-select"');
    expect(html).toContain('id="global-appearance-select" name="appearance" class="studio-select"');
    expect(css).toContain('appearance: base-select');
    expect(css).toContain('select::picker(select)');
    expect(css).toContain('select::picker-icon');
    expect(css).toContain('select option::checkmark');
  });
});
