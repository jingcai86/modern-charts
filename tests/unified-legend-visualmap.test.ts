import { describe, expect, it } from 'vitest';
import '../src/index';
import type { LegendPosition } from '../src/index';
import type { MCGaugeChart } from '../src/charts/mc-gauge-chart';
import type { MCHeatmapChart } from '../src/charts/mc-heatmap-chart';
import type { MCScatterChart } from '../src/charts/mc-scatter-chart';

describe('Unified <mc-legend> & VisualMap Across All Charts (Issue #73)', () => {
  it('renders continuous handles and piecewise bins from declarative Heatmap legend settings', () => {
    const heatmap = document.createElement('mc-heatmap-chart') as MCHeatmapChart;
    heatmap.innerHTML = `
      <mc-legend type="continuous" position="right" calculable="true" min="0" max="100"></mc-legend>
    `;
    heatmap.config = {
      width: 480,
      height: 280,
      data: [
        {
          id: 'Row 1',
          data: [
            { x: 'Col 1', y: 20 },
            { x: 'Col 2', y: 80 }
          ]
        }
      ]
    };
    document.body.appendChild(heatmap);

    const contLegend = heatmap.shadowRoot?.querySelector(
      '.mc-legend--continuous[data-legend-position="right"][data-calculable="true"]'
    );
    expect(contLegend).not.toBeNull();
    expect(
      contLegend?.querySelector('.mc-legend-handle--min')
    ).not.toBeNull();
    expect(
      contLegend?.querySelector('.mc-legend-handle--max')
    ).not.toBeNull();

    // Switch to piecewise mode via <mc-legend>
    const legEl = heatmap.querySelector('mc-legend')!;
    legEl.setAttribute('type', 'piecewise');
    legEl.setAttribute('steps', '4');
    legEl.setAttribute('position', 'bottom');

    const pieceLegend = heatmap.shadowRoot?.querySelector(
      '.mc-legend[data-legend-type="piecewise"][data-legend-position="bottom"]'
    );
    expect(pieceLegend).not.toBeNull();
    expect(
      pieceLegend?.querySelectorAll('.mc-legend-item').length
    ).toBe(4);

    // The generic piecewise renderer also accepts named vertical slots.
    legEl.setAttribute('position', 'left-top');
    const sideLegend = heatmap.shadowRoot?.querySelector(
      '.mc-legend[data-legend-type="piecewise"][data-legend-position="left-top"]'
    );
    expect(sideLegend?.querySelectorAll('.mc-legend-item')).toHaveLength(4);

    heatmap.remove();
  });

  it('aligns continuous legends along horizontal and vertical tracks while preserving side shorthands', () => {
    const scatter = document.createElement('mc-scatter-chart') as MCScatterChart;
    const config: MCScatterChart['config'] = {
      width: 600,
      height: 320,
      autoSize: true,
      animate: false,
      data: [{ id: 'Nodes', data: [{ x: 10, y: 120 }, { x: 40, y: 420 }] }]
    };
    document.body.append(scatter);

    function getGeometry(position: LegendPosition) {
      scatter.setConfig({ ...config, legend: { type: 'continuous', position } });
      const legend = scatter.shadowRoot!.querySelector('.mc-legend--continuous')!;
      const [x, y] = legend.getAttribute('transform')!.slice('translate('.length, -1).split(',').map(Number);
      const gradientBar = legend.querySelector('.mc-legend-gradient-bar')!;
      const width = Number(gradientBar.getAttribute('width'));
      const height = Number(gradientBar.getAttribute('height'));
      expect(legend.getAttribute('data-legend-position')).toBe(position);
      return { x, y, width, height };
    }

    const left = getGeometry('top-left');
    const middle = getGeometry('top-center');
    const right = getGeometry('top-right');
    const legacy = getGeometry('top');
    expect(left.x).toBeLessThan(middle.x);
    expect(right.x).toBeGreaterThan(middle.x);
    expect(Math.abs(middle.x + middle.width / 2 - scatter.resolveDimensions().innerWidth / 2)).toBeLessThanOrEqual(1);
    expect(left.y).toBe(middle.y);
    expect(right.y).toBe(middle.y);
    expect(legacy).toEqual(right);

    for (const side of ['left', 'right'] as const) {
      const top = getGeometry(`${side}-top`);
      const center = getGeometry(`${side}-center`);
      const bottom = getGeometry(`${side}-bottom`);
      const innerHeight = scatter.resolveDimensions().innerHeight;
      expect(top.y).toBeLessThan(center.y);
      expect(bottom.y).toBeGreaterThan(center.y);
      expect(Math.abs(center.y + center.height / 2 - innerHeight / 2)).toBeLessThanOrEqual(1);
      expect(top.x).toBe(center.x);
      expect(bottom.x).toBe(center.x);
      expect(getGeometry(side)).toEqual(center);
    }

    scatter.remove();
  });

  it('supports <mc-legend> on <mc-gauge-chart> and continuous/piecewise visualMap legends on <mc-scatter-chart>', () => {
    const gauge = document.createElement('mc-gauge-chart') as MCGaugeChart;
    gauge.innerHTML = `<mc-legend position="bottom"></mc-legend>`;
    gauge.config = {
      width: 360,
      height: 280,
      data: [
        { value: 72, label: 'CPU', unit: '%' },
        { value: 54, label: 'Memory', unit: '%' }
      ]
    };
    document.body.appendChild(gauge);

    const gaugeLegend = gauge.shadowRoot?.querySelector('.mc-legend');
    expect(gaugeLegend).not.toBeNull();
    expect(gaugeLegend?.querySelectorAll('.mc-legend-item').length).toBe(2);
    gauge.remove();

    const scatter = document.createElement('mc-scatter-chart') as MCScatterChart;
    scatter.innerHTML = `
      <mc-legend type="continuous" position="top" min="0" max="500" color-scheme="plasma" calculable="true"></mc-legend>
    `;
    scatter.config = {
      width: 480,
      height: 280,
      colors: ['#123456', '#abcdef'],
      data: [
        {
          id: 'Nodes',
          data: [
            { x: 10, y: 120 },
            { x: 40, y: 420 }
          ]
        }
      ]
    };
    document.body.appendChild(scatter);

    expect(
      scatter.shadowRoot?.querySelector(
        '.mc-legend--continuous[data-legend-position="top"]'
      )
    ).not.toBeNull();
    const gradient = scatter.shadowRoot!.querySelector('linearGradient[id^="mc-legend-continuous-grad"]')!;
    expect(gradient.querySelector('stop[offset="0%"]')?.getAttribute('stop-color')).toBe('rgb(18, 52, 86)');
    expect(gradient.querySelector('stop[offset="100%"]')?.getAttribute('stop-color')).toBe('rgb(171, 205, 239)');
    scatter.remove();
  });
});
