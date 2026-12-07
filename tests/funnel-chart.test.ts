import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  configureChartFeatures,
  registerModernCharts,
  serializeChartCsv,
  type ChartEventPayload,
  type FunnelDatum,
  type MCFunnelChart
} from '../src/index';
import {
  computeFunnelChartModel,
  funnelStagePath,
  type FunnelChartModel
} from '../src/models/funnel.model';
import { CHART_CATALOG } from '../apps/studio/catalog';
import {
  SAMPLE_FUNNEL_DATA,
  SAMPLE_FUNNEL_ZERO_STAGE_DATA,
  generateRandomDataForChart
} from '../apps/testbed/fixtures/sample-data';
import { renderChartDetailPage } from '../apps/studio/pages/chart-detail/index';

beforeAll(async () => {
  await registerModernCharts({
    features: {
      tooltip: true,
      chartState: true,
      csvExport: true,
      selection: true,
      zoom: true
    }
  });
});

afterEach(async () => {
  document.body.replaceChildren();
  vi.useRealTimers();
  await configureChartFeatures({
    features: {
      tooltip: true,
      chartState: true,
      csvExport: true,
      selection: true,
      zoom: true
    }
  });
});

function createFunnel(
  config: Partial<MCFunnelChart['config']> = {}
): MCFunnelChart {
  const chart = document.createElement('mc-funnel-chart') as MCFunnelChart;
  document.body.appendChild(chart);
  chart.config = {
    width: 600,
    height: 360,
    animate: false,
    data: SAMPLE_FUNNEL_DATA,
    ...config
  };
  return chart;
}

