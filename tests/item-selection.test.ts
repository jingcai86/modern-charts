import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  configureChartFeatures,
  getChartFeatures,
  isChartFeatureEnabled,
  registerModernCharts,
  type MCBaseChart,
  type SelectionChangeDetail
} from '../src/index';
import { registerBarChart } from '../src/entries/bar';
import { registerLineChart } from '../src/entries/line';
import { registerPieChart } from '../src/entries/pie';
import { registerHeatmapChart } from '../src/entries/heatmap';
import { registerRadarChart } from '../src/entries/radar';
import { registerSunburstChart } from '../src/entries/sunburst';
import { registerSankeyChart } from '../src/entries/sankey';
import { registerChordChart } from '../src/entries/chord';
import { registerScatterChart } from '../src/entries/scatter';
import { registerTreemapChart } from '../src/entries/treemap';
import { registerCirclePackingChart } from '../src/entries/circle-packing';
import { registerGaugeChart } from '../src/entries/gauge';
import { registerFunnelChart } from '../src/entries/funnel';
import { registerBumpChart } from '../src/entries/bump';
import { registerBoxplotChart } from '../src/entries/boxplot';
import { registerRadialBarChart } from '../src/entries/radial-bar';
import { TESTBED_CHARTS as CHART_CATALOG } from '../apps/testbed/fixtures/chart-registry';
import { SAMPLE_BAR_DATA, SAMPLE_HEATMAP_DATA } from '../apps/testbed/fixtures/sample-data';

beforeAll(async () => {
  await registerModernCharts();
});

afterEach(async () => {
  document.body.replaceChildren();
  await configureChartFeatures({ features: { selection: false } });
});

describe('Opt-in item selection feature bootstrapping (default false across all charts)', () => {
  it('defaults selection feature to false on registerModernCharts() and all 10 register<Chart>() entrypoints, and enables when features.selection is true', async () => {
    await configureChartFeatures({ features: { selection: false } });
    expect(isChartFeatureEnabled('selection')).toBe(false);
    expect(getChartFeatures().selection).toBe(false);

    await registerModernCharts();
    const registrars = [
      registerBarChart,
      registerLineChart,
      registerPieChart,
      registerHeatmapChart,
      registerRadarChart,
      registerSunburstChart,
      registerSankeyChart,
      registerChordChart,
      registerScatterChart,
      registerTreemapChart,
      registerCirclePackingChart,
      registerGaugeChart,
      registerFunnelChart,
      registerBumpChart,
      registerBoxplotChart,
      registerRadialBarChart
    ];
    for (const registerFn of registrars) {
      await registerFn();
      expect(isChartFeatureEnabled('selection')).toBe(false);
    }

    // Mount a chart with selection config while features.selection is false
    const bar = document.createElement('mc-bar-chart') as MCBaseChart<any>;
    bar.config = {
      width: 480,
      height: 280,
      animate: false,
      indexBy: 'quarter',
      keys: ['Cloud', 'Edge'],
      selection: { enabled: true, mode: 'multiple' },
      data: SAMPLE_BAR_DATA
    };
    document.body.appendChild(bar);

    expect(bar.isFeatureEnabled('selection')).toBe(false);
    expect(bar.selectable).toBe(false);
    expect(bar.selectedItems).toEqual([]);
    expect(bar.selectedIds).toEqual([]);

    const firstBar = bar.shadowRoot!.querySelector<SVGElement>('.mc-bar-rect')!;
    firstBar.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(bar.selectedItems).toEqual([]);
    expect(firstBar.hasAttribute('data-selected')).toBe(false);

    // Enable selection via per-chart bootstrap function
    await registerBarChart({ features: { selection: true } });
    expect(isChartFeatureEnabled('selection')).toBe(true);
    expect(bar.isFeatureEnabled('selection')).toBe(true);
    expect(bar.selectable).toBe(true);

    const activeFirstBar =
      bar.shadowRoot!.querySelector<SVGElement>('.mc-bar-rect')!;
    activeFirstBar.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(bar.selectedIds).toEqual(['Cloud-Q1']);
    expect(activeFirstBar.getAttribute('data-selected')).toBe('true');
    expect(activeFirstBar.getAttribute('aria-selected')).toBe('true');

    // Disabling selection feature at runtime clears active selection behavior
    await registerBarChart({ features: { selection: false } });
    expect(bar.isFeatureEnabled('selection')).toBe(false);
    expect(bar.selectable).toBe(false);
    expect(bar.selectedItems).toEqual([]);
  });
});

