import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { baseChartStyles } from '../src/core/chart-styles';
import {
  computeFocusRingGeometry,
  hideChartFocusRing,
  syncChartFocusRing
} from '../src/core/chart-focus-ring';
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
} from '../apps/testbed/fixtures/sample-data';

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
    // Issue #333: graphics-symbol does not allow aria-valuenow per WAI-ARIA / axe aria-allowed-attr
    expect(first.getAttribute('aria-valuenow')).toBeNull();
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
      'Slice Scales accounts for 32.3%'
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

describe('Rounded Focus Ring Without Container Clipping (Issue #327)', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('moves rounded clipping to inner surfaces and exposes inset host/svg focus rings and .mc-focus-ring overlay styles', () => {
    const containerRule = baseChartStyles.match(/\.mc-chart-container\s*\{[^}]*\}/)?.[0] ?? '';
    expect(containerRule).toContain('border-radius: var(--_mc-radius)');
    expect(containerRule).not.toContain('overflow: hidden');

    const svgRule = baseChartStyles.match(/\.mc-chart-svg\s*\{[^}]*\}/)?.[0] ?? '';
    expect(svgRule).toContain('border-radius: inherit');
    expect(svgRule).toContain('overflow: hidden');

    expect(baseChartStyles).toContain('.mc-chart-webgl {\n    border-radius: inherit;\n  }');
    expect(baseChartStyles).toContain(':host(:focus-visible)');
    expect(baseChartStyles).toContain('.mc-chart-svg:focus-visible');
    expect(baseChartStyles).toContain('outline-offset: calc(-1 * var(--mc-focus-width, 2px))');
    expect(baseChartStyles).toContain('.mc-focus-ring');
    expect(baseChartStyles).toContain('.mc-chart-container[data-focus-ring-active] .mc-chart-svg :focus-visible');
  });

  it('computes clamped rounded focus ring geometry with concentric corner radii near container corners', () => {
    const container = { left: 10, top: 20, right: 410, bottom: 260, width: 400, height: 240 };

    expect(computeFocusRingGeometry({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }, container)).toBeNull();
    expect(computeFocusRingGeometry({ left: 20, top: 30, right: 60, bottom: 70, width: 40, height: 40 }, { ...container, width: 0 })).toBeNull();
    expect(computeFocusRingGeometry({ left: 500, top: 500, right: 540, bottom: 540, width: 40, height: 40 }, container)).toBeNull();

    // Interior item: padded by 2px, standard rounded ring radius
    const interior = computeFocusRingGeometry(
      { left: 110, top: 100, right: 170, bottom: 160, width: 60, height: 60 },
      container
    );
    expect(interior).toEqual({
      left: 98,
      top: 78,
      width: 64,
      height: 64,
      borderRadius: 'var(--mc-focus-radius, 6px)'
    });

    // Top-left corner item flush with container edge: clamped inside [2, W-2] and concentric top-left radius
    const topLeft = computeFocusRingGeometry(
      { left: 10, top: 20, right: 70, bottom: 70, width: 60, height: 50 },
      container
    );
    expect(topLeft).toEqual({
      left: 2,
      top: 2,
      width: 60,
      height: 50,
      borderRadius:
        'max(var(--mc-focus-radius, 6px), calc(var(--_mc-radius) - 2px)) var(--mc-focus-radius, 6px) var(--mc-focus-radius, 6px) var(--mc-focus-radius, 6px)'
    });

    // Bottom-right corner item overflowing container: clamped inside [2, W-2] x [2, H-2] with concentric bottom-right radius
    const bottomRight = computeFocusRingGeometry(
      { left: 360, top: 220, right: 430, bottom: 280, width: 70, height: 60 },
      container
    );
    expect(bottomRight).toEqual({
      left: 348,
      top: 198,
      width: 50,
      height: 40,
      borderRadius:
        'var(--mc-focus-radius, 6px) var(--mc-focus-radius, 6px) max(var(--mc-focus-radius, 6px), calc(var(--_mc-radius) - 2px)) var(--mc-focus-radius, 6px)'
    });

    // Full-surface item: all 4 corners concentric
    const full = computeFocusRingGeometry(container, container);
    expect(full).toEqual({
      left: 2,
      top: 2,
      width: 396,
      height: 236,
      borderRadius: 'max(var(--mc-focus-radius, 6px), calc(var(--_mc-radius) - 2px))'
    });
  });

  it('tracks keyboard-focused SVG targets via .mc-focus-ring overlay and cleans up on zoom/blur/disconnect', () => {
    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    document.body.appendChild(bar);
    bar.config = {
      data: SAMPLE_BAR_DATA,
      width: 520,
      height: 300,
      indexBy: 'quarter',
      keys: ['Cloud', 'Edge'],
      view: { zoomable: true, showControls: true }
    };

    const container = bar.shadowRoot!.querySelector<HTMLElement>('.mc-chart-container')!;
    const svg = bar.shadowRoot!.querySelector<SVGSVGElement>('.mc-chart-svg')!;
    const ring = bar.shadowRoot!.querySelector<HTMLElement>('.mc-focus-ring')!;
    const firstBar = bar.shadowRoot!.querySelector<SVGRectElement>('.mc-bar-rect.mc-aria-item')!;

    expect(ring.getAttribute('part')).toBe('focus-ring');
    expect(ring.hidden).toBe(true);

    vi.spyOn(container, 'getBoundingClientRect').mockReturnValue({
      left: 0, top: 0, right: 520, bottom: 300, width: 520, height: 300, x: 0, y: 0, toJSON: () => ({})
    });
    const barRectSpy = vi.spyOn(firstBar, 'getBoundingClientRect').mockReturnValue({
      left: 0, top: 0, right: 48, bottom: 90, width: 48, height: 90, x: 0, y: 0, toJSON: () => ({})
    });
    const matchesSpy = vi.spyOn(firstBar, 'matches').mockReturnValue(true);

    // Keyboard focusin positions clamped rounded focus ring and suppresses clipped SVG outline
    firstBar.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    expect(ring.hidden).toBe(false);
    expect(container.hasAttribute('data-focus-ring-active')).toBe(true);
    expect(ring.style.left).toBe('2px');
    expect(ring.style.top).toBe('2px');
    expect(ring.style.width).toBe('48px');
    expect(ring.style.height).toBe('90px');
    expect(ring.style.getPropertyValue('--_mc-focus-radius')).toContain('calc(var(--_mc-radius) - 2px)');

    // mc-zoom re-syncs geometry when activeElement is inside SVG
    barRectSpy.mockReturnValue({
      left: 80, top: 60, right: 140, bottom: 160, width: 60, height: 100, x: 80, y: 60, toJSON: () => ({})
    });
    vi.spyOn(bar.shadowRoot!, 'activeElement', 'get').mockReturnValue(firstBar);
    bar.dispatchEvent(new CustomEvent('mc-zoom', { detail: { k: 1.5, x: 10, y: 5 } }));
    expect(ring.style.left).toBe('78px');
    expect(ring.style.top).toBe('58px');

    // Non-focus-visible target (e.g. pointer focus) does not show keyboard focus ring
    matchesSpy.mockReturnValue(false);
    expect(syncChartFocusRing(bar.shadowRoot, firstBar)).toBe(false);
    expect(ring.hidden).toBe(true);
    expect(container.hasAttribute('data-focus-ring-active')).toBe(false);

    // Fallback when :focus-visible selector throws
    matchesSpy.mockImplementation((sel: string) => {
      if (sel === ':focus-visible') throw new Error('unsupported');
      return sel === ':focus';
    });
    expect(syncChartFocusRing(bar.shadowRoot, firstBar)).toBe(true);
    expect(ring.hidden).toBe(false);

    // Focusing SVG root itself hides the inner item overlay (uses inset .mc-chart-svg:focus-visible)
    expect(syncChartFocusRing(bar.shadowRoot, svg)).toBe(false);
    expect(ring.hidden).toBe(true);

    // focusout & null shadowRoot safety
    firstBar.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    expect(ring.hidden).toBe(false);
    firstBar.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    expect(ring.hidden).toBe(true);
    expect(container.hasAttribute('data-focus-ring-active')).toBe(false);

    expect(syncChartFocusRing(null)).toBe(false);
    hideChartFocusRing(null);
    bar.remove();
  });
});
