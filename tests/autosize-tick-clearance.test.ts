import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  MCBarChart,
  MCBoxplotChart,
  MCBumpChart,
  MCCandlestickChart,
  MCHeatmapChart,
  MCLineChart,
  MCRadarChart,
  MCScatterChart,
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

function mountBarChart(
  config: Record<string, unknown>,
  data: Record<string, string | number>[] = LONG_CATEGORY_DATA
): MCBarChart {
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

function getYTickElements(chart: HTMLElement, side?: 'left' | 'right'): SVGGElement[] {
  const selector = side
    ? `.mc-axis--y.mc-axis--${side} .mc-label--axis-tick`
    : '.mc-axis--y .mc-label--axis-tick';
  return Array.from(chart.shadowRoot?.querySelectorAll<SVGGElement>(selector) ?? []);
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

describe('autoSize Y-axis tick label clearance (issue #372)', () => {
  const FX_PAIR_DATA = [
    { pair: 'USD/EUR', changePct: -1.42 },
    { pair: 'USD/GBP', changePct: -0.85 },
    { pair: 'USD/JPY', changePct: 2.15 },
    { pair: 'USD/CAD', changePct: 0.64 },
    { pair: 'USD/CNY', changePct: 0.31 }
  ];

  const BUDGET_DATA = [
    { category: 'Groceries', value: 620 },
    { category: 'Dining Out', value: 340 },
    { category: 'Utilities & Internet', value: 215 },
    { category: 'Transportation', value: 185 }
  ];

  beforeAll(() => {
    registerModernCharts();
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('expands left margin on horizontal bar chart so FX pair labels render without truncation', () => {
    const chart = mountBarChart(
      {
        width: 420,
        height: 280,
        layout: 'horizontal',
        indexBy: 'pair',
        keys: ['changePct'],
        xTitle: '90-Day Change %'
      },
      FX_PAIR_DATA
    );

    const dims = chart.resolveDimensions();
    const ticks = getYTickElements(chart, 'left');

    expect(dims.margin.left).toBeGreaterThan(52);
    expect(ticks.length).toBe(FX_PAIR_DATA.length);
    for (let i = 0; i < FX_PAIR_DATA.length; i++) {
      expect(ticks[i].textContent).toBe(FX_PAIR_DATA[i].pair);
      expect(ticks[i].getAttribute('data-truncated')).not.toBe('true');
    }
  });

  it('fits medium horizontal category labels on compact 360px cards without truncation', () => {
    const chart = mountBarChart(
      {
        width: 360,
        height: 260,
        layout: 'horizontal',
        indexBy: 'category',
        keys: ['value']
      },
      [
        { category: 'Groceries', value: 620 },
        { category: 'Dining Out', value: 340 },
        { category: 'Utilities', value: 215 }
      ]
    );

    const dims = chart.resolveDimensions();
    const ticks = getYTickElements(chart, 'left');

    expect(dims.margin.left).toBeGreaterThan(52);
    expect(dims.innerWidth).toBeGreaterThan(180);
    expect(ticks.map((t) => t.textContent)).toEqual(['Groceries', 'Dining Out', 'Utilities']);
    for (const tick of ticks) {
      expect(tick.getAttribute('data-truncated')).not.toBe('true');
    }
  });

  it('expands right margin when yPosition is right and both margins when yPosition is both', () => {
    const rightChart = mountBarChart(
      {
        width: 640,
        height: 300,
        layout: 'horizontal',
        indexBy: 'category',
        keys: ['value'],
        scales: { y: { position: 'right' } }
      },
      BUDGET_DATA
    );

    const rightDims = rightChart.resolveDimensions();
    const rightTicks = getYTickElements(rightChart, 'right');
    expect(rightDims.margin.right).toBeGreaterThan(52);
    expect(rightTicks.length).toBe(BUDGET_DATA.length);
    for (let i = 0; i < BUDGET_DATA.length; i++) {
      expect(rightTicks[i].textContent).toBe(BUDGET_DATA[i].category);
      expect(rightTicks[i].getAttribute('data-truncated')).not.toBe('true');
    }

    const bothChart = mountBarChart(
      {
        width: 640,
        height: 300,
        layout: 'horizontal',
        indexBy: 'pair',
        keys: ['changePct'],
        scales: { y: { position: 'both' } }
      },
      FX_PAIR_DATA
    );

    const bothDims = bothChart.resolveDimensions();
    expect(bothDims.margin.left).toBeGreaterThan(52);
    expect(bothDims.margin.right).toBeGreaterThan(52);
    expect(bothDims.innerWidth).toBeGreaterThan(200);
    for (const tick of getYTickElements(bothChart)) {
      expect(tick.getAttribute('data-truncated')).not.toBe('true');
    }
  });

  it('reserves extra title band clearance when yTitle is set alongside wide Y ticks', () => {
    const withoutTitle = mountBarChart(
      {
        width: 640,
        height: 300,
        layout: 'horizontal',
        indexBy: 'category',
        keys: ['value']
      },
      BUDGET_DATA
    );
    const withTitle = mountBarChart(
      {
        width: 640,
        height: 300,
        layout: 'horizontal',
        indexBy: 'category',
        keys: ['value'],
        yTitle: 'Expense Category'
      },
      BUDGET_DATA
    );

    const noTitleDims = withoutTitle.resolveDimensions();
    const withTitleDims = withTitle.resolveDimensions();
    expect(withTitleDims.margin.left).toBeGreaterThan(noTitleDims.margin.left);

    const ticks = getYTickElements(withTitle, 'left');
    for (const tick of ticks) {
      expect(tick.getAttribute('data-truncated')).not.toBe('true');
    }

    const titleEl = withTitle.shadowRoot?.querySelector<SVGGElement>(
      '[data-label-id="y-axis-title"]'
    );
    expect(titleEl).not.toBeNull();
    const titlePos = parseTranslate(titleEl!.getAttribute('transform'));
    expect(withTitleDims.margin.left + titlePos.x).toBeGreaterThan(0);
    expect(Math.abs(titlePos.x)).toBeGreaterThan(noTitleDims.margin.left - 10);
  });

  it('expands left margin for wide formatted numeric Y ticks on vertical charts', () => {
    const chart = mountBarChart(
      {
        width: 640,
        height: 320,
        indexBy: 'quarter',
        keys: ['revenue'],
        labels: [
          {
            target: 'axis-tick',
            formatter: (text: string, desc: { datum?: { axis?: string } }) =>
              desc.datum?.axis === 'y' ? `$${text} USD` : text
          }
        ]
      },
      [
        { quarter: 'Q1', revenue: 1250000 },
        { quarter: 'Q2', revenue: 1850000 },
        { quarter: 'Q3', revenue: 2400000 }
      ]
    );

    const dims = chart.resolveDimensions();
    const ticks = getYTickElements(chart, 'left');
    expect(dims.margin.left).toBeGreaterThan(52);
    expect(ticks.length).toBeGreaterThan(0);
    for (const tick of ticks) {
      expect(tick.textContent).toMatch(/^\$.* USD$/);
      expect(tick.getAttribute('data-truncated')).not.toBe('true');
    }
  });

  it('keeps left legend clear of expanded Y-axis tick labels', () => {
    const noLegend = mountBarChart(
      {
        width: 640,
        height: 300,
        layout: 'horizontal',
        indexBy: 'category',
        keys: ['value'],
        legend: { enabled: false }
      },
      BUDGET_DATA
    );
    const withLegend = mountBarChart(
      {
        width: 640,
        height: 300,
        layout: 'horizontal',
        indexBy: 'category',
        keys: ['value'],
        legend: { enabled: true, position: 'left' }
      },
      BUDGET_DATA
    );

    const noLegendDims = noLegend.resolveDimensions();
    const withLegendDims = withLegend.resolveDimensions();
    expect(withLegendDims.margin.left).toBeGreaterThan(noLegendDims.margin.left);

    const legendGroup = withLegend.shadowRoot?.querySelector<SVGGElement>('.mc-legend');
    expect(legendGroup).not.toBeNull();
    const legendPos = parseTranslate(legendGroup!.getAttribute('transform'));
    expect(legendPos.x).toBeGreaterThanOrEqual(-withLegendDims.margin.left);
    expect(legendPos.x).toBeLessThan(-noLegendDims.margin.left);

    for (const tick of getYTickElements(withLegend, 'left')) {
      expect(tick.getAttribute('data-truncated')).not.toBe('true');
    }
  });

  it('expands left clearance for heatmap color legend with long Y-axis row labels', () => {
    const makeHeatmap = (rowNames: [string, string]) => {
      const chart = document.createElement('mc-heatmap-chart') as MCHeatmapChart;
      chart.data = [
        {
          id: rowNames[0],
          data: [
            { x: 'Mon', y: 12 },
            { x: 'Tue', y: 24 },
            { x: 'Wed', y: 36 }
          ]
        },
        {
          id: rowNames[1],
          data: [
            { x: 'Mon', y: 18 },
            { x: 'Tue', y: 30 },
            { x: 'Wed', y: 42 }
          ]
        }
      ];
      chart.config = {
        width: 640,
        height: 360,
        autoSize: true,
        animate: false,
        legend: { enabled: true, position: 'left' }
      };
      document.body.appendChild(chart);
      chart.render();
      return chart;
    };

    const shortRows = makeHeatmap(['A', 'B']);
    const longRows = makeHeatmap([
      'Enterprise Cloud Platform',
      'Distributed Analytics Engine'
    ]);

    expect(longRows.resolveDimensions().margin.left).toBeGreaterThan(
      shortRows.resolveDimensions().margin.left + 40
    );
    for (const tick of getYTickElements(longRows, 'left')) {
      expect(tick.getAttribute('data-truncated')).not.toBe('true');
    }
  });

  it('caps horizontal axis clearance so extremely long Y labels truncate gracefully without starving plot width', () => {
    const chart = mountBarChart(
      {
        width: 400,
        height: 260,
        layout: 'horizontal',
        indexBy: 'category',
        keys: ['value']
      },
      [
        {
          category:
            'Extremely Long Unbounded Category Name That Must Truncate Gracefully Inside Card',
          value: 90
        },
        {
          category: 'Short',
          value: 45
        }
      ]
    );

    const dims = chart.resolveDimensions();
    expect(dims.margin.left).toBeLessThanOrEqual(Math.max(68, Math.floor(400 * 0.35)));
    expect(dims.innerWidth).toBeGreaterThanOrEqual(200);
    const ticks = getYTickElements(chart, 'left');
    expect(ticks[0].getAttribute('data-truncated')).toBe('true');
    expect(ticks[1].textContent).toBe('Short');
    expect(ticks[1].getAttribute('data-truncated')).not.toBe('true');
  });

  it('releases expanded left margin when Y-axis labels shrink on data update', () => {
    const chart = mountBarChart(
      {
        width: 640,
        height: 280,
        layout: 'horizontal',
        indexBy: 'category',
        keys: ['value']
      },
      BUDGET_DATA
    );
    expect(chart.resolveDimensions().margin.left).toBeGreaterThan(90);

    chart.data = [
      { category: 'A', value: 10 },
      { category: 'B', value: 20 }
    ];
    chart.render();

    expect(chart.resolveDimensions().margin.left).toBe(52);
  });

  it('leaves manual left margin untouched on horizontal bar chart when autoSize is false', () => {
    const chart = mountBarChart(
      {
        width: 640,
        height: 280,
        autoSize: false,
        layout: 'horizontal',
        indexBy: 'pair',
        keys: ['changePct'],
        margin: { top: 24, right: 36, bottom: 34, left: 52 }
      },
      FX_PAIR_DATA
    );

    expect(chart.resolveDimensions().margin).toEqual({
      top: 24,
      right: 36,
      bottom: 34,
      left: 52
    });
  });

  it('expands Y-axis margins on line charts for wide formatted ticks and right-positioned axes', () => {
    const chart = document.createElement('mc-line-chart') as MCLineChart;
    chart.data = [
      {
        id: 'Revenue',
        data: [
          { x: 'Jan', y: 1250000 },
          { x: 'Feb', y: 1850000 },
          { x: 'Mar', y: 2400000 }
        ]
      }
    ];
    chart.config = {
      width: 640,
      height: 320,
      autoSize: true,
      animate: false,
      legend: { enabled: false },
      yTitle: 'Monthly ARR',
      scales: { y: { type: 'linear', position: 'right' } },
      labels: [
        {
          target: 'axis-tick',
          formatter: (text, desc) =>
            (desc.datum as { axis?: string } | undefined)?.axis === 'y'
              ? `$${text} USD`
              : text
        }
      ]
    };
    document.body.appendChild(chart);
    chart.render();

    const dims = chart.resolveDimensions();
    const ticks = getYTickElements(chart, 'right');
    expect(dims.margin.right).toBeGreaterThan(68);
    expect(ticks.length).toBeGreaterThan(0);
    for (const tick of ticks) {
      expect(tick.textContent).toMatch(/^\$.* USD$/);
      expect(tick.getAttribute('data-truncated')).not.toBe('true');
    }
  });

  it('expands Y-axis margin on scatter charts for wide formatted Y ticks', () => {
    const chart = document.createElement('mc-scatter-chart') as MCScatterChart;
    chart.data = [
      {
        id: 'Clusters',
        data: [
          { x: 10, y: 125432.5 },
          { x: 25, y: 284910.25 },
          { x: 40, y: 412890.75 }
        ]
      }
    ];
    chart.config = {
      width: 640,
      height: 320,
      autoSize: true,
      animate: false,
      legend: { enabled: false },
      labels: [
        {
          target: 'axis-tick',
          formatter: (text, desc) =>
            (desc.datum as { axis?: string } | undefined)?.axis === 'y'
              ? `${text} ms/req`
              : text
        }
      ]
    };
    document.body.appendChild(chart);
    chart.render();

    const dims = chart.resolveDimensions();
    const ticks = getYTickElements(chart, 'left');
    expect(dims.margin.left).toBeGreaterThan(52);
    expect(ticks.length).toBeGreaterThan(0);
    for (const tick of ticks) {
      expect(tick.getAttribute('data-truncated')).not.toBe('true');
    }
  });

  it('expands right Y-axis margin on candlestick charts for wide formatted price ticks', () => {
    const chart = document.createElement('mc-candlestick-chart') as MCCandlestickChart;
    chart.data = [
      { date: '2026-01-01', open: 94250.5, high: 96800.25, low: 93100.1, close: 95900.75 },
      { date: '2026-01-02', open: 95900.75, high: 98450.5, low: 95200.0, close: 97800.4 },
      { date: '2026-01-03', open: 97800.4, high: 101200.9, low: 97100.2, close: 100450.6 }
    ];
    chart.config = {
      width: 640,
      height: 320,
      autoSize: true,
      animate: false,
      legend: { enabled: false },
      scales: { y: { type: 'linear', position: 'right' } },
      labels: [
        {
          target: 'axis-tick',
          formatter: (text, desc) =>
            (desc.datum as { axis?: string } | undefined)?.axis === 'y'
              ? `$${text} USDT`
              : text
        }
      ]
    };
    document.body.appendChild(chart);
    chart.render();

    const dims = chart.resolveDimensions();
    const ticks = getYTickElements(chart, 'right');
    expect(dims.margin.right).toBeGreaterThan(52);
    expect(ticks.length).toBeGreaterThan(0);
    for (const tick of ticks) {
      expect(tick.textContent).toMatch(/^\$.* USDT$/);
      expect(tick.getAttribute('data-truncated')).not.toBe('true');
    }
  });

  it('expands horizontal boxplot Y-axis margins on left and right without wasting opposite-side margin', () => {
    const data = [
      { category: 'Enterprise Cloud Platform', min: 10, q1: 25, median: 42, q3: 60, max: 85 },
      { category: 'Distributed Analytics Suite', min: 15, q1: 30, median: 48, q3: 68, max: 92 }
    ];

    const leftChart = document.createElement('mc-boxplot-chart') as MCBoxplotChart;
    leftChart.data = data;
    leftChart.config = {
      width: 640,
      height: 300,
      layout: 'horizontal',
      autoSize: true,
      animate: false,
      legend: { enabled: false }
    };
    document.body.appendChild(leftChart);
    leftChart.render();

    const leftDims = leftChart.resolveDimensions();
    expect(leftDims.margin.left).toBeGreaterThan(104);
    for (const tick of getYTickElements(leftChart, 'left')) {
      expect(tick.getAttribute('data-truncated')).not.toBe('true');
    }

    const rightChart = document.createElement('mc-boxplot-chart') as MCBoxplotChart;
    rightChart.data = data;
    rightChart.config = {
      width: 640,
      height: 300,
      layout: 'horizontal',
      autoSize: true,
      animate: false,
      legend: { enabled: false },
      scales: { y: { type: 'band', position: 'right' } }
    };
    document.body.appendChild(rightChart);
    rightChart.render();

    const rightDims = rightChart.resolveDimensions();
    expect(rightDims.margin.right).toBeGreaterThan(104);
    expect(rightDims.margin.left).toBe(24);
    for (const tick of getYTickElements(rightChart, 'right')) {
      expect(tick.getAttribute('data-truncated')).not.toBe('true');
    }
  });

  it('expands right Y-axis margin on heatmap charts without wasting left default margin', () => {
    const chart = document.createElement('mc-heatmap-chart') as MCHeatmapChart;
    chart.data = [
      {
        id: 'Enterprise Cloud Platform',
        data: [
          { x: 'Mon', y: 12 },
          { x: 'Tue', y: 24 },
          { x: 'Wed', y: 36 }
        ]
      },
      {
        id: 'Distributed Analytics Engine',
        data: [
          { x: 'Mon', y: 18 },
          { x: 'Tue', y: 30 },
          { x: 'Wed', y: 42 }
        ]
      }
    ];
    chart.config = {
      width: 640,
      height: 320,
      autoSize: true,
      animate: false,
      legend: { enabled: false },
      scales: { y: { type: 'band', position: 'right' } }
    };
    document.body.appendChild(chart);
    chart.render();

    const dims = chart.resolveDimensions();
    expect(dims.margin.right).toBeGreaterThan(76);
    expect(dims.margin.left).toBe(24);
    for (const tick of getYTickElements(chart, 'right')) {
      expect(tick.getAttribute('data-truncated')).not.toBe('true');
    }
  });

  it('expands Y-axis and series end-label margins on bump charts under autoSize', () => {
    const chart = document.createElement('mc-bump-chart') as MCBumpChart;
    chart.data = [
      {
        id: 'Enterprise Cloud Platform',
        data: [
          { x: '2024', y: 1 },
          { x: '2025', y: 2 },
          { x: '2026', y: 1 }
        ]
      },
      {
        id: 'Distributed Analytics',
        data: [
          { x: '2024', y: 2 },
          { x: '2025', y: 1 },
          { x: '2026', y: 2 }
        ]
      }
    ];
    chart.config = {
      width: 640,
      height: 300,
      autoSize: true,
      animate: false,
      endLabel: true,
      legend: { enabled: false },
      labels: [
        {
          target: 'axis-tick',
          formatter: (text, desc) =>
            (desc.datum as { axis?: string } | undefined)?.axis === 'y'
              ? `Position ${text}`
              : text
        }
      ]
    };
    document.body.appendChild(chart);
    chart.render();

    const dims = chart.resolveDimensions();
    expect(dims.margin.left).toBeGreaterThan(52);
    expect(dims.margin.right).toBeGreaterThan(104);
    for (const tick of getYTickElements(chart, 'left')) {
      expect(tick.getAttribute('data-truncated')).not.toBe('true');
    }
    const endLabels = Array.from(
      chart.shadowRoot?.querySelectorAll<SVGGElement>('.mc-bump-label') ?? []
    );
    expect(endLabels.length).toBe(2);
    for (const label of endLabels) {
      expect(label.getAttribute('data-truncated')).not.toBe('true');
    }
  });

  it('sizes radar spoke axis labels to available viewport space instead of hardcoding 96px', () => {
    const chart = document.createElement('mc-radar-chart') as MCRadarChart;
    chart.data = [
      { metric: 'Observability & Tracing', teamA: 85, teamB: 72 },
      { metric: 'Cloud Reliability', teamA: 90, teamB: 80 },
      { metric: 'Zero-Trust Security', teamA: 78, teamB: 88 },
      { metric: 'Developer Velocity', teamA: 82, teamB: 75 }
    ];
    chart.config = {
      width: 640,
      height: 360,
      indexBy: 'metric',
      keys: ['teamA', 'teamB'],
      autoSize: true,
      animate: false,
      legend: { enabled: false }
    };
    document.body.appendChild(chart);
    chart.render();

    const labels = Array.from(
      chart.shadowRoot?.querySelectorAll<SVGGElement>('.mc-label--radar-axis') ?? []
    );
    expect(labels.length).toBe(4);
    for (const label of labels) {
      expect(label.getAttribute('data-truncated')).not.toBe('true');
    }
  });

  it('includes year in time-scale X-axis ticks when data spans more than 1 year and omits year for shorter spans', () => {
    const multiYearLine = document.createElement('mc-line-chart') as MCLineChart;
    multiYearLine.data = [
      {
        id: 'US CPI YoY',
        data: [
          { x: '2021-01-15', y: 1.4 },
          { x: '2022-06-15', y: 9.1 },
          { x: '2024-01-15', y: 3.1 },
          { x: '2026-01-15', y: 2.4 }
        ]
      }
    ];
    multiYearLine.config = {
      width: 640,
      height: 320,
      autoSize: true,
      animate: false,
      legend: { enabled: false },
      scales: { x: { type: 'time' }, y: { type: 'linear' } }
    };
    document.body.appendChild(multiYearLine);
    multiYearLine.render();

    const multiYearTicks = getXTickElements(multiYearLine);
    expect(multiYearTicks.length).toBeGreaterThan(0);
    for (const tick of multiYearTicks) {
      expect(tick.textContent).toMatch(/\b20\d{2}\b/);
    }

    const shortLine = document.createElement('mc-line-chart') as MCLineChart;
    shortLine.data = [
      {
        id: '90-Day Yield',
        data: [
          { x: '2025-01-15', y: 4.3 },
          { x: '2025-04-15', y: 4.1 },
          { x: '2025-07-15', y: 3.9 }
        ]
      }
    ];
    shortLine.config = {
      width: 640,
      height: 320,
      autoSize: true,
      animate: false,
      legend: { enabled: false },
      scales: { x: { type: 'time' }, y: { type: 'linear' } }
    };
    document.body.appendChild(shortLine);
    shortLine.render();

    const shortTicks = getXTickElements(shortLine);
    expect(shortTicks.length).toBeGreaterThan(0);
    for (const tick of shortTicks) {
      expect(tick.textContent).not.toMatch(/\b20\d{2}\b/);
    }

    const multiYearScatter = document.createElement('mc-scatter-chart') as MCScatterChart;
    multiYearScatter.data = [
      {
        id: 'Fed Rate',
        data: [
          { x: Date.UTC(2020, 2, 1), y: 0.25 },
          { x: Date.UTC(2023, 6, 1), y: 5.5 },
          { x: Date.UTC(2026, 0, 1), y: 3.75 }
        ]
      }
    ];
    multiYearScatter.config = {
      width: 640,
      height: 320,
      autoSize: true,
      animate: false,
      legend: { enabled: false },
      scales: { x: { type: 'time' }, y: { type: 'linear' } }
    };
    document.body.appendChild(multiYearScatter);
    multiYearScatter.render();

    const scatterTicks = getXTickElements(multiYearScatter);
    expect(scatterTicks.length).toBeGreaterThan(0);
    for (const tick of scatterTicks) {
      expect(tick.textContent).toMatch(/\b20\d{2}\b/);
    }

    const multiYearCandles = document.createElement('mc-candlestick-chart') as MCCandlestickChart;
    multiYearCandles.data = [
      { date: new Date('2022-01-15T00:00:00Z'), open: 100, high: 112, low: 95, close: 108 },
      { date: new Date('2024-01-15T00:00:00Z'), open: 108, high: 125, low: 104, close: 120 },
      { date: new Date('2026-01-15T00:00:00Z'), open: 120, high: 138, low: 116, close: 132 }
    ];
    multiYearCandles.config = {
      width: 640,
      height: 320,
      autoSize: true,
      animate: false,
      legend: { enabled: false }
    };
    document.body.appendChild(multiYearCandles);
    multiYearCandles.render();

    const candleTicks = getXTickElements(multiYearCandles);
    expect(candleTicks.length).toBeGreaterThan(0);
    for (const tick of candleTicks) {
      expect(tick.textContent).toMatch(/\b20\d{2}\b/);
    }
  });
});
