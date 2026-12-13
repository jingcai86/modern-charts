import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import {
  MCBarChart,
  MCPieChart,
  MCHeatmapChart,
  MCScatterChart,
  MCTooltipElement,
  registerModernCharts,
  type TooltipPayload
} from '../src/index';
import {
  SAMPLE_BAR_DATA,
  SAMPLE_GAUGE_DATA,
  SAMPLE_HEATMAP_DATA,
  SAMPLE_LINE_DATA,
  SAMPLE_PIE_DATA,
  SAMPLE_RADAR_DATA,
  SAMPLE_SANKEY_DATA,
  SAMPLE_SCATTER_DATA,
  SAMPLE_SUNBURST_DATA
} from '../apps/testbed/fixtures/sample-data';

beforeAll(async () => {
  await registerModernCharts();
});

describe('Unified <mc-tooltip> Web Component (Issue #30)', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('mounts strictly one reusable <mc-tooltip> per chart across all 10 charts with CSS exportparts', () => {
    const charts: Array<{ tag: string; config: any; hoverSelector: string }> = [
      {
        tag: 'mc-bar-chart',
        config: { data: SAMPLE_BAR_DATA, indexBy: 'quarter', keys: ['Cloud', 'Edge'], width: 500, height: 320 },
        hoverSelector: '.mc-bar-rect'
      },
      {
        tag: 'mc-line-chart',
        config: { data: SAMPLE_LINE_DATA, enableSlices: false, width: 500, height: 320 },
        hoverSelector: '.mc-line-point'
      },
      {
        tag: 'mc-pie-chart',
        config: { data: SAMPLE_PIE_DATA, width: 500, height: 320 },
        hoverSelector: '.mc-pie-arc'
      },
      {
        tag: 'mc-heatmap-chart',
        config: { data: SAMPLE_HEATMAP_DATA, width: 500, height: 320 },
        hoverSelector: '.mc-heatmap-cell'
      },
      {
        tag: 'mc-radar-chart',
        config: { data: SAMPLE_RADAR_DATA, indexBy: 'metric', keys: ['ModelA', 'ModelB'], width: 500, height: 320 },
        hoverSelector: '.mc-radar-dot'
      },
      {
        tag: 'mc-sunburst-chart',
        config: { data: SAMPLE_SUNBURST_DATA, width: 500, height: 320 },
        hoverSelector: '.mc-sunburst-arc'
      },
      {
        tag: 'mc-sankey-chart',
        config: { data: SAMPLE_SANKEY_DATA, width: 500, height: 320 },
        hoverSelector: '.mc-sankey-node'
      },
      {
        tag: 'mc-scatter-chart',
        config: { data: SAMPLE_SCATTER_DATA, width: 500, height: 320 },
        hoverSelector: '.mc-scatter-node'
      },
      {
        tag: 'mc-treemap-chart',
        config: { data: SAMPLE_SUNBURST_DATA, width: 500, height: 320 },
        hoverSelector: '.mc-treemap-tile'
      },
      {
        tag: 'mc-gauge-chart',
        config: { data: SAMPLE_GAUGE_DATA, width: 500, height: 320 },
        hoverSelector: '.mc-gauge-value-arc'
      }
    ];

    for (const c of charts) {
      const el = document.createElement(c.tag) as any;
      document.body.appendChild(el);
      el.config = c.config;

      // Strictly ONE item <mc-tooltip> and ONE dedicated legend <mc-tooltip> per chart
      const tooltipNodes =
        el.shadowRoot?.querySelectorAll('mc-tooltip.mc-tooltip') ?? [];
      expect(tooltipNodes.length).toBe(1);
      const legendTooltipNodes =
        el.shadowRoot?.querySelectorAll('mc-tooltip.mc-legend-tooltip') ?? [];
      expect(legendTooltipNodes.length).toBe(1);

      const tip = tooltipNodes[0] as MCTooltipElement;
      const exportparts = tip.getAttribute('exportparts') ?? '';
      expect(exportparts).toContain('tooltip');
      expect(exportparts).toContain('header: tooltip-header');
      expect(exportparts).toContain('body: tooltip-body');
      expect(exportparts).toContain('row: tooltip-row');
      expect(exportparts).toContain('swatch: tooltip-swatch');
      expect(exportparts).toContain('value: tooltip-value');
      expect(exportparts).toContain('badge: tooltip-badge');

      // Hovering item populates the SAME singleton <mc-tooltip> with structured payload
      const items = el.shadowRoot?.querySelectorAll(c.hoverSelector) ?? [];
      expect(items.length).toBeGreaterThan(0);
      items[0].dispatchEvent(
        new MouseEvent('mouseenter', { bubbles: true, clientX: 180, clientY: 140 })
      );
      expect(tip.hidden).toBe(false);
      expect(tip.lastPayload?.chartType).toBe(el.chartType);
      expect(tip.lastPayload?.datum).toBeDefined();
      expect(tip.lastPayload?.data).toBe(c.config.data);

      // Hovering a second item (when present) reuses the exact same <mc-tooltip> instance
      if (items.length > 1) {
        items[1].dispatchEvent(
          new MouseEvent('mouseenter', { bubbles: true, clientX: 220, clientY: 160 })
        );
        expect(
          el.shadowRoot?.querySelectorAll('mc-tooltip.mc-tooltip').length
        ).toBe(1);
        expect(el.getTooltipElement()).toBe(tip);
      }

      items[0].dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
      expect(tip.hidden).toBe(true);
    }
  });

  it('passes full structured data to tooltip.renderer, tooltip.formatter, declarative <mc-tooltip>, and mc-tooltip-show events', () => {
    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    document.body.appendChild(bar);

    let receivedPayload: TooltipPayload | null = null;
    let eventPayload: TooltipPayload | null = null;
    bar.addEventListener('mc-tooltip-show', (e: Event) => {
      eventPayload = (e as CustomEvent).detail;
    });

    bar.config = {
      data: [
        { quarter: 'Q1', Cloud: 142, Edge: 94 },
        { quarter: 'Q2', Cloud: 168, Edge: 118 }
      ],
      width: 600,
      height: 360,
      indexBy: 'quarter',
      keys: ['Cloud', 'Edge'],
      tooltip: {
        offsetX: 20,
        offsetY: 12,
        renderer: (payload, defaultRender) => {
          receivedPayload = payload;
          const wrap = document.createElement('div');
          wrap.className = 'custom-tip-card';
          wrap.appendChild(defaultRender());
          const extra = document.createElement('span');
          extra.className = 'custom-tip-extra';
          extra.textContent = `Custom:${payload.category}:${payload.seriesId}:${payload.value}`;
          wrap.appendChild(extra);
          return wrap;
        }
      }
    };

    const firstBar = bar.shadowRoot?.querySelector('.mc-bar-rect')!;
    firstBar.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 150, clientY: 150 })
    );

    const tip = bar.getTooltipElement()!;
    expect(tip.hidden).toBe(false);
    const p = receivedPayload as TooltipPayload | null;
    const ep = eventPayload as TooltipPayload | null;
    expect(p?.chartType).toBe('bar');
    expect(p?.category).toBe('Q1');
    expect(p?.seriesId).toBe('Cloud');
    expect(p?.value).toBe(142);
    expect(p?.datum).toMatchObject({ quarter: 'Q1', Cloud: 142 });
    expect(ep?.value).toBe(142);
    expect(tip.shadowRoot?.querySelector('.custom-tip-extra')?.textContent).toBe(
      'Custom:Q1:Cloud:142'
    );

    // tooltip: false suppresses tooltip display
    bar.config = { ...bar.config, tooltip: false };
    bar.shadowRoot
      ?.querySelector('.mc-bar-rect')
      ?.dispatchEvent(
        new MouseEvent('mouseenter', { bubbles: true, clientX: 150, clientY: 150 })
      );
    expect(bar.getTooltipElement()?.hidden).toBe(true);

    // Declarative <mc-tooltip> child with <template> escapes HTML safely
    const pie = document.createElement('mc-pie-chart') as MCPieChart;
    const declTip = document.createElement('mc-tooltip') as MCTooltipElement;
    const tpl = document.createElement('template');
    tpl.innerHTML = '<div>{{title}} | {{value}} | {{datum.owner}}</div>';
    declTip.appendChild(tpl);
    pie.appendChild(declTip);
    document.body.appendChild(pie);

    pie.config = {
      data: [
        { id: 'A', label: 'Alpha', value: 100, owner: '<script>xss</script>' } as any,
        { id: 'B', label: 'Beta', value: 300, owner: 'Platform' } as any
      ],
      width: 500,
      height: 320
    };
    const slice = pie.shadowRoot?.querySelector('.mc-pie-arc')!;
    slice.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 160, clientY: 160 })
    );
    const pieTip = pie.getTooltipElement()!;
    expect(pieTip.hidden).toBe(false);
    expect(pieTip.renderedHtml).toContain('Alpha | 100 | &lt;script&gt;xss&lt;/script&gt;');
    expect(pieTip.shadowRoot?.querySelector('script')).toBeNull();
  });
});

