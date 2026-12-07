import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  configureChartFeatures,
  registerBumpChart,
  MCBumpChart,
  type BumpSeries
} from '../src/entries/bump';
import { getTestbedChart } from '../apps/testbed/fixtures/chart-registry';
import {
  generateRandomDataForChart,
  SAMPLE_BUMP_DATA
} from '../apps/testbed/fixtures/sample-data';

beforeAll(async () => {
  await registerBumpChart({
    features: {
      tooltip: true,
      chartState: true,
      csvExport: true,
      selection: true
    }
  });
});

afterEach(() => {
  document.body.replaceChildren();
});

function createBumpChart(
  data: BumpSeries[],
  extraConfig: Record<string, any> = {}
): MCBumpChart {
  const chart = document.createElement('mc-bump-chart') as MCBumpChart;
  chart.config = {
    width: 640,
    height: 360,
    animate: false,
    data,
    ...extraConfig
  };
  document.body.appendChild(chart);
  return chart;
}

describe('<mc-bump-chart> — Nivo-style Bump Chart (Issue #208)', () => {
  it('places rank 1 at the top by default and supports reverse vertical ordering', () => {
    const data: BumpSeries[] = [
      {
        id: 'Alpha',
        data: [
          { x: 'Q1', y: 1 },
          { x: 'Q2', y: 3 }
        ]
      },
      {
        id: 'Beta',
        data: [
          { x: 'Q1', y: 2 },
          { x: 'Q2', y: 2 }
        ]
      },
      {
        id: 'Gamma',
        data: [
          { x: 'Q1', y: 3 },
          { x: 'Q2', y: 1 }
        ]
      }
    ];

    const chart = createBumpChart(data);
    const ptAlphaQ1 = chart.shadowRoot!.querySelector<SVGCircleElement>(
      '.mc-bump-point[data-series-id="Alpha"][data-step="Q1"]'
    )!;
    const ptBetaQ1 = chart.shadowRoot!.querySelector<SVGCircleElement>(
      '.mc-bump-point[data-series-id="Beta"][data-step="Q1"]'
    )!;
    const ptGammaQ1 = chart.shadowRoot!.querySelector<SVGCircleElement>(
      '.mc-bump-point[data-series-id="Gamma"][data-step="Q1"]'
    )!;

    expect(ptAlphaQ1).not.toBeNull();
    expect(ptBetaQ1).not.toBeNull();
    expect(ptGammaQ1).not.toBeNull();

    const y1 = Number(ptAlphaQ1.getAttribute('cy'));
    const y2 = Number(ptBetaQ1.getAttribute('cy'));
    const y3 = Number(ptGammaQ1.getAttribute('cy'));
    expect(y1).toBeLessThan(y2);
    expect(y2).toBeLessThan(y3);

    // Rank reversal in Q2: Gamma rises to #1 (top) and Alpha drops to #3 (bottom)
    const ptGammaQ2 = chart.shadowRoot!.querySelector<SVGCircleElement>(
      '.mc-bump-point[data-series-id="Gamma"][data-step="Q2"]'
    )!;
    const ptAlphaQ2 = chart.shadowRoot!.querySelector<SVGCircleElement>(
      '.mc-bump-point[data-series-id="Alpha"][data-step="Q2"]'
    )!;
    expect(Number(ptGammaQ2.getAttribute('cy'))).toBeCloseTo(y1, 2);
    expect(Number(ptAlphaQ2.getAttribute('cy'))).toBeCloseTo(y3, 2);

    // Reverse mode flips rank 1 to the bottom
    chart.config = { ...chart.config, reverse: true };
    const revY1 = Number(
      chart.shadowRoot!.querySelector<SVGCircleElement>(
        '.mc-bump-point[data-series-id="Alpha"][data-step="Q1"]'
      )!.getAttribute('cy')
    );
    const revY3 = Number(
      chart.shadowRoot!.querySelector<SVGCircleElement>(
        '.mc-bump-point[data-series-id="Gamma"][data-step="Q1"]'
      )!.getAttribute('cy')
    );
    expect(revY1).toBeGreaterThan(revY3);
  });

  it('switches between smooth curveBumpX trajectories and linear ramps and honors xPadding', () => {
    const data: BumpSeries[] = [
      {
        id: 'Alpha',
        data: [
          { x: '2022', y: 2 },
          { x: '2023', y: 1 },
          { x: '2024', y: 2 }
        ]
      },
      {
        id: 'Beta',
        data: [
          { x: '2022', y: 1 },
          { x: '2023', y: 2 },
          { x: '2024', y: 1 }
        ]
      }
    ];

    const chart = createBumpChart(data, { interpolation: 'smooth', xPadding: 0.6 });
    const smoothD = chart.shadowRoot!.querySelector<SVGPathElement>(
      '.mc-bump-line[data-series-id="Alpha"]'
    )!.getAttribute('d')!;
    expect(smoothD).toContain('C');

    chart.config = { ...chart.config, interpolation: 'smooth', xPadding: 0 };
    const tightSmoothD = chart.shadowRoot!.querySelector<SVGPathElement>(
      '.mc-bump-line[data-series-id="Alpha"]'
    )!.getAttribute('d')!;
    expect(tightSmoothD).toContain('C');
    expect(tightSmoothD).not.toBe(smoothD);

    chart.config = { ...chart.config, interpolation: 'linear' };
    const linearD = chart.shadowRoot!.querySelector<SVGPathElement>(
      '.mc-bump-line[data-series-id="Alpha"]'
    )!.getAttribute('d')!;
    expect(linearD).toContain('L');
    expect(linearD).not.toContain('C');
  });

  it('creates a visible path gap and omits point markers for missing ranks (y: null, undefined, or omitted step)', () => {
    const data: BumpSeries[] = [
      {
        id: 'Continuous',
        data: [
          { x: '2020', y: 1 },
          { x: '2021', y: 1 },
          { x: '2022', y: 1 },
          { x: '2023', y: 1 },
          { x: '2024', y: 1 }
        ]
      },
      {
        id: 'WithNullGap',
        data: [
          { x: '2020', y: 2 },
          { x: '2021', y: 3 },
          { x: '2022', y: null },
          { x: '2023', y: 2 },
          { x: '2024', y: 2 }
        ]
      },
      {
        id: 'WithOmittedStep',
        data: [
          { x: '2020', y: 3 },
          { x: '2021', y: 2 },
          // 2022 intentionally omitted
          { x: '2023', y: 3 },
          { x: '2024', y: 3 }
        ]
      }
    ];

    const chart = createBumpChart(data);

    const contD = chart.shadowRoot!.querySelector<SVGPathElement>(
      '.mc-bump-line[data-series-id="Continuous"]'
    )!.getAttribute('d')!;
    const nullGapD = chart.shadowRoot!.querySelector<SVGPathElement>(
      '.mc-bump-line[data-series-id="WithNullGap"]'
    )!.getAttribute('d')!;
    const omittedGapD = chart.shadowRoot!.querySelector<SVGPathElement>(
      '.mc-bump-line[data-series-id="WithOmittedStep"]'
    )!.getAttribute('d')!;

    // Continuous series has 1 SVG sub-path ('M'), gap series each have 2 separate sub-paths
    expect(contD.match(/M/g)?.length).toBe(1);
    expect(nullGapD.match(/M/g)?.length).toBe(2);
    expect(omittedGapD.match(/M/g)?.length).toBe(2);

    // Point markers are omitted for 2022 on both gap series
    expect(
      chart.shadowRoot!.querySelector(
        '.mc-bump-point[data-series-id="WithNullGap"][data-step="2022"]'
      )
    ).toBeNull();
    expect(
      chart.shadowRoot!.querySelector(
        '.mc-bump-point[data-series-id="WithOmittedStep"][data-step="2022"]'
      )
    ).toBeNull();

    // Resumed points in 2023 and 2024 are present
    expect(
      chart.shadowRoot!.querySelectorAll(
        '.mc-bump-point[data-series-id="WithNullGap"]'
      )
    ).toHaveLength(4);
    expect(
      chart.shadowRoot!.querySelectorAll(
        '.mc-bump-point[data-series-id="WithOmittedStep"]'
      )
    ).toHaveLength(4);
  });

  it('converges tied series onto the shared rank coordinate, flags tie metadata, and avoids overlapping end labels', () => {
    const data: BumpSeries[] = [
      {
        id: 'Rust',
        data: [
          { x: '2022', y: 3 },
          { x: '2023', y: 1 },
          { x: '2024', y: 2 }
        ]
      },
      {
        id: 'Go',
        data: [
          { x: '2022', y: 2 },
          { x: '2023', y: 1 }, // Tied at #1 in 2023
          { x: '2024', y: 2 } // Tied at #2 in 2024 (end label tie)
        ]
      }
    ];

    const chart = createBumpChart(data, {
      startLabel: false,
      endLabel: true,
      i18n: { messages: { bumpTiedWith: 'À égalité avec {{series}}{{details}}' } }
    });
    const rust2023 = chart.shadowRoot!.querySelector<SVGCircleElement>(
      '.mc-bump-point[data-series-id="Rust"][data-step="2023"]'
    )!;
    const go2023 = chart.shadowRoot!.querySelector<SVGCircleElement>(
      '.mc-bump-point[data-series-id="Go"][data-step="2023"]'
    )!;

    // Exact shared rank coordinate
    expect(Number(rust2023.getAttribute('cx'))).toBeCloseTo(
      Number(go2023.getAttribute('cx')),
      4
    );
    expect(Number(rust2023.getAttribute('cy'))).toBeCloseTo(
      Number(go2023.getAttribute('cy')),
      4
    );
    expect(rust2023.getAttribute('data-tied')).toBe('true');
    expect(rust2023.getAttribute('data-tied-series')).toBe('Rust,Go');

    // Hovering Rust's tied point shows tie badge in tooltip
    const tooltipEvents: any[] = [];
    chart.addEventListener('mc-tooltip-show', (e) => {
      tooltipEvents.push((e as CustomEvent).detail);
    });
    rust2023.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 200, clientY: 120 })
    );
    expect(tooltipEvents.length).toBeGreaterThan(0);
    expect(tooltipEvents[0].title).toBe('Rust');
    expect(tooltipEvents[0].category).toBe('2023');
    expect(tooltipEvents[0].formattedValue).toBe('#1');
    // The optional template detail has no value in a tie badge.
    expect(tooltipEvents[0].badge).toBe('À égalité avec Go');

    // End labels tied at #2 in 2024 are vertically separated
    const endLabels = Array.from(
      chart.shadowRoot!.querySelectorAll<SVGElement>(
        '.mc-bump-label[data-label-position="end"]'
      )
    );
    expect(endLabels).toHaveLength(2);
    const parseTranslateY = (el: Element): number => {
      const match = /translate\([^,]+,\s*([^)]+)\)/.exec(
        el.getAttribute('transform') ?? ''
      );
      return match ? Number(match[1]) : Number.NaN;
    };
    const labelYs = endLabels.map(parseTranslateY);
    expect(Math.abs(labelYs[0] - labelYs[1])).toBeGreaterThan(8);
  });

  it.each(['ltr', 'rtl'] as const)('keeps reversed endpoint labels outside the trajectory in %s', (direction) => {
    const chart = createBumpChart(
      [{ id: 'Alpha', data: [{ x: 'Q1', y: 1 }, { x: 'Q2', y: 2 }] }],
      { xScale: { reverse: true }, startLabel: true, i18n: { direction } }
    );
    const root = chart.shadowRoot!;
    const pointX = (step: string) => Number(root.querySelector(`.mc-bump-point[data-step="${step}"]`)!.getAttribute('cx'));
    const checkLabel = (position: 'start' | 'end', side: 'left' | 'right', step: string) => {
      const label = root.querySelector(`.mc-bump-label[data-label-position="${position}"]`)!;
      const x = Number(/translate\(([^, )]+)/.exec(label.getAttribute('transform')!)![1]);
      const expectedAnchor = (side === 'right') === (direction === 'ltr') ? 'start' : 'end';
      expect(label.querySelector('text')!.getAttribute('text-anchor')).toBe(expectedAnchor);
      if (side === 'right') expect(x).toBeGreaterThan(pointX(step));
      else expect(x).toBeLessThan(pointX(step));
    };

    checkLabel('start', 'right', 'Q1');
    checkLabel('end', 'left', 'Q2');
    chart.setConfig({ ...chart.config, startLabel: false });
    expect(chart.resolveMargin().left).toBeGreaterThan(chart.resolveMargin().right);
  });

  it('configures point markers and start/end series labels', () => {
    const chart = createBumpChart(SAMPLE_BUMP_DATA, {
      pointSize: 12,
      pointBorderWidth: 3,
      enablePoints: true,
      enableLabels: true,
      startLabel: true,
      endLabel: true
    });

    const points = chart.shadowRoot!.querySelectorAll<SVGCircleElement>(
      '.mc-bump-point'
    );
    expect(points.length).toBe(29); // 5 series * 6 years - 1 null gap (Kotlin 2022)
    expect(Number(points[0].getAttribute('r'))).toBe(6);
    expect(Number(points[0].getAttribute('stroke-width'))).toBe(3);

    const startLabels = chart.shadowRoot!.querySelectorAll(
      '.mc-bump-label[data-label-position="start"]'
    );
    const endLabels = chart.shadowRoot!.querySelectorAll(
      '.mc-bump-label[data-label-position="end"]'
    );
    expect(startLabels).toHaveLength(5);
    expect(endLabels).toHaveLength(5);

    // Disable points & start labels
    chart.config = {
      ...chart.config,
      enablePoints: false,
      startLabel: false,
      endLabel: true
    };
    expect(chart.shadowRoot!.querySelectorAll('.mc-bump-point')).toHaveLength(0);
    expect(
      chart.shadowRoot!.querySelectorAll(
        '.mc-bump-label[data-label-position="start"]'
      )
    ).toHaveLength(0);
    expect(
      chart.shadowRoot!.querySelectorAll(
        '.mc-bump-label[data-label-position="end"]'
      )
    ).toHaveLength(5);

    // Disable all labels
    chart.config = { ...chart.config, enableLabels: false };
    expect(chart.shadowRoot!.querySelectorAll('.mc-bump-label')).toHaveLength(0);
  });

  it('highlights active series on hover and focus, dims inactive series, elevates active series, and shows tooltip with series/step/rank', () => {
    const chart = createBumpChart(SAMPLE_BUMP_DATA, {
      lineWidth: 3,
      activeLineWidth: 6,
      inactiveLineWidth: 1,
      inactiveOpacity: 0.15,
      pointSize: 10,
      activePointSize: 16,
      inactivePointSize: 4
    });

    const tsPoint = chart.shadowRoot!.querySelector<SVGCircleElement>(
      '.mc-bump-point[data-series-id="TypeScript"][data-step="2023"]'
    )!;
    const tsLine = chart.shadowRoot!.querySelector<SVGPathElement>(
      '.mc-bump-line[data-series-id="TypeScript"]'
    )!;
    const pyLine = chart.shadowRoot!.querySelector<SVGPathElement>(
      '.mc-bump-line[data-series-id="Python"]'
    )!;
    const pyPoint = chart.shadowRoot!.querySelector<SVGCircleElement>(
      '.mc-bump-point[data-series-id="Python"][data-step="2023"]'
    )!;

    const shown: any[] = [];
    const hidden = vi.fn();
    chart.addEventListener('mc-tooltip-show', (e) =>
      shown.push((e as CustomEvent).detail)
    );
    chart.addEventListener('mc-tooltip-hide', hidden);

    // Hover point
    tsPoint.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 300, clientY: 100 })
    );
    expect(tsLine.getAttribute('data-focus-state')).toBe('active');
    expect(tsLine.getAttribute('stroke-width')).toBe('6');
    expect(tsLine.getAttribute('stroke-opacity')).toBe('1');
    expect(pyLine.getAttribute('data-focus-state')).toBe('dimmed');
    expect(pyLine.getAttribute('stroke-width')).toBe('1');
    expect(pyLine.getAttribute('stroke-opacity')).toBe('0.15');
    expect(tsPoint.getAttribute('r')).toBe('8');
    expect(pyPoint.getAttribute('r')).toBe('2');
    expect(pyPoint.style.opacity).toBe('0.15');

    // Active series group elevated to the end of lines layer
    const linesLayer = chart.shadowRoot!.querySelector('.mc-layer--lines')!;
    expect(
      linesLayer.lastElementChild?.querySelector('.mc-bump-line')?.getAttribute(
        'data-series-id'
      )
    ).toBe('TypeScript');

    // Tooltip shows series, step, and rank
    expect(shown.at(-1)).toMatchObject({
      title: 'TypeScript',
      seriesId: 'TypeScript',
      category: '2023',
      value: 1,
      formattedValue: '#1'
    });

    // Mouse leave restores defaults
    tsPoint.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
    expect(tsLine.hasAttribute('data-focus-state')).toBe(false);
    expect(tsLine.getAttribute('stroke-width')).toBe('3');
    expect(pyLine.getAttribute('stroke-opacity')).toBe('1');
    expect(tsPoint.getAttribute('r')).toBe('5');
    expect(hidden).toHaveBeenCalled();

    // Keyboard focus also highlights active series and dims others
    pyPoint.dispatchEvent(new FocusEvent('focus'));
    expect(pyLine.getAttribute('data-focus-state')).toBe('active');
    expect(tsLine.getAttribute('data-focus-state')).toBe('dimmed');
    pyPoint.dispatchEvent(new FocusEvent('blur'));
    expect(pyLine.hasAttribute('data-focus-state')).toBe(false);

    // Hovering a series path directly (e.g. when enablePoints: false) also highlights & shows tooltip
    tsLine.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 250, clientY: 120 })
    );
    expect(tsLine.getAttribute('data-focus-state')).toBe('active');
    expect(shown.at(-1).seriesId).toBe('TypeScript');
    tsLine.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
    expect(tsLine.hasAttribute('data-focus-state')).toBe(false);
  });

  it('emits unified bumpPoint and bumpSeries events, supports ARIA, item selection, and CSV export', () => {
    const pointClicks: any[] = [];
    const seriesClicks: any[] = [];
    const chart = createBumpChart(SAMPLE_BUMP_DATA, {
      selectable: true,
      selectionMode: 'multiple',
      events: {
        item: {
          onClick: (ev: any) => {
            if (ev.target === 'bumpPoint') pointClicks.push(ev);
            if (ev.target === 'bumpSeries') seriesClicks.push(ev);
          }
        }
      }
    });

    const firstPoint = chart.shadowRoot!.querySelector<SVGCircleElement>(
      '.mc-bump-point[data-series-id="TypeScript"][data-step="2020"]'
    )!;
    expect(firstPoint.getAttribute('role')).toBe('graphics-symbol');
    expect(firstPoint.getAttribute('aria-roledescription')).toBe('rank point');
    expect(firstPoint.getAttribute('aria-label')).toContain('TypeScript');
    expect(firstPoint.getAttribute('aria-label')).toContain('2020');
    expect(firstPoint.getAttribute('aria-label')).toContain('#4');

    // Click point triggers unified event & selection
    firstPoint.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(pointClicks).toHaveLength(1);
    expect(pointClicks[0].data.seriesId).toBe('TypeScript');
    expect(pointClicks[0].data.rank).toBe(4);
    expect(chart.selectedIds).toEqual(['TypeScript-2020']);

    // Click series line triggers bumpSeries event
    const rustLine = chart.shadowRoot!.querySelector<SVGPathElement>(
      '.mc-bump-line[data-series-id="Rust"]'
    )!;
    rustLine.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(seriesClicks).toHaveLength(1);
    expect(seriesClicks[0].targetId).toBe('Rust');

    // Custom pointAriaLabel override works
    chart.config = {
      ...chart.config,
      pointAriaLabel: '{{seriesId}} ranked {{formattedValue}} in {{category}}'
    };
    const updatedPoint = chart.shadowRoot!.querySelector<SVGCircleElement>(
      '.mc-bump-point[data-series-id="TypeScript"][data-step="2020"]'
    )!;
    expect(updatedPoint.getAttribute('aria-label')).toBe(
      'TypeScript ranked #4 in 2020'
    );

    // CSV export includes series, x, rank and preserves empty cell for missing rank
    const csv = chart.toCsv();
    expect(csv.split('\n')[0]).toBe('series,x,rank');
    expect(csv).toContain('TypeScript,2023,1');
    expect(csv).toContain('Kotlin,2022,');
  });

  it('handles empty and all-null datasets cleanly and preserves keyed item groups across animated updates', () => {
    const stateEvents: string[] = [];
    const chart = document.createElement('mc-bump-chart') as MCBumpChart;
    chart.addEventListener('mc-state-change', (e) => {
      stateEvents.push((e as CustomEvent).detail.state);
    });
    chart.config = {
      width: 520,
      height: 300,
      animate: false,
      data: [
        {
          id: 'EmptySeries',
          data: [
            { x: '2022', y: null },
            { x: '2023', y: null }
          ]
        }
      ]
    };
    document.body.appendChild(chart);
    expect(stateEvents).toContain('empty');
    expect(chart.shadowRoot!.querySelectorAll('.mc-bump-line')).toHaveLength(0);

    // Populate with animated data then update ranks to verify retained keyed <g> wrappers
    chart.config = {
      width: 520,
      height: 300,
      animate: true,
      motionConfig: { duration: 180 },
      data: [
        { id: 'A', data: [{ x: 'Q1', y: 1 }, { x: 'Q2', y: 2 }] },
        { id: 'B', data: [{ x: 'Q1', y: 2 }, { x: 'Q2', y: 1 }] }
      ]
    };
    const initialLineGroup = chart.shadowRoot!.querySelector(
      '.mc-layer--lines > g'
    );
    expect(initialLineGroup).not.toBeNull();

    chart.config = {
      ...chart.config,
      data: [
        { id: 'A', data: [{ x: 'Q1', y: 2 }, { x: 'Q2', y: 1 }] },
        { id: 'B', data: [{ x: 'Q1', y: 1 }, { x: 'Q2', y: 2 }] }
      ]
    };
    const updatedLineGroup = chart.shadowRoot!.querySelector(
      '.mc-layer--lines > g'
    );
    expect(updatedLineGroup).toBe(initialLineGroup);
  });

  it('ships a Testbed Bump fixture with rank reversals, a missing-rank gap, an equal-rank tie, and full controls', async () => {
    await configureChartFeatures({ features: { selection: false } });
    const bumpEntry = getTestbedChart('bump');
    expect(bumpEntry.id).toBe('bump');
    expect(bumpEntry.tagName).toBe('mc-bump-chart');

    // Verify SAMPLE_BUMP_DATA contains rank reversals
    const tsRanks = SAMPLE_BUMP_DATA.find((s) => s.id === 'TypeScript')!.data.map(
      (d) => d.y
    );
    const pyRanks = SAMPLE_BUMP_DATA.find((s) => s.id === 'Python')!.data.map(
      (d) => d.y
    );
    expect(tsRanks[0]! > pyRanks[0]!).toBe(true);
    expect(tsRanks.at(-1)! < pyRanks.at(-1)!).toBe(true);

    // Verify SAMPLE_BUMP_DATA contains a missing-rank gap (y: null)
    const hasGap = SAMPLE_BUMP_DATA.some((s) =>
      s.data.some((pt) => pt.y === null)
    );
    expect(hasGap).toBe(true);

    // Verify SAMPLE_BUMP_DATA contains an equal-rank tie step
    const stepRanks = new Map<string, number>();
    let hasTie = false;
    for (const s of SAMPLE_BUMP_DATA) {
      for (const pt of s.data) {
        if (pt.y == null) continue;
        const k = `${pt.x}:${pt.y}`;
        const count = (stepRanks.get(k) ?? 0) + 1;
        stepRanks.set(k, count);
        if (count > 1) hasTie = true;
      }
    }
    expect(hasTie).toBe(true);

    // Verify required chart attribute controls are registered
    const attrPaths = bumpEntry.specificAttributes.map(
      (a) => a.configPath
    );
    for (const key of [
      'interpolation',
      'lineWidth',
      'activeLineWidth',
      'inactiveOpacity',
      'pointSize',
      'pointBorderWidth',
      'startLabel',
      'endLabel',
      'xPadding',
      'xOuterPadding',
      'yOuterPadding',
      'xTitle',
      'yTitle'
    ]) {
      expect(attrPaths).toContain(key);
    }

    // Verify randomizer preserves structure and null gaps
    const randomized = generateRandomDataForChart(
      'bump',
      SAMPLE_BUMP_DATA
    ) as BumpSeries[];
    expect(randomized).toHaveLength(SAMPLE_BUMP_DATA.length);
    const randomizedKotlin = randomized.find((s) => s.id === 'Kotlin')!;
    expect(randomizedKotlin.data.find((d) => d.x === '2022')?.y).toBeNull();
  });
});
