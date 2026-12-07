import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { TESTBED_CHARTS as CHART_CATALOG } from '../apps/testbed/fixtures/chart-registry';
import type { MCBaseChart, SelectionChangeDetail } from '../src/index';
import { registerModernCharts } from '../src/index';
import { getSharedWebGLContextPool } from '../src/core/webgl-context-pool';
import type { BarChartModel } from '../src/models/bar.model';
import type { HeatmapChartModel } from '../src/models/heatmap.model';
import type { LineChartModel } from '../src/models/line.model';
import type { SankeyChartModel } from '../src/models/sankey.model';
import type { ScatterChartModel } from '../src/models/scatter.model';
import type { SunburstChartModel } from '../src/models/sunburst.model';
import type { TreemapChartModel } from '../src/models/treemap.model';
import {
  dispatchPlotPointerEvent,
  installRendererHarness,
  stubSvgBoundingRect
} from './helpers/renderer-harness';

interface Mark {
  id: string;
  x: number;
  y: number;
}

const markPositions = {
  bar(model: BarChartModel): Mark[] {
    return model.bars.slice(0, 2).map(bar => ({
      id: bar.id, x: bar.x + bar.width / 2, y: bar.y + bar.height / 2
    }));
  },
  heatmap(model: HeatmapChartModel): Mark[] {
    return model.cells.slice(0, 2).map(cell => ({
      id: `${cell.rowId}-${cell.colId}`, x: cell.x + cell.width / 2, y: cell.y + cell.height / 2
    }));
  },
  line(model: LineChartModel): Mark[] {
    return model.series[0].points.slice(1, 3).map(point => ({
      id: point.id, x: point.px, y: point.py
    }));
  },
  sankey(model: SankeyChartModel): Mark[] {
    const [node] = model.nodes;
    const [link] = model.links;
    return [
      { id: node.id, x: (node.x0 + node.x1) / 2, y: (node.y0 + node.y1) / 2 },
      { id: link.id, x: (link.sx + link.tx) / 2, y: (link.sy + link.ty) / 2 }
    ];
  },
  scatter(model: ScatterChartModel): Mark[] {
    return model.nodes.slice(0, 2).map(node => ({
      id: node.label || `${node.seriesId}-${node.index}`, x: node.px, y: node.py
    }));
  },
  sunburst(model: SunburstChartModel): Mark[] {
    return model.arcs.slice(0, 2).map(arc => ({
      id: arc.name, x: model.cx + arc.centroid[0], y: model.cy + arc.centroid[1]
    }));
  },
  treemap(model: TreemapChartModel): Mark[] {
    return model.leaves.slice(0, 2).map(leaf => ({
      id: leaf.name, x: leaf.x0 + leaf.width / 2, y: leaf.y0 + leaf.height / 2
    }));
  }
};

beforeAll(async () => {
  await registerModernCharts({ features: { selection: true, webgl: true } });
});

