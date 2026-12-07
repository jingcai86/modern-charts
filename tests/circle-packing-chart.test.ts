import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  configureChartFeatures,
  registerModernCharts,
  type ChartEventPayload,
  type HierarchyNode,
  type MCCirclePackingChart
} from '../src/index';
import {
  CIRCLE_PACKING_COMPONENT_REGISTRY,
  registerCirclePackingChart
} from '../src/entries/circle-packing';
import { CIRCLE_PACKING_CHART_ENTRY } from '../apps/studio/catalog/charts/circle-packing';
import {
  generateRandomDataForChart,
  SAMPLE_CIRCLE_PACKING_DATA
} from '../apps/testbed/fixtures/sample-data';
import {
  BOOTSTRAP_DEFAULTS,
  formatBootstrap,
  parseBootstrap
} from '../apps/studio/utils/bootstrap-code';

const PACK_DATA: HierarchyNode = {
  name: 'Workspace',
  children: [
    {
      name: 'Core',
      children: [
        { name: 'Engine', value: 400 },
        { name: 'Scales', value: 200 },
        { name: 'TinyUtil', value: 12 }
      ]
    },
    {
      name: 'Charts',
      children: [
        {
          name: 'Hierarchy',
          children: [
            { name: 'CirclePack', value: 260 },
            { name: 'Sunburst', value: 180 }
          ]
        },
        {
          name: 'Cartesian',
          children: [
            { name: 'Bar', value: 220 },
            { name: 'Line', value: 190 }
          ]
        }
      ]
    }
  ]
};

