import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  registerModernCharts,
  type LineSeries,
  type MCLineChart
} from '../src/index';

// Issue #381: showMax / showMin extreme value labels on <mc-line-chart>
const SAMPLE_DATA: LineSeries[] = [
  {
    id: 'Revenue',
    data: [
      { x: 'Jan', y: 120 },
      { x: 'Feb', y: 190 },
      { x: 'Mar', y: 145 }
    ]
  },
  {
    id: 'Cost',
    data: [
      { x: 'Jan', y: null },
      { x: 'Feb', y: 60 },
      { x: 'Mar', y: 95 }
    ]
  }
];

function extremeLabelIds(chart: MCLineChart): string[] {
  return Array.from(
    chart.shadowRoot!.querySelectorAll('[data-label-id^="extreme-label-"]')
  ).map((el) => el.getAttribute('data-label-id')!);
}

function extremeLabelText(chart: MCLineChart): string[] {
  return Array.from(
    chart.shadowRoot!.querySelectorAll('[data-label-id^="extreme-label-"]')
  ).map((el) => el.textContent ?? '');
}

function extremeLabelTranslateY(chart: MCLineChart, id: string): number {
  const el = chart.shadowRoot!.querySelector(`[data-label-id="${id}"]`);
  const match = /translate\(\s*[-\d.]+,\s*([-\d.]+)\s*\)/.exec(
    el?.getAttribute('transform') ?? ''
  );
  return match ? Number(match[1]) : Number.NaN;
}

describe('Line chart min/max value labels (Issue #381)', () => {
  beforeAll(async () => {
    await registerModernCharts();
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('renders per-series min and max value text via chart.config', () => {
    const line = document.createElement('mc-line-chart') as MCLineChart;
    line.config = {
      width: 480,
      height: 300,
      animate: false,
      showMax: true,
      showMin: true,
      data: SAMPLE_DATA
    };
    document.body.appendChild(line);

    // One max + one min per series; null points are skipped (Cost min is 60, not Jan)
    expect(extremeLabelIds(line).sort()).toEqual([
      'extreme-label-Cost-max',
      'extreme-label-Cost-min',
      'extreme-label-Revenue-max',
      'extreme-label-Revenue-min'
    ]);
    expect(extremeLabelText(line).sort()).toEqual([
      '120',
      '190',
      '60',
      '95'
    ]);
  });

  it('positions the max label above and the min label below the extreme point', () => {
    const line = document.createElement('mc-line-chart') as MCLineChart;
    line.config = {
      width: 480,
      height: 300,
      animate: false,
      showMax: true,
      showMin: true,
      data: [{ id: 'Load', data: [{ x: 'AM', y: 2 }, { x: 'PM', y: 9 }] }]
    };
    document.body.appendChild(line);

    const series = (line as any)._chartState.computedSeries[0];
    const maxPoint = series.points.find(
      (p: any) => p.xValue === 'PM'
    );
    const minPoint = series.points.find(
      (p: any) => p.xValue === 'AM'
    );
    const maxLabel = line.shadowRoot!.querySelector(
      '[data-label-id="extreme-label-Load-max"]'
    )!;
    const minLabel = line.shadowRoot!.querySelector(
      '[data-label-id="extreme-label-Load-min"]'
    )!;
    expect(extremeLabelTranslateY(line, 'extreme-label-Load-max')).toBeCloseTo(
      maxPoint.py - 14
    );
    expect(extremeLabelTranslateY(line, 'extreme-label-Load-min')).toBeCloseTo(
      minPoint.py + 14
    );
    expect(maxLabel).not.toBeNull();
    expect(minLabel).not.toBeNull();
  });

  it('supports the show-max / show-min HTML attributes and property setters', () => {
    const line = document.createElement('mc-line-chart') as MCLineChart;
    line.setAttribute('show-max', 'true');
    line.setAttribute('show-min', 'true');
    document.body.appendChild(line);
    line.config = {
      width: 480,
      height: 300,
      animate: false,
      data: [{ id: 'Load', data: [{ x: 'AM', y: 2 }, { x: 'PM', y: 9 }] }]
    };

    expect(line.showMax).toBe(true);
    expect(line.showMin).toBe(true);
    expect(extremeLabelText(line).sort()).toEqual(['2', '9']);

    // Property setters reflect back to attributes and remove labels when off
    line.showMax = false;
    expect(line.hasAttribute('show-max')).toBe(false);
    expect(extremeLabelIds(line)).toEqual(['extreme-label-Load-min']);

    line.showMin = false;
    expect(line.hasAttribute('show-min')).toBe(false);
    expect(extremeLabelIds(line)).toHaveLength(0);
  });

  it('is suppressed while all-point labels are enabled to avoid duplicate text', () => {
    const line = document.createElement('mc-line-chart') as MCLineChart;
    line.config = {
      width: 480,
      height: 300,
      animate: false,
      enablePointLabels: true,
      showMax: true,
      showMin: true,
      data: [{ id: 'Load', data: [{ x: 'AM', y: 2 }, { x: 'PM', y: 9 }] }]
    };
    document.body.appendChild(line);

    // Every point already carries a label; no extra extreme overlay
    expect(extremeLabelIds(line)).toHaveLength(0);
    expect(
      line.shadowRoot!.querySelector('[data-label-id="point-label-Load-1"]')
        ?.textContent
    ).toBe('9');
  });

  it('renders a single label when min and max coincide on the same point', () => {
    const line = document.createElement('mc-line-chart') as MCLineChart;
    line.config = {
      width: 480,
      height: 300,
      animate: false,
      showMax: true,
      showMin: true,
      data: [{ id: 'Flat', data: [{ x: 'AM', y: 5 }, { x: 'PM', y: 5 }] }]
    };
    document.body.appendChild(line);

    expect(extremeLabelIds(line)).toEqual(['extreme-label-Flat-max']);
    expect(extremeLabelText(line)).toEqual(['5']);
  });

  it('honors explicit point labels and the layers config like other point labels', () => {
    const line = document.createElement('mc-line-chart') as MCLineChart;
    line.config = {
      width: 480,
      height: 300,
      animate: false,
      showMax: true,
      showMin: true,
      layers: ['axes', 'lines', 'points'],
      data: [
        {
          id: 'Load',
          data: [
            { x: 'AM', y: 2, label: 'low' },
            { x: 'PM', y: 9, label: 'peak' }
          ]
        }
      ]
    };
    document.body.appendChild(line);
    // pointLabels excluded from layers → no extreme labels at all
    expect(extremeLabelIds(line)).toHaveLength(0);

    line.config = {
      ...line.config,
      layers: ['axes', 'lines', 'points', 'pointLabels']
    };
    expect(extremeLabelText(line).sort()).toEqual(['low', 'peak']);
  });
});