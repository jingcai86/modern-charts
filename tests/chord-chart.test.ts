import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  configureChartFeatures,
  computeChordFocusSet,
  registerModernCharts,
  type ChartEventPayload,
  type ChordChartModel,
  type ChordData,
  type MCChordChart,
  type TooltipPayload
} from '../src/index';
import {
  CHORD_COMPONENT_REGISTRY,
  registerChordChart
} from '../src/entries/chord';
import { getTestbedChart } from '../apps/testbed/fixtures/chart-registry';
import {
  SAMPLE_CHORD_DATA,
  generateRandomDataForChart
} from '../apps/testbed/fixtures/sample-data';

const ASYMMETRIC_DATA: ChordData = {
  keys: ['Alpha', 'Beta', 'Gamma', 'Delta'],
  matrix: [
    [0, 120, 40, 0],
    [30, 0, 80, 0],
    [10, 50, 0, 0],
    [0, 0, 60, 0]
  ]
};

function mountChord(config: Record<string, any> = {}): MCChordChart {
  const chart = document.createElement('mc-chord-chart') as MCChordChart;
  chart.config = {
    data: ASYMMETRIC_DATA,
    width: 560,
    height: 420,
    animate: false,
    ...config
  };
  document.body.appendChild(chart);
  return chart;
}

