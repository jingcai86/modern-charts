import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MCTreeChart,
  configureChartFeatures,
  extractChartCsvData,
  registerModernCharts,
  type ChartEventPayload,
  type TooltipPayload,
  type TreeNode,
  type TreeToggleDetail
} from '../src/index';
import { TREE_CHART_ENTRY } from '../apps/studio/catalog/charts/tree';
import { renderChartDetailPage } from '../apps/studio/pages/chart-detail/index';
import { SAMPLE_TREE_DATA } from '../apps/testbed/fixtures/sample-data';

registerModernCharts();

const ORG_DATA: TreeNode = {
  name: 'Acme',
  children: [
    {
      name: 'Engineering',
      children: [
        {
          name: 'Platform',
          children: [
            { name: 'Runtime', value: 12 },
            { name: 'Storage', value: 8 }
          ]
        },
        { name: 'Web', value: 15 }
      ]
    },
    {
      name: 'Design',
      children: [
        { name: 'Systems' },
        { name: 'Research' }
      ]
    }
  ]
};

function createTreeChart(config: Record<string, any> = {}): MCTreeChart {
  const el = document.createElement('mc-tree-chart') as MCTreeChart;
  document.body.appendChild(el);
  el.config = {
    data: ORG_DATA,
    width: 680,
    height: 420,
    animate: false,
    ...config
  };
  return el;
}