describe('WebGL item selection', () => {
  const harness = installRendererHarness('webgl');
  afterAll(() => harness.restore());
  afterEach(() => {
    document.body.replaceChildren();
    getSharedWebGLContextPool().reset();
  });

  it.each(Object.entries(markPositions))('selects, toggles and restores selection in %s', (id, getPositions) => {
    const entry = CHART_CATALOG.find(item => item.id === id)!;
    const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
    chart.config = {
      ...entry.createDefaultConfig('dark'),
      width: 640, height: 424, animate: false, renderer: 'webgl',
      selection: { enabled: true, mode: 'single' }
    };
    document.body.appendChild(chart);
    expect(chart.activeRenderer).toBe('webgl');
    expect(harness.getCapture(chart)).toBeDefined();
    const root = chart.shadowRoot!;
    const changes: SelectionChangeDetail[] = [];
    chart.addEventListener('mc-selection-change', event => {
      changes.push((event as CustomEvent<SelectionChangeDetail>).detail);
    });
    const readModel = () => Reflect.get(chart, '_chartState').model as never;
    const click = ({ x, y }: Mark) => dispatchPlotPointerEvent(chart, 'webgl', 'click', x, y);
    const itemSummaries = () => chart.selectedItems.map(({ id, type, target, label, value, category, seriesId }) => ({
      id, type, target, label, value, category, seriesId
    }));
    const outlines = () => [...root.querySelectorAll('.mc-webgl-selection-outline')]
      .map(mark => mark.getAttribute('data-selection-id'));

    const [first, second] = getPositions(readModel());
    expect(outlines()).toEqual([]);
    click(first);
    expect(chart.selectedIds).toEqual([first.id]);
    expect(chart.selectedItems[0]).toMatchObject({ id: first.id, chartType: id, data: { id: first.id } });
    expect(changes.at(-1)).toMatchObject({
      selectedIds: [first.id], action: 'select', mode: 'single', source: 'pointer'
    });
    expect(outlines()).toEqual([first.id]);
    expect(chart.selectedItems[0].element?.getAttribute('pointer-events')).toBe('none');
    if (id === 'sunburst') {
      const center = root.querySelector('.mc-sunburst-center')!;
      center.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(changes).toHaveLength(1);
      expect(chart.selectedIds).toEqual([first.id]);
    }

    click(second);
    expect(chart.selectedIds).toEqual([second.id]);
    expect(outlines()).toEqual([second.id]);
    click(second);
    expect(chart.selectedIds).toEqual([]);
    expect(outlines()).toEqual([]);

    chart.selectionMode = 'multiple';
    click(first);
    click(second);
    expect(chart.selectedIds).toEqual([first.id, second.id]);
    expect(outlines()).toEqual([first.id, second.id]);

    const webglItems = itemSummaries();
    chart.renderer = 'svg';
    expect(itemSummaries()).toEqual(webglItems);
    expect(chart.selectedIds).toEqual([first.id, second.id]);
    expect(outlines()).toEqual([]);
    expect(root.querySelectorAll('[data-selected="true"]')).toHaveLength(2);
    chart.renderer = 'webgl';
    expect(chart.selectedIds).toEqual([first.id, second.id]);
    expect(outlines()).toHaveLength(2);

    chart.clearSelection();
    expect(outlines()).toEqual([]);
    expect(chart.selectItem(second.id)).toMatchObject([{ id: second.id }]);
    expect(outlines()).toEqual([second.id]);
    chart.clearSelection();
    const previousChanges = changes.length;
    chart.config = {
      ...chart.config,
      selection: { enabled: true, mode: 'multiple', selectedIds: [second.id, 'unknown-mark'] }
    };
    expect(chart.selectedIds).toEqual([second.id]);
    expect(outlines()).toEqual([second.id]);
    expect(changes).toHaveLength(previousChanges);

    chart.selectable = false;
    click(first);
    expect(chart.selectedItems).toEqual([]);
    expect(outlines()).toEqual([]);
    expect(changes).toHaveLength(previousChanges);
  });

  it('selects a Treemap tile through its full-text label tooltip target', () => {
    const entry = CHART_CATALOG.find(item => item.id === 'treemap')!;
    const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
    chart.config = {
      ...entry.createDefaultConfig('dark'),
      width: 640, height: 424, animate: false, renderer: 'webgl',
      selection: { enabled: true },
      labels: [{ target: 'cell', overflow: { strategy: 'truncate', maxChars: 5, enableTooltip: true } }]
    };
    document.body.appendChild(chart);
    const model: TreemapChartModel = Reflect.get(chart, '_chartState').model;
    const [tile] = markPositions.treemap(model);
    const label = chart.shadowRoot!.querySelector('.mc-label--interactive[data-label-id="treemap-label-0"]');
    expect(label).not.toBeNull();
    stubSvgBoundingRect(chart);
    dispatchPlotPointerEvent(chart, 'svg', 'click', tile.x, tile.y, label);
    expect(chart.selectedIds).toEqual([tile.id]);
    expect(chart.shadowRoot!.querySelector('.mc-webgl-selection-outline')).not.toBeNull();
  });
});
