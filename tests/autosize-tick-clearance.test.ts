import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  MCBarChart,
  MCHeatmapChart,
  registerModernCharts
} from '../src/index';

const LONG_CATEGORY_DATA = [
  { category: 'Enterprise Cloud Infrastructure Platform', value: 142 },
  { category: 'Distributed Real-Time Analytics Engine', value: 118 },
  { category: 'Autonomous Observability & Tracing Suite', value: 96 },
  { category: 'Zero-Trust Identity & Access Gateway', value: 84 },
  { category: 'Multi-Region Edge Compute Orchestrator', value: 71 }
];

function parseTranslate(transform: string | null): { x: number; y: number } {
  const match = transform?.match(/translate\(\s*([-\d.]+)[,\s]+([-\d.]+)\s*\)/);
  return {
    x: match ? Number(match[1]) : 0,
    y: match ? Number(match[2]) : 0
  };
}

function parseRotate(transform: string | null): number {
  const match = transform?.match(/rotate\(\s*([-\d.]+)\s*\)/);
  return match ? Number(match[1]) : 0;
}

function mountBarChart(config: Record<string, unknown>, data = LONG_CATEGORY_DATA): MCBarChart {
  const chart = document.createElement('mc-bar-chart') as MCBarChart;
  chart.data = data;
  chart.config = {
    width: 640,
    height: 380,
    autoSize: true,
    animate: false,
    legend: { enabled: false },
    ...config
  };
  document.body.appendChild(chart);
  chart.render();
  return chart;
}

function getXTickElements(chart: HTMLElement): SVGGElement[] {
  return Array.from(
    chart.shadowRoot?.querySelectorAll<SVGGElement>(
      '.mc-axis--x .mc-label--axis-tick'
    ) ?? []
  );
}

