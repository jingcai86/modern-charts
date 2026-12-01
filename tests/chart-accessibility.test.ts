import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { MCBarChart, MCPieChart, MCSunburstChart, registerModernCharts } from '../src/index';
import {
  SAMPLE_BAR_DATA,
  SAMPLE_HEATMAP_DATA,
  SAMPLE_LINE_DATA,
  SAMPLE_PIE_DATA,
  SAMPLE_RADAR_DATA,
  SAMPLE_SANKEY_DATA,
  SAMPLE_SCATTER_DATA,
  SAMPLE_SUNBURST_DATA
} from '../apps/studio/sample-data';

beforeAll(async () => {
  await registerModernCharts({ features: { zoom: true } });
});

describe('Universal <mc-aria-layer> / <mc-aria> Item-Level Accessibility', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('decorates every item in every chart as an ARIA item with customizable labels, keyboard navigation, and live announcements', () => {
    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    document.body.appendChild(bar);

    bar.config = {
      data: SAMPLE_BAR_DATA,
      width: 640,
      height: 360,
      indexBy: 'quarter',
      keys: ['Cloud', 'Edge'],
      aria: {
        label: 'Cloud and Edge Spend',
        isFocusable: true,
        itemRole: 'graphics-symbol',
        itemRoleDescription: 'spend bar',
        itemLabel: 'Series {{seriesId}} in {{category}}: ${{value}}K',
        itemDescription: 'Bar {{number}} of {{total}}',
        itemAttributes: (item) => ({
          'aria-valuetext': `$${item.value} thousand`
        })
      }
    };

    const items = Array.from(
      bar.shadowRoot?.querySelectorAll('.mc-bar-rect.mc-aria-item') ?? []
    ) as SVGElement[];
    expect(items.length).toBe(8);

    const first = items[0];
    expect(first.getAttribute('role')).toBe('graphics-symbol');
    expect(first.getAttribute('aria-roledescription')).toBe('spend bar');
    expect(first.getAttribute('aria-label')).toBe('Series Cloud in Q1: $142K');
    expect(first.getAttribute('aria-description')).toBe('Bar 1 of 8');
    expect(first.getAttribute('aria-valuenow')).toBe('142');
    expect(first.getAttribute('aria-valuetext')).toBe('$142 thousand');
    expect(first.getAttribute('tabindex')).toBe('0');

    let focusedLabel = '';
    bar.addEventListener('mc-aria-focus', (e: Event) => {
      focusedLabel = (e as CustomEvent).detail.label;
    });
    first.dispatchEvent(new FocusEvent('focus'));
    expect(focusedLabel).toBe('Series Cloud in Q1: $142K');

    const liveRegion = bar.shadowRoot?.querySelector('.mc-aria-live');
    expect(liveRegion?.textContent).toContain('Series Cloud in Q1: $142K');

    const dataTable = bar.shadowRoot?.querySelector('table.mc-aria-table');
    expect(dataTable).not.toBeNull();
    expect(dataTable?.querySelectorAll('tbody tr').length).toBe(8);
  });

  it('supports declarative <mc-aria> child element customization across charts', () => {
    const pie = document.createElement('mc-pie-chart') as MCPieChart;
    pie.innerHTML = `
      <mc-aria
        label="Footprint Donut"
        item-role="listitem"
        item-label="Slice {{label}} accounts for {{percentage}}"
      ></mc-aria>
    `;
    document.body.appendChild(pie);
    pie.data = SAMPLE_PIE_DATA;

    const slices =
      pie.shadowRoot?.querySelectorAll('.mc-pie-arc.mc-aria-item') ?? [];
    expect(slices.length).toBe(5);
    expect(slices[0].getAttribute('role')).toBe('listitem');
    expect(slices[0].getAttribute('aria-label')).toContain(
      'Slice D3 Scales & Layout accounts for 32.3%'
    );
  });
});

