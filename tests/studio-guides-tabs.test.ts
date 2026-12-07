import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { registerModernCharts } from '../src/index';
import { renderAccessibilityGuide } from '../apps/studio/guides/accessibility';
import { renderBootstrappingGuide } from '../apps/studio/guides/bootstrapping';
import { renderI18nGuide } from '../apps/studio/guides/i18n';
import { renderSsrGuide } from '../apps/studio/guides/ssr';
import { renderWebGLGuide } from '../apps/studio/guides/webgl';

describe('Studio guides: Bootstrapping link fix & Accessibility/i18n vertical tabs', () => {
  let host: HTMLDivElement;

  beforeEach(() => {
    registerModernCharts({
      features: { chartState: true, tooltip: true }
    });
    localStorage.clear();
    host = document.createElement('div');
    document.body.appendChild(host);
  });

  afterEach(() => {
    host.remove();
    localStorage.clear();
  });

  it('escapes <mc-tooltip> in the Bootstrapping feature matrix so the Unified Tooltips description and guide link render', () => {
    renderBootstrappingGuide(host, 'dark');

    const rows = Array.from(host.querySelectorAll('.guide-table tbody tr'));
    const tooltipRow = rows.find((row) =>
      row.textContent?.includes('Unified Built-In Tooltips')
    );

    expect(tooltipRow).toBeTruthy();
    expect(tooltipRow?.querySelector('mc-tooltip')).toBeNull();
    expect(tooltipRow?.textContent).toContain('<mc-tooltip>');
    expect(tooltipRow?.textContent).toContain('slot="tooltip"');

    const guideLink = tooltipRow?.querySelector<HTMLAnchorElement>(
      'a[href="#/guide/tooltips"][data-guide-link="tooltips"]'
    );
    expect(guideLink).toBeTruthy();
    expect(guideLink?.textContent).toContain('Unified Tooltips');
  });

  it('organizes the Accessibility guide into left-rail vertical tabs with a Screen Reader walkthrough animation and reduced-motion poster', () => {
    renderAccessibilityGuide(host, 'dark');

    const tablist = host.querySelector('#guide-accessibility-tablist');
    expect(tablist?.getAttribute('role')).toBe('tablist');
    expect(tablist?.getAttribute('aria-orientation')).toBe('vertical');

    const tabs = Array.from(
      host.querySelectorAll<HTMLButtonElement>('#guide-accessibility-tablist [role="tab"]')
    );
    expect(tabs.map((tab) => tab.textContent?.trim())).toEqual([
      'Overview',
      'Keyboard Navigation',
      'Screen Reader',
      'Static & Focus Modes'
    ]);

    const panels = Array.from(
      host.querySelectorAll<HTMLElement>('#guide-accessibility-tabpanels [role="tabpanel"]')
    );
    expect(panels).toHaveLength(4);
    expect(panels[0].hasAttribute('hidden')).toBe(false);
    expect(panels[1].getAttribute('hidden')).toBe('until-found');
    expect(panels[2].getAttribute('hidden')).toBe('until-found');
    expect(panels[3].getAttribute('hidden')).toBe('until-found');

    // Switch to Screen Reader tab
    tabs[2].click();
    expect(tabs[2].getAttribute('aria-selected')).toBe('true');
    expect(panels[2].hasAttribute('hidden')).toBe(false);
    expect(panels[0].getAttribute('hidden')).toBe('until-found');

    const animationImg = panels[2].querySelector<HTMLImageElement>('picture img');
    const reducedMotionSource = panels[2].querySelector<HTMLSourceElement>(
      'picture source[media="(prefers-reduced-motion: reduce)"]'
    );
    expect(animationImg?.getAttribute('src')).toContain('accessibility-screen-reader.webp');
    expect(reducedMotionSource?.getAttribute('srcset')).toContain('accessibility-screen-reader-poster.webp');

    // Data table fallback preview renders immediately after mount when aria.includeDataTable is true
    const previewTable = panels[2].querySelector('#a11y-table-preview table.mc-aria-table');
    expect(previewTable).toBeTruthy();
    expect(previewTable?.textContent).toContain('Q1');
    expect(panels[2].querySelector('#a11y-table-preview')?.textContent).not.toContain('disabled');

    // Static & Focus Shadow DOM badge reflects rendered focusable items immediately
    expect(panels[3].querySelector('#static-dom-badge')?.textContent).toMatch(/\[tabindex\]: [1-9]\d*/);
    expect(panels[3].querySelector('#static-dom-badge')?.textContent).toContain('item ARIA roles: 8');

    // Keyboard ArrowDown from Screen Reader tab moves focus and selects Static & Focus Modes
    tabs[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(tabs[3].getAttribute('aria-selected')).toBe('true');
    expect(panels[3].hasAttribute('hidden')).toBe(false);
  });

  it('organizes the Internationalization guide into Overview, Locale, Timezone, Direction (RTL), and Messages tabs', () => {
    renderI18nGuide(host, 'dark');

    const tablist = host.querySelector('#guide-i18n-tablist');
    expect(tablist?.getAttribute('role')).toBe('tablist');
    expect(tablist?.getAttribute('aria-orientation')).toBe('vertical');

    const tabs = Array.from(
      host.querySelectorAll<HTMLButtonElement>('#guide-i18n-tablist [role="tab"]')
    );
    expect(tabs.map((tab) => tab.textContent?.trim())).toEqual([
      'Overview',
      'Locale',
      'Timezone',
      'Direction (RTL)',
      'Messages'
    ]);

    const panels = Array.from(
      host.querySelectorAll<HTMLElement>('#guide-i18n-tabpanels [role="tabpanel"]')
    );
    expect(panels).toHaveLength(5);

    // Switch to Messages tab and verify initial ARIA readout synced after mount, then exercise presets
    tabs[4].click();
    expect(tabs[4].getAttribute('aria-selected')).toBe('true');
    expect(panels[4].hasAttribute('hidden')).toBe(false);
    expect(panels[4].querySelector('.inspector-readout')?.textContent).toContain('Revenue in Q1');
    expect(panels[3].querySelector('.inspector-readout')?.textContent).toContain('المبيعات');

    const presetButtons = Array.from(
      panels[4].querySelectorAll<HTMLButtonElement>('.guide-controls-row button')
    );
    const loadingBtn = presetButtons.find((btn) => btn.textContent === 'Loading State');
    const emptyBtn = presetButtons.find((btn) => btn.textContent === 'Empty State');
    expect(loadingBtn).toBeTruthy();
    expect(emptyBtn).toBeTruthy();

    loadingBtn!.click();
    expect(panels[4].querySelector('.inspector-readout')?.textContent).toContain('Wird geladen');

    emptyBtn!.click();
    expect(panels[4].querySelector('.inspector-readout')?.textContent).toContain('Keine Daten');

    // Find-in-page beforematch on a hidden panel switches to that tab
    panels[1].dispatchEvent(new Event('beforematch'));
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(panels[1].hasAttribute('hidden')).toBe(false);

    // Reference tables and links exist in Locale, Timezone, and Direction tabs
    expect(panels[1].querySelector('a[href*="developer.mozilla.org"][href*="NumberFormat"]')).toBeTruthy();
    expect(panels[1].querySelectorAll('table.guide-table tbody tr').length).toBeGreaterThanOrEqual(10);
    expect(panels[2].querySelector('a[href*="iana.org/time-zones"]')).toBeTruthy();
    expect(panels[2].querySelectorAll('table.guide-table tbody tr').length).toBeGreaterThanOrEqual(10);
    expect(panels[3].querySelector('a[href*="w3.org/International/questions/qa-html-dir"]')).toBeTruthy();
    expect(panels[3].querySelectorAll('table.guide-table tbody tr')).toHaveLength(2);

    // Messages tab places Messages vs. Formatters first and lists shared + all 10 chart-specific keys
    const messagesSections = panels[4].querySelectorAll('section.guide-section');
    expect(messagesSections[0]?.querySelector('h2')?.textContent).toContain('Messages vs. Formatters');
    const messagesTables = panels[4].querySelectorAll('table.guide-table');
    expect(messagesTables).toHaveLength(2);
    expect(messagesTables[0].querySelectorAll('tbody tr')).toHaveLength(3);
    expect(messagesTables[1].querySelectorAll('tbody tr')).toHaveLength(18);
    expect(panels[4].textContent).toContain('ariaSankeyLink');
  });

  it('organizes the Canvas WebGL2 Rendering guide into tabs with benchmark tables, animation and reduced-motion poster, activation snippets, supported charts, and live demo', async () => {
    renderWebGLGuide(host, 'dark');

    const tablist = host.querySelector('#guide-webgl-tablist');
    expect(tablist?.getAttribute('role')).toBe('tablist');
    expect(tablist?.getAttribute('aria-orientation')).toBe('vertical');

    const tabs = Array.from(
      host.querySelectorAll<HTMLButtonElement>('#guide-webgl-tablist [role="tab"]')
    );
    expect(tabs.map((tab) => tab.textContent?.trim())).toEqual([
      'Overview & Benchmarks',
      'How to Activate',
      'Supported Charts',
      'Live Benchmark'
    ]);

    const panels = Array.from(
      host.querySelectorAll<HTMLElement>('#guide-webgl-tabpanels [role="tabpanel"]')
    );
    expect(panels).toHaveLength(4);

    // Overview tab includes side-by-side animation with a reduced-motion poster and 3 comparison tables
    const animationImg = panels[0].querySelector<HTMLImageElement>('picture img');
    const posterSource = panels[0].querySelector<HTMLSourceElement>(
      'picture source[media="(prefers-reduced-motion: reduce)"]'
    );
    expect(animationImg?.getAttribute('src')).toContain('webgl-benchmark-comparison.webp');
    expect(posterSource?.getAttribute('srcset')).toContain('webgl-benchmark-comparison-poster.webp');
    expect(panels[0].querySelectorAll('table.guide-table')).toHaveLength(3);

    // Activation tab documents auto, webgl, and eager preload code snippets
    tabs[1].click();
    expect(panels[1].textContent).toContain('webglThreshold');
    expect(panels[1].textContent).toContain('modern-charts/webgl');

    // Supported Charts tab lists scatter, heatmap, treemap, sunburst, bar, line, and sankey as Supported
    tabs[2].click();
    expect(panels[2].textContent).toContain('<mc-scatter-chart>');
    expect(panels[2].textContent).toContain('<mc-heatmap-chart>');
    expect(panels[2].textContent).toContain('<mc-treemap-chart>');
    expect(panels[2].textContent).toContain('<mc-sunburst-chart>');
    expect(panels[2].textContent).toContain('<mc-bar-chart>');
    expect(panels[2].textContent).toContain('<mc-line-chart>');
    expect(panels[2].textContent).toContain('<mc-sankey-chart>');
    expect(panels[2].textContent).toContain('Supported');

    // Live Benchmark tab renders live stats and supports switching chart & size
    tabs[3].click();
    const stats = panels[3].querySelector('#webgl-demo-stats');
    expect(stats?.textContent).toContain('Marks:');
    const sizeSelect = panels[3].querySelector<HTMLSelectElement>('#webgl-demo-size')!;
    sizeSelect.value = '500';
    sizeSelect.dispatchEvent(new Event('change'));
    const chartSelect = panels[3].querySelector<HTMLSelectElement>('#webgl-demo-chart')!;
    chartSelect.value = 'heatmap';
    chartSelect.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(panels[3].querySelector('mc-heatmap-chart')).toBeTruthy());
    chartSelect.value = 'bar';
    chartSelect.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(panels[3].querySelector('mc-bar-chart')).toBeTruthy());
    chartSelect.value = 'line';
    chartSelect.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(panels[3].querySelector('mc-line-chart')).toBeTruthy());
  }, 15_000);

  it('renders the redesigned SSR guide comparing SSR vs Client-Only and Next.js vs Regular HTML side by side without a live chart preview', () => {
    const charts = renderSsrGuide(host, 'dark');
    expect(charts).toEqual([]);
    expect(host.querySelector('mc-bar-chart')).toBeNull();
    expect(host.querySelector('.ssr-config')).toBeNull();

    // Comparison animation, reduced-motion poster, and accessible Pause/Play toggle
    const animationImg = host.querySelector<HTMLImageElement>('.ssr-comparison-figure picture img');
    const posterSource = host.querySelector<HTMLSourceElement>(
      '.ssr-comparison-figure picture source[media="(prefers-reduced-motion: reduce)"]'
    );
    const toggleBtn = host.querySelector<HTMLButtonElement>('#ssr-animation-toggle');
    expect(animationImg?.getAttribute('src')).toContain('ssr-hydration-flow.webp');
    expect(posterSource?.getAttribute('srcset')).toContain('ssr-hydration-flow-poster.webp');
    expect(toggleBtn?.textContent?.trim()).toBe('Pause animation');
    expect(toggleBtn?.hasAttribute('aria-pressed')).toBe(false);

    toggleBtn!.click();
    expect(toggleBtn?.textContent?.trim()).toBe('Play animation');
    expect(animationImg?.getAttribute('src')).toContain('ssr-hydration-flow-poster.webp');
    toggleBtn!.click();
    expect(toggleBtn?.textContent?.trim()).toBe('Pause animation');
    expect(animationImg?.getAttribute('src')).toContain('ssr-hydration-flow.webp');

    // SSR vs. Client-Only comparison table
    const comparisonRows = host.querySelectorAll('table.guide-table tbody tr');
    expect(comparisonRows).toHaveLength(4);
    expect(host.querySelector('table.guide-table')?.textContent).toContain('Without SSR (Client-Only)');
    expect(host.querySelector('table.guide-table')?.textContent).toContain('With SSR (Modern Charts)');

    // Side-by-side Next.js vs Regular HTML code comparison (2 code blocks each)
    const nextjsCol = host.querySelector<HTMLElement>('.ssr-code-compare-grid [data-ssr-variant="nextjs"]');
    const regularCol = host.querySelector<HTMLElement>('.ssr-code-compare-grid [data-ssr-variant="regular"]');
    expect(nextjsCol).toBeTruthy();
    expect(regularCol).toBeTruthy();
    expect(nextjsCol?.querySelectorAll('.guide-code-wrap')).toHaveLength(2);
    expect(regularCol?.querySelectorAll('.guide-code-wrap')).toHaveLength(2);
    expect(nextjsCol?.textContent).toContain("'use client'");
    expect(nextjsCol?.textContent).toContain('app/sales/page.tsx');
    expect(regularCol?.textContent).toContain('index.html');
    expect(regularCol?.textContent).toContain('sales-chart.js');
  });
});