describe('Interactive item selection across all 10 chart types (Issue #124)', () => {
  it('supports single-select and multi-select with pointer and keyboard across all 16 chart types', async () => {
    await registerModernCharts({ features: { selection: true } });
    expect(CHART_CATALOG).toHaveLength(18);

    for (const entry of CHART_CATALOG) {
      const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
      const defaultCfg = entry.createDefaultConfig('dark');
      chart.config = {
        ...defaultCfg,
        width: 520,
        height: 320,
        animate: false
      };
      document.body.appendChild(chart);

      // Selection is disabled by default even when features.selection is loaded
      expect(chart.selectable, entry.id).toBe(false);

      // Enable single-select mode
      chart.config = {
        ...chart.config,
        selection: { enabled: true, mode: 'single' }
      };
      expect(chart.selectable, entry.id).toBe(true);
      expect(chart.selectionMode, entry.id).toBe('single');

      const selectableEls = Array.from(
        chart.shadowRoot!.querySelectorAll<SVGElement>('[data-selectable="true"]')
      );
      expect(selectableEls.length, entry.id).toBeGreaterThan(0);

      const events: SelectionChangeDetail[] = [];
      chart.addEventListener('mc-selection-change', (e: Event) => {
        events.push((e as CustomEvent<SelectionChangeDetail>).detail);
      });

      const firstEl = selectableEls[0];
      const firstId = firstEl.getAttribute('data-selection-id')!;
      expect(firstId, entry.id).toBeTruthy();

      // 1. Pointer click selects first item
      firstEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(chart.selectedIds, entry.id).toEqual([firstId]);
      expect(chart.selectedItems, entry.id).toHaveLength(1);
      expect(chart.selectedItems[0].id, entry.id).toBe(firstId);
      expect(chart.selectedItems[0].chartType, entry.id).toBe(entry.id);
      expect(chart.selectedItems[0].data, entry.id).toBeDefined();
      expect(firstEl.getAttribute('data-selected'), entry.id).toBe('true');
      expect(firstEl.getAttribute('aria-selected'), entry.id).toBe('true');
      expect(firstEl.classList.contains('mc-item--selected'), entry.id).toBe(
        true
      );
      expect(events[events.length - 1]?.action, entry.id).toBe('select');
      expect(events[events.length - 1]?.source, entry.id).toBe('pointer');

      if (selectableEls.length > 1) {
        const secondEl = selectableEls[1];
        const secondId = secondEl.getAttribute('data-selection-id')!;

        // 2. Single-select mode: choosing another item replaces the current selection
        secondEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        expect(chart.selectedIds, entry.id).toEqual([secondId]);
        expect(firstEl.hasAttribute('data-selected'), entry.id).toBe(false);
        expect(firstEl.getAttribute('aria-selected'), entry.id).toBe('false');
        expect(secondEl.getAttribute('data-selected'), entry.id).toBe('true');
        expect(secondEl.getAttribute('aria-selected'), entry.id).toBe('true');

        // 3. Deselect with keyboard Enter
        secondEl.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
        );
        expect(chart.selectedIds, entry.id).toEqual([]);
        expect(events[events.length - 1]?.action, entry.id).toBe('deselect');
        expect(events[events.length - 1]?.source, entry.id).toBe('keyboard');

        // 4. Switch to multi-select mode: add multiple items and clear entire selection
        chart.selectionMode = 'multiple';
        expect(chart.selectionMode, entry.id).toBe('multiple');

        const multiEls = Array.from(
          chart.shadowRoot!.querySelectorAll<SVGElement>(
            '[data-selectable="true"]'
          )
        );
        multiEls[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
        multiEls[1].dispatchEvent(
          new KeyboardEvent('keyup', { key: ' ', bubbles: true })
        );
        expect(chart.selectedIds, entry.id).toEqual([firstId, secondId]);
        expect(chart.selectedItems, entry.id).toHaveLength(2);

        // Remove individual item in multi-select mode
        multiEls[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
        expect(chart.selectedIds, entry.id).toEqual([secondId]);

        // Re-add and clear entire selection via Escape key or clearSelection()
        multiEls[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
        expect(chart.selectedIds, entry.id).toHaveLength(2);
        multiEls[0].dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
        );
        expect(chart.selectedIds, entry.id).toEqual([]);
        expect(events[events.length - 1]?.action, entry.id).toBe('clear');
      } else {
        // Single-item chart (e.g. single-series gauge): deselect via keyboard Enter
        firstEl.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
        );
        expect(chart.selectedIds, entry.id).toEqual([]);
        expect(events[events.length - 1]?.action, entry.id).toBe('deselect');
        expect(events[events.length - 1]?.source, entry.id).toBe('keyboard');
      }

      chart.remove();
    }
  }, 45000);

  it('selects the SVG Sunburst sector when its truncated label is clicked', async () => {
    await registerSunburstChart({ features: { selection: true } });
    const chart = document.createElement('mc-sunburst-chart') as MCBaseChart<any>;
    const name = 'Observability Platform';
    chart.config = {
      width: 520,
      height: 360,
      renderer: 'svg',
      animate: false,
      enableLabels: true,
      labelOverflow: { strategy: 'truncate', maxChars: 7, enableTooltip: true },
      selection: { enabled: true },
      data: { name: 'Services', children: [{ name, value: 60 }, { name: 'Storage', value: 40 }] }
    };
    document.body.appendChild(chart);

    const root = chart.shadowRoot!;
    const sector = root.querySelector(`.mc-sunburst-arc[data-name="${name}"]`)!;
    const label = root.querySelector(`.mc-label--interactive[data-full-text="${name}"]`)!;
    const text = label.querySelector('.mc-label-text')!;
    const onSelection = vi.fn();
    chart.addEventListener('mc-selection-change', onSelection);

    text.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(chart.selectedIds).toEqual([name]);
    expect(chart.selectedItems[0].element).toBe(sector);
    expect(sector.getAttribute('aria-selected')).toBe('true');
    expect(onSelection).toHaveBeenCalledOnce();

    text.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(chart.selectedIds).toEqual([]);
    expect(sector.getAttribute('aria-selected')).toBe('false');
  });

  it('includes row, column, and value on Heatmap cell selection and in mc-selection-change events', async () => {
    await registerModernCharts({ features: { selection: true } });
    const heatmap = document.createElement(
      'mc-heatmap-chart'
    ) as MCBaseChart<any>;
    const onChangeSpy = vi.fn();
    heatmap.config = {
      width: 500,
      height: 320,
      animate: false,
      data: SAMPLE_HEATMAP_DATA,
      selection: {
        enabled: true,
        mode: 'multiple',
        onChange: onChangeSpy
      }
    };
    document.body.appendChild(heatmap);

    const cellEl = heatmap.shadowRoot!.querySelector<SVGElement>(
      '.mc-heatmap-cell[data-row="Mon"][data-col="06:00"]'
    )!;
    expect(cellEl).not.toBeNull();
    cellEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(onChangeSpy).toHaveBeenCalledOnce();
    const detail = onChangeSpy.mock.calls[0][0] as SelectionChangeDetail;
    expect(detail.selectedIds).toEqual(['Mon-06:00']);
    expect(detail.item).toBeDefined();
    expect(detail.item?.row).toBe('Mon');
    expect(detail.item?.column).toBe('06:00');
    expect(detail.item?.value).toBe(42);
    expect(detail.item?.data.row).toBe('Mon');
    expect(detail.item?.data.column).toBe('06:00');
    expect(detail.item?.data.value).toBe(42);

    const selected = heatmap.selectedItems[0];
    expect(selected.row).toBe('Mon');
    expect(selected.column).toBe('06:00');
    expect(selected.value).toBe(42);

    // Programmatic selectItem, deselectItem, toggleItemSelection, clearSelection
    heatmap.selectItem('Tue-12:00');
    expect(heatmap.selectedIds).toEqual(['Mon-06:00', 'Tue-12:00']);
    expect(heatmap.isItemSelected('Tue-12:00')).toBe(true);

    heatmap.deselectItem('Mon-06:00');
    expect(heatmap.selectedIds).toEqual(['Tue-12:00']);

    heatmap.toggleItemSelection('Tue-12:00');
    expect(heatmap.selectedIds).toEqual([]);

    heatmap.setSelectedIds(['Mon-00:00', 'Wed-18:00']);
    expect(heatmap.selectedIds).toEqual(['Mon-00:00', 'Wed-18:00']);

    heatmap.clearSelection();
    expect(heatmap.selectedIds).toEqual([]);
    expect(heatmap.selectedItems).toEqual([]);
  });
});
