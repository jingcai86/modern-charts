import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  parseColorToRgb,
  registerModernCharts,
  type HeatmapRow,
  type LegendItem,
  type MCHeatmapChart
} from '../src/index';
import {
  RENDERER_MODES,
  dispatchPlotPointerEvent,
  installRendererHarness,
  readRenderedHeatmapCells,
  type RendererTestHarness
} from './helpers/renderer-harness';
import { LEGEND_SLOTS } from './helpers/legend-slots';

const HEATMAP_DATA: HeatmapRow[] = [
  {
    id: 'Node-A',
    data: [
      { x: '00:00', y: 20 },
      { x: '06:00', y: 80 },
      { x: '12:00', y: null }
    ]
  },
  {
    id: 'Node-B',
    data: [
      { x: '00:00', y: 50 },
      { x: '06:00', y: 100 }
      // '12:00' intentionally omitted to test missing intersection emptyColor
    ]
  }
];

function legendOrigin(heatmap: MCHeatmapChart): number[] {
  const legend = heatmap.shadowRoot!.querySelector('.mc-legend')!;
  return legend.getAttribute('transform')!.slice('translate('.length, -1).split(',').map(Number);
}

describe.each(RENDERER_MODES)(
  'Heatmap Chart Enhancements (Issue #73) [%s]',
  (renderer) => {
    let harness: RendererTestHarness;

    function mountHeatmap(config: MCHeatmapChart['config']): MCHeatmapChart {
      const heatmap = document.createElement('mc-heatmap-chart') as MCHeatmapChart;
      heatmap.config = {
        width: 660,
        height: 400,
        renderer,
        // Color/legend assertions read GPU buffers synchronously; skip the entry fade.
        animate: false,
        data: HEATMAP_DATA,
        ...config
      };
      document.body.appendChild(heatmap);
      return heatmap;
    }

    function cellRgbFills(heatmap: MCHeatmapChart): [number, number, number][] {
      return readRenderedHeatmapCells(heatmap, harness).map((c) => c.fillRgb);
    }

    beforeAll(async () => {
      await registerModernCharts();
    });

    beforeEach(() => {
      harness = installRendererHarness(renderer);
    });

    afterEach(() => {
      harness.restore();
      document.body.innerHTML = '';
    });

    it('defaults to a centered legend below the plot', () => {
      const heatmap = mountHeatmap({});

      expect(heatmap.activeRenderer).toBe(renderer);
      expect(heatmap.resolveLegendConfig()).toMatchObject({ position: 'bottom', align: 'middle' });
      expect(heatmap.shadowRoot!.querySelector('.mc-legend--continuous[data-legend-position="bottom"]')).not.toBeNull();
      expect(legendOrigin(heatmap)[1]).toBeGreaterThan(heatmap.resolveDimensions().innerHeight);
    });

    it('supports xInnerPadding, yInnerPadding, forceSquare,sizeVariation, emptyColor, and min/max domain bounds', () => {
      const heatmap = document.createElement('mc-heatmap-chart') as MCHeatmapChart;
      document.body.appendChild(heatmap);

      heatmap.config = {
        width: 540,
        height: 320,
        renderer,
        xInnerPadding: 0.2,
        yInnerPadding: 0.05,
        forceSquare: true,
        sizeVariation: 0.5,
        emptyColor: '#334155',
        min: 0,
        max: 100,
        data: HEATMAP_DATA
      };

      const cells = readRenderedHeatmapCells(heatmap, harness);
      // 2 rows x 3 columns = 6 cells (including explicit null and omitted intersection)
      expect(cells.length).toBe(6);

      const emptyCells = cells.filter((c) => c.isEmpty);
      expect(emptyCells.length).toBe(2);
      expect(emptyCells[0].fillRgb).toEqual(parseColorToRgb('#334155'));

      // Verify forceSquare (width === height) and sizeVariation (y=20 cell is smaller than y=100 cell)
      const lowCell = cells.find((c) => c.rowId === 'Node-A' && c.colId === '00:00')!;
      const highCell = cells.find((c) => c.rowId === 'Node-B' && c.colId === '06:00')!;
      expect(lowCell.width).toBeCloseTo(lowCell.height, 3);
      expect(highCell.width).toBeGreaterThan(lowCell.width);
    });

    it('fits circle cells to their bands even when the available diameter is below 2 px', () => {
      const heatmap = mountHeatmap({
        width: 320,
        height: 180,
        layers: ['cells'],
        cellShape: 'circle',
        data: [{
          id: 'Dense',
          data: Array.from({ length: 220 }, (_, index) => ({ x: String(index), y: index }))
        }]
      });

      const [first, second] = readRenderedHeatmapCells(heatmap, harness);
      expect(first.shape).toBe('circle');
      expect(first.width).toBeLessThan(2);
      expect(first.width).toBeCloseTo(first.height);
      expect(first.x + first.width).toBeLessThan(second.x);

      if (renderer === 'webgl') {
        dispatchPlotPointerEvent(
          heatmap,
          renderer,
          'mousemove',
          first.x + first.width / 2,
          first.y + first.height / 2
        );
        expect(harness.getCapture(heatmap)?.uniforms.get('uMarkHover')).toEqual([0, 1.12]);
        expect(heatmap.getTooltipElement()?.hidden).toBe(false);
      }
    });

    it('paints gapless SVG cells without antialiasing seams', () => {
      const heatmap = mountHeatmap({ cellPadding: 0, borderRadius: 0 });
      const shapeRendering = () => heatmap.shadowRoot!
        .querySelector('.mc-layer--cells')!.getAttribute('shape-rendering');
      expect(shapeRendering()).toBe(renderer === 'svg' ? 'crispEdges' : null);

      const gapless = heatmap.config;
      for (const config of [{ xInnerPadding: 0.1 }, { borderRadius: 4 }, { cellShape: 'circle' }] as const) {
        heatmap.setConfig({ ...gapless, ...config });
        expect(shapeRendering()).toBeNull();
      }
    });

    it('treats the visible shape of a rounded cell as its hit area', () => {
      const heatmap = mountHeatmap({ borderRadius: 24 });
      const [cell] = readRenderedHeatmapCells(heatmap, harness);
      const clicks = vi.fn();
      heatmap.on('heatmapCell:click', clicks);

      // SVG already excludes rounded corners during browser hit testing.
      if (renderer === 'webgl') {
        dispatchPlotPointerEvent(heatmap, renderer, 'click', cell.x + 1, cell.y + 1);
        expect(clicks).not.toHaveBeenCalled();
      }
      dispatchPlotPointerEvent(
        heatmap,
        renderer,
        'click',
        cell.x + cell.width / 2,
        cell.y + cell.height / 2,
        heatmap.shadowRoot!.querySelector('.mc-heatmap-cell')
      );
      expect(clicks).toHaveBeenCalledTimes(1);
    });

    it('uses the ten default discrete swatches as cell colors and clamps out-of-range values', () => {
      const values = [-0.05, 0, 0.05, 0.2999, 0.3, 0.99, 1, 1.05, null];
      const legend = { type: 'discrete', min: 0, max: 1 } as const;
      const heatmap = mountHeatmap({
        data: [{ id: 'A', data: values.map((y, index) => ({ x: String(index), y })) }],
        emptyColor: '#334155',
        legend
      });
      const root = heatmap.shadowRoot!;
      expect(root.querySelector('.mc-legend--discrete[data-legend-position="bottom"]')).not.toBeNull();
      const swatches = () => Array.from(root.querySelectorAll('.mc-legend-discrete-block'));
      const swatchRgbs = () =>
        swatches().map((block) => parseColorToRgb(block.getAttribute('fill') ?? '')!);
      const cellRgbs = () => {
        const rendered = readRenderedHeatmapCells(heatmap, harness);
        return values.map((_, index) => rendered.find((c) => c.colId === String(index))?.fillRgb);
      };

      expect(swatches()).toHaveLength(10);
      expect(swatches()[3].getAttribute('data-min')).toBe('0.3');
      expect(swatches().at(-1)?.getAttribute('data-max-inclusive')).toBe('true');
      const colors = swatchRgbs();
      const expected = [0, 0, 0, 2, 3, 9, 9, 9].map((index) => colors[index]);
      expect(new Set(colors.map((c) => c.join(','))).size).toBe(10);
      expect(cellRgbs()).toEqual([...expected, parseColorToRgb('#334155')]);

      heatmap.setConfig({ ...heatmap.config, legend: { ...legend, enabled: false } });
      expect(swatches()).toHaveLength(0);
      expect(cellRgbs()).toEqual([...expected, parseColorToRgb('#334155')]);

      heatmap.setConfig({ ...heatmap.config, legend: { ...legend, steps: 4 } });
      expect(swatches()).toHaveLength(4);
      expect(cellRgbs()[4]).toEqual(swatchRgbs()[1]);

      const fourStepColors = cellRgbs();
      heatmap.setConfig({ ...heatmap.config, layers: ['axes', 'cells', 'labels'] });
      expect(swatches()).toHaveLength(0);
      expect(cellRgbs()).toEqual(fourStepColors);
    });

    it.each([
      ['top', 184, 16],
      ['bottom', 184, 16],
      ['left', 16, 128],
      ['right', 16, 128]
    ] as const)('positions the continuous gradient at %s with custom geometry and end labels', (position, width, height) => {
      const heatmap = mountHeatmap({
        legend: { position, width, height, borderRadius: 3, minLabel: 'Idle', maxLabel: 'Full' }
      });
      const legend = heatmap.shadowRoot!.querySelector(
        `.mc-legend--continuous[data-legend-position="${position}"]`
      )!;
      const bar = legend.querySelector('.mc-legend-gradient-bar')!;
      expect(bar.getAttribute('width')).toBe(String(width));
      expect(bar.getAttribute('height')).toBe(String(height));
      expect(bar.getAttribute('rx')).toBe('3');
      expect(legend.querySelector('[data-label-id="legend-continuous-min"]')?.textContent).toBe('Idle');
      expect(legend.querySelector('[data-label-id="legend-continuous-max"]')?.textContent).toBe('Full');
    });

    it.each([
      ['top', 'continuous'],
      ['bottom', 'continuous'],
      ['left', 'discrete'],
      ['right', 'discrete']
    ] as const)('aligns the %s legend from physical start to end on its side', (position, type) => {
      const horizontal = position === 'top' || position === 'bottom';
      const along = horizontal ? 0 : 1;
      const length = 120;
      const padding = { left: 20, right: 36, top: 10, bottom: 26 };
      const legend = {
        type, position, padding, labelPlacement: 'none',
        width: horizontal ? length : 16,
        height: horizontal ? 16 : length
      } as const;
      const heatmap = mountHeatmap({ legend, i18n: { direction: 'rtl' } });
      const { innerWidth, innerHeight } = heatmap.resolveDimensions();
      const start = horizontal ? padding.left : padding.top;
      const end = horizontal ? innerWidth - padding.right - length : innerHeight - padding.bottom - length;
      const middle = (start + end) / 2;
      const defaultOrigin = legendOrigin(heatmap);
      expect(defaultOrigin[along]).toBeCloseTo(middle);

      for (const [align, expected] of [['start', start], ['middle', middle], ['end', end]] as const) {
        heatmap.setConfig({ ...heatmap.config, legend: { ...legend, align } });
        const origin = legendOrigin(heatmap);
        expect(origin[along]).toBeCloseTo(expected);
        expect(origin[1 - along]).toBeCloseTo(defaultOrigin[1 - along]);
      }
    });

    it.each(['continuous', 'discrete'] as const)(
      'positions the %s color bar in all twelve slots and reserves the matching margin',
      (type) => {
        const heatmap = mountHeatmap({ autoSize: true, legend: false });
        const base = heatmap.config;
        const noLegend = heatmap.resolveDimensions().margin;
        const padding = { top: 10, right: 22, bottom: 18, left: 14 };
        const length = 120;

        for (const [position, side, alignment] of LEGEND_SLOTS) {
          const vertical = side === 'left' || side === 'right';
          heatmap.setConfig({
            ...base,
            legend: {
              type,
              position,
              // An explicit slot takes precedence over the legacy alignment option.
              align: alignment === 'end' ? 'start' : 'end',
              padding,
              labelPlacement: 'none',
              width: vertical ? 16 : length,
              height: vertical ? length : 16
            }
          });
          const { innerWidth, innerHeight, margin } = heatmap.resolveDimensions();
          const legend = heatmap.shadowRoot!.querySelector('.mc-heatmap-color-legend')!;
          expect(legend.getAttribute('data-legend-position')).toBe(position);
          expect(legend.getAttribute('data-legend-type')).toBe(type);
          expect(margin[side]).toBeGreaterThan(noLegend[side]);

          const unrelatedMargins = { ...margin, [side]: noLegend[side] };
          expect(unrelatedMargins).toEqual(noLegend);

          const [x, y] = legendOrigin(heatmap);
          const start = vertical ? padding.top : padding.left;
          const end = vertical
            ? innerHeight - padding.bottom - length
            : innerWidth - padding.right - length;
          const expected = alignment === 'start' ? start : alignment === 'end' ? end : (start + end) / 2;
          expect(vertical ? y : x).toBeCloseTo(expected);

          if (side === 'left') expect(x + 16).toBeLessThanOrEqual(0);
          if (side === 'right') expect(x).toBeGreaterThanOrEqual(innerWidth);
          if (side === 'top') expect(y + 16).toBeLessThanOrEqual(0);
          if (side === 'bottom') expect(y).toBeGreaterThanOrEqual(innerHeight);
        }
      }
    );

    it('renders formatted boundary ticks and exposes discrete ranges to the dedicated legend tooltip', () => {
      const legendItems: LegendItem[] = [];
      const heatmap = mountHeatmap({
        isFocusable: true,
        i18n: { locale: 'de-DE' },
        legend: {
          type: 'discrete', steps: 4, min: 0, max: 100, position: 'bottom', width: 320,
          labelPlacement: 'ticks', tickFormat: { minimumFractionDigits: 1, maximumFractionDigits: 1 },
          tooltip: { formatter: ({ datum }) => {
            if (datum) legendItems.push(datum);
            return 'Custom range';
          } }
        }
      });
      const root = heatmap.shadowRoot!;
      const legend = root.querySelector('.mc-legend--discrete')!;
      expect(legend.querySelectorAll('.mc-legend-tick')).toHaveLength(5);
      expect(Array.from(legend.querySelectorAll('[data-label-id^="legend-discrete-tick-"]'),
        (label) => label.textContent)).toEqual(['0,0', '25,0', '50,0', '75,0', '100,0']);

      const item = legend.querySelector('.mc-legend-item')!;
      const tooltip = heatmap.getLegendTooltipElement()!;
      expect(item.getAttribute('tabindex')).toBe('0');
      item.dispatchEvent(new MouseEvent('mouseenter', { clientX: 200, clientY: 332 }));
      expect(tooltip.hidden).toBe(false);
      expect(tooltip.shadowRoot?.textContent).toContain('Custom range');
      expect(legendItems.at(-1)?.meta).toMatchObject({ min: 0, max: 25, maxInclusive: false });
      item.dispatchEvent(new MouseEvent('mouseleave'));
      expect(tooltip.hidden).toBe(true);

      item.dispatchEvent(new FocusEvent('focus'));
      expect(tooltip.hidden).toBe(true);
      item.dispatchEvent(new FocusEvent('blur'));

      heatmap.setConfig({ ...heatmap.config, legend: {
        type: 'discrete', labelPlacement: 'none', enableTooltip: false
      } });
      const quietLegend = root.querySelector('.mc-legend--discrete')!;
      expect(quietLegend.querySelectorAll('text, .mc-legend-tick')).toHaveLength(0);
      quietLegend.querySelector('.mc-legend-item')!.dispatchEvent(new MouseEvent('mouseenter'));
      expect(tooltip.hidden).toBe(true);
    });

    it('supports declarative discrete sizing, end labels, block spacing, and live mode changes', async () => {
      const heatmap = mountHeatmap({});
      heatmap.innerHTML = `<mc-legend type="discrete" position="right" align="start" steps="3" width="18" height="150"
        border-radius="2" block-gap="3" label-placement="ends" min-label="Low" max-label="High"
        tick-format='{"minimumFractionDigits":1}'></mc-legend>`;
      const root = heatmap.shadowRoot!;
      const legend = await vi.waitFor(() => {
        const rendered = root.querySelector('.mc-legend--discrete[data-legend-position="right"]');
        expect(rendered).not.toBeNull();
        return rendered!;
      });
      const blocks = Array.from(legend.querySelectorAll('.mc-legend-discrete-block'));
      expect(blocks).toHaveLength(3);
      expect(blocks[0].getAttribute('width')).toBe('18');
      expect(blocks[0].getAttribute('height')).toBe('48');
      expect(blocks[0].getAttribute('rx')).toBe('2');
      expect(legend.querySelector('[data-label-id="legend-discrete-min"]')?.textContent).toBe('Low');
      expect(legend.querySelector('[data-label-id="legend-discrete-max"]')?.textContent).toBe('High');
      expect(legend.querySelector('.mc-legend-tick')).toBeNull();

      const declarativeLegend = heatmap.querySelector('mc-legend')!;
      expect(heatmap.resolveLegendConfig().align).toBe('start');
      const start = legendOrigin(heatmap)[1];
      declarativeLegend.setAttribute('align', 'end');
      const end = legendOrigin(heatmap)[1];
      expect(end).toBeGreaterThan(start);
      declarativeLegend.setAttribute('align', 'middle');
      expect(legendOrigin(heatmap)[1]).toBeCloseTo((start + end) / 2);
      declarativeLegend.removeAttribute('align');
      expect(legendOrigin(heatmap)[1]).toBeCloseTo((start + end) / 2);
      declarativeLegend.removeAttribute('min-label');
      expect(root.querySelector('[data-label-id="legend-discrete-min"]')?.textContent).toBe('20.0');
      declarativeLegend.setAttribute('type', 'continuous');
      expect(root.querySelector('.mc-legend--discrete')).toBeNull();
      expect(root.querySelector('.mc-legend--continuous[data-legend-position="right"]')).not.toBeNull();
      declarativeLegend.removeAttribute('position');
      expect(heatmap.resolveLegendConfig()).toMatchObject({ position: 'bottom', align: 'middle' });
      expect(root.querySelector('.mc-legend--continuous[data-legend-position="bottom"]')).not.toBeNull();
    });

    it('renders one well-defined discrete range for an equal-valued domain', () => {
      const heatmap = mountHeatmap({
        data: [{ id: 'A', data: [{ x: 'X', y: -4 }, { x: 'Y', y: -4 }] }],
        legend: { type: 'discrete', tickFormat: (value) => `${value} C` }
      });
      const root = heatmap.shadowRoot!;
      const blocks = root.querySelectorAll('.mc-legend-discrete-block');
      expect(blocks).toHaveLength(1);
      expect(blocks[0].getAttribute('data-min')).toBe('-4');
      expect(blocks[0].getAttribute('data-max')).toBe('-4');
      expect(cellRgbFills(heatmap)[0]).toEqual(
        parseColorToRgb(blocks[0].getAttribute('fill') ?? '')
      );
      expect(root.querySelector('[data-label-id="legend-discrete-min"]')?.textContent).toBe('-4 C');
    });

    const red = '#e11d48';
    const green = '#16a34a';
    const blue = '#2563eb';
    const yellow = '#eab308';
    const purple = '#9333ea';
    const shortRamp = [red, blue];
    const longRamp = [red, green, blue, yellow, purple];

    it.each([
      ['pads the start', 'start', shortRamp, [red, red, red, red, blue]],
      ['pads the end', 'end', shortRamp, [red, blue, blue, blue, blue]],
      ['pads both ends by default', undefined, shortRamp, [red, red, blue, blue, blue]],
      ['trims the start', 'start', longRamp, [blue, yellow, purple]],
      ['trims the end', 'end', longRamp, [red, green, blue]],
      ['trims both ends', 'both', longRamp, [green, blue, yellow]],
      ['trims an odd remainder from the end', 'both', longRamp, [red, green, blue, yellow]]
    ] as const)('%s for discrete cells and swatches', (_description, colorRampAdjust, colors, expected) => {
      const colorScheme = vi.fn(() => colors);
      const count = expected.length;
      const heatmap = mountHeatmap({
        colorScheme,
        colorRampAdjust,
        data: [{ id: 'A', data: expected.map((_, index) => ({ x: String(index), y: index + 0.5 })) }],
        legend: { type: 'discrete', min: 0, max: count, steps: count }
      });
      const root = heatmap.shadowRoot!;
      const swatchFills = Array.from(
        root.querySelectorAll('.mc-legend-discrete-block'),
        (node) => parseColorToRgb(node.getAttribute('fill') ?? '')
      );

      expect(colorScheme).toHaveBeenCalledWith(count);
      expect(cellRgbFills(heatmap)).toEqual(expected.map(parseColorToRgb));
      expect(swatchFills).toEqual(expected.map(parseColorToRgb));
    });

    it('uses the adjusted callback ramp as the continuous legend stops and cell colors', () => {
      const colorScheme = vi.fn(() => shortRamp);
      const heatmap = mountHeatmap({
        colorScheme,
        colorRampAdjust: 'start',
        data: [{ id: 'A', data: [{ x: 'Low', y: 0 }, { x: 'Middle', y: 50 }, { x: 'High', y: 100 }] }],
        legend: { type: 'continuous', steps: 3 }
      });
      const root = heatmap.shadowRoot!;
      const stops = Array.from(root.querySelectorAll('linearGradient[id^="mc-legend-continuous-grad"] stop'));
      const cellColors = cellRgbFills(heatmap);

      expect(colorScheme).toHaveBeenCalledWith(3);
      expect(stops.map((stop) => Number.parseFloat(stop.getAttribute('offset') ?? ''))).toEqual([0, 50, 100]);
      expect(stops.map((stop) => parseColorToRgb(stop.getAttribute('stop-color') ?? ''))).toEqual(cellColors);
      expect(cellColors).toEqual([red, red, blue].map(parseColorToRgb));
    });

    it('requests ten colors by default and one for a degenerate discrete domain', () => {
      const colorScheme = vi.fn(() => [purple]);
      const heatmap = mountHeatmap({ colorScheme });
      expect(colorScheme).toHaveBeenCalledWith(10);

      colorScheme.mockClear();
      heatmap.setConfig({ ...heatmap.config, legend: { type: 'discrete', min: 20, max: 20 } });
      expect(colorScheme).toHaveBeenCalledWith(1);
      expect(heatmap.shadowRoot!.querySelectorAll('.mc-legend-discrete-block')).toHaveLength(1);
    });

    it.each(['continuous', 'discrete'] as const)(
      'uses the active palette for the default and old named schemes in %s mode',
      (type) => {
        const heatmap = mountHeatmap({ animate: false, palette: '#737373', legend: { type } });
        const neutralFills = cellRgbFills(heatmap);
        heatmap.setConfig({ ...heatmap.config, colorScheme: 'theme' });
        expect(cellRgbFills(heatmap)).toEqual(neutralFills);
        heatmap.setConfig({ ...heatmap.config, colorScheme: 'viridis' });
        expect(cellRgbFills(heatmap)).toEqual(neutralFills);

        heatmap.setConfig({ ...heatmap.config, palette: '#b91c1c' });
        const redFills = cellRgbFills(heatmap);
        expect(redFills).not.toEqual(neutralFills);
        heatmap.setConfig({ ...heatmap.config, colorScheme: 'theme' });
        expect(cellRgbFills(heatmap)).toEqual(redFills);
      }
    );

    it('uses the theme for an invalid callback and honors an explicit legend scheme first', () => {
      const colorScheme = vi.fn(() => []);
      const theme = mountHeatmap({ colorScheme: 'theme', colors: [red, blue] });
      const heatmap = mountHeatmap({ colorScheme, colors: [red, blue] });
      const themeFills = cellRgbFills(theme);

      expect(cellRgbFills(heatmap)).toEqual(themeFills);
      heatmap.setConfig({ ...heatmap.config, colorScheme: () => ['invalid color'] });
      expect(cellRgbFills(heatmap)).toEqual(themeFills);
      heatmap.setConfig({ ...heatmap.config, colorScheme: () => { throw new Error('no colors'); } });
      expect(cellRgbFills(heatmap)).toEqual(themeFills);

      const customRamp = vi.fn(() => [green, yellow]);
      for (const override of ['theme', 'plasma']) {
        heatmap.setConfig({ ...heatmap.config, colorScheme: customRamp, legend: { colorScheme: override } });
        expect(customRamp).not.toHaveBeenCalled();
        expect(cellRgbFills(heatmap)).toEqual(themeFills);
      }
    });
  }
);