describe('autoSize X-axis tick label clearance (issue #353)', () => {
  beforeAll(() => {
    registerModernCharts();
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('keeps default truncate single-line margins unchanged', () => {
    const defaultChart = mountBarChart({});
    const truncateChart = mountBarChart({
      labelOverflow: { strategy: 'truncate' }
    });

    const defaultDims = defaultChart.resolveDimensions();
    const truncateDims = truncateChart.resolveDimensions();

    expect(defaultDims.margin.bottom).toBe(34);
    expect(truncateDims.margin.bottom).toBe(34);
    expect(defaultDims.margin.left).toBe(52);
    expect(truncateDims.margin.left).toBe(52);
  });

  it('expands bottom margin for wrapped multi-line X ticks without clipping', () => {
    const chart = mountBarChart({
      labelOverflow: { strategy: 'wrap', maxLines: 3 }
    });

    const dims = chart.resolveDimensions();
    const root = chart.shadowRoot?.querySelector('.mc-chart-root');
    const rootPos = parseTranslate(root?.getAttribute('transform') ?? null);
    const ticks = getXTickElements(chart);

    expect(ticks.length).toBe(LONG_CATEGORY_DATA.length);
    const maxLineCount = Math.max(
      ...ticks.map((t) => Math.max(1, t.querySelectorAll('tspan').length))
    );
    expect(maxLineCount).toBeGreaterThan(1);

    // 10px tick gap + wrapped lines (~15px each) + breathing room must stay inside margin.bottom
    const minNeededBottom = 10 + maxLineCount * 14;
    expect(dims.margin.bottom).toBeGreaterThan(34);
    expect(dims.margin.bottom).toBeGreaterThanOrEqual(minNeededBottom);
    expect(dims.margin.top + dims.innerHeight + minNeededBottom).toBeLessThanOrEqual(dims.height);
    expect(rootPos.x).toBe(dims.margin.left);
    expect(rootPos.y).toBe(dims.margin.top);
  });

  it('expands bottom and horizontal margins for -45deg rotated X ticks without clipping', () => {
    const chart = mountBarChart({
      labelOverflow: { strategy: 'rotate', maxRotation: -45 }
    });

    const dims = chart.resolveDimensions();
    const ticks = getXTickElements(chart);
    expect(ticks.length).toBe(LONG_CATEGORY_DATA.length);

    let maxDrop = 0;
    let maxLeftOverhang = 0;
    for (const tick of ticks) {
      const deg = parseRotate(tick.getAttribute('transform'));
      expect(deg).toBe(-45);
      const pos = parseTranslate(tick.getAttribute('transform'));
      const text = tick.textContent ?? '';
      // Conservative character width lower bound (~5.5px/char at 11px font)
      const estW = text.length * 5.5;
      const rad = Math.abs((deg * Math.PI) / 180);
      maxDrop = Math.max(maxDrop, 10 + estW * Math.sin(rad) + 12 * Math.cos(rad));
      maxLeftOverhang = Math.max(maxLeftOverhang, estW * Math.cos(rad) - pos.x);
    }

    expect(dims.margin.bottom).toBeGreaterThan(80);
    expect(dims.margin.bottom).toBeGreaterThanOrEqual(Math.floor(maxDrop));
    expect(dims.margin.top + dims.innerHeight + maxDrop).toBeLessThanOrEqual(dims.height + 2);
    if (maxLeftOverhang > 0) {
      expect(dims.margin.left).toBeGreaterThanOrEqual(Math.floor(maxLeftOverhang));
    }
  });

  it('expands bottom and right margins for +45deg rotated X ticks without clipping', () => {
    const chart = mountBarChart({
      labelOverflow: { strategy: 'rotate', maxRotation: 45 }
    });

    const dims = chart.resolveDimensions();
    const ticks = getXTickElements(chart);
    expect(ticks.length).toBe(LONG_CATEGORY_DATA.length);
    expect(parseRotate(ticks[0].getAttribute('transform'))).toBe(45);

    expect(dims.margin.bottom).toBeGreaterThan(80);
    // Positive rotation tilts the last bar's label rightward past innerWidth
    expect(dims.margin.right).toBeGreaterThan(36);
  });

  it('handles both (rotate + truncate) and rotate-wrap-truncate strategies cleanly', () => {
    const rotateChart = mountBarChart({
      labelOverflow: { strategy: 'rotate', maxRotation: -45 }
    });
    const bothChart = mountBarChart({
      labelOverflow: { strategy: 'both', maxRotation: -45 }
    });
    const comboChart = mountBarChart({
      labelOverflow: { strategy: 'rotate-wrap-truncate', maxRotation: -45, maxLines: 2 }
    });

    const rotateBottom = rotateChart.resolveDimensions().margin.bottom;
    const bothBottom = bothChart.resolveDimensions().margin.bottom;
    const comboBottom = comboChart.resolveDimensions().margin.bottom;

    expect(bothBottom).toBeGreaterThan(34);
    expect(bothBottom).toBeLessThan(rotateBottom);
    expect(comboBottom).toBeGreaterThan(34);
    expect(comboBottom).toBeLessThanOrEqual(rotateBottom);
  });

  it('clears wrapped and rotated X ticks for xTitle without clipping', () => {
    const wrapped = mountBarChart({
      xTitle: 'Platform Domain',
      labelOverflow: { strategy: 'wrap', maxLines: 3 }
    });
    const rotated = mountBarChart({
      xTitle: 'Platform Domain',
      labelOverflow: { strategy: 'rotate', maxRotation: -45 }
    });

    for (const chart of [wrapped, rotated]) {
      const dims = chart.resolveDimensions();
      const titleEl = chart.shadowRoot?.querySelector<SVGGElement>(
        '[data-label-id="x-axis-title"]'
      );
      expect(titleEl).not.toBeNull();
      const titlePos = parseTranslate(titleEl!.getAttribute('transform'));
      // Title must sit well below default 1-line offset (34) and still inside SVG height
      expect(titlePos.y).toBeGreaterThan(dims.innerHeight + 34);
      expect(dims.margin.top + titlePos.y).toBeLessThan(dims.height);
    }
  });

  it('pushes a bottom legend below rotated X ticks and fits both inside SVG height', () => {
    const noLegend = mountBarChart({
      labelOverflow: { strategy: 'rotate', maxRotation: -45 },
      legend: { enabled: false }
    });
    const withLegend = mountBarChart({
      labelOverflow: { strategy: 'rotate', maxRotation: -45 },
      legend: { enabled: true, position: 'bottom' }
    });

    const noLegendDims = noLegend.resolveDimensions();
    const withLegendDims = withLegend.resolveDimensions();

    expect(withLegendDims.margin.bottom).toBeGreaterThan(noLegendDims.margin.bottom);
    const legendGroup = withLegend.shadowRoot?.querySelector<SVGGElement>('.mc-legend');
    expect(legendGroup).not.toBeNull();
    const legendPos = parseTranslate(legendGroup!.getAttribute('transform'));
    expect(legendPos.y).toBeGreaterThan(withLegendDims.innerHeight + 60);
    expect(withLegendDims.margin.top + legendPos.y).toBeLessThan(withLegendDims.height);
  });

  it('expands top margin for top-positioned wrapped and rotated X-axis ticks', () => {
    const baseline = mountBarChart({
      scales: { x: { position: 'top' } },
      labelOverflow: { strategy: 'truncate' }
    });
    const wrapped = mountBarChart({
      scales: { x: { position: 'top' } },
      labelOverflow: { strategy: 'wrap', maxLines: 3 }
    });
    const rotated = mountBarChart({
      scales: { x: { position: 'top' } },
      xTitle: 'Top Axis',
      labelOverflow: { strategy: 'rotate', maxRotation: -45 }
    });

    expect(baseline.resolveDimensions().margin.top).toBe(26);
    expect(wrapped.resolveDimensions().margin.top).toBeGreaterThan(40);
    const rotDims = rotated.resolveDimensions();
    expect(rotDims.margin.top).toBeGreaterThan(70);
    const titleEl = rotated.shadowRoot?.querySelector<SVGGElement>(
      '[data-label-id="x-axis-title"]'
    );
    expect(titleEl).not.toBeNull();
    const titlePos = parseTranslate(titleEl!.getAttribute('transform'));
    expect(rotDims.margin.top + titlePos.y).toBeGreaterThan(0);
  });

  it('expands bottom clearance for heatmap color legend with rotated X ticks', () => {
    const data = [
      {
        id: 'Row A',
        data: [
          { x: 'Enterprise Cloud Infrastructure', y: 12 },
          { x: 'Distributed Real-Time Analytics', y: 24 },
          { x: 'Autonomous Observability Suite', y: 36 },
          { x: 'Zero-Trust Identity Gateway', y: 48 }
        ]
      },
      {
        id: 'Row B',
        data: [
          { x: 'Enterprise Cloud Infrastructure', y: 18 },
          { x: 'Distributed Real-Time Analytics', y: 30 },
          { x: 'Autonomous Observability Suite', y: 42 },
          { x: 'Zero-Trust Identity Gateway', y: 54 }
        ]
      }
    ];

    const createHeatmap = (strategy: 'truncate' | 'rotate') => {
      const chart = document.createElement('mc-heatmap-chart') as MCHeatmapChart;
      chart.data = data;
      chart.config = {
        width: 640,
        height: 400,
        autoSize: true,
        animate: false,
        legend: { enabled: true, position: 'bottom' },
        labelOverflow: { strategy, maxRotation: -45 }
      };
      document.body.appendChild(chart);
      chart.render();
      return chart;
    };

    const truncated = createHeatmap('truncate');
    const rotated = createHeatmap('rotate');

    expect(rotated.resolveDimensions().margin.bottom).toBeGreaterThan(
      truncated.resolveDimensions().margin.bottom + 40
    );
  });

  it('releases expanded margin when switching from rotate back to truncate', () => {
    const chart = mountBarChart({
      labelOverflow: { strategy: 'rotate', maxRotation: -45 }
    });
    expect(chart.resolveDimensions().margin.bottom).toBeGreaterThan(80);

    chart.config = {
      ...chart.config,
      labelOverflow: { strategy: 'truncate' }
    };
    chart.render();

    expect(chart.resolveDimensions().margin.bottom).toBe(34);
  });

  it('leaves manual margins untouched when autoSize is false', () => {
    const chart = mountBarChart({
      autoSize: false,
      margin: { top: 24, right: 36, bottom: 34, left: 52 },
      labelOverflow: { strategy: 'rotate', maxRotation: -45 }
    });

    const dims = chart.resolveDimensions();
    expect(dims.margin).toEqual({ top: 24, right: 36, bottom: 34, left: 52 });
  });

  it('caps vertical axis clearance on short containers so plot height never collapses', () => {
    const chart = mountBarChart(
      {
        height: 180,
        labelOverflow: { strategy: 'rotate', maxRotation: -45 }
      },
      [
        {
          category:
            'Extremely Long Unbounded Category Name That Would Otherwise Exceed Container Height',
          value: 90
        },
        {
          category:
            'Another Exceptionally Verbose Enterprise Platform Designation Label Here',
          value: 75
        }
      ]
    );

    const dims = chart.resolveDimensions();
    expect(dims.innerHeight).toBeGreaterThanOrEqual(40);
    expect(dims.margin.bottom).toBeLessThanOrEqual(Math.floor(180 * 0.48) + 8);
  });
});