describe('<mc-chord-chart> (Issue #210)', () => {
  beforeAll(async () => {
    await registerModernCharts({
      features: { tooltip: true, chartState: true, csvExport: true, selection: true }
    });
  });

  afterEach(async () => {
    document.body.replaceChildren();
    await configureChartFeatures({
      features: { tooltip: true, chartState: true, csvExport: true, selection: true }
    });
  });

  it('registers <mc-chord-chart> and its item components idempotently via standalone entrypoint', async () => {
    expect(customElements.get('mc-chord-chart')).toBeDefined();
    expect(customElements.get('mc-chord-arc-item')).toBeDefined();
    expect(customElements.get('mc-chord-ribbon-item')).toBeDefined();
    expect(Object.keys(CHORD_COMPONENT_REGISTRY)).toContain('mc-chord-chart');
    await expect(registerChordChart()).resolves.toBeUndefined();
  });

  it('renders category arcs, ribbons, labels, and legends from a square matrix preserving input category order by default', () => {
    const chart = mountChord();
    const shadow = chart.shadowRoot!;

    const arcs = Array.from(shadow.querySelectorAll<SVGPathElement>('.mc-chord-arc'));
    const ribbons = Array.from(shadow.querySelectorAll<SVGPathElement>('.mc-chord-ribbon'));
    const labels = Array.from(shadow.querySelectorAll('.mc-layer--labels .mc-label-text'));
    const legendItems = shadow.querySelectorAll('.mc-legend-item');

    expect(chart.defaultLayers).toEqual(['ribbons', 'arcs', 'labels', 'legends']);
    expect(arcs).toHaveLength(4);
    expect(arcs.map((a) => a.getAttribute('data-key'))).toEqual([
      'Alpha',
      'Beta',
      'Gamma',
      'Delta'
    ]);
    expect(ribbons.length).toBeGreaterThan(0);
    expect(labels.length).toBe(4);
    expect(legendItems.length).toBe(4);
  });

  it('supports category ordering via sortGroups ("none", "asc", "desc") and configurable padAngle', () => {
    const chart = mountChord({ sortGroups: 'desc', padAngle: 0.12 });
    const descArcs = Array.from(
      chart.shadowRoot!.querySelectorAll<SVGPathElement>('.mc-chord-arc')
    );
    // Outgoing totals: Alpha=160, Beta=110, Gamma=60, Delta=60
    expect(descArcs[0].getAttribute('data-key')).toBe('Alpha');
    expect(descArcs[1].getAttribute('data-key')).toBe('Beta');

    chart.config = {
      ...chart.config,
      sortGroups: 'asc'
    };
    const ascArcs = Array.from(
      chart.shadowRoot!.querySelectorAll<SVGPathElement>('.mc-chord-arc')
    );
    expect(ascArcs[ascArcs.length - 1].getAttribute('data-key')).toBe('Alpha');

    // Verify padAngle separates adjacent arcs
    const model = (chart as any)._chartState.model as ChordChartModel;
    expect(model.padAngle).toBeCloseTo(0.12, 5);
    const gap = model.arcs[1].startAngle - model.arcs[0].endAngle;
    expect(gap).toBeCloseTo(0.12, 3);
  });

  it('represents asymmetric weights as tapered paired ribbons by default and as separate directional arrow ribbons when directed=true', () => {
    const pairedChart = mountChord({ directed: false });
    const pairedModel = (pairedChart as any)._chartState.model as ChordChartModel;

    // Pairs with non-zero flow: (Alpha, Beta), (Alpha, Gamma), (Beta, Gamma), (Delta, Gamma) -> 4 paired ribbons
    expect(pairedModel.ribbons).toHaveLength(4);

    const alphaBeta = pairedModel.ribbons.find(
      (r) =>
        (r.source.key === 'Alpha' && r.target.key === 'Beta') ||
        (r.source.key === 'Beta' && r.target.key === 'Alpha')
    )!;
    expect(alphaBeta).toBeDefined();
    expect(alphaBeta.isAsymmetric).toBe(true);
    expect(alphaBeta.source.key).toBe('Alpha');
    expect(alphaBeta.target.key).toBe('Beta');
    expect(alphaBeta.sourceValue).toBe(120);
    expect(alphaBeta.targetValue).toBe(30);

    // Tapered geometry: source angular span is 4x wider than target angular span (120 vs 30)
    const srcSpan =
      alphaBeta.geometry.sourceEndAngle - alphaBeta.geometry.sourceStartAngle;
    const tgtSpan =
      alphaBeta.geometry.targetEndAngle - alphaBeta.geometry.targetStartAngle;
    expect(srcSpan / tgtSpan).toBeCloseTo(4, 2);

    // One-way flow (Delta -> Gamma = 60, Gamma -> Delta = 0) tapers to 0 width at target
    const deltaGamma = pairedModel.ribbons.find(
      (r) => r.source.key === 'Delta' && r.target.key === 'Gamma'
    )!;
    expect(deltaGamma).toBeDefined();
    expect(deltaGamma.sourceValue).toBe(60);
    expect(deltaGamma.targetValue).toBe(0);
    expect(
      deltaGamma.geometry.targetEndAngle - deltaGamma.geometry.targetStartAngle
    ).toBeCloseTo(0, 6);

    // Directed mode: each non-zero matrix[i][j] becomes its own arrow ribbon (7 non-zero entries)
    const directedChart = mountChord({ directed: true });
    const directedModel = (directedChart as any)._chartState.model as ChordChartModel;
    expect(directedModel.ribbons).toHaveLength(7);
    expect(directedModel.ribbons.every((r) => r.directed)).toBe(true);
    expect(
      directedChart.shadowRoot!.querySelectorAll('.mc-chord-ribbon[data-directed="true"]')
    ).toHaveLength(7);
  });

  it('supports ribbonColorMode ("gradient", "source", "target") and custom category colors', () => {
    const customColors = ['#e11d48', '#2563eb', '#16a34a', '#d97706'];
    const dataWithColors: ChordData = {
      ...ASYMMETRIC_DATA,
      colors: customColors
    };

    const chart = mountChord({
      data: dataWithColors,
      ribbonColorMode: 'gradient'
    });
    const gradRibbons = chart.shadowRoot!.querySelectorAll<SVGPathElement>('.mc-chord-ribbon');
    expect(gradRibbons[0].getAttribute('fill')).toMatch(/^url\(#mc-chord-grad-\d+\)$/);
    expect(chart.shadowRoot!.querySelectorAll('.mc-chart-defs linearGradient').length).toBe(
      gradRibbons.length
    );

    chart.config = { ...chart.config, ribbonColorMode: 'source' };
    const sourceRibbons = Array.from(
      chart.shadowRoot!.querySelectorAll<SVGPathElement>('.mc-chord-ribbon')
    );
    const abSource = sourceRibbons.find(
      (el) =>
        el.getAttribute('data-source') === 'Alpha' &&
        el.getAttribute('data-target') === 'Beta'
    )!;
    expect(abSource.getAttribute('fill')).toBe('#e11d48');

    chart.config = { ...chart.config, ribbonColorMode: 'target' };
    const targetRibbons = Array.from(
      chart.shadowRoot!.querySelectorAll<SVGPathElement>('.mc-chord-ribbon')
    );
    const abTarget = targetRibbons.find(
      (el) =>
        el.getAttribute('data-source') === 'Alpha' &&
        el.getAttribute('data-target') === 'Beta'
    )!;
    expect(abTarget.getAttribute('fill')).toBe('#2563eb');
  });

  it('highlights connected ribbons and adjacent arcs when hovering or keyboard-focusing a category arc and clears on leave/blur', () => {
    const chart = mountChord({
      ribbonOpacity: 0.55,
      activeRibbonOpacity: 0.9,
      inactiveRibbonOpacity: 0.1
    });
    const shadow = chart.shadowRoot!;
    const model = (chart as any)._chartState.model as ChordChartModel;

    // Pure focus-set check for Delta (only connected to Gamma)
    const focusSet = computeChordFocusSet(model, { kind: 'arc', id: 'Delta' });
    expect(Array.from(focusSet.activeArcIds).sort()).toEqual(['Delta', 'Gamma']);
    expect(focusSet.activeRibbonIds.size).toBe(1);

    const deltaArc = shadow.querySelector<SVGPathElement>('.mc-chord-arc[data-id="Delta"]')!;
    const alphaArc = shadow.querySelector<SVGPathElement>('.mc-chord-arc[data-id="Alpha"]')!;
    const gammaArc = shadow.querySelector<SVGPathElement>('.mc-chord-arc[data-id="Gamma"]')!;

    // Hover Delta arc
    deltaArc.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true, clientX: 120, clientY: 120 }));
    expect(deltaArc.getAttribute('data-focus-state')).toBe('active');
    expect(gammaArc.getAttribute('data-focus-state')).toBe('active');
    expect(alphaArc.getAttribute('data-focus-state')).toBe('dimmed');

    const ribbons = Array.from(shadow.querySelectorAll<SVGPathElement>('.mc-chord-ribbon'));
    const activeRibbons = ribbons.filter((r) => r.getAttribute('data-focus-state') === 'active');
    const dimmedRibbons = ribbons.filter((r) => r.getAttribute('data-focus-state') === 'dimmed');
    expect(activeRibbons).toHaveLength(1);
    expect(activeRibbons[0].getAttribute('fill-opacity')).toBe('0.9');
    expect(dimmedRibbons).toHaveLength(3);
    expect(dimmedRibbons.every((r) => r.getAttribute('fill-opacity') === '0.1')).toBe(true);

    // Leave Delta arc restores base opacity
    deltaArc.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
    expect(deltaArc.hasAttribute('data-focus-state')).toBe(false);
    expect(ribbons.every((r) => r.getAttribute('fill-opacity') === '0.55')).toBe(true);

    // Keyboard focus on Alpha arc highlights Alpha's 2 ribbons (Alpha-Beta and Alpha-Gamma)
    alphaArc.dispatchEvent(new FocusEvent('focus'));
    expect(
      ribbons.filter((r) => r.getAttribute('data-focus-state') === 'active')
    ).toHaveLength(2);
    expect(deltaArc.getAttribute('data-focus-state')).toBe('dimmed');
    alphaArc.dispatchEvent(new FocusEvent('blur'));
    expect(alphaArc.hasAttribute('data-focus-state')).toBe(false);
  });

  it('highlights the hovered ribbon and its two endpoint arcs and shows source, target, and asymmetric weights in tooltips', () => {
    const chart = mountChord();
    const tooltips: TooltipPayload[] = [];
    chart.addEventListener('mc-tooltip-show', (e) => {
      tooltips.push((e as CustomEvent<TooltipPayload>).detail);
    });

    const shadow = chart.shadowRoot!;
    const abRibbon = shadow.querySelector<SVGPathElement>(
      '.mc-chord-ribbon[data-source="Alpha"][data-target="Beta"]'
    )!;
    abRibbon.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 200, clientY: 180 })
    );

    expect(abRibbon.getAttribute('data-focus-state')).toBe('active');
    expect(
      shadow.querySelector('.mc-chord-arc[data-id="Alpha"]')?.getAttribute('data-focus-state')
    ).toBe('active');
    expect(
      shadow.querySelector('.mc-chord-arc[data-id="Beta"]')?.getAttribute('data-focus-state')
    ).toBe('active');
    expect(
      shadow.querySelector('.mc-chord-arc[data-id="Delta"]')?.getAttribute('data-focus-state')
    ).toBe('dimmed');

    // Bilateral asymmetric ribbon tooltip includes both A -> B and B -> A weights
    const ribbonTip = tooltips[tooltips.length - 1];
    expect(ribbonTip.title).toContain('Alpha');
    expect(ribbonTip.title).toContain('Beta');
    expect(ribbonTip.items).toHaveLength(2);
    expect(ribbonTip.items![0].label).toBe('Alpha → Beta');
    expect(ribbonTip.items![0].value).toBe(120);
    expect(ribbonTip.items![1].label).toBe('Beta → Alpha');
    expect(ribbonTip.items![1].value).toBe(30);

    // One-way ribbon (Delta -> Gamma = 60, Gamma -> Delta = 0)
    const dgRibbon = shadow.querySelector<SVGPathElement>(
      '.mc-chord-ribbon[data-source="Delta"][data-target="Gamma"]'
    )!;
    dgRibbon.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 210, clientY: 190 })
    );
    const oneWayTip = tooltips[tooltips.length - 1];
    expect(oneWayTip.title).toBe('Delta → Gamma');
    expect(oneWayTip.value).toBe(60);

    // Category arc tooltip shows outgoing and incoming totals
    const alphaArc = shadow.querySelector<SVGPathElement>('.mc-chord-arc[data-id="Alpha"]')!;
    alphaArc.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 220, clientY: 150 })
    );
    const arcTip = tooltips[tooltips.length - 1];
    expect(arcTip.title).toBe('Alpha');
    expect(arcTip.items).toHaveLength(2);
    expect(arcTip.items![0]).toMatchObject({ label: 'Outgoing', value: 160 });
    expect(arcTip.items![1]).toMatchObject({ label: 'Incoming', value: 40 });
  });

  it('uses chart message overrides for outgoing and incoming tooltip rows', () => {
    const chart = mountChord({
      i18n: { messages: { chordOutgoing: 'Sortant', chordIncoming: 'Entrant' } }
    });
    const tooltips: TooltipPayload[] = [];
    chart.addEventListener('mc-tooltip-show', (e) => {
      tooltips.push((e as CustomEvent<TooltipPayload>).detail);
    });

    chart.shadowRoot!.querySelector('.mc-chord-arc[data-id="Alpha"]')!
      .dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));

    expect(tooltips.at(-1)?.items?.map(({ label }) => label)).toEqual(['Sortant', 'Entrant']);
  });

  it('emits unified chordArc and chordRibbon events, supports ARIA labels, selection, and CSV export', () => {
    const arcEvents: ChartEventPayload[] = [];
    const ribbonEvents: ChartEventPayload[] = [];
    const chart = mountChord({
      selectable: true,
      selectionMode: 'multiple',
      arcAriaLabel: (item: any) => `Group ${item.label} total ${item.value}`,
      linkAriaLabel: (item: any) => `Flow ${item.source} to ${item.target}`
    });
    chart.on('chordArc:click', (ev) => arcEvents.push(ev));
    chart.on('chordRibbon:click', (ev) => ribbonEvents.push(ev));

    const shadow = chart.shadowRoot!;
    const alphaArc = shadow.querySelector<SVGPathElement>('.mc-chord-arc[data-id="Alpha"]')!;
    const abRibbon = shadow.querySelector<SVGPathElement>(
      '.mc-chord-ribbon[data-source="Alpha"][data-target="Beta"]'
    )!;

    expect(alphaArc.getAttribute('aria-roledescription')).toBe('chord category');
    expect(alphaArc.getAttribute('aria-label')).toBe('Group Alpha total 160');
    expect(abRibbon.getAttribute('aria-roledescription')).toBe('chord flow');
    expect(abRibbon.getAttribute('aria-label')).toBe('Flow Alpha to Beta');

    alphaArc.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    abRibbon.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(arcEvents).toHaveLength(1);
    expect(arcEvents[0].target).toBe('chordArc');
    expect(arcEvents[0].data.key).toBe('Alpha');
    expect(ribbonEvents).toHaveLength(1);
    expect(ribbonEvents[0].target).toBe('chordRibbon');
    expect(ribbonEvents[0].data.source).toBe('Alpha');
    expect(ribbonEvents[0].data.target).toBe('Beta');

    expect(chart.selectedIds).toEqual(['Alpha', abRibbon.getAttribute('data-ribbon-id')]);

    // CSV export emits source,target,value rows for all 7 non-zero matrix entries
    const csv = chart.toCsv();
    const lines = csv.trim().split('\n');
    expect(lines[0]).toBe('source,target,value');
    expect(lines).toHaveLength(8); // header + 7 non-zero flows
    expect(lines).toContain('Alpha,Beta,120');
    expect(lines).toContain('Beta,Alpha,30');
    expect(lines).toContain('Delta,Gamma,60');
  });

  it('keeps paired flows independently selectable when names contain separators and the dominant direction reverses', () => {
    const chart = mountChord({
      selectable: true,
      selectionMode: 'multiple',
      data: {
        keys: ['A-B', 'C', 'A', 'B-C'],
        matrix: [[0, 9, 0, 0], [3, 0, 0, 0], [0, 0, 0, 8], [0, 0, 0, 0]]
      }
    });
    const shadow = chart.shadowRoot!;
    const ribbonFrom = (source: string) =>
      shadow.querySelector<SVGPathElement>(`.mc-chord-ribbon[data-source="${source}"]`)!;
    const first = ribbonFrom('A-B');
    const second = ribbonFrom('A');
    const firstId = first.getAttribute('data-ribbon-id');
    expect(firstId).not.toBe(second.getAttribute('data-ribbon-id'));

    first.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    expect(first.getAttribute('data-focus-state')).toBe('active');
    expect(second.getAttribute('data-focus-state')).toBe('dimmed');
    first.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(first.getAttribute('aria-selected')).toBe('true');
    expect(second.getAttribute('aria-selected')).toBe('false');

    chart.data = {
      keys: ['A-B', 'C', 'A', 'B-C'],
      matrix: [[0, 2, 0, 0], [3, 0, 0, 0], [0, 0, 0, 8], [0, 0, 0, 0]]
    };
    const reversed = ribbonFrom('C');
    expect(reversed.getAttribute('data-ribbon-id')).toBe(firstId);
    expect(reversed.getAttribute('aria-selected')).toBe('true');
    expect(ribbonFrom('A').getAttribute('aria-selected')).toBe('false');
  });

  it('reserves literal category names when distinguishing duplicate labels', () => {
    const chart = mountChord({
      data: {
        keys: ['Group', 'Group', 'Group-2'],
        matrix: [[0, 4, 1], [0, 0, 2], [1, 0, 0]]
      }
    });
    const arcs = Array.from(chart.shadowRoot!.querySelectorAll('.mc-chord-arc'));
    expect(arcs.map((arc) => arc.getAttribute('data-id'))).toEqual([
      'Group', 'Group-3', 'Group-2'
    ]);
  });

  it('handles empty/zero matrices, self-loops, static mode, and animated keyed updates gracefully', () => {
    // Empty & all-zero matrices render empty state
    const emptyChart = mountChord({ data: { keys: [], matrix: [] } });
    expect(emptyChart.chartState).toBe('empty');

    const zeroChart = mountChord({
      data: { keys: ['A', 'B'], matrix: [[0, 0], [0, 0]] }
    });
    expect(zeroChart.chartState).toBe('empty');

    // Self-loops render without crashing and use solid fill instead of degenerate gradient
    const selfLoopChart = mountChord({
      data: { keys: ['Self', 'Peer'], matrix: [[50, 20], [10, 0]] },
      ribbonColorMode: 'gradient',
      enableLabels: false,
      isInteractive: false
    });
    const loopRibbon = selfLoopChart.shadowRoot!.querySelector<SVGPathElement>(
      '.mc-chord-ribbon[data-source="Self"][data-target="Self"]'
    )!;
    expect(loopRibbon).not.toBeNull();
    expect(loopRibbon.getAttribute('fill')).not.toMatch(/^url\(/);
    expect(selfLoopChart.shadowRoot!.querySelectorAll('.mc-layer--labels .mc-label-text')).toHaveLength(0);
    expect(loopRibbon.hasAttribute('tabindex')).toBe(false);

    // Animated keyed data transition retains arc & ribbon group wrappers
    vi.useFakeTimers();
    try {
      const animChart = mountChord({ animate: true, motionConfig: { duration: 200 } });
      const initialArcGroup = animChart.shadowRoot!.querySelector('.mc-layer--arcs > g');
      animChart.data = {
        keys: ['Alpha', 'Beta', 'Gamma', 'Delta'],
        matrix: [
          [0, 60, 90, 20],
          [80, 0, 40, 10],
          [30, 70, 0, 25],
          [15, 20, 45, 0]
        ]
      };
      const updatedArcGroup = animChart.shadowRoot!.querySelector('.mc-layer--arcs > g');
      expect(updatedArcGroup).toBe(initialArcGroup);
      vi.advanceTimersByTime(250);
    } finally {
      vi.useRealTimers();
    }
  });

  it('provides a valid Testbed chord entry and randomized asymmetric matrix generator', () => {
    const chordEntry = getTestbedChart('chord');
    expect(chordEntry.id).toBe('chord');
    expect(chordEntry.tagName).toBe('mc-chord-chart');
    expect(chordEntry.defaultLayers).toEqual(['ribbons', 'arcs', 'labels', 'legends']);

    const defaultCfg = chordEntry.createDefaultConfig('dark');
    const chart = mountChord(defaultCfg);
    expect(chart.shadowRoot!.querySelectorAll('.mc-chord-arc')).toHaveLength(
      SAMPLE_CHORD_DATA.keys.length
    );

    const randomized = generateRandomDataForChart('chord', SAMPLE_CHORD_DATA) as ChordData;
    expect(randomized.keys).toEqual(SAMPLE_CHORD_DATA.keys);
    expect(randomized.matrix).toHaveLength(SAMPLE_CHORD_DATA.keys.length);
    for (let i = 0; i < randomized.keys.length; i++) {
      expect(randomized.matrix[i]).toHaveLength(SAMPLE_CHORD_DATA.keys.length);
      expect(randomized.matrix[i][i]).toBe(0);
    }
  });
});