describe('Configurable Tooltip Positioning: follow vs. item-anchored & keyboard focus (Issue #9)', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  const parseTranslateXY = (el: HTMLElement | null): { x: number; y: number } => {
    const t = el?.style.transform ?? '';
    const m = t.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/);
    return { x: Number(m?.[1] ?? NaN), y: Number(m?.[2] ?? NaN) };
  };

  it('applies sensible per-chart defaults and respects config, attribute, and declarative <mc-tooltip> overrides', () => {
    const itemDefaultTags = [
      'mc-bar-chart',
      'mc-scatter-chart',
      'mc-radar-chart',
      'mc-gauge-chart'
    ];
    for (const tag of itemDefaultTags) {
      const el = document.createElement(tag) as any;
      document.body.appendChild(el);
      expect(el.resolveTooltipConfig().position).toBe('item');
    }

    const followDefaultTags = [
      'mc-line-chart',
      'mc-pie-chart',
      'mc-sunburst-chart',
      'mc-heatmap-chart',
      'mc-treemap-chart',
      'mc-sankey-chart'
    ];
    for (const tag of followDefaultTags) {
      const el = document.createElement(tag) as any;
      document.body.appendChild(el);
      expect(el.resolveTooltipConfig().position).toBe('follow');
    }

    // HTML attribute shorthand & alias support ('pointer' -> 'follow', 'anchor' -> 'item')
    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    bar.setAttribute('tooltip-position', 'pointer');
    document.body.appendChild(bar);
    expect(bar.resolveTooltipConfig().position).toBe('follow');
    expect(bar.tooltipPosition).toBe('follow');

    // chart.config.tooltipPosition overrides attribute
    bar.config = { data: SAMPLE_BAR_DATA, indexBy: 'quarter', keys: ['Cloud'], tooltipPosition: 'item' };
    expect(bar.resolveTooltipConfig().position).toBe('item');

    // chart.config.tooltip.position overrides tooltipPosition
    bar.config = { ...bar.config, tooltip: { position: 'follow' } };
    expect(bar.resolveTooltipConfig().position).toBe('follow');

    // Declarative <mc-tooltip position="anchor" anchor-gap="16"> wins cleanly
    const decl = document.createElement('mc-tooltip') as MCTooltipElement;
    decl.setAttribute('position', 'anchor');
    decl.setAttribute('anchor-gap', '16');
    bar.appendChild(decl);
    const resolved = bar.resolveTooltipConfig();
    expect(resolved.position).toBe('item');
    expect(resolved.anchorGap).toBe(16);
  });

  it('anchors cleanly above hovered items in item mode, flips below near top edge, and stays steady on mousemove', () => {
    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    document.body.appendChild(bar);
    bar.config = {
      data: [
        { quarter: 'Q1', Cloud: 100 },
        { quarter: 'Q2', Cloud: 40 }
      ],
      width: 600,
      height: 360,
      indexBy: 'quarter',
      keys: ['Cloud'],
      tooltip: { position: 'item', anchorGap: 10 }
    };

    const tooltip = bar.getTooltipElement()!;
    const bars = Array.from(
      bar.shadowRoot?.querySelectorAll('.mc-bar-rect') ?? []
    ) as SVGElement[];
    expect(bars.length).toBe(2);

    // Shorter bar (Q2, value=40) has plenty of room above -> anchors on top
    bars[1].dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 50, clientY: 300 })
    );
    expect(tooltip.hidden).toBe(false);
    expect(tooltip.getAttribute('data-position-mode')).toBe('item');
    expect(tooltip.getAttribute('data-placement')).toBe('top');
    const anchoredPos = parseTranslateXY(tooltip);

    // Moving the pointer across the SVG must NOT move an item-anchored tooltip
    const svg = bar.shadowRoot?.querySelector('.mc-chart-svg')!;
    svg.dispatchEvent(
      new MouseEvent('mousemove', { bubbles: true, clientX: 520, clientY: 120 })
    );
    expect(parseTranslateXY(tooltip)).toEqual(anchoredPos);

    // Tallest bar (Q1, value=100, starts right at margin.top = 32 < tipHeight 56 + gap 10) -> flips below!
    bars[0].dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 100, clientY: 100 })
    );
    expect(tooltip.getAttribute('data-position-mode')).toBe('item');
    expect(tooltip.getAttribute('data-placement')).toBe('bottom');
  });

  it('tracks pointer dynamically on mousemove in follow mode with boundary flipping and zero duplicate show events', () => {
    const heatmap = document.createElement('mc-heatmap-chart') as MCHeatmapChart;
    document.body.appendChild(heatmap);
    heatmap.config = {
      data: SAMPLE_HEATMAP_DATA,
      width: 600,
      height: 360,
      tooltip: { position: 'follow', offsetX: 14, offsetY: 14 }
    };

    const tooltip = heatmap.getTooltipElement()!;
    const cell = heatmap.shadowRoot?.querySelector('.mc-heatmap-cell') as SVGElement;
    const svg = heatmap.shadowRoot?.querySelector('.mc-chart-svg')!;
    expect(cell).not.toBeNull();

    let showCount = 0;
    heatmap.addEventListener('mc-tooltip-show', () => {
      showCount++;
    });

    cell.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 120, clientY: 100 })
    );
    expect(tooltip.hidden).toBe(false);
    expect(tooltip.getAttribute('data-position-mode')).toBe('follow');
    expect(tooltip.getAttribute('data-placement')).toBe('follow');
    const pos1 = parseTranslateXY(tooltip);
    expect(pos1.x).toBe(134);
    expect(pos1.y).toBe(114);
    expect(showCount).toBe(1);

    // Moving pointer glides tooltip smoothly without re-firing mc-tooltip-show
    svg.dispatchEvent(
      new MouseEvent('mousemove', { bubbles: true, clientX: 240, clientY: 160 })
    );
    const pos2 = parseTranslateXY(tooltip);
    expect(pos2.x).toBe(254);
    expect(pos2.y).toBe(174);
    expect(showCount).toBe(1);

    // Near right & bottom edges -> flips left/above and stays inside container bounds
    svg.dispatchEvent(
      new MouseEvent('mousemove', { bubbles: true, clientX: 590, clientY: 350 })
    );
    const posEdge = parseTranslateXY(tooltip);
    expect(posEdge.x).toBeLessThan(590 - 14);
    expect(posEdge.y).toBeLessThan(350 - 14);
  });

  it('does not invoke any tooltip on focus while keeping mc-aria-focus events and hover tooltips intact (Issue #294)', () => {
    const pie = document.createElement('mc-pie-chart') as MCPieChart;
    document.body.appendChild(pie);
    pie.config = {
      data: SAMPLE_PIE_DATA,
      width: 560,
      height: 360,
      tooltip: { position: 'follow' }
    };

    const tooltip = pie.getTooltipElement()!;
    const slices = Array.from(
      pie.shadowRoot?.querySelectorAll('.mc-pie-arc') ?? []
    ) as SVGElement[];
    expect(slices.length).toBeGreaterThan(1);

    const focusedLabels: string[] = [];
    pie.addEventListener('mc-aria-focus', (e: Event) => {
      focusedLabels.push((e as CustomEvent).detail.label);
    });

    // Focusing a slice emits mc-aria-focus but must NOT open a tooltip
    slices[0].dispatchEvent(new FocusEvent('focus'));
    expect(focusedLabels).toHaveLength(1);
    expect(tooltip.hidden).toBe(true);

    // Hovering opens the pointer tooltip, and focusing/clicking the hovered slice does not replace it
    slices[0].dispatchEvent(new MouseEvent('mouseenter', { clientX: 200, clientY: 160 }));
    expect(tooltip.hidden).toBe(false);
    expect(tooltip.getAttribute('data-trigger-source')).toBe('pointer');
    slices[0].dispatchEvent(new FocusEvent('focus'));
    expect(focusedLabels).toHaveLength(2);
    expect(tooltip.getAttribute('data-trigger-source')).toBe('pointer');

    // Leaving hides the hover tooltip; focusing another slice keeps it hidden
    slices[0].dispatchEvent(new MouseEvent('mouseleave'));
    expect(tooltip.hidden).toBe(true);
    slices[1].dispatchEvent(new FocusEvent('focus'));
    expect(focusedLabels).toHaveLength(3);
    expect(tooltip.hidden).toBe(true);
  });

  it('applies offsetX (left/right) and offsetY (overriding anchorGap) in item mode for both top and bottom placements', () => {
    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    document.body.appendChild(bar);

    const baseData = [
      { quarter: 'Q1', Cloud: 100 }, // tall bar near top -> flips to 'bottom' placement
      { quarter: 'Q2', Cloud: 40 },  // medium bar in middle -> 'top' placement
      { quarter: 'Q3', Cloud: 45 }
    ];
    const baseCfg = {
      data: baseData,
      width: 600,
      height: 360,
      margin: { top: 32, right: 32, bottom: 48, left: 60 },
      indexBy: 'quarter',
      keys: ['Cloud']
    };

    const triggerBar = (idx: number) => {
      const bars = bar.shadowRoot?.querySelectorAll('.mc-bar-rect')!;
      bars[idx].dispatchEvent(
        new MouseEvent('mouseenter', { bubbles: true, clientX: 250, clientY: 200 })
      );
      return bar.getTooltipElement()!;
    };

    // Baseline: anchorGap = 10, no offsetX/offsetY
    bar.config = { ...baseCfg, tooltip: { position: 'item', anchorGap: 10 } };
    const tipBase = triggerBar(1);
    expect(tipBase.getAttribute('data-placement')).toBe('top');
    const basePos = parseTranslateXY(tipBase);

    // Positive offsetX shifts right; negative offsetX shifts left
    bar.config = { ...baseCfg, tooltip: { position: 'item', anchorGap: 10, offsetX: 24 } };
    expect(parseTranslateXY(triggerBar(1))).toEqual({ x: basePos.x + 24, y: basePos.y });

    bar.config = { ...baseCfg, tooltip: { position: 'item', anchorGap: 10, offsetX: -24 } };
    expect(parseTranslateXY(triggerBar(1))).toEqual({ x: basePos.x - 24, y: basePos.y });

    // offsetY overrides anchorGap when both are present (top placement: larger offsetY moves further up)
    bar.config = {
      ...baseCfg,
      tooltip: { position: 'item', anchorGap: 10, offsetX: 16, offsetY: 24 }
    };
    expect(parseTranslateXY(triggerBar(1))).toEqual({
      x: basePos.x + 16,
      y: basePos.y - 14
    });

    // offsetY: 0 overrides non-zero anchorGap (sits flush against top edge)
    bar.config = {
      ...baseCfg,
      tooltip: { position: 'item', anchorGap: 18, offsetY: 0 }
    };
    expect(parseTranslateXY(triggerBar(1))).toEqual({
      x: basePos.x,
      y: basePos.y + 10
    });

    // Negative offsetY shifts inward toward the anchor
    bar.config = {
      ...baseCfg,
      tooltip: { position: 'item', anchorGap: 10, offsetY: -12 }
    };
    expect(parseTranslateXY(triggerBar(1))).toEqual({
      x: basePos.x,
      y: basePos.y + 22
    });

    // Bottom placement (scatter point near top edge with room below): offsetY overrides anchorGap downward
    const scatter = document.createElement('mc-scatter-chart') as MCScatterChart;
    document.body.appendChild(scatter);
    const scatterBaseCfg = {
      data: [
        {
          id: 'S1',
          data: [
            { x: 50, y: 100 }, // centered horizontally, near top edge -> flips below
            { x: 0, y: 0 },
            { x: 100, y: 0 }
          ]
        }
      ],
      width: 600,
      height: 360,
      margin: { top: 24, right: 32, bottom: 48, left: 60 }
    };
    const triggerTopPoint = () => {
      const pts = scatter.shadowRoot?.querySelectorAll('.mc-scatter-node')!;
      pts[0].dispatchEvent(
        new MouseEvent('mouseenter', { bubbles: true, clientX: 300, clientY: 30 })
      );
      return scatter.getTooltipElement()!;
    };

    scatter.config = { ...scatterBaseCfg, tooltip: { position: 'item', anchorGap: 10 } };
    const bottomBaseTip = triggerTopPoint();
    expect(bottomBaseTip.getAttribute('data-placement')).toBe('bottom');
    const bottomBasePos = parseTranslateXY(bottomBaseTip);

    scatter.config = {
      ...scatterBaseCfg,
      tooltip: { position: 'item', anchorGap: 10, offsetX: 20, offsetY: 26 }
    };
    const bottomOffsetTip = triggerTopPoint();
    expect(bottomOffsetTip.getAttribute('data-placement')).toBe('bottom');
    expect(parseTranslateXY(bottomOffsetTip)).toEqual({
      x: bottomBasePos.x + 20,
      y: bottomBasePos.y + 16
    });

    // Declarative <mc-tooltip position="item" anchor-gap="10" offset-x="-18" offset-y="22">
    const declBar = document.createElement('mc-bar-chart') as MCBarChart;
    const declTip = document.createElement('mc-tooltip') as MCTooltipElement;
    declTip.setAttribute('position', 'item');
    declTip.setAttribute('anchor-gap', '10');
    declTip.setAttribute('offset-x', '-18');
    declTip.setAttribute('offset-y', '22');
    declBar.appendChild(declTip);
    document.body.appendChild(declBar);
    declBar.config = baseCfg;

    const declBars = declBar.shadowRoot?.querySelectorAll('.mc-bar-rect')!;
    declBars[1].dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 250, clientY: 200 })
    );
    expect(parseTranslateXY(declBar.getTooltipElement()!)).toEqual({
      x: basePos.x - 18,
      y: basePos.y - 12
    });
  });

  it('supports tooltip.maxWidth config, declarative max-width attribute, and resets when omitted (Issue #319)', () => {
    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    document.body.appendChild(bar);
    bar.config = {
      data: SAMPLE_BAR_DATA,
      indexBy: 'quarter',
      keys: ['Cloud'],
      width: 600,
      height: 360,
      tooltip: { maxWidth: 420 }
    };

    const rect = bar.shadowRoot?.querySelector('.mc-bar-rect')!;
    rect.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true, clientX: 200, clientY: 180 }));
    const tip = bar.getTooltipElement()!;
    expect(tip.style.getPropertyValue('--_mc-tooltip-max-width')).toBe('420px');

    bar.config = { ...bar.config, tooltip: { maxWidth: '32rem' } };
    bar.shadowRoot?.querySelector('.mc-bar-rect')!.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 200, clientY: 180 })
    );
    expect(tip.style.getPropertyValue('--_mc-tooltip-max-width')).toBe('32rem');

    bar.config = { ...bar.config, tooltip: {} };
    bar.shadowRoot?.querySelector('.mc-bar-rect')!.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 200, clientY: 180 })
    );
    expect(tip.style.getPropertyValue('--_mc-tooltip-max-width')).toBe('');

    const declTip = document.createElement('mc-tooltip') as MCTooltipElement;
    declTip.setAttribute('max-width', '360');
    expect(declTip.toTooltipConfig().maxWidth).toBe(360);
    declTip.setAttribute('max-width', 'none');
    expect(declTip.toTooltipConfig().maxWidth).toBe('none');
  });
});
