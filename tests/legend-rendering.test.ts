import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import {
  LabelEngine,
  createDefaultTheme,
  MCLineChart,
  MCBarChart,
  MCPieChart,
  MCLegendElement,
  MCTooltipElement,
  computeLegendLayout,
  createDefaultLegendConfig,
  registerModernCharts,
  type LegendItem,
  type TooltipPayload
} from '../src/index';
import {
  SAMPLE_BAR_DATA,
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

describe('Unified SVG <mc-legend> Component (Issue #16)', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('supports all 4 positions (top, bottom, left, right) and 4-side padding with automatic margin reservation', () => {
    const positions = ['top', 'bottom', 'left', 'right'] as const;

    for (const position of positions) {
      const bar = document.createElement('mc-bar-chart') as MCBarChart;
      document.body.appendChild(bar);
      bar.config = {
        data: SAMPLE_BAR_DATA,
        width: 640,
        height: 360,
        indexBy: 'quarter',
        keys: ['Cloud', 'Edge', 'AI'],
        legend: {
          position,
          padding: { top: 14, right: 18, bottom: 16, left: 20 }
        }
      };

      const legendG = bar.shadowRoot?.querySelector('.mc-legend') as SVGGElement | null;
      expect(legendG).not.toBeNull();
      expect(legendG?.getAttribute('data-legend-position')).toBe(position);
      expect(legendG?.getAttribute('role')).toBe('list');
      expect(legendG?.classList.contains(`mc-legend--${position}`)).toBe(true);

      const items = legendG?.querySelectorAll('.mc-legend-item') ?? [];
      expect(items.length).toBe(3);

      const dims = bar.resolveDimensions();
      if (position === 'top') {
        expect(dims.margin.top).toBeGreaterThanOrEqual(48);
      } else if (position === 'bottom') {
        expect(dims.margin.bottom).toBeGreaterThanOrEqual(76);
      } else if (position === 'left') {
        expect(dims.margin.left).toBeGreaterThanOrEqual(136);
      } else if (position === 'right') {
        expect(dims.margin.right).toBeGreaterThanOrEqual(136);
      }
    }

    // legend: false disables the legend completely
    const hiddenBar = document.createElement('mc-bar-chart') as MCBarChart;
    document.body.appendChild(hiddenBar);
    hiddenBar.config = {
      data: SAMPLE_BAR_DATA,
      width: 600,
      height: 360,
      indexBy: 'quarter',
      keys: ['Cloud', 'Edge'],
      legend: false
    };
    expect(hiddenBar.shadowRoot?.querySelector('.mc-legend')).toBeNull();
  });

  it('uses @chenglou/pretext to center each legend row accurately and wraps by default (disableable via wrap: false)', () => {
    const labelEngine = new LabelEngine();
    const theme = createDefaultTheme('light', 'shadcn');
    const items: LegendItem[] = [
      { id: 'North America Enterprise', label: 'North America Enterprise', color: '#38bdf8' },
      { id: 'Europe & UK Commercial', label: 'Europe & UK Commercial', color: '#a855f7' },
      { id: 'Asia-Pacific Cloud', label: 'Asia-Pacific Cloud', color: '#10b981' },
      { id: 'Latin America Growth', label: 'Latin America Growth', color: '#f59e0b' }
    ];

    const measure = (text: string, opts?: { type?: 'legend'; fontSize?: number; maxWidth?: number }) =>
      labelEngine.measure(text, opts ?? { type: 'legend' }, theme);

    // Narrow width with default wrap: true -> wraps onto multiple rows, each centered symmetrically
    const wrappedCfg = createDefaultLegendConfig({
      position: 'bottom',
      padding: { top: 10, right: 16, bottom: 12, left: 20 }
    });
    const wrapped = computeLegendLayout(items, wrappedCfg, 280, 200, measure, theme);
    expect(wrapped.rowCount).toBeGreaterThan(1);

    // Verify exact horizontal centering inside [pad.left, availableWidth - pad.right] for every row
    const usableLeft = 20;
    const usableRight = 280 - 16;
    for (let r = 0; r < wrapped.rowCount; r++) {
      const rowItems = wrapped.items.filter((i) => i.rowIndex === r);
      const minX = rowItems[0].x;
      const last = rowItems[rowItems.length - 1];
      const maxX = last.x + last.width;
      const leftGap = minX - usableLeft;
      const rightGap = usableRight - maxX;
      expect(Math.abs(leftGap - rightGap)).toBeLessThan(0.5);
    }

    // With wrap: false -> all items remain on a single row (rowIndex === 0)
    const noWrapCfg = createDefaultLegendConfig({
      position: 'bottom',
      wrap: false,
      padding: { top: 10, right: 16, bottom: 12, left: 20 }
    });
    const singleRow = computeLegendLayout(items, noWrapCfg, 280, 200, measure, theme);
    expect(singleRow.rowCount).toBe(1);
    expect(singleRow.items.every((i) => i.rowIndex === 0)).toBe(true);

    // Verify DOM attributes on an actual narrow chart
    const line = document.createElement('mc-line-chart') as MCLineChart;
    document.body.appendChild(line);
    line.config = {
      data: items.map((it) => ({
        id: it.id,
        data: [
          { x: 'Jan', y: 10 },
          { x: 'Feb', y: 20 }
        ]
      })),
      width: 300,
      height: 280,
      legend: { position: 'bottom', wrap: true }
    };
    const wrappedLegend = line.shadowRoot?.querySelector('.mc-legend')!;
    expect(Number(wrappedLegend.getAttribute('data-legend-rows'))).toBeGreaterThan(1);

    line.config = { ...line.config, legend: { position: 'bottom', wrap: false } };
    const noWrapLegend = line.shadowRoot?.querySelector('.mc-legend')!;
    expect(Number(noWrapLegend.getAttribute('data-legend-rows'))).toBe(1);
  });

  it.each(['ltr', 'rtl'] as const)(
    'draws each wrapped legend row at its physical left, center or right in %s',
    (direction) => {
      const line = document.createElement('mc-line-chart') as MCLineChart;
      const base: MCLineChart['config'] = {
        data: ['North America Enterprise', 'Europe Commercial', 'Asia-Pacific Cloud', 'Latin America Growth']
          .map(id => ({ id, data: [{ x: 'Jan', y: 10 }, { x: 'Feb', y: 20 }] })),
        width: 360,
        height: 300,
        autoSize: true,
        animate: false,
        i18n: { direction }
      };
      document.body.append(line);

      const padding = { top: 10, right: 16, bottom: 12, left: 20 };
      for (const position of ['bottom-left', 'bottom-center', 'bottom-right'] as const) {
        line.setConfig({ ...base, legend: { position, padding } });
        const legend = line.shadowRoot!.querySelector('.mc-legend')!;
        const rowCount = Number(legend.getAttribute('data-legend-rows'));
        expect(rowCount).toBeGreaterThan(1);

        const rightEdge = line.resolveDimensions().innerWidth - padding.right;
        for (let row = 0; row < rowCount; row++) {
          const items = Array.from(legend.querySelectorAll(`[data-legend-row="${row}"]`));
          expect(items.length).toBeGreaterThan(0);
          const bounds = items.map(item => {
            const [x] = item.getAttribute('transform')!.slice('translate('.length, -1).split(',').map(Number);
            const hit = item.querySelector('.mc-legend-hit')!;
            // The hit target adds the same inset outside both edges.
            const itemWidth = Number(hit.getAttribute('width')) + 2 * Number(hit.getAttribute('x'));
            return { left: x, right: x + itemWidth };
          });
          const left = Math.min(...bounds.map(bound => bound.left));
          const right = Math.max(...bounds.map(bound => bound.right));
          if (position === 'bottom-left') expect(left).toBeCloseTo(padding.left);
          if (position === 'bottom-center') expect(left - padding.left).toBeCloseTo(rightEdge - right);
          if (position === 'bottom-right') expect(right).toBeCloseTo(rightEdge);
        }
      }
    }
  );

  it.each(['ltr', 'rtl'] as const)(
    'aligns wrapped columns on either side to the selected vertical slot in %s',
    (direction) => {
      const line = document.createElement('mc-line-chart') as MCLineChart;
      const base: MCLineChart['config'] = {
        data: ['Enterprise', 'Commercial', 'Cloud', 'Growth', 'Regional']
          .map(id => ({ id, data: [{ x: 'Jan', y: 10 }, { x: 'Feb', y: 20 }] })),
        width: 640,
        height: 260,
        autoSize: true,
        animate: false,
        i18n: { direction }
      };
      document.body.append(line);

      const padding = { top: 12, right: 16, bottom: 20, left: 18 };
      for (const side of ['left', 'right'] as const) {
        for (const alignment of ['top', 'center', 'bottom'] as const) {
          line.setConfig({ ...base, legend: { position: `${side}-${alignment}`, padding, rowGap: 64 } });
          const legend = line.shadowRoot!.querySelector('.mc-legend')!;
          const columnCount = Number(legend.getAttribute('data-legend-columns'));
          expect(columnCount).toBeGreaterThan(1);

          const bottomEdge = line.resolveDimensions().innerHeight - padding.bottom;
          for (let column = 0; column < columnCount; column++) {
            const items = Array.from(legend.querySelectorAll(`[data-legend-col="${column}"]`));
            expect(items.length).toBeGreaterThan(0);
            const bounds = items.map(item => {
              const [, y] = item.getAttribute('transform')!.slice('translate('.length, -1).split(',').map(Number);
              const hit = item.querySelector('.mc-legend-hit')!;
              // The hit target extends two pixels above and below the item.
              const halfHeight = Number(hit.getAttribute('height')) / 2 - 2;
              return { top: y - halfHeight, bottom: y + halfHeight };
            });
            const top = Math.min(...bounds.map(bound => bound.top));
            const bottom = Math.max(...bounds.map(bound => bound.bottom));
            if (alignment === 'top') expect(top).toBeCloseTo(padding.top);
            if (alignment === 'center') expect(top - padding.top).toBeCloseTo(bottomEdge - bottom);
            if (alignment === 'bottom') expect(bottom).toBeCloseTo(bottomEdge);
          }
        }
      }
    }
  );

  it.each([
    ['top-center', 'top'],
    ['bottom-center', 'bottom'],
    ['left-center', 'left'],
    ['right-center', 'right']
  ] as const)('renders %s and its legacy %s shorthand in the same place via mc-legend', (position, legacy) => {
    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    const control = document.createElement('mc-legend');
    control.setAttribute('position', position);
    bar.append(control);
    bar.setConfig({
      data: SAMPLE_BAR_DATA,
      width: 640,
      height: 360,
      indexBy: 'quarter',
      keys: ['Cloud', 'Edge', 'AI'],
      autoSize: true,
      animate: false
    });
    document.body.append(bar);

    const renderedGeometry = () => {
      const group = bar.shadowRoot!.querySelector('.mc-legend')!;
      return {
        anchor: group.getAttribute('transform'),
        items: Array.from(group.querySelectorAll('.mc-legend-item'), item => item.getAttribute('transform')),
        margins: bar.resolveDimensions().margin
      };
    };

    expect(bar.resolveLegendConfig().position).toBe(position);
    const named = renderedGeometry();
    expect(named.items).toHaveLength(3);

    control.setAttribute('position', legacy);
    expect(bar.resolveLegendConfig().position).toBe(legacy);
    expect(renderedGeometry()).toEqual(named);
  });

  it('shows a dedicated legend tooltip on hover and keyboard Tab focus, separate from item tooltip, with custom config & disable flag', () => {
    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    document.body.appendChild(bar);

    let legendEventDetail: TooltipPayload<LegendItem> | null = null;
    bar.addEventListener('mc-legend-tooltip-show', (e: Event) => {
      legendEventDetail = (e as CustomEvent).detail;
    });

    bar.config = {
      data: SAMPLE_BAR_DATA,
      width: 620,
      height: 360,
      indexBy: 'quarter',
      keys: ['Cloud', 'Edge', 'AI'],
      legend: {
        position: 'top',
        tooltip: {
          offsetX: 16,
          renderer: (payload, defaultRender) => {
            const box = document.createElement('div');
            box.appendChild(defaultRender());
            const note = document.createElement('span');
            note.className = 'custom-legend-tip';
            note.textContent = `LegendCustom:${payload.title}:${payload.datum?.index}`;
            box.appendChild(note);
            return box;
          }
        }
      }
    };

    const itemTip = bar.getTooltipElement()!;
    const legendTip = bar.getLegendTooltipElement()!;
    expect(legendTip).not.toBeNull();
    expect(legendTip).not.toBe(itemTip);
    expect(legendTip.getAttribute('exportparts')).toContain('tooltip: legend-tooltip');
    expect(legendTip.getAttribute('exportparts')).toContain('header: legend-tooltip-header');

    const legendItems = bar.shadowRoot?.querySelectorAll('.mc-legend-item') ?? [];
    expect(legendItems.length).toBe(3);
    const firstLegend = legendItems[0] as SVGGElement;
    expect(firstLegend.getAttribute('tabindex')).toBe('0');

    // 1. Hover triggers dedicated legend tooltip ONLY (chart item tooltip remains hidden)
    firstLegend.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 200, clientY: 50 })
    );
    expect(legendTip.hidden).toBe(false);
    expect(itemTip.hidden).toBe(true);
    expect(legendTip.shadowRoot?.querySelector('.custom-legend-tip')?.textContent).toBe(
      'LegendCustom:Cloud:0'
    );
    expect((legendEventDetail as TooltipPayload<LegendItem> | null)?.title).toBe('Cloud');

    firstLegend.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
    expect(legendTip.hidden).toBe(true);

    // 2. Keyboard Tab focus triggers the same dedicated legend tooltip, and Escape / blur hides it
    const secondLegend = legendItems[1] as SVGGElement;
    secondLegend.dispatchEvent(new FocusEvent('focus'));
    expect(legendTip.hidden).toBe(false);
    expect(itemTip.hidden).toBe(true);
    expect(legendTip.shadowRoot?.querySelector('.custom-legend-tip')?.textContent).toBe(
      'LegendCustom:Edge:1'
    );

    secondLegend.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(legendTip.hidden).toBe(true);

    secondLegend.dispatchEvent(new FocusEvent('focus'));
    expect(legendTip.hidden).toBe(false);
    secondLegend.dispatchEvent(new FocusEvent('blur'));
    expect(legendTip.hidden).toBe(true);

    // 3. Disabling legend tooltip via enableTooltip: false suppresses both hover and focus
    bar.config = {
      ...bar.config,
      legend: { position: 'top', enableTooltip: false }
    };
    const disabledItem = bar.shadowRoot?.querySelector('.mc-legend-item') as SVGGElement;
    disabledItem.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 200, clientY: 50 })
    );
    expect(legendTip.hidden).toBe(true);
    disabledItem.dispatchEvent(new FocusEvent('focus'));
    expect(legendTip.hidden).toBe(true);

    // 4. Disabling via legend.tooltip: false also suppresses legend tooltip
    bar.config = {
      ...bar.config,
      legend: { position: 'top', tooltip: false }
    };
    const disabledItem2 = bar.shadowRoot?.querySelector('.mc-legend-item') as SVGGElement;
    disabledItem2.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true, clientX: 200, clientY: 50 })
    );
    expect(legendTip.hidden).toBe(true);
  });

  it('supports declarative <mc-legend> with nested <mc-tooltip> and renders across all 8 categorical-legend charts', () => {
    // Declarative <mc-legend> with nested <mc-tooltip>
    const pie = document.createElement('mc-pie-chart') as MCPieChart;
    const declLegend = document.createElement('mc-legend') as MCLegendElement;
    declLegend.setAttribute('position', 'right');
    declLegend.setAttribute('wrap', 'false');
    declLegend.setAttribute('padding-top', '16');
    declLegend.setAttribute('padding-left', '22');

    const nestedTip = document.createElement('mc-tooltip') as MCTooltipElement;
    const tpl = document.createElement('template');
    tpl.innerHTML = '<div>Series: {{title}} ({{datum.color}})</div>';
    nestedTip.appendChild(tpl);
    declLegend.appendChild(nestedTip);
    pie.appendChild(declLegend);
    document.body.appendChild(pie);

    pie.config = {
      data: SAMPLE_PIE_DATA,
      width: 600,
      height: 360
    };

    const resolvedLegend = pie.resolveLegendConfig();
    expect(resolvedLegend.position).toBe('right');
    expect(resolvedLegend.wrap).toBe(false);
    expect(resolvedLegend.padding.top).toBe(16);
    expect(resolvedLegend.padding.left).toBe(22);

    const legendItem = pie.shadowRoot?.querySelector('.mc-legend-item') as SVGGElement;
    legendItem.dispatchEvent(new FocusEvent('focus'));
    const legendTip = pie.getLegendTooltipElement()!;
    expect(legendTip.hidden).toBe(false);
    expect(legendTip.renderedHtml).toContain('Series:');

    // Verify all 8 categorical-legend charts use the unified SVG legend
    const legendCharts: { tag: string; config: any }[] = [
      { tag: 'mc-bar-chart', config: { data: SAMPLE_BAR_DATA, width: 520, height: 320, indexBy: 'quarter', keys: ['Cloud', 'Edge'], legend: { position: 'top' } } },
      { tag: 'mc-line-chart', config: { data: SAMPLE_LINE_DATA, width: 520, height: 320, legend: { position: 'bottom' } } },
      { tag: 'mc-pie-chart', config: { data: SAMPLE_PIE_DATA, width: 520, height: 320, legend: { position: 'right' } } },
      { tag: 'mc-radar-chart', config: { data: SAMPLE_RADAR_DATA, width: 520, height: 320, indexBy: 'metric', keys: ['PlatformA', 'PlatformB'], legend: { position: 'left' } } },
      { tag: 'mc-scatter-chart', config: { data: SAMPLE_SCATTER_DATA, width: 520, height: 320, legend: { position: 'top' } } },
      { tag: 'mc-sunburst-chart', config: { data: SAMPLE_SUNBURST_DATA, width: 520, height: 320, legend: { position: 'bottom' } } },
      { tag: 'mc-treemap-chart', config: { data: SAMPLE_SUNBURST_DATA, width: 520, height: 320, legend: { position: 'bottom' } } },
      { tag: 'mc-sankey-chart', config: { data: SAMPLE_SANKEY_DATA, width: 520, height: 320, legend: { position: 'bottom' } } }
    ];

    for (const c of legendCharts) {
      const el = document.createElement(c.tag) as any;
      document.body.appendChild(el);
      el.config = c.config;
      const g = el.shadowRoot?.querySelector('.mc-legend');
      expect(g, `${c.tag} should render unified .mc-legend`).not.toBeNull();
      expect(g?.getAttribute('data-legend-position')).toBe(c.config.legend.position);
      expect(g?.querySelectorAll('.mc-legend-item').length).toBeGreaterThan(0);
    }
  });

  it('respects configurable swatchGap and lineSwatchWidth in config, layout, and <mc-legend> attributes (Issue #319)', () => {
    const defaults = createDefaultLegendConfig();
    expect(defaults.swatchGap).toBe(5);
    expect(defaults.lineSwatchWidth).toBe(16);

    const clamped = createDefaultLegendConfig({ swatchGap: -4, lineSwatchWidth: 2 });
    expect(clamped.swatchGap).toBe(0);
    expect(clamped.lineSwatchWidth).toBe(4);

    const theme = createDefaultTheme('light', 'shadcn');
    const labelEngine = new LabelEngine();
    const measure = (text: string, opts?: { type?: 'legend'; fontSize?: number; maxWidth?: number }) =>
      labelEngine.measure(text, opts ?? { type: 'legend' }, theme);
    const sampleItems: LegendItem[] = [
      { id: 's1', label: 'Series A', color: '#3b82f6', swatch: 'square' },
      { id: 'm1', label: 'Target', color: '#ef4444', swatch: 'line' }
    ];
    const compact = computeLegendLayout(
      sampleItems,
      createDefaultLegendConfig({ position: 'bottom', swatchSize: 10, swatchGap: 5, lineSwatchWidth: 16 }),
      520,
      320,
      measure,
      theme
    );
    const wide = computeLegendLayout(
      sampleItems,
      createDefaultLegendConfig({ position: 'bottom', swatchSize: 10, swatchGap: 12, lineSwatchWidth: 24 }),
      520,
      320,
      measure,
      theme
    );
    expect(wide.swatchGap).toBe(12);
    expect(wide.lineSwatchWidth).toBe(24);
    expect(wide.items[0].width).toBeGreaterThan(compact.items[0].width);
    expect(wide.items[1].width).toBeGreaterThan(compact.items[1].width);

    const sideLayout = computeLegendLayout(
      sampleItems,
      createDefaultLegendConfig({ position: 'right', swatchSize: 10, swatchGap: 12, lineSwatchWidth: 24 }),
      520,
      320,
      measure,
      theme
    );
    expect(sideLayout.swatchGap).toBe(12);
    expect(sideLayout.lineSwatchWidth).toBe(24);

    const emptyLayout = computeLegendLayout(
      [],
      createDefaultLegendConfig({ position: 'bottom', swatchGap: 8, lineSwatchWidth: 22 }),
      520,
      320,
      measure,
      theme
    );
    expect(emptyLayout.swatchGap).toBe(8);
    expect(emptyLayout.lineSwatchWidth).toBe(22);

    for (const position of ['bottom', 'right'] as const) {
      const line = document.createElement('mc-line-chart') as MCLineChart;
      document.body.appendChild(line);
      line.config = {
        data: SAMPLE_LINE_DATA,
        width: 520,
        height: 320,
        markers: [{ id: 'target', type: 'line', axis: 'y', value: 50, legend: { enabled: true, label: 'Target' } }],
        legend: { position, swatchSize: 10, swatchGap: 12, lineSwatchWidth: 24 }
      };

      const markerItem = line.shadowRoot?.querySelector('.mc-legend-item[data-legend-kind="marker"]') as SVGGElement | null;
      const swatchLine = markerItem?.querySelector('.mc-legend-swatch--line') as SVGLineElement | null;
      const markerLabelG = markerItem?.querySelector('g.mc-label') as SVGGElement | null;
      expect(swatchLine).not.toBeNull();
      expect(markerLabelG).not.toBeNull();
      expect(Number(swatchLine!.getAttribute('x2')) - Number(swatchLine!.getAttribute('x1'))).toBe(24);
      expect(markerLabelG!.getAttribute('transform')).toBe('translate(36, 0)');

      const seriesItem = line.shadowRoot?.querySelector('.mc-legend-item[data-legend-kind="series"]') as SVGGElement | null;
      const seriesLabelG = seriesItem?.querySelector('g.mc-label') as SVGGElement | null;
      expect(seriesLabelG).not.toBeNull();
      expect(seriesLabelG!.getAttribute('transform')).toBe('translate(22, 0)');
    }

    const decl = document.createElement('mc-legend') as MCLegendElement;
    decl.setAttribute('swatch-gap', '9');
    decl.setAttribute('line-swatch-width', '20');
    expect(decl.toLegendConfig()).toMatchObject({ swatchGap: 9, lineSwatchWidth: 20 });
  });
});
