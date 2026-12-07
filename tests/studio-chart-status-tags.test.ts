import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { registerModernCharts } from '../src/index';
import { CHART_CATALOG, renderChartStatusTag } from '../apps/studio/catalog';
import {
  disposeOverviewPage,
  renderOverviewPage
} from '../apps/studio/pages/overview';
import { renderChartDetailPage } from '../apps/studio/pages/chart-detail';
import { createMemoryInspector } from '../apps/studio/pages/chart-detail/memory-inspector';

const EXPECTED_STABLE_IDS = [
  'bar',
  'line',
  'pie',
  'heatmap',
  'radar',
  'sunburst',
  'sankey',
  'scatter',
  'treemap',
  'gauge'
] as const;

const EXPECTED_BETA_IDS = [
  'tree',
  'candlestick',
  'funnel',
  'chord',
  'circle-packing',
  'bump',
  'boxplot',
  'radial-bar'
] as const;

beforeAll(async () => {
  await registerModernCharts();
});

afterEach(() => {
  document.body.replaceChildren();
});

describe('Studio chart maturity status tags (Stable vs Beta)', () => {
  it('marks the 10 pre-existing charts as stable and the 6 new charts as beta in CHART_CATALOG', () => {
    expect(CHART_CATALOG).toHaveLength(
      EXPECTED_STABLE_IDS.length + EXPECTED_BETA_IDS.length
    );

    const stableIds = CHART_CATALOG.filter((entry) => entry.status === 'stable')
      .map((entry) => entry.id)
      .sort();
    const betaIds = CHART_CATALOG.filter((entry) => entry.status === 'beta')
      .map((entry) => entry.id)
      .sort();

    expect(stableIds).toEqual([...EXPECTED_STABLE_IDS].sort());
    expect(betaIds).toEqual([...EXPECTED_BETA_IDS].sort());

    const firstBetaIndex = CHART_CATALOG.findIndex((entry) => entry.status === 'beta');
    expect(firstBetaIndex).toBe(EXPECTED_STABLE_IDS.length);
    expect(CHART_CATALOG.slice(0, firstBetaIndex).every((entry) => entry.status === 'stable')).toBe(true);
    expect(CHART_CATALOG.slice(firstBetaIndex).every((entry) => entry.status === 'beta')).toBe(true);
  });

  it('renders Stable and Beta tags on every overview card and wires aria-labelledby', () => {
    const root = document.createElement('main');
    const tabsHost = document.createElement('div');
    document.body.append(tabsHost, root);

    renderOverviewPage(root, tabsHost);

    const cards = Array.from(root.querySelectorAll<HTMLAnchorElement>('.overview-card'));
    expect(cards).toHaveLength(CHART_CATALOG.length);

    for (const entry of CHART_CATALOG) {
      const card = root.querySelector<HTMLAnchorElement>(
        `.overview-card[href="#/chart/${entry.id}"]`
      );
      expect(card).not.toBeNull();

      const tag = card!.querySelector<HTMLElement>('.chart-status-tag');
      expect(tag).not.toBeNull();
      expect(tag!.dataset.chartStatus).toBe(entry.status);
      expect(tag!.classList.contains(`chart-status-tag--${entry.status}`)).toBe(true);
      expect(tag!.textContent?.trim()).toBe(entry.status === 'beta' ? 'Beta' : 'Stable');
      expect(tag!.id).toBe(`preview-status-${entry.id}`);
      expect(card!.getAttribute('aria-labelledby')).toBe(
        `preview-title-${entry.id} preview-status-${entry.id}`
      );
    }

    disposeOverviewPage(root);
  });

  it('renders the matching status tag on chart detail playground headers without tag-name pills', () => {
    const root = document.createElement('main');
    document.body.appendChild(root);

    const stableEntry = CHART_CATALOG.find((entry) => entry.id === 'bar')!;
    renderChartDetailPage(root, stableEntry);
    const stableTag = root.querySelector<HTMLElement>('.panel-title .chart-status-tag');
    expect(stableTag).not.toBeNull();
    expect(stableTag!.dataset.chartStatus).toBe('stable');
    expect(stableTag!.textContent?.trim()).toBe('Stable');
    expect(root.querySelector('.chart-display-header .comp-pill')).toBeNull();
    expect(root.querySelector('.chart-display-header .panel-title-group')?.textContent).not.toContain(
      `<${stableEntry.tagName}>`
    );

    const betaEntry = CHART_CATALOG.find((entry) => entry.id === 'candlestick')!;
    renderChartDetailPage(root, betaEntry);
    const betaTag = root.querySelector<HTMLElement>('.panel-title .chart-status-tag');
    expect(betaTag).not.toBeNull();
    expect(betaTag!.dataset.chartStatus).toBe('beta');
    expect(betaTag!.textContent?.trim()).toBe('Beta');
    expect(root.querySelector('.chart-display-header .comp-pill')).toBeNull();
    expect(root.querySelector('.chart-display-header .panel-title-group')?.textContent).not.toContain(
      `<${betaEntry.tagName}>`
    );
  });

  it('escapes quotes in optional status tag id attributes', () => {
    const html = renderChartStatusTag('beta', 'bad"id\'<tag>');
    expect(html).toContain('id="bad&quot;id&#39;&lt;tag&gt;"');
  });

  it('escapes quotes in memory inspector tooltip id attributes', () => {
    const inspector = createMemoryInspector('bad"chart\'id', 'mc-bar-chart');
    const heapTile = inspector.element.querySelector<HTMLButtonElement>('#mem-heap-tile');
    expect(heapTile).not.toBeNull();
    expect(heapTile!.getAttribute('aria-describedby')).toBe('mem-tip-bad"chart\'id-heap');
    const headerTooltip = inspector.element.querySelector('[role="tooltip"]');
    expect(headerTooltip?.id).toBe('detail-memory-info-bad"chart\'id');
    const heapTooltip = inspector.element.querySelector('[data-mem-tip="heap"]');
    expect(heapTooltip?.id).toBe('mem-tip-bad"chart\'id-heap');
    inspector.destroy();
  });
});