describe('<mc-circle-packing-chart> (Issue #211)', () => {
  beforeEach(async () => {
    document.body.innerHTML = '';
    await registerModernCharts({
      features: {
        tooltip: true,
        chartState: true,
        csvExport: false,
        selection: false,
        zoom: false
      }
    });
  });

  afterEach(async () => {
    document.body.innerHTML = '';
    await configureChartFeatures({
      features: {
        tooltip: true,
        chartState: true,
        csvExport: false,
        selection: false,
        zoom: false
      }
    });
  });

  it('encloses every child circle inside its parent circle and sizes leaf circles by value', () => {
    const chart = document.createElement(
      'mc-circle-packing-chart'
    ) as MCCirclePackingChart;
    chart.config = {
      data: PACK_DATA,
      width: 640,
      height: 480,
      padding: 4,
      animate: false
    };
    document.body.appendChild(chart);

    expect(chart.chartType).toBe('circle-packing');
    expect(chart.defaultLayers).toEqual(['circles', 'labels', 'legends']);

    const nodes = Array.from(
      chart.shadowRoot!.querySelectorAll<SVGCircleElement>(
        '.mc-circle-packing-node'
      )
    );
    expect(nodes.length).toBeGreaterThan(7);

    const byPath = new Map(
      nodes.map((el) => [
        el.getAttribute('data-path')!,
        {
          cx: Number(el.getAttribute('cx')),
          cy: Number(el.getAttribute('cy')),
          r: Number(el.getAttribute('r')),
          depth: Number(el.getAttribute('data-depth')),
          kind: el.getAttribute('data-kind')
        }
      ])
    );

    // Every child circle is geometrically enclosed by its parent circle
    const parentChildPairs: Array<[string, string]> = [
      ['Core', 'Core/Engine'],
      ['Core', 'Core/Scales'],
      ['Core', 'Core/TinyUtil'],
      ['Charts', 'Charts/Hierarchy'],
      ['Charts', 'Charts/Cartesian'],
      ['Charts/Hierarchy', 'Charts/Hierarchy/CirclePack'],
      ['Charts/Hierarchy', 'Charts/Hierarchy/Sunburst'],
      ['Charts/Cartesian', 'Charts/Cartesian/Bar'],
      ['Charts/Cartesian', 'Charts/Cartesian/Line']
    ];

    for (const [parentPath, childPath] of parentChildPairs) {
      const p = byPath.get(parentPath)!;
      const c = byPath.get(childPath)!;
      expect(p, parentPath).toBeDefined();
      expect(c, childPath).toBeDefined();
      const dist = Math.hypot(c.cx - p.cx, c.cy - p.cy);
      expect(dist + c.r, `${childPath} inside ${parentPath}`).toBeLessThanOrEqual(
        p.r + 0.5
      );
    }

    // Larger leaf values produce strictly larger circle radii
    expect(byPath.get('Core/Engine')!.r).toBeGreaterThan(
      byPath.get('Core/Scales')!.r
    );
    expect(byPath.get('Core/Scales')!.r).toBeGreaterThan(
      byPath.get('Core/TinyUtil')!.r
    );

    // Parents paint before children (ascending depth in DOM order)
    const depths = nodes.map((el) => Number(el.getAttribute('data-depth')));
    for (let i = 1; i < depths.length; i++) {
      expect(depths[i]).toBeGreaterThanOrEqual(depths[i - 1]);
    }
  });

  it('respects padding, depth-based styling, colorBy modes, and leavesOnly', () => {
    const chart = document.createElement(
      'mc-circle-packing-chart'
    ) as MCCirclePackingChart;
    chart.config = {
      data: PACK_DATA,
      width: 600,
      height: 460,
      padding: 2,
      colorBy: 'branch',
      animate: false
    };
    document.body.appendChild(chart);

    const engineTightR = Number(
      chart.shadowRoot!.querySelector(
        '.mc-circle-packing-node[data-path="Core/Engine"]'
      )!.getAttribute('r')
    );

    // Depth-varying opacity: group circles have translucent fill & crisp borders, leaves have higher opacity
    const coreGroup = chart.shadowRoot!.querySelector<SVGCircleElement>(
      '.mc-circle-packing-group[data-path="Core"]'
    )!;
    const hierarchyGroup = chart.shadowRoot!.querySelector<SVGCircleElement>(
      '.mc-circle-packing-group[data-path="Charts/Hierarchy"]'
    )!;
    const engineLeaf = chart.shadowRoot!.querySelector<SVGCircleElement>(
      '.mc-circle-packing-leaf[data-path="Core/Engine"]'
    )!;

    expect(Number(coreGroup.getAttribute('fill-opacity'))).toBeLessThan(
      Number(hierarchyGroup.getAttribute('fill-opacity'))
    );
    expect(Number(hierarchyGroup.getAttribute('fill-opacity'))).toBeLessThan(
      Number(engineLeaf.getAttribute('fill-opacity'))
    );
    expect(coreGroup.getAttribute('stroke')).toBe(coreGroup.getAttribute('fill'));
    expect(engineLeaf.getAttribute('fill')).toBe(coreGroup.getAttribute('fill'));

    // Increasing padding shrinks inner leaf radii cleanly
    chart.config = { ...chart.config, padding: 14 };
    const enginePaddedR = Number(
      chart.shadowRoot!.querySelector(
        '.mc-circle-packing-node[data-path="Core/Engine"]'
      )!.getAttribute('r')
    );
    expect(enginePaddedR).toBeLessThan(engineTightR);

    // colorBy: 'depth' gives same color to nodes at equal depth across different branches
    chart.config = { ...chart.config, padding: 4, colorBy: 'depth' };
    const coreDepthFill = chart.shadowRoot!.querySelector(
      '[data-path="Core"]'
    )!.getAttribute('fill');
    const chartsDepthFill = chart.shadowRoot!.querySelector(
      '[data-path="Charts"]'
    )!.getAttribute('fill');
    const engineDepthFill = chart.shadowRoot!.querySelector(
      '[data-path="Core/Engine"]'
    )!.getAttribute('fill');
    expect(coreDepthFill).toBe(chartsDepthFill);
    expect(engineDepthFill).not.toBe(coreDepthFill);

    const depthLegend = () => chart.shadowRoot!.querySelector('[data-legend-id="Depth 1"]');
    expect(depthLegend()?.textContent).toContain('Depth 1');
    chart.config = {
      ...chart.config,
      i18n: {
        locale: 'ar-EG',
        direction: 'rtl',
        messages: { circlePackingDepth: 'العمق {{depth}}' }
      }
    };
    expect(depthLegend()?.textContent).toContain('العمق ١');
    expect(chart.shadowRoot!.querySelector('[data-path="Core"]')!.getAttribute('fill')).toBe(coreDepthFill);

    // colorBy: 'node' assigns distinct colors per node
    chart.config = { ...chart.config, colorBy: 'node' };
    const engineNodeFill = chart.shadowRoot!.querySelector(
      '[data-path="Core/Engine"]'
    )!.getAttribute('fill');
    const scalesNodeFill = chart.shadowRoot!.querySelector(
      '[data-path="Core/Scales"]'
    )!.getAttribute('fill');
    expect(engineNodeFill).not.toBe(scalesNodeFill);

    // leavesOnly hides enclosing parent groups and renders only leaves
    chart.config = { ...chart.config, leavesOnly: true };
    expect(
      chart.shadowRoot!.querySelectorAll('.mc-circle-packing-group').length
    ).toBe(0);
    expect(
      chart.shadowRoot!.querySelectorAll('.mc-circle-packing-root-ring').length
    ).toBe(0);
    expect(
      chart.shadowRoot!.querySelectorAll('.mc-circle-packing-leaf').length
    ).toBe(7);
  });

  it('fits labels inside circles using minRadiusForLabel and enableLabels', () => {
    const chart = document.createElement(
      'mc-circle-packing-chart'
    ) as MCCirclePackingChart;
    chart.config = {
      data: PACK_DATA,
      width: 600,
      height: 460,
      padding: 4,
      minRadiusForLabel: 24,
      enableLabels: true,
      animate: false
    };
    document.body.appendChild(chart);

    const labelsLayer = chart.shadowRoot!.querySelector(
      'g[data-layer-name="labels"]'
    )!;
    const labelText = labelsLayer.textContent ?? '';
    expect(labelText).toContain('Engine');
    // TinyUtil has a very small radius and must not overflow with an unreadable label
    expect(labelText).not.toContain('TinyUtil');

    // Raising minRadiusForLabel hides labels for smaller circles
    const countAt24 = labelsLayer.querySelectorAll('.mc-label').length;
    chart.config = { ...chart.config, minRadiusForLabel: 200 };
    const countAt200 = chart.shadowRoot!.querySelectorAll(
      'g[data-layer-name="labels"] .mc-label'
    ).length;
    expect(countAt200).toBeLessThan(countAt24);
    expect(countAt200).toBe(0);

    // Disabling labels removes all rendered circle labels
    chart.config = { ...chart.config, minRadiusForLabel: 12, enableLabels: false };
    expect(
      chart.shadowRoot!.querySelectorAll('g[data-layer-name="labels"] .mc-label')
        .length
    ).toBe(0);
  });

  it('exposes the breadcrumb as a keyboard zoom-out control only while drilldown is interactive', () => {
    const chart = document.createElement('mc-circle-packing-chart') as MCCirclePackingChart;
    chart.config = {
      data: PACK_DATA,
      width: 640,
      height: 480,
      animate: false,
      i18n: { messages: { zoomOut: 'Zoom arrière' } }
    };
    document.body.appendChild(chart);
    chart.focusGroup(['Charts', 'Hierarchy']);

    const getBreadcrumb = () => chart.shadowRoot!.querySelector<SVGGElement>(
      '.mc-circle-packing-breadcrumb'
    )!;
    const breadcrumb = getBreadcrumb();
    expect(breadcrumb.getAttribute('role')).toBe('button');
    expect(breadcrumb.getAttribute('tabindex')).toBe('0');
    expect(breadcrumb.getAttribute('aria-label')).toBe('Zoom arrière: Workspace › Charts › Hierarchy');

    breadcrumb.focus();
    expect(chart.shadowRoot!.activeElement).toBe(breadcrumb);
    breadcrumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(chart.focusPath).toEqual(['Charts']);
    expect(chart.shadowRoot!.activeElement).toBe(getBreadcrumb());

    const spaceDown = new KeyboardEvent('keydown', { key: ' ', cancelable: true });
    getBreadcrumb().dispatchEvent(spaceDown);
    expect(spaceDown.defaultPrevented).toBe(true);
    expect(chart.focusPath).toEqual(['Charts']);
    getBreadcrumb().dispatchEvent(new KeyboardEvent('keyup', { key: ' ' }));
    expect(chart.focusPath).toEqual([]);
    expect(chart.shadowRoot!.activeElement?.classList.contains('mc-circle-packing-node')).toBe(true);

    chart.config = { ...chart.config, interactiveDrilldown: false };
    chart.focusGroup(['Charts']);
    const staticBreadcrumb = getBreadcrumb();
    expect(staticBreadcrumb.hasAttribute('role')).toBe(false);
    expect(staticBreadcrumb.hasAttribute('tabindex')).toBe(false);
    staticBreadcrumb.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(chart.focusPath).toEqual(['Charts']);
  });

  it('focuses a group on click (zooming in) and zooms back out via focused circle, breadcrumb, backdrop, and public API', () => {
    const chart = document.createElement(
      'mc-circle-packing-chart'
    ) as MCCirclePackingChart;
    chart.config = {
      data: PACK_DATA,
      width: 640,
      height: 480,
      padding: 4,
      interactiveDrilldown: true,
      animate: false
    };
    document.body.appendChild(chart);

    expect(chart.focusPath).toEqual([]);
    const chartsBeforeR = Number(
      chart.shadowRoot!.querySelector('[data-path="Charts"]')!.getAttribute('r')
    );

    // 1. Click 'Charts' group circle to zoom in
    chart.shadowRoot!.querySelector<SVGCircleElement>(
      '[data-path="Charts"]'
    )!.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(chart.focusPath).toEqual(['Charts']);
    const focusedCharts = chart.shadowRoot!.querySelector<SVGCircleElement>(
      '[data-path="Charts"]'
    )!;
    expect(focusedCharts.getAttribute('data-focused')).toBe('true');
    expect(Number(focusedCharts.getAttribute('r'))).toBeGreaterThan(
      chartsBeforeR
    );
    // Sibling branch 'Core' is outside the focused subtree
    expect(chart.shadowRoot!.querySelector('[data-path="Core"]')).toBeNull();
    // Breadcrumb pill displays full focus path
    const breadcrumb = chart.shadowRoot!.querySelector(
      '.mc-circle-packing-breadcrumb'
    )!;
    expect(breadcrumb).not.toBeNull();
    expect(breadcrumb.textContent).toContain('Workspace › Charts');

    // 2. Click nested 'Charts/Hierarchy' group to zoom deeper
    chart.shadowRoot!.querySelector<SVGCircleElement>(
      '[data-path="Charts/Hierarchy"]'
    )!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(chart.focusPath).toEqual(['Charts', 'Hierarchy']);
    expect(
      chart.shadowRoot!.querySelector('.mc-circle-packing-breadcrumb')!
        .textContent
    ).toContain('Workspace › Charts › Hierarchy');

    // 3. Click the currently focused group circle to zoom back out one level
    chart.shadowRoot!.querySelector<SVGCircleElement>(
      '[data-path="Charts/Hierarchy"][data-focused="true"]'
    )!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(chart.focusPath).toEqual(['Charts']);

    // 4. Click breadcrumb bar to zoom back out to root
    chart.shadowRoot!.querySelector<SVGGElement>(
      '.mc-circle-packing-breadcrumb'
    )!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(chart.focusPath).toEqual([]);
    expect(
      chart.shadowRoot!.querySelector('.mc-circle-packing-breadcrumb')
    ).toBeNull();
    expect(chart.shadowRoot!.querySelector('[data-path="Core"]')).not.toBeNull();

    // 5. Programmatic focusGroup, zoomOut, backdrop click, resetZoomFocus / resetDrilldown
    chart.focusGroup(['Charts', 'Hierarchy']);
    expect(chart.focusPath).toEqual(['Charts', 'Hierarchy']);
    chart.zoomOut();
    expect(chart.focusPath).toEqual(['Charts']);

    // Clicking empty backdrop zooms back out to root
    chart.shadowRoot!.querySelector<SVGRectElement>(
      '.mc-circle-packing-backdrop'
    )!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(chart.focusPath).toEqual([]);

    chart.focusPath = ['Core'];
    expect(chart.focusPath).toEqual(['Core']);
    chart.resetZoomFocus();
    expect(chart.focusPath).toEqual([]);

    chart.focusGroup(['Charts']);
    chart.resetDrilldown();
    expect(chart.focusPath).toEqual([]);

    // 6. interactiveDrilldown: false prevents click zooming
    chart.config = { ...chart.config, interactiveDrilldown: false };
    chart.shadowRoot!.querySelector<SVGCircleElement>(
      '[data-path="Charts"]'
    )!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(chart.focusPath).toEqual([]);
  });

  it('drills into the exact same-named group and keeps its identity after reordering by value', () => {
    const chart = document.createElement('mc-circle-packing-chart') as MCCirclePackingChart;
    const data: HierarchyNode = {
      name: 'Root',
      children: [
        { name: 'Team', children: [{ name: 'Design', value: 60 }] },
        {
          name: 'Team',
          children: [{ name: 'Platform', children: [{ name: 'Runtime', value: 40 }] }]
        },
        { name: 'Team#2', children: [{ name: 'Named suffix', value: 20 }] },
        { name: 'Team/Platform', children: [{ name: 'Named slash', value: 15 }] }
      ]
    };
    chart.config = { data, width: 640, height: 480, animate: false };
    document.body.appendChild(chart);

    const root = chart.shadowRoot!;
    const marks = root.querySelectorAll('.mc-circle-packing-node');
    expect(new Set([...marks].map(mark => mark.getAttribute('data-aria-id'))).size).toBe(marks.length);

    const teams = root.querySelectorAll('.mc-circle-packing-group[data-name="Team"]');
    const selectedKey = teams[1].getAttribute('data-path');
    teams[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(chart.focusPath).toEqual(['Team']);
    expect(root.querySelector('[data-focused="true"]')?.getAttribute('data-path')).toBe(selectedKey);
    expect(root.querySelector('.mc-circle-packing-node[data-name="Runtime"]')).not.toBeNull();
    expect(root.querySelector('.mc-circle-packing-node[data-name="Design"]')).toBeNull();

    root.querySelector('.mc-circle-packing-group[data-name="Platform"]')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(chart.focusPath).toEqual(['Team', 'Platform']);
    chart.zoomOut();
    expect(root.querySelector('[data-focused="true"]')?.getAttribute('data-path')).toBe(selectedKey);

    const [design, platform, ...otherTeams] = data.children!;
    chart.config = {
      ...chart.config,
      data: {
        ...data,
        children: [{ ...design, children: [{ name: 'Design', value: 5 }] }, platform, ...otherTeams]
      }
    };
    expect(root.querySelector('[data-focused="true"]')?.getAttribute('data-path')).toBe(selectedKey);
    expect(root.querySelector('.mc-circle-packing-node[data-name="Runtime"]')).not.toBeNull();
    chart.resetDrilldown();
    expect(chart.focusPath).toEqual([]);
    expect(root.querySelector('[data-focused="true"]')).toBeNull();
  });

  it('shows node path, depth, value, and percentage in tooltips and emits unified circlePackingNode events', () => {
    const chart = document.createElement(
      'mc-circle-packing-chart'
    ) as MCCirclePackingChart;
    const receivedEvents: ChartEventPayload[] = [];
    const tooltips: any[] = [];

    chart.addEventListener('mc-tooltip-show', (e) => {
      tooltips.push((e as CustomEvent).detail);
    });
    chart.on('circlePackingNode:click', (payload) => {
      receivedEvents.push(payload);
    });

    chart.config = {
      data: PACK_DATA,
      width: 600,
      height: 460,
      interactiveDrilldown: false,
      animate: false
    };
    document.body.appendChild(chart);

    const leaf = chart.shadowRoot!.querySelector<SVGCircleElement>(
      '[data-path="Charts/Hierarchy/CirclePack"]'
    )!;
    leaf.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 200, clientY: 180 })
    );

    expect(tooltips.length).toBeGreaterThan(0);
    const tip = tooltips[tooltips.length - 1];
    expect(tip.title).toBe('Workspace › Charts › Hierarchy › CirclePack');
    expect(tip.value).toBe(260);
    expect(tip.formattedValue).toContain('260');
    expect(tip.formattedValue).toContain('%');
    expect(tip.datum.pathNames).toEqual(['Charts', 'Hierarchy', 'CirclePack']);
    expect(tip.datum.depth).toBe(3);
    expect(tip.datum.hasChildren).toBe(false);

    leaf.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(receivedEvents).toHaveLength(1);
    expect(receivedEvents[0].target).toBe('circlePackingNode');
    expect(receivedEvents[0].category).toBe('item');
    expect(receivedEvents[0].data.pathNames).toEqual([
      'Charts',
      'Hierarchy',
      'CirclePack'
    ]);
    expect(receivedEvents[0].data.breadcrumb).toBe(
      'Workspace › Charts › Hierarchy › CirclePack'
    );
    expect(receivedEvents[0].data.depth).toBe(3);
    expect(receivedEvents[0].data.value).toBe(260);
    expect(receivedEvents[0].data.hasChildren).toBe(false);
  });

  it('decorates ARIA roles/labels, supports nodeAriaLabel, and selects without zooming when selection is enabled', async () => {
    await registerCirclePackingChart({ features: { selection: true } });
    expect(Object.keys(CIRCLE_PACKING_COMPONENT_REGISTRY)).toContain(
      'mc-circle-packing-chart'
    );

    const chart = document.createElement(
      'mc-circle-packing-chart'
    ) as MCCirclePackingChart;
    chart.config = {
      data: PACK_DATA,
      width: 600,
      height: 460,
      animate: false,
      interactiveDrilldown: true,
      selection: { enabled: true, mode: 'single' }
    };
    document.body.appendChild(chart);

    const groupEl = chart.shadowRoot!.querySelector<SVGCircleElement>(
      '[data-path="Charts"]'
    )!;
    expect(groupEl.getAttribute('aria-roledescription')).toBe('packed circle');
    expect(groupEl.getAttribute('aria-label')).toContain('Workspace › Charts');
    expect(groupEl.getAttribute('aria-label')).toContain('850');

    // Clicking a group while selection is active selects it without triggering zoom drilldown
    groupEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(chart.selectedIds).toEqual(['Charts']);
    expect(chart.focusPath).toEqual([]);

    // Custom nodeAriaLabel override
    chart.config = {
      ...chart.config,
      nodeAriaLabel: (item) => `Circle ${item.datum.name} = ${item.value}`
    };
    const updatedGroup = chart.shadowRoot!.querySelector<SVGCircleElement>(
      '[data-path="Charts"]'
    )!;
    expect(updatedGroup.getAttribute('aria-label')).toBe('Circle Charts = 850');
  });

  it('exports full hierarchy or leaves-only CSV when features.csvExport is enabled', async () => {
    await registerCirclePackingChart({ features: { csvExport: true } });

    const chart = document.createElement(
      'mc-circle-packing-chart'
    ) as MCCirclePackingChart;
    chart.config = {
      data: PACK_DATA,
      width: 560,
      height: 420,
      animate: false
    };
    document.body.appendChild(chart);

    const fullCsv = chart.toCsv();
    expect(fullCsv).toContain('name,parent,depth,value,path');
    expect(fullCsv).toContain('Workspace,,0,1462,Workspace');
    expect(fullCsv).toContain(
      'CirclePack,Hierarchy,3,260,Workspace / Charts / Hierarchy / CirclePack'
    );

    chart.config = { ...chart.config, leavesOnly: true };
    const leavesCsv = chart.toCsv();
    expect(leavesCsv).not.toContain('Workspace,,0');
    expect(leavesCsv).toContain('CirclePack,Hierarchy,3,260');
  });

  it('renders valid circles when another leaf has a non-finite value', () => {
    const chart = document.createElement('mc-circle-packing-chart') as MCCirclePackingChart;
    chart.config = {
      data: {
        name: 'Root',
        children: [
          { name: 'Valid', value: 10 },
          { name: 'Infinite', value: Infinity },
          { name: 'Not a number', value: NaN },
          { name: 'Zero', value: 0 }
        ]
      },
      width: 640,
      height: 480,
      animate: false
    };
    document.body.appendChild(chart);

    expect(chart.chartState).toBe('ready');
    const marks = [...chart.shadowRoot!.querySelectorAll('.mc-circle-packing-node')];
    expect(marks.map(mark => mark.getAttribute('data-name'))).toEqual(['Valid']);
    const radius = Number(marks[0].getAttribute('r'));
    expect(Number.isFinite(radius) && radius > 0).toBe(true);
  });

  it('animates circle transitions smoothly during focus zoom and handles empty & single-node data', () => {
    const chart = document.createElement(
      'mc-circle-packing-chart'
    ) as MCCirclePackingChart;
    chart.config = {
      data: PACK_DATA,
      width: 600,
      height: 460,
      animate: true,
      animation: { duration: 240 }
    };
    document.body.appendChild(chart);

    chart.focusGroup(['Charts']);
    const transitioning = chart.shadowRoot!.querySelectorAll(
      '.mc-circle-packing-node[data-item-transition="update"]'
    );
    expect(transitioning.length).toBeGreaterThan(0);

    // Empty hierarchy triggers empty chart state
    chart.config = {
      data: { name: 'Empty', children: [] },
      width: 500,
      height: 360,
      animate: false
    };
    expect(chart.chartState).toBe('empty');

    // Single leaf root renders cleanly
    chart.config = {
      data: { name: 'Solo', value: 125 },
      width: 500,
      height: 360,
      animate: false
    };
    expect(chart.chartState).toBe('ready');
    const soloNodes = chart.shadowRoot!.querySelectorAll(
      '.mc-circle-packing-node'
    );
    expect(soloNodes.length).toBe(1);
    expect(soloNodes[0].getAttribute('data-name')).toBe('Solo');
  });

  it('integrates with Studio catalog, 4-level sample data, randomizer, and hyphenated subpath bootstrap parser', () => {
    expect(CIRCLE_PACKING_CHART_ENTRY.id).toBe('circle-packing');
    expect(CIRCLE_PACKING_CHART_ENTRY.tagName).toBe('mc-circle-packing-chart');

    // Verify SAMPLE_CIRCLE_PACKING_DATA has 4 levels (depth 0 -> 1 -> 2 -> 3)
    const maxDepth = (node: HierarchyNode, depth = 0): number =>
      node.children?.length
        ? Math.max(...node.children.map((c) => maxDepth(c, depth + 1)))
        : depth;
    expect(maxDepth(SAMPLE_CIRCLE_PACKING_DATA)).toBe(3);

    const randomized = generateRandomDataForChart(
      'circle-packing',
      SAMPLE_CIRCLE_PACKING_DATA
    );
    expect(randomized.name).toBe(SAMPLE_CIRCLE_PACKING_DATA.name);
    expect(maxDepth(randomized)).toBe(3);

    // Verify hyphenated subpath modern-charts/circle-packing round-trips cleanly
    const snippet = formatBootstrap('circle-packing', {
      ...BOOTSTRAP_DEFAULTS,
      zoom: true,
      selection: true
    });
    expect(snippet).toContain(
      "import { registerCirclePackingChart } from 'modern-charts/circle-packing';"
    );
    const parsed = parseBootstrap(snippet);
    expect(parsed.chartId).toBe('circle-packing');
    expect(parsed.zoom).toBe(true);
    expect(parsed.selection).toBe(true);
    expect(parsed.csvExport).toBe(false);

    // Smoke-render Studio default config
    const chart = document.createElement(
      CIRCLE_PACKING_CHART_ENTRY.tagName
    ) as MCCirclePackingChart;
    chart.config = {
      ...CIRCLE_PACKING_CHART_ENTRY.createDefaultConfig('dark'),
      width: 640,
      height: 460,
      animate: false
    };
    document.body.appendChild(chart);
    expect(
      chart.shadowRoot!.querySelectorAll('.mc-circle-packing-node').length
    ).toBeGreaterThan(20);
  });

  it('supports layerExtensions on the circles layer without breaking interactions', () => {
    const chart = document.createElement(
      'mc-circle-packing-chart'
    ) as MCCirclePackingChart;
    const extSpy = vi.fn();
    chart.config = {
      data: PACK_DATA,
      width: 600,
      height: 460,
      animate: false,
      layerExtensions: {
        circles: (ctx) => {
          extSpy(ctx.items.length);
          for (const entry of ctx.items) {
            if (!entry.item.hasChildren && entry.item.value >= 250) {
              entry.mark.setAttribute('data-highlighted', 'true');
            }
          }
        }
      }
    };
    document.body.appendChild(chart);
    expect(extSpy).toHaveBeenCalledOnce();
    expect(
      chart.shadowRoot!.querySelectorAll('[data-highlighted="true"]').length
    ).toBe(2);
  });
});