describe('<mc-funnel-chart> (Issue #207)', () => {
  it('preserves input stage order (never auto-sorts) and computes conversion from first & previous stage', () => {
    const unorderedData: FunnelDatum[] = [
      { id: 'step1', label: 'Awareness', value: 1000 },
      { id: 'step2', label: 'Consideration', value: 400 },
      { id: 'step3', label: 'Re-engagement', value: 600 },
      { id: 'step4', label: 'Purchase', value: 200 }
    ];
    const chart = createFunnel({ data: unorderedData });
    const stages = Array.from(
      chart.shadowRoot!.querySelectorAll<SVGPathElement>('.mc-funnel-stage')
    );

    expect(stages).toHaveLength(4);
    expect(stages.map((el) => el.getAttribute('data-id'))).toEqual([
      'step1',
      'step2',
      'step3',
      'step4'
    ]);

    // Check computed model values via custom layer inspection
    let capturedModel: FunnelChartModel | null = null;
    chart.config = {
      ...chart.config,
      layers: [
        'stages',
        'labels',
        {
          name: 'inspect',
          render: (ctx) => {
            capturedModel = ctx.state.model as FunnelChartModel;
          }
        }
      ]
    };

    expect(capturedModel).not.toBeNull();
    const model = capturedModel!;
    expect(model.stages.map((s) => s.id)).toEqual([
      'step1',
      'step2',
      'step3',
      'step4'
    ]);
    // Step 1: 1000 -> 100% from first, 100% from previous
    expect(model.stages[0].conversionFromFirst).toBeCloseTo(100, 5);
    expect(model.stages[0].conversionFromPrevious).toBeCloseTo(100, 5);
    // Step 2: 400 -> 40% from first, 40% from previous
    expect(model.stages[1].conversionFromFirst).toBeCloseTo(40, 5);
    expect(model.stages[1].conversionFromPrevious).toBeCloseTo(40, 5);
    // Step 3: 600 -> 60% from first, 150% from previous (ordered input preserved)
    expect(model.stages[2].conversionFromFirst).toBeCloseTo(60, 5);
    expect(model.stages[2].conversionFromPrevious).toBeCloseTo(150, 5);
    // Step 4: 200 -> 20% from first, 33.33% from previous
    expect(model.stages[3].conversionFromFirst).toBeCloseTo(20, 5);
    expect(model.stages[3].conversionFromPrevious).toBeCloseTo(33.3333, 3);
    // Larger stage (600) has a strictly larger intrinsic value size than smaller stage (400)
    expect(model.stages[2].valueSize).toBeGreaterThan(model.stages[1].valueSize);
    expect(model.stages[2].valueSize / model.stages[1].valueSize).toBeCloseTo(1.5, 4);
  });

  it('supports vertical (default) and horizontal layouts, shapeBlending, spacing, and separators', () => {
    const vertical = createFunnel({
      layout: 'vertical',
      shapeBlending: 0.66,
      spacing: 6,
      enableBeforeSeparators: true,
      enableAfterSeparators: true
    });
    const vStages = Array.from(
      vertical.shadowRoot!.querySelectorAll<SVGPathElement>('.mc-funnel-stage')
    );
    expect(vStages).toHaveLength(SAMPLE_FUNNEL_DATA.length);
    // Curved path uses cubic Bézier commands when shapeBlending > 0
    expect(vStages[0].getAttribute('d')).toContain('C ');
    // Separators rendered for before & after
    expect(
      vertical.shadowRoot!.querySelectorAll('.mc-funnel-separator--before')
    ).toHaveLength(SAMPLE_FUNNEL_DATA.length);
    expect(
      vertical.shadowRoot!.querySelectorAll('.mc-funnel-separator--after')
    ).toHaveLength(SAMPLE_FUNNEL_DATA.length);

    // Straight segments when shapeBlending = 0
    vertical.config = { ...vertical.config, shapeBlending: 0 };
    const straightStage = vertical.shadowRoot!.querySelector<SVGPathElement>(
      '.mc-funnel-stage'
    )!;
    expect(straightStage.getAttribute('d')).not.toContain('C ');

    // Horizontal layout spreads stages along X axis
    let hModel: FunnelChartModel | null = null;
    const horizontal = createFunnel({
      layout: 'horizontal',
      shapeBlending: 0.5,
      layers: [
        'stages',
        'labels',
        {
          name: 'inspect',
          render: (ctx) => {
            hModel = ctx.state.model as FunnelChartModel;
          }
        }
      ]
    });
    expect(hModel).not.toBeNull();
    expect(hModel!.layout).toBe('horizontal');
    // Stage centroids progress strictly left-to-right (increasing X, shared Y)
    for (let i = 1; i < hModel!.stages.length; i++) {
      expect(hModel!.stages[i].centroid[0]).toBeGreaterThan(
        hModel!.stages[i - 1].centroid[0]
      );
      expect(hModel!.stages[i].centroid[1]).toBeCloseTo(
        hModel!.stages[i - 1].centroid[1],
        3
      );
    }
    expect(horizontal.shadowRoot!.querySelectorAll('.mc-funnel-stage')).toHaveLength(
      SAMPLE_FUNNEL_DATA.length
    );
  });

  it.each(['vertical', 'horizontal'] as const)('fits a dense %s funnel in its plot area', (layout) => {
    const data = Array.from({ length: 160 }, (_, index) => ({
      id: `stage-${index}`,
      value: 160 - index
    }));
    let stages: FunnelChartModel['stages'] = [];
    let primarySpan = 0;
    const chart = createFunnel({
      width: 180,
      height: 140,
      layout,
      data,
      enableLabels: false,
      layers: [
        'stages',
        {
          name: 'inspect',
          render: (ctx) => {
            stages = (ctx.state.model as FunnelChartModel).stages;
            primarySpan = layout === 'horizontal' ? ctx.innerWidth : ctx.innerHeight;
          }
        }
      ]
    });

    expect(primarySpan).toBeLessThan(data.length);
    expect(stages).toHaveLength(data.length);
    expect(stages[0].geometry.start).toBe(0);
    expect(stages.at(-1)?.geometry.end).toBeCloseTo(primarySpan);
    expect(stages.every(({ geometry }) => geometry.start < geometry.end)).toBe(true);
    expect(chart.shadowRoot!.querySelectorAll('.mc-funnel-stage')).toHaveLength(data.length);
  });

  it('handles explicit zero-stage behavior cleanly: zero in middle, zero at first stage, and all zeros', () => {
    // 1. Zero stage in middle: 5000 -> 2400 -> 0 -> 350 -> 180
    let midModel: FunnelChartModel | null = null;
    const midZero = createFunnel({
      data: SAMPLE_FUNNEL_ZERO_STAGE_DATA,
      zeroStageMinSize: 6,
      layers: [
        'stages',
        'labels',
        {
          name: 'inspect',
          render: (ctx) => {
            midModel = ctx.state.model as FunnelChartModel;
          }
        }
      ]
    });

    const midEls = Array.from(
      midZero.shadowRoot!.querySelectorAll<SVGPathElement>('.mc-funnel-stage')
    );
    expect(midEls).toHaveLength(5);
    expect(midEls[2].getAttribute('data-id')).toBe('paused');
    expect(midEls[2].getAttribute('data-zero-stage')).toBe('true');
    expect(midEls[2].getAttribute('stroke-dasharray')).toBe('4 2');
    expect(midEls[2].getAttribute('tabindex')).toBe('0');

    expect(midModel!.stages[2].isZeroStage).toBe(true);
    expect(midModel!.stages[2].width).toBeCloseTo(6, 2);
    expect(midModel!.stages[2].conversionFromFirst).toBe(0);
    expect(midModel!.stages[2].conversionFromPrevious).toBe(0);
    // Stage right after zero stage: conversionFromPrevious is null (never Infinity!)
    expect(midModel!.stages[3].conversionFromPrevious).toBeNull();
    expect(midModel!.stages[3].formattedConversionFromPrevious).toBe('—');
    expect(midModel!.stages[3].conversionFromFirst).toBeCloseTo(7, 5);

    // Hovering stage after zero stage shows '—' for From previous in tooltip
    midEls[3].dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 200, clientY: 180 })
    );
    const tip = midZero.shadowRoot!.querySelector('mc-tooltip') as any;
    expect(tip?.lastPayload?.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          label: 'From previous',
          formattedValue: '—'
        })
      ])
    );

    // 2. Zero at first stage: 0 -> 250 -> 100
    let firstZeroModel: FunnelChartModel | null = null;
    const firstZero = createFunnel({
      data: [
        { id: 's0', label: 'Start', value: 0 },
        { id: 's1', label: 'Mid', value: 250 },
        { id: 's2', label: 'End', value: 100 }
      ],
      layers: [
        'stages',
        'labels',
        {
          name: 'inspect',
          render: (ctx) => {
            firstZeroModel = ctx.state.model as FunnelChartModel;
          }
        }
      ]
    });
    expect(firstZeroModel!.stages[0].conversionFromFirst).toBeNull();
    expect(firstZeroModel!.stages[0].conversionFromPrevious).toBeNull();
    expect(firstZeroModel!.stages[1].conversionFromFirst).toBeNull();
    expect(firstZeroModel!.stages[1].conversionFromPrevious).toBeNull();
    expect(firstZeroModel!.stages[2].conversionFromFirst).toBeNull();
    expect(firstZeroModel!.stages[2].conversionFromPrevious).toBeCloseTo(40, 5);
    expect(firstZero.shadowRoot!.textContent).not.toContain('NaN');
    expect(firstZero.shadowRoot!.textContent).not.toContain('Infinity');

    // 3. All zeros: still plottable (no empty state), renders all stages cleanly
    const allZeros = createFunnel({
      data: [
        { id: 'a', label: 'Alpha', value: 0 },
        { id: 'b', label: 'Beta', value: 0 },
        { id: 'c', label: 'Gamma', value: 0 }
      ]
    });
    const allZeroEls = allZeros.shadowRoot!.querySelectorAll('.mc-funnel-stage');
    expect(allZeroEls).toHaveLength(3);
    expect(
      allZeros.shadowRoot!.querySelectorAll('.mc-funnel-stage[data-zero-stage="true"]')
    ).toHaveLength(3);
    expect(allZeros.shadowRoot!.textContent).not.toContain('NaN');
    expect(allZeros.shadowRoot!.textContent).not.toContain('Infinity');
  });

  it('supports custom colors, per-stage datum.color, <mc-def> fills, labels, and custom formatters', () => {
    const chart = createFunnel({
      data: [
        { id: 'a', label: 'Visitors', value: 500, color: '#ff5500' },
        { id: 'b', label: 'Leads', value: 250 },
        { id: 'c', label: 'Customers', value: 50 }
      ],
      colors: ['#111111', '#2288ee', '#33aa55'],
      defs: [
        {
          id: 'funnel-dots',
          type: 'dots',
          background: 'inherit',
          color: 'rgba(255,255,255,0.4)'
        }
      ],
      fill: [{ match: { id: 'c' }, id: 'funnel-dots' }],
      valueFormat: (v) => `${v} users`,
      labelFormat: (stage) =>
        `${stage.label} · ${stage.formattedValue} (${stage.formattedConversionFromFirst})`
    });

    const stages = Array.from(
      chart.shadowRoot!.querySelectorAll<SVGPathElement>('.mc-funnel-stage')
    );
    expect(stages[0].getAttribute('fill')).toBe('#ff5500');
    expect(stages[1].getAttribute('fill')).toBe('#2288ee');
    expect(stages[2].getAttribute('fill')).toMatch(/^url\(#/);

    const labelTexts = Array.from(
      chart.shadowRoot!.querySelectorAll('.mc-label')
    ).map((el) => el.textContent?.trim() ?? '');
    expect(labelTexts.some((t) => t.includes('Visitors · 500 users (100%)'))).toBe(
      true
    );
    expect(labelTexts.some((t) => t.includes('Leads · 250 users (50%)'))).toBe(
      true
    );

    // Turning off showConversion omits conversion percent in default labels
    chart.config = {
      ...chart.config,
      labelFormat: undefined,
      valueFormat: undefined,
      showConversion: false
    };
    const noConvLabels = Array.from(
      chart.shadowRoot!.querySelectorAll('.mc-layer--labels .mc-label')
    ).map((el) => el.textContent?.trim() ?? '');
    expect(noConvLabels[0]).toBe('Visitors: 500');
    expect(noConvLabels[1]).toBe('Leads: 250');

    // Turning off enableLabels removes labels layer marks
    chart.config = { ...chart.config, enableLabels: false };
    expect(
      chart.shadowRoot!.querySelectorAll('.mc-layer--labels .mc-label')
    ).toHaveLength(0);
  });

  it('emits unified funnelStage events, shows structured tooltips, and supports selection & ARIA', () => {
    const chart = createFunnel({
      selection: { enabled: true, mode: 'multiple' }
    });

    const events: ChartEventPayload[] = [];
    chart.on('funnelStage:click', (ev) => events.push(ev));

    const stages = Array.from(
      chart.shadowRoot!.querySelectorAll<SVGPathElement>('.mc-funnel-stage')
    );

    // Hover expands stage path and shows tooltip with value + From first + From previous
    const initialD = stages[1].getAttribute('d');
    stages[1].dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 250, clientY: 160 })
    );
    expect(stages[1].getAttribute('d')).not.toBe(initialD);
    const tip = chart.shadowRoot!.querySelector('mc-tooltip') as any;
    expect(tip?.lastPayload?.title).toBe('Sign-ups');
    expect(tip?.lastPayload?.items).toHaveLength(3);
    expect(tip?.lastPayload?.items[1].formattedValue).toBe('42%');
    expect(tip?.lastPayload?.items[2].formattedValue).toBe('42%');

    stages[1].dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
    expect(stages[1].getAttribute('d')).toBe(initialD);

    // Click triggers funnelStage:click and selection
    stages[1].dispatchEvent(
      new MouseEvent('click', { bubbles: true, clientX: 250, clientY: 160 })
    );
    expect(events).toHaveLength(1);
    expect(events[0].target).toBe('funnelStage');
    expect(events[0].category).toBe('item');
    expect(events[0].data.id).toBe('signups');
    expect(events[0].data.conversionFromFirst).toBeCloseTo(42, 4);
    expect(events[0].data.conversionFromPrevious).toBeCloseTo(42, 4);
    expect(chart.selectedIds).toContain('signups');

    // ARIA decoration & accessible table
    expect(stages[0].getAttribute('role')).toBe('graphics-symbol');
    expect(stages[0].getAttribute('aria-roledescription')).toBe('funnel stage');
    expect(stages[1].getAttribute('aria-label')).toContain('Sign-ups');
    expect(stages[1].getAttribute('aria-label')).toContain('42.0%');
    const ariaTable = chart.shadowRoot!.querySelector('table.mc-aria-table');
    expect(ariaTable?.textContent).toContain('Visits');
    expect(ariaTable?.textContent).toContain('Retained');
  });

  it('uses chart message overrides for both funnel conversion tooltip rows', () => {
    const chart = createFunnel({
      i18n: {
        messages: {
          funnelFromFirst: 'Depuis la première étape',
          funnelFromPrevious: 'Depuis l’étape précédente'
        }
      }
    });
    chart.shadowRoot!.querySelectorAll('.mc-funnel-stage')[1]
      .dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));

    const tooltip = chart.shadowRoot!.querySelector('mc-tooltip') as any;
    expect(tooltip.lastPayload.items.map(({ label }: { label: string }) => label)).toEqual([
      'Value', 'Depuis la première étape', 'Depuis l’étape précédente'
    ]);
  });

  it('exports funnel stages and conversion rates to CSV without NaN/Infinity', () => {
    const payload = serializeChartCsv('funnel', SAMPLE_FUNNEL_ZERO_STAGE_DATA);
    expect(payload.columns).toEqual([
      'id',
      'label',
      'value',
      'conversionFromFirst',
      'conversionFromPrevious'
    ]);
    expect(payload.rows).toHaveLength(5);
    expect(payload.rows[0].conversionFromFirst).toBe(100);
    expect(payload.rows[2].conversionFromFirst).toBe(0);
    expect(payload.rows[3].conversionFromPrevious).toBeNull();
    expect(payload.csv).toContain('id,label,value,conversionFromFirst,conversionFromPrevious');
    expect(payload.csv).toContain('paused,Paused Campaign,0,0,0');
    expect(payload.csv).toContain('paid,Paid,350,7,');
    expect(payload.csv).not.toContain('NaN');
    expect(payload.csv).not.toContain('Infinity');
  });

  it('supports keyed enter/update/exit animated morphing transitions', async () => {
    const chart = createFunnel({
      animate: true,
      animation: { duration: 80, easing: 'linear' }
    });

    const initialPaths = chart.shadowRoot!.querySelectorAll('.mc-funnel-stage');
    expect(initialPaths).toHaveLength(5);

    // Update values & remove last stage to exercise update + exit transitions
    chart.config = {
      ...chart.config,
      data: [
        { id: 'visits', label: 'Visits', value: 12000 },
        { id: 'signups', label: 'Sign-ups', value: 6000 },
        { id: 'activated', label: 'Activated', value: 3000 },
        { id: 'paid', label: 'Paid', value: 1200 }
      ]
    };

    expect(
      chart.shadowRoot!.querySelectorAll('[data-item-transition="update"]').length
    ).toBeGreaterThan(0);
    expect(
      chart.shadowRoot!.querySelectorAll('[data-item-transition="exit"]').length
    ).toBe(1);

    await vi.waitFor(() => {
      expect(
        chart.shadowRoot!.querySelectorAll('[data-item-transition="exit"]').length
      ).toBe(0);
      expect(chart.shadowRoot!.querySelectorAll('.mc-funnel-stage')).toHaveLength(4);
    });
  });

  it('renders an editable conversion example in Studio with live stage editing and presets', () => {
    const entry = CHART_CATALOG.find((item) => item.id === 'funnel')!;
    expect(entry).toBeDefined();
    expect(entry.tagName).toBe('mc-funnel-chart');

    const host = document.createElement('div');
    document.body.appendChild(host);
    const chartEl = renderChartDetailPage(host, entry) as MCFunnelChart;

    const editor = host.querySelector('.funnel-conversion-editor');
    expect(editor).not.toBeNull();
    const inputs = Array.from(
      editor!.querySelectorAll<HTMLInputElement>('input[type="number"]')
    );
    expect(inputs).toHaveLength(SAMPLE_FUNNEL_DATA.length);

    // Edit second stage count and verify live chart & conversion readout update
    inputs[1].value = '5000';
    inputs[1].dispatchEvent(new Event('change', { bubbles: true }));
    expect((chartEl.config.data as FunnelDatum[])[1].value).toBe(5000);
    expect(editor!.textContent).toContain('1st: 50.0%');

    // Click Zero-Stage Case preset
    const zeroBtn = editor!.querySelector<HTMLButtonElement>(
      'button[data-funnel-preset="zero-stage"]'
    )!;
    zeroBtn.click();
    expect((chartEl.config.data as FunnelDatum[])[2].value).toBe(0);
    expect(editor!.textContent).toContain('Prev: —');

    // Click Horizontal Layout toggle
    const layoutBtn = editor!.querySelector<HTMLButtonElement>(
      'button[data-funnel-preset="horizontal"]'
    )!;
    layoutBtn.click();
    expect(chartEl.config.layout).toBe('horizontal');

    // Randomizer produces monotonic non-negative funnel values
    const randomized = generateRandomDataForChart(
      'funnel',
      SAMPLE_FUNNEL_DATA
    ) as FunnelDatum[];
    expect(randomized).toHaveLength(SAMPLE_FUNNEL_DATA.length);
    expect(randomized.every((s) => Number.isFinite(s.value) && s.value >= 0)).toBe(
      true
    );
  });

  it('builds valid SVG paths via exported funnelStagePath helper', () => {
    const verticalPath = funnelStagePath({
      start: 0,
      end: 80,
      center: 200,
      startHalf: 150,
      endHalf: 100,
      curveFactor: 0.3,
      horizontal: 0
    });
    expect(verticalPath).toMatch(/^M .* C .* L .* C .* Z$/);

    const horizontalPath = funnelStagePath({
      start: 0,
      end: 120,
      center: 140,
      startHalf: 100,
      endHalf: 60,
      curveFactor: 0,
      horizontal: 1
    });
    expect(horizontalPath).toMatch(/^M .* L .* L .* L .* Z$/);
    expect(typeof computeFunnelChartModel).toBe('function');
  });
});