describe('isInteractive Option for Fully Static Charts & isFocusable Alignment (Issue #53)', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('renders fully static charts across all 10 chart types when isInteractive=false: no <mc-tooltip>, no tabindex, no item ARIA roles, keeping svg role="img" and aria-label', () => {
    const cases: Array<{ tag: string; config: Record<string, any> }> = [
      {
        tag: 'mc-bar-chart',
        config: {
          data: SAMPLE_BAR_DATA,
          indexBy: 'quarter',
          keys: ['Cloud', 'Edge'],
          markers: [
            {
              id: 'sla',
              axis: 'y',
              value: 120,
              annotation: { text: 'SLA 120', position: 'right' }
            }
          ],
          view: { zoomable: true, pannable: true, showControls: true },
          labelOverflow: { maxChars: 6 }
        }
      },
      {
        tag: 'mc-line-chart',
        config: { data: SAMPLE_LINE_DATA, enableSlices: true }
      },
      { tag: 'mc-pie-chart', config: { data: SAMPLE_PIE_DATA } },
      { tag: 'mc-heatmap-chart', config: { data: SAMPLE_HEATMAP_DATA } },
      {
        tag: 'mc-radar-chart',
        config: {
          data: SAMPLE_RADAR_DATA,
          indexBy: 'metric',
          keys: ['Alpha', 'Beta']
        }
      },
      {
        tag: 'mc-sunburst-chart',
        config: { data: SAMPLE_SUNBURST_DATA, interactiveDrilldown: true }
      },
      { tag: 'mc-sankey-chart', config: { data: SAMPLE_SANKEY_DATA } },
      { tag: 'mc-scatter-chart', config: { data: SAMPLE_SCATTER_DATA } },
      { tag: 'mc-treemap-chart', config: { data: SAMPLE_SUNBURST_DATA } },
      {
        tag: 'mc-gauge-chart',
        config: {
          data: { value: 74, min: 0, max: 100, label: 'Health', unit: '%' }
        }
      }
    ];

    for (const c of cases) {
      const el = document.createElement(c.tag) as any;
      el.setAttribute('is-interactive', 'false');
      document.body.appendChild(el);
      el.config = {
        width: 480,
        height: 300,
        ariaLabel: `Static ${c.tag}`,
        isFocusable: true, // must be overridden by isInteractive=false
        ...c.config
      };

      const sr = el.shadowRoot as ShadowRoot;
      expect(el.isInteractive, c.tag).toBe(false);
      expect(el.isFocusable, c.tag).toBe(false);
      expect(el.getTooltipElement(), c.tag).toBeNull();
      expect(el.getLegendTooltipElement(), c.tag).toBeNull();
      expect(sr.querySelectorAll('mc-tooltip').length, c.tag).toBe(0);
      expect(sr.querySelectorAll('[tabindex]').length, c.tag).toBe(0);
      expect(sr.querySelectorAll('.mc-aria-item').length, c.tag).toBe(0);
      expect(sr.querySelectorAll('.mc-slice-hit').length, c.tag).toBe(0);
      expect(sr.querySelectorAll('.mc-label--interactive').length, c.tag).toBe(
        0
      );

      // SVG keeps role="img" and aria-label / title / desc
      const svg = sr.querySelector('.mc-chart-svg') as SVGSVGElement;
      expect(svg.getAttribute('role'), c.tag).toBe('img');
      expect(svg.getAttribute('aria-label'), c.tag).toBe(`Static ${c.tag}`);

      // View controls stay hidden even if view.showControls was true
      const controls = sr.querySelector(
        '.mc-view-controls'
      ) as HTMLDivElement;
      expect(controls.hidden, c.tag).toBe(true);
    }
  });

  it('prevents hover styles, tooltips, events, and sunburst drilldown when isInteractive=false while still allowing animation', () => {
    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    document.body.appendChild(bar);

    const emitted: string[] = [];
    for (const evName of [
      'mc-tooltip-show',
      'mc-legend-tooltip-show',
      'mc-aria-focus',
      'mc-item-activate'
    ]) {
      bar.addEventListener(evName, () => emitted.push(evName));
    }

    bar.config = {
      data: SAMPLE_BAR_DATA,
      width: 560,
      height: 320,
      indexBy: 'quarter',
      keys: ['Cloud', 'Edge'],
      isInteractive: false,
      animate: true
    };

    const barEl = bar.shadowRoot?.querySelector(
      '.mc-bar-rect'
    ) as SVGRectElement;
    const legendItem = bar.shadowRoot?.querySelector(
      '.mc-legend-item'
    ) as SVGGElement;
    expect(barEl.style.cursor).not.toBe('pointer');
    expect(legendItem.style.cursor).toBe('default');

    barEl.dispatchEvent(new MouseEvent('mouseenter', { clientX: 80, clientY: 80 }));
    barEl.dispatchEvent(new FocusEvent('focus'));
    legendItem.dispatchEvent(
      new MouseEvent('mouseenter', { clientX: 80, clientY: 280 })
    );

    expect(barEl.style.filter).toBe('');
    expect(bar.shadowRoot?.querySelectorAll('mc-tooltip').length).toBe(0);
    expect(emitted).toEqual([]);
    // Animation remains independent of isInteractive
    expect(bar.resolveAnimationConfig().enabled).toBe(true);

    // Sunburst drilldown click does nothing when isInteractive=false
    const sun = document.createElement('mc-sunburst-chart') as MCSunburstChart;
    document.body.appendChild(sun);
    sun.config = {
      data: SAMPLE_SUNBURST_DATA,
      width: 440,
      height: 340,
      interactiveDrilldown: true,
      isInteractive: false
    };
    const initialArcs =
      sun.shadowRoot?.querySelectorAll('.mc-sunburst-arc').length ?? 0;
    const firstArc = sun.shadowRoot?.querySelector(
      '.mc-sunburst-arc'
    ) as SVGPathElement;
    expect(firstArc.style.cursor).toBe('default');
    firstArc.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(sun.shadowRoot?.querySelectorAll('.mc-sunburst-arc').length).toBe(
      initialArcs
    );
  });

  it('cleanly toggles isInteractive at runtime (true -> false -> true) and supports mouse-only mode (isInteractive: true, isFocusable: false)', () => {
    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    document.body.appendChild(bar);

    bar.config = {
      data: SAMPLE_BAR_DATA,
      width: 560,
      height: 320,
      indexBy: 'quarter',
      keys: ['Cloud', 'Edge'],
      isInteractive: true,
      isFocusable: true
    };

    // 1. Starts interactive + focusable
    expect(bar.shadowRoot?.querySelectorAll('mc-tooltip').length).toBe(2);
    expect(bar.shadowRoot?.querySelectorAll('[tabindex="0"]').length).toBeGreaterThan(
      0
    );

    // 2. Toggle isInteractive -> false at runtime: tooltips & tabindex cleanly removed
    bar.isInteractive = false;
    expect(bar.shadowRoot?.querySelectorAll('mc-tooltip').length).toBe(0);
    expect(bar.shadowRoot?.querySelectorAll('[tabindex]').length).toBe(0);
    expect(bar.getTooltipElement()).toBeNull();

    // 3. Toggle back to isInteractive -> true with isFocusable: false (mouse-only interactive!)
    bar.isFocusable = false;
    bar.isInteractive = true;
    expect(bar.isInteractive).toBe(true);
    expect(bar.isFocusable).toBe(false);
    expect(bar.shadowRoot?.querySelectorAll('mc-tooltip').length).toBe(2);
    // Zero tabindex anywhere (items, legends, labels) in mouse-only mode
    expect(bar.shadowRoot?.querySelectorAll('[tabindex]').length).toBe(0);

    // Hover tooltip STILL works in mouse-only mode!
    const barEl = bar.shadowRoot?.querySelector(
      '.mc-bar-rect'
    ) as SVGRectElement;
    barEl.dispatchEvent(
      new MouseEvent('mouseenter', { clientX: 100, clientY: 120 })
    );
    expect(bar.getTooltipElement()?.hidden).toBe(false);
    barEl.dispatchEvent(new MouseEvent('mouseleave'));
    expect(bar.getTooltipElement()?.hidden).toBe(true);

    // 4. Re-enabling isFocusable via attribute restores keyboard tabindex
    bar.setAttribute('is-focusable', 'true');
    expect(bar.isFocusable).toBe(true);
    expect(bar.shadowRoot?.querySelectorAll('[tabindex="0"]').length).toBeGreaterThan(
      0
    );
  });
});