describe('<mc-tree-chart> Apache ECharts-style Tree chart (Issue #203)', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    configureChartFeatures({
      selection: true,
      tooltip: true,
      chartState: true,
      csvExport: true,
      zoom: true
    });
  });

  it('renders nested hierarchy nodes, parent-child links, labels, and branch legends', () => {
    const chart = createTreeChart({ initialTreeDepth: -1 });
    const nodes = chart.shadowRoot?.querySelectorAll<SVGCircleElement>('.mc-tree-node');
    const links = chart.shadowRoot?.querySelectorAll<SVGPathElement>('.mc-tree-link');
    const labels = chart.shadowRoot?.querySelectorAll('.mc-label[data-label-type="node"]');
    const legends = chart.shadowRoot?.querySelectorAll('.mc-legend-item');

    // Acme + Engineering + Platform + Runtime + Storage + Web + Design + Systems + Research = 9 nodes, 8 links
    expect(nodes?.length).toBe(9);
    expect(links?.length).toBe(8);
    expect(labels?.length).toBe(9);
    expect(legends?.length).toBe(2); // Engineering, Design

    // Verify default layers match schema
    expect(chart.defaultLayers).toEqual(['links', 'nodes', 'labels', 'legends']);
  });

  it('renders hierarchies that omit numeric values completely (e.g. file trees)', () => {
    const fileTree: TreeNode = {
      name: 'src',
      children: [
        { name: 'core', children: [{ name: 'index.ts' }, { name: 'index.ts' }] },
        { name: 'charts', children: [{ name: 'tree.ts' }] }
      ]
    };
    const chart = createTreeChart({ data: fileTree, initialTreeDepth: -1 });
    const nodes = chart.shadowRoot?.querySelectorAll<SVGCircleElement>('.mc-tree-node');
    expect(nodes?.length).toBe(6);

    // Duplicate sibling names receive unique disambiguated IDs
    const ids = Array.from(nodes ?? []).map((n) => n.getAttribute('data-node-id'));
    expect(new Set(ids).size).toBe(6);
  });

  it('keeps path separator and duplicate sibling names distinct during layout and collapse', () => {
    const chart = createTreeChart({
      initialTreeDepth: -1,
      data: {
        name: 'Root',
        children: [
          { name: 'Team', children: [{ name: 'Nested', children: [{ name: 'Nested leaf' }] }] },
          { name: 'Team', children: [{ name: 'Duplicate leaf' }] },
          { name: 'Team#2', children: [{ name: 'Literal suffix leaf' }] },
          { name: 'Team/Nested', children: [{ name: 'Literal slash leaf' }] }
        ]
      }
    });
    const nodes = chart.shadowRoot!.querySelectorAll('.mc-tree-node');
    const ids = [...nodes].map(node => node.getAttribute('data-node-id'));
    expect(new Set(ids).size).toBe(nodes.length);

    chart.collapseNode(['Root', 'Team#2']);
    expect(chart.shadowRoot!.querySelector('.mc-tree-node[data-name="Literal suffix leaf"]')).toBeNull();
    expect(chart.shadowRoot!.querySelector('.mc-tree-node[data-name="Duplicate leaf"]')).not.toBeNull();

    chart.collapseNode(['Root', 'Team/Nested']);
    expect(chart.shadowRoot!.querySelector('.mc-tree-node[data-name="Literal slash leaf"]')).toBeNull();
    expect(chart.shadowRoot!.querySelector('.mc-tree-node[data-name="Nested leaf"]')).not.toBeNull();

    chart.expandNode(['Root', 'Team#2']);
    expect(chart.shadowRoot!.querySelector('.mc-tree-node[data-name="Literal suffix leaf"]')).not.toBeNull();
  });

  it('supports horizontal (LR/RL), vertical (TB/BT), and radial layouts', () => {
    const chart = createTreeChart({ initialTreeDepth: -1, layout: 'horizontal', orient: 'LR' });
    const getNode = (name: string) =>
      chart.shadowRoot?.querySelector<SVGCircleElement>(`.mc-tree-node[data-name="${name}"]`);

    // Horizontal LR: root X < depth-1 X < depth-2 X < depth-3 X
    const rootLr = Number(getNode('Acme')?.getAttribute('cx'));
    const engLr = Number(getNode('Engineering')?.getAttribute('cx'));
    const platLr = Number(getNode('Platform')?.getAttribute('cx'));
    const runLr = Number(getNode('Runtime')?.getAttribute('cx'));
    expect(rootLr).toBeLessThan(engLr);
    expect(engLr).toBeLessThan(platLr);
    expect(platLr).toBeLessThan(runLr);

    // Horizontal RL: reverses horizontal progression
    chart.config = { ...chart.config, layout: 'horizontal', orient: 'RL' };
    expect(Number(getNode('Acme')?.getAttribute('cx'))).toBeGreaterThan(
      Number(getNode('Engineering')?.getAttribute('cx'))
    );

    // Vertical TB: root Y < depth-1 Y < depth-2 Y < depth-3 Y
    chart.config = { ...chart.config, layout: 'vertical', orient: 'TB' };
    const rootTb = Number(getNode('Acme')?.getAttribute('cy'));
    const engTb = Number(getNode('Engineering')?.getAttribute('cy'));
    const platTb = Number(getNode('Platform')?.getAttribute('cy'));
    const runTb = Number(getNode('Runtime')?.getAttribute('cy'));
    expect(rootTb).toBeLessThan(engTb);
    expect(engTb).toBeLessThan(platTb);
    expect(platTb).toBeLessThan(runTb);

    // Vertical BT: reverses vertical progression
    chart.config = { ...chart.config, layout: 'vertical', orient: 'BT' };
    expect(Number(getNode('Acme')?.getAttribute('cy'))).toBeGreaterThan(
      Number(getNode('Engineering')?.getAttribute('cy'))
    );

    // Radial: root at center, children spread at increasing radial distances
    chart.config = { ...chart.config, layout: 'radial' };
    const rootX = Number(getNode('Acme')?.getAttribute('cx'));
    const rootY = Number(getNode('Acme')?.getAttribute('cy'));
    const engDist = Math.hypot(
      Number(getNode('Engineering')?.getAttribute('cx')) - rootX,
      Number(getNode('Engineering')?.getAttribute('cy')) - rootY
    );
    const runDist = Math.hypot(
      Number(getNode('Runtime')?.getAttribute('cx')) - rootX,
      Number(getNode('Runtime')?.getAttribute('cy')) - rootY
    );
    expect(engDist).toBeGreaterThan(10);
    expect(runDist).toBeGreaterThan(engDist);
  });

  it('supports curved and polyline edge shapes across layouts', () => {
    const chart = createTreeChart({
      initialTreeDepth: -1,
      layout: 'horizontal',
      edgeShape: 'curve'
    });
    const curveD = chart.shadowRoot
      ?.querySelector('.mc-tree-link')
      ?.getAttribute('d') ?? '';
    expect(curveD).toContain(' C ');

    chart.config = { ...chart.config, edgeShape: 'polyline' };
    const polyD = chart.shadowRoot
      ?.querySelector('.mc-tree-link')
      ?.getAttribute('d') ?? '';
    expect(polyD).toContain(' L ');
    expect(polyD).not.toContain(' C ');

    // Radial polyline uses SVG arc segments for non-root links
    chart.config = { ...chart.config, layout: 'radial', edgeShape: 'polyline' };
    const radialLinkDs = Array.from(
      chart.shadowRoot?.querySelectorAll('.mc-tree-link') ?? []
    ).map((el) => el.getAttribute('d') ?? '');
    expect(radialLinkDs.some((d) => d.includes(' A '))).toBe(true);
  });

  it('formats collapsed child counts for the chart locale', () => {
    const chart = createTreeChart({ initialTreeDepth: 2 });
    const displayedLabels = () => Array.from(
      chart.shadowRoot!.querySelectorAll('.mc-label[data-label-type="node"]'),
      (label) => label.textContent
    );
    expect(displayedLabels()).toContain('Platform (+2)');

    chart.config = { ...chart.config, i18n: { locale: 'ar-EG', direction: 'rtl' } };
    expect(displayedLabels()).toContain('Platform (+٢)');
    expect(displayedLabels()).toContain('Engineering');
  });

  it('honors initialTreeDepth and per-node collapsed flags', () => {
    // Default initialTreeDepth = 2 -> Platform (depth 2) is collapsed so Runtime & Storage are hidden
    const chart = createTreeChart({ initialTreeDepth: 2 });
    expect(chart.shadowRoot?.querySelectorAll('.mc-tree-node').length).toBe(7);
    const platform = chart.shadowRoot?.querySelector<SVGCircleElement>(
      '.mc-tree-node[data-name="Platform"]'
    );
    expect(platform?.getAttribute('data-collapsed')).toBe('true');
    expect(platform?.getAttribute('aria-expanded')).toBe('false');

    // Depth 1 collapses both Engineering and Design
    chart.config = { ...chart.config, initialTreeDepth: 1 };
    expect(chart.shadowRoot?.querySelectorAll('.mc-tree-node').length).toBe(3);

    // Depth 0 shows root only
    chart.config = { ...chart.config, initialTreeDepth: 0 };
    expect(chart.shadowRoot?.querySelectorAll('.mc-tree-node').length).toBe(1);

    // Per-node `collapsed: true` overrides expansion even with initialTreeDepth: -1
    const withCollapsed: TreeNode = {
      name: 'Acme',
      children: [
        { name: 'Engineering', collapsed: true, children: [{ name: 'Web' }] },
        { name: 'Design', children: [{ name: 'Systems' }] }
      ]
    };
    chart.config = { ...chart.config, data: withCollapsed, initialTreeDepth: -1 };
    expect(chart.shadowRoot?.querySelectorAll('.mc-tree-node').length).toBe(4);
    expect(
      chart.shadowRoot
        ?.querySelector('.mc-tree-node[data-name="Engineering"]')
        ?.getAttribute('data-collapsed')
    ).toBe('true');
  });

  it('expands and collapses branches on click and keyboard activation and dispatches mc-tree-toggle', () => {
    const chart = createTreeChart({ initialTreeDepth: 2 });
    const toggles: TreeToggleDetail[] = [];
    chart.addEventListener('mc-tree-toggle', (e) => {
      toggles.push((e as CustomEvent<TreeToggleDetail>).detail);
    });

    const platform = chart.shadowRoot?.querySelector<SVGCircleElement>(
      '.mc-tree-node[data-name="Platform"]'
    )!;
    expect(platform.getAttribute('aria-expanded')).toBe('false');

    // Click to expand Platform
    platform.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(chart.shadowRoot?.querySelectorAll('.mc-tree-node').length).toBe(9);
    expect(toggles).toHaveLength(1);
    expect(toggles[0]).toMatchObject({
      name: 'Platform',
      collapsed: false,
      depth: 2,
      childCount: 2
    });

    const expandedPlatform = chart.shadowRoot?.querySelector<SVGCircleElement>(
      '.mc-tree-node[data-name="Platform"]'
    )!;
    expect(expandedPlatform.getAttribute('aria-expanded')).toBe('true');

    // Keyboard Enter collapses Platform again
    expandedPlatform.focus();
    expandedPlatform.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
    );
    const collapsedPlatform = chart.shadowRoot?.querySelector<SVGCircleElement>(
      '.mc-tree-node[data-name="Platform"]'
    );
    expect(chart.shadowRoot?.activeElement).toBe(collapsedPlatform);
    expect(chart.shadowRoot?.querySelectorAll('.mc-tree-node').length).toBe(7);
    expect(toggles).toHaveLength(2);
    expect(toggles[1].collapsed).toBe(true);
  });

  it('supports programmatic expand/collapse APIs and respects expandAndCollapse: false', () => {
    const chart = createTreeChart({ initialTreeDepth: 2 });
    expect(chart.getCollapsedPaths()).toEqual(['Acme/Engineering/Platform']);

    chart.expandNode('Platform');
    expect(chart.shadowRoot?.querySelectorAll('.mc-tree-node').length).toBe(9);
    expect(chart.getCollapsedPaths()).toEqual([]);

    chart.collapseNode(['Acme', 'Engineering']);
    expect(chart.shadowRoot?.querySelectorAll('.mc-tree-node').length).toBe(5);

    chart.expandAll();
    expect(chart.shadowRoot?.querySelectorAll('.mc-tree-node').length).toBe(9);

    chart.collapseAll();
    expect(chart.shadowRoot?.querySelectorAll('.mc-tree-node').length).toBe(3);

    chart.resetExpansion();
    expect(chart.shadowRoot?.querySelectorAll('.mc-tree-node').length).toBe(7);

    // When expandAndCollapse is false, clicks do not collapse/expand
    chart.config = { ...chart.config, expandAndCollapse: false };
    const platform = chart.shadowRoot?.querySelector<SVGCircleElement>(
      '.mc-tree-node[data-name="Platform"]'
    )!;
    expect(platform.hasAttribute('aria-expanded')).toBe(false);
    platform.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(chart.shadowRoot?.querySelectorAll('.mc-tree-node').length).toBe(7);
  });

  it('integrates shared themes, tooltips, focusMode highlighting, and unified node/link events', () => {
    const events: ChartEventPayload[] = [];
    const tooltips: TooltipPayload[] = [];
    const chart = createTreeChart({
      initialTreeDepth: -1,
      themeMode: 'dark',
      palette: 'material',
      focusMode: 'ancestor'
    });

    chart.on('treeNode:click', (ev) => events.push(ev));
    chart.on('treeLink:mouseenter', (ev) => events.push(ev));
    chart.addEventListener('mc-tooltip-show', (e) => {
      tooltips.push((e as CustomEvent<TooltipPayload>).detail);
    });

    const runtime = chart.shadowRoot?.querySelector<SVGCircleElement>(
      '.mc-tree-node[data-name="Runtime"]'
    )!;

    // Hover triggers focus highlighting (ancestor path active, unrelated branch dimmed) and tooltip
    runtime.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 200, clientY: 120 })
    );
    expect(tooltips.length).toBeGreaterThanOrEqual(1);
    expect(tooltips[0].title).toBe('Acme › Engineering › Platform › Runtime');
    expect(tooltips[0].value).toBe(12);

    const design = chart.shadowRoot?.querySelector<SVGCircleElement>(
      '.mc-tree-node[data-name="Design"]'
    )!;
    expect(runtime.getAttribute('data-focus-state')).toBe('active');
    expect(design.getAttribute('data-focus-state')).toBe('dimmed');

    runtime.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
    expect(design.hasAttribute('data-focus-state')).toBe(false);

    // Click fires unified treeNode:click event
    runtime.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(events.some((e) => e.target === 'treeNode' && e.type === 'click')).toBe(
      true
    );

    // Link hover emits tooltip & treeLink:mouseenter
    const link = chart.shadowRoot?.querySelector<SVGPathElement>('.mc-tree-link')!;
    link.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 150, clientY: 100 })
    );
    expect(tooltips.length).toBeGreaterThanOrEqual(2);
    expect(events.some((e) => e.target === 'treeLink')).toBe(true);
  });

  it('supports selectable mode without collapsing branches, custom nodeAriaLabel, and CSV export', () => {
    const onSelect = vi.fn();
    const chart = createTreeChart({
      initialTreeDepth: 2,
      selectable: true,
      selectionMode: 'single',
      onSelectionChange: onSelect,
      nodeAriaLabel: (item: { datum: Record<string, any> }) => `Node ${item.datum.name}`
    });

    const platform = chart.shadowRoot?.querySelector<SVGCircleElement>(
      '.mc-tree-node[data-name="Platform"]'
    )!;
    expect(platform.getAttribute('aria-label')).toBe('Node Platform');
    expect(platform.getAttribute('aria-roledescription')).toBe('tree node');

    platform.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(chart.selectedItems[0]?.id).toBe('Acme/Engineering/Platform');
    // Branch stayed collapsed while selecting
    expect(chart.shadowRoot?.querySelectorAll('.mc-tree-node').length).toBe(7);

    // CSV export extracts hierarchy rows
    const csv = extractChartCsvData('tree', ORG_DATA);
    expect(csv.defaultColumns).toEqual(['name', 'parent', 'depth', 'value', 'path']);
    expect(csv.rows.length).toBe(9);
    expect(csv.rows[0]).toMatchObject({ name: 'Acme', depth: 0 });
  });

  it('handles empty data, single-node trees, and non-interactive mode gracefully', () => {
    const chart = createTreeChart({ data: { name: '', children: [] } });
    expect(chart.chartState).toBe('empty');

    chart.config = {
      ...chart.config,
      data: { name: 'Solo' },
      isInteractive: false
    };
    expect(chart.chartState).toBe('ready');
    const nodes = chart.shadowRoot?.querySelectorAll<SVGCircleElement>('.mc-tree-node');
    expect(nodes?.length).toBe(1);
    expect(nodes?.[0].hasAttribute('tabindex')).toBe(false);
  });

  it('Studio Tree example demonstrates changing layout and expanding a branch', () => {
    const root = document.createElement('div');
    document.body.appendChild(root);

    const chart = renderChartDetailPage(root, TREE_CHART_ENTRY) as MCTreeChart;
    expect(chart.tagName.toLowerCase()).toBe('mc-tree-chart');
    expect(chart.layout).toBe('horizontal');

    const initialCount =
      chart.shadowRoot?.querySelectorAll('.mc-tree-node').length ?? 0;
    expect(chart.getCollapsedPaths().length).toBeGreaterThan(0);

    // Changing layout through Attributes & Config also updates the toolbar.
    const layout = root.querySelector<HTMLSelectElement>('[data-config-path="layout"] select')!;
    layout.value = 'vertical';
    layout.dispatchEvent(new Event('change', { bubbles: true }));
    expect(chart.layout).toBe('vertical');
    expect(root.querySelector('[data-tree-layout="vertical"]')?.getAttribute('aria-pressed')).toBe('true');
    expect(root.querySelector('[data-tree-layout="horizontal"]')?.getAttribute('aria-pressed')).toBe('false');

    // Change layout to radial via Studio layout button
    const radialBtn = root.querySelector<HTMLButtonElement>(
      '[data-tree-layout="radial"]'
    )!;
    radialBtn.click();
    expect(chart.layout).toBe('radial');
    expect(radialBtn.getAttribute('aria-pressed')).toBe('true');

    // Expand a collapsed branch via Studio expand button
    const expandBtn = root.querySelector<HTMLButtonElement>(
      '#btn-tree-expand-branch'
    )!;
    expandBtn.click();
    const expandedCount =
      chart.shadowRoot?.querySelectorAll('.mc-tree-node').length ?? 0;
    expect(expandedCount).toBeGreaterThan(initialCount);

    // Verify SAMPLE_TREE_DATA has multi-level structure
    expect(SAMPLE_TREE_DATA.children?.length).toBeGreaterThanOrEqual(3);
  });

  it('animates branch expand/collapse and layout switches smoothly when animate is enabled', () => {
    const chart = createTreeChart({
      initialTreeDepth: 2,
      animate: true,
      motionConfig: { enabled: true, duration: 180 }
    });
    const initialNodes = chart.shadowRoot?.querySelectorAll('.mc-tree-node').length;
    expect(initialNodes).toBe(7);

    // Expanding a branch triggers keyed enter/update transitions
    chart.expandNode('Platform');
    expect(chart.shadowRoot?.querySelectorAll('.mc-tree-node').length).toBe(9);
    const animatedNodes = chart.shadowRoot?.querySelectorAll(
      '.mc-tree-node[data-animated="true"]'
    );
    expect(animatedNodes?.length).toBeGreaterThan(0);

    // Switching layout triggers smooth morph transitions
    chart.config = { ...chart.config, layout: 'vertical' };
    expect(chart.shadowRoot?.querySelectorAll('.mc-tree-node').length).toBe(9);

    // Collapsing triggers keyed exit transitions
    chart.collapseNode('Platform');
    const exiting = chart.shadowRoot?.querySelectorAll(
      '[data-item-transition="exit"]'
    );
    expect(exiting?.length).toBeGreaterThan(0);
  });
});
