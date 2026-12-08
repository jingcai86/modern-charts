import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MCTreeChart } from '../src/charts/mc-tree-chart';
import { getSharedWebGLContextPool } from '../src/core/webgl-context-pool';
import type { SelectionChangeDetail, TooltipPayload, TreeNode } from '../src/core/types';
import { registerTreeChart } from '../src/entries/tree';
import type { TreeChartModel } from '../src/models/tree.model';
import {
  dispatchPlotPointerEvent,
  installRendererHarness,
  stubSvgBoundingRect,
  type RendererTestHarness
} from './helpers/renderer-harness';

const data: TreeNode = {
  name: 'Workspace',
  children: [
    { name: 'Core', children: [{ name: 'Scales', value: 12 }] },
    { name: 'Charts', children: [{ name: 'Tree', value: 8 }] }
  ]
};

describe('Tree WebGL rendering and interactions', () => {
  let harness: RendererTestHarness;
  let chart: MCTreeChart;

  const model = () => Reflect.get(chart, '_chartState').model as TreeChartModel;
  const hit = () => chart.shadowRoot!.querySelector('.mc-tree-webgl-hit');
  const focusMark = () => chart.shadowRoot!.querySelector<SVGCircleElement>('.mc-tree-webgl-focus')!;
  const frame = () => harness.getCapture(chart)!.getLatestFrameDrawCalls();
  const pointer = (type: string, x: number, y: number) => {
    stubSvgBoundingRect(chart);
    dispatchPlotPointerEvent(chart, 'svg', type, x, y, hit());
  };
  const clickNode = (name: string) => {
    const node = model().nodes.find(item => item.name === name)!;
    pointer('click', node.x, node.y);
  };
  const press = (key: string) => {
    focusMark().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  };

  beforeEach(async () => {
    harness = installRendererHarness('webgl');
    await registerTreeChart({ features: { selection: true, tooltip: true, webgl: true } });
    chart = document.createElement('mc-tree-chart') as MCTreeChart;
    chart.config = { data, width: 640, height: 380, renderer: 'webgl', animate: false, initialTreeDepth: -1 };
    document.body.appendChild(chart);
    await vi.waitFor(() => expect(hit()).not.toBeNull());
  });

  afterEach(() => {
    chart.remove();
    harness.restore();
    getSharedWebGLContextPool().reset();
  });

  it('draws dense trees with two batches and constant SVG mark count', () => {
    chart.config = {
      ...chart.config,
      renderer: 'auto',
      enableLabels: false,
      layers: ['links', 'nodes'],
      data: {
        name: 'Root',
        children: Array.from({ length: 2400 }, (_, i) => ({ name: `Node ${i}` }))
      }
    };
    expect(chart.activeRenderer).toBe('webgl');
    expect(frame().map(draw => draw.programKind)).toEqual(['lineSeg', 'scatter']);
    expect(frame()[0].instanceCount).toBeGreaterThanOrEqual(2400);
    expect(frame()[1].instanceCount).toBe(2401);
    expect(chart.shadowRoot!.querySelectorAll('.mc-tree-node, .mc-tree-link')).toHaveLength(0);
    expect(chart.shadowRoot!.querySelectorAll('.mc-tree-webgl-focus')).toHaveLength(1);
    expect(chart.shadowRoot!.querySelectorAll('.mc-aria-table tbody tr')).toHaveLength(100);
  });

  it.each([
    { layout: 'horizontal', edgeShape: 'curve' },
    { layout: 'vertical', edgeShape: 'polyline' },
    { layout: 'radial', edgeShape: 'polyline' }
  ] as const)('draws $layout $edgeShape from the SVG model and honors layer order', settings => {
    chart.config = { ...chart.config, ...settings, layers: ['nodes', 'links', 'labels'] };
    expect(frame().map(draw => draw.programKind)).toEqual(['scatter', 'lineSeg']);
    const nodes = frame()[0].attributes.get(1)!;
    for (const [i, node] of model().nodes.entries()) {
      expect(nodes[i * 4]).toBeCloseTo(node.x);
      expect(nodes[i * 4 + 1]).toBeCloseTo(node.y);
    }
    const link = model().links[0];
    const segments = frame()[1].attributes.get(1)!;
    expect(segments[0]).toBeCloseTo(link.geometry.sx);
    expect(segments[1]).toBeCloseTo(link.geometry.sy);
    expect([...segments].every(Number.isFinite)).toBe(true);
    expect(chart.shadowRoot!.querySelector('[data-label-type="node"]')).not.toBeNull();

    chart.config = { ...chart.config, layers: ['nodes'] };
    expect(frame().map(draw => draw.programKind)).toEqual(['scatter']);
    chart.config = { ...chart.config, layers: ['labels'] };
    expect(chart.activeRenderer).toBe('svg');
    expect(hit()).toBeNull();
  });

  it('matches node/link hover payloads and clears focus paint on leave', () => {
    chart.config = { ...chart.config, focusMode: 'ancestor' };
    const tooltipTitles: Array<string | undefined> = [];
    chart.addEventListener('mc-tooltip-show', e => {
      tooltipTitles.push((e as CustomEvent<TooltipPayload>).detail.title);
    });
    const node = model().nodes.find(n => n.name === 'Core')!;
    const initialNodePaint = frame()[1].attributes.get(2)!;
    const initialNodePositions = frame()[1].attributes.get(1)!;
    pointer('mousemove', node.x, node.y);
    expect(frame()[1].attributes.get(1)![node.index * 4 + 2])
      .toBeCloseTo(initialNodePositions[node.index * 4 + 2] + 2);
    expect(frame()[1].attributes.get(2)![model().nodes.length * 4 - 1]).toBeCloseTo(0.24);
    pointer('mouseleave', node.x, node.y);
    expect(frame()[1].attributes.get(2)).toEqual(initialNodePaint);

    const { sx, sy, c1x, c1y, c2x, c2y, tx, ty } = model().links[0].geometry;
    const midX = (sx + 3 * c1x + 3 * c2x + tx) / 8;
    const midY = (sy + 3 * c1y + 3 * c2y + ty) / 8;
    pointer('mousemove', midX, midY);
    expect(tooltipTitles).toEqual([node.breadcrumb, 'Workspace → Core']);
    pointer('mouseleave', node.x, node.y);
    expect(chart.getTooltipElement()?.hidden).toBe(true);
  });

  it('toggles branches with the pointer and the roving keyboard target', () => {
    const toggles: string[] = [];
    chart.addEventListener('mc-tree-toggle', event => {
      toggles.push((event as CustomEvent<{ name: string }>).detail.name);
    });
    clickNode('Core');
    expect(chart.getCollapsedPaths()).toContain('Workspace/Core');
    expect(model().nodes.some(node => node.name === 'Scales')).toBe(false);
    expect(frame()[1].instanceCount).toBe(4);

    focusMark().focus();
    press('Home');
    press('ArrowRight');
    expect(focusMark().getAttribute('aria-label')).toContain('Core');
    expect(focusMark().getAttribute('aria-expanded')).toBe('false');
    press('Enter');
    expect(chart.getCollapsedPaths()).not.toContain('Workspace/Core');
    expect(chart.shadowRoot!.activeElement).toBe(focusMark());
    expect(focusMark().getAttribute('aria-expanded')).toBe('true');
    expect(toggles).toEqual(['Core', 'Core']);

    press('End');
    expect(focusMark().getAttribute('aria-label')).toContain(model().nodes.at(-1)!.name);
    expect(chart.shadowRoot!.querySelectorAll('.mc-tree-webgl-focus')).toHaveLength(1);
  });

  it('selects nodes in single, multiple, and keyboard modes without collapsing branches', () => {
    chart.config = { ...chart.config, selection: { enabled: true, mode: 'single' } };
    const changes: SelectionChangeDetail[] = [];
    chart.addEventListener('mc-selection-change', event => {
      changes.push((event as CustomEvent<SelectionChangeDetail>).detail);
    });
    clickNode('Core');
    clickNode('Charts');
    expect(chart.selectedIds).toEqual(['Workspace/Charts']);
    expect(chart.getCollapsedPaths()).toEqual([]);

    chart.selectionMode = 'multiple';
    clickNode('Core');
    expect(chart.selectedIds).toEqual(['Workspace/Charts', 'Workspace/Core']);
    expect(chart.shadowRoot!.querySelectorAll('.mc-webgl-selection-outline')).toHaveLength(2);
    focusMark().focus();
    press('Home');
    press('Enter');
    expect(changes.at(-1)).toMatchObject({ source: 'keyboard', selectedIds: ['Workspace/Charts', 'Workspace/Core', 'Workspace'] });
    chart.renderer = 'svg';
    expect(chart.selectedIds).toEqual(['Workspace/Charts', 'Workspace/Core', 'Workspace']);
    expect(hit()).toBeNull();
    expect(chart.shadowRoot!.querySelectorAll('.mc-tree-node[data-selected="true"]')).toHaveLength(3);
  });

  it('preserves SVG marks when the WebGL context or requested paint is unsupported', () => {
    chart.config = {
      ...chart.config,
      defs: [{ id: 'dots', type: 'dots' }],
      fill: [{ match: { target: 'node' }, id: 'dots' }]
    };
    expect(hit()).toBeNull();
    expect(chart.shadowRoot!.querySelector('.mc-tree-node')?.getAttribute('stroke')).toContain('url(');

    chart.remove();
    harness.restore();
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    try {
      chart = document.createElement('mc-tree-chart') as MCTreeChart;
      chart.config = { data, width: 640, height: 380, renderer: 'webgl', animate: false };
      document.body.appendChild(chart);
      expect(chart.activeRenderer).toBe('svg');
      expect(chart.shadowRoot!.querySelectorAll('.mc-tree-node')).toHaveLength(5);
    } finally {
      getContext.mockRestore();
    }
  });

  it('supports collapseAll, shallowest branch expand, expandAll, and resetExpansion on a 10,000-node WebGL tree', () => {
    const nodes: TreeNode[] = Array.from({ length: 10000 }, (_, i) => ({
      name: i === 0 ? 'Organization' : i <= 5 ? `Division ${i}` : `Node ${i}`,
      value: 10 + (i % 50),
      children: []
    }));
    for (let i = 1; i < nodes.length; i++) {
      nodes[Math.floor((i - 1) / 5)].children!.push(nodes[i]);
    }

    chart.config = {
      ...chart.config,
      data: nodes[0],
      layout: 'radial',
      initialTreeDepth: -1,
      nodeSize: 4,
      linkWidth: 0.6,
      enableLabels: false,
      animate: false,
      renderer: 'webgl'
    };

    expect(chart.activeRenderer).toBe('webgl');
    expect(chart.getCollapsedPaths()).toEqual([]);
    expect(model().nodes).toHaveLength(10000);
    expect(chart.shadowRoot!.querySelectorAll('.mc-tree-node, .mc-tree-link')).toHaveLength(0);

    // Collapse all branches below root -> 6 visible nodes (root + 5 divisions)
    chart.collapseAll();
    expect(model().nodes).toHaveLength(6);
    const collapsed = chart.getCollapsedPaths();
    expect(collapsed.length).toBeGreaterThan(0);

    // Expanding shallowest collapsed branch reveals Division 1's 5 children (11 visible nodes)
    const nextBranch = collapsed.reduce(
      (best, key) => (key.split('/').length < best.split('/').length ? key : best),
      collapsed[0]
    );
    expect(nextBranch).toBe('Organization/Division 1');
    chart.expandNode(nextBranch);
    expect(model().nodes).toHaveLength(11);

    // Expand all restores all 10,000 nodes
    chart.expandAll();
    expect(chart.getCollapsedPaths()).toEqual([]);
    expect(model().nodes).toHaveLength(10000);

    // Collapse again, then resetExpansion restores initialTreeDepth (-1)
    chart.collapseAll();
    expect(model().nodes).toHaveLength(6);
    chart.resetExpansion();
    expect(model().nodes).toHaveLength(10000);
  });
});
