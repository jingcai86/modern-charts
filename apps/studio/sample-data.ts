import type {
  BarDatum,
  BoxplotDatum,
  BumpSeries,
  CandlestickDatum,
  ChordData,
  FunnelDatum,
  GaugeDatum,
  HeatmapRow,
  HierarchyNode,
  LineSeries,
  PieDatum,
  RadarDatum,
  RadialBarGroup,
  SankeyData,
  ScatterSeries,
  TreeNode
} from '../../src/index';

export const SAMPLE_LINE_DATA: LineSeries[] = [
  {
    id: 'Inference',
    data: [
      { x: 'Jan', y: 120 },
      { x: 'Feb', y: 148 },
      { x: 'Mar', y: 142 },
      { x: 'Apr', y: 189 },
      { x: 'May', y: 214 },
      { x: 'Jun', y: 248 },
      { x: 'Jul', y: 276 }
    ]
  },
  {
    id: 'Edge',
    data: [
      { x: 'Jan', y: 82 },
      { x: 'Feb', y: 96 },
      { x: 'Mar', y: 118 },
      { x: 'Apr', y: 135 },
      { x: 'May', y: 162 },
      { x: 'Jun', y: 184 },
      { x: 'Jul', y: 210 }
    ]
  },
  {
    id: 'Legacy',
    data: [
      { x: 'Jan', y: 150 },
      { x: 'Feb', y: 138 },
      { x: 'Mar', y: 125 },
      { x: 'Apr', y: 110 },
      { x: 'May', y: 94 },
      { x: 'Jun', y: 85 },
      { x: 'Jul', y: 72 }
    ]
  }
];

export const SAMPLE_CANDLESTICK_DATA: CandlestickDatum[] = [
  { date: 'Jan 02', open: 142.0, high: 146.5, low: 140.2, close: 145.4 },
  { date: 'Jan 03', open: 145.4, high: 148.8, low: 143.9, close: 147.6 },
  { date: 'Jan 04', open: 147.6, high: 149.2, low: 144.0, close: 144.8 },
  { date: 'Jan 05', open: 144.8, high: 146.1, low: 141.5, close: 142.3 },
  { date: 'Jan 06', open: 142.3, high: 145.7, low: 140.8, close: 145.1 },
  { date: 'Jan 09', open: 145.1, high: 150.4, low: 144.6, close: 149.8 },
  { date: 'Jan 10', open: 149.8, high: 153.2, low: 148.5, close: 152.1 },
  { date: 'Jan 11', open: 152.1, high: 154.0, low: 149.7, close: 152.1 },
  { date: 'Jan 12', open: 152.1, high: 153.5, low: 147.4, close: 148.6 },
  { date: 'Jan 13', open: 148.6, high: 151.9, low: 147.0, close: 151.2 },
  { date: 'Jan 16', open: 151.2, high: 156.4, low: 150.5, close: 155.3 },
  { date: 'Jan 17', open: 155.3, high: 158.1, low: 153.8, close: 156.9 },
  { date: 'Jan 18', open: 156.9, high: 157.5, low: 151.2, close: 152.4 },
  { date: 'Jan 19', open: 152.4, high: 155.0, low: 150.1, close: 154.6 },
  { date: 'Jan 20', open: 154.6, high: 159.3, low: 153.9, close: 158.5 }
];

export const SAMPLE_BAR_DATA: BarDatum[] = [
  { quarter: 'Q1', Cloud: 142, Edge: 94, OnPrem: 58 },
  { quarter: 'Q2', Cloud: 168, Edge: 118, OnPrem: 52 },
  { quarter: 'Q3', Cloud: 196, Edge: 145, OnPrem: 49 },
  { quarter: 'Q4', Cloud: 234, Edge: 172, OnPrem: 44 }
];

export const SAMPLE_PIE_DATA: PieDatum[] = [
  { id: 'D3 Scales & Layout', value: 420 },
  { id: 'Pretext Text Engine', value: 310 },
  { id: 'Shadow DOM Layers', value: 245 },
  { id: 'AI Stream Controller', value: 185 },
  { id: 'View Zoom Roam', value: 140 }
];

export const SAMPLE_HEATMAP_DATA: HeatmapRow[] = [
  {
    id: 'Mon',
    data: [
      { x: '00:00', y: 18 },
      { x: '06:00', y: 42 },
      { x: '12:00', y: 88 },
      { x: '18:00', y: 74 }
    ]
  },
  {
    id: 'Tue',
    data: [
      { x: '00:00', y: 24 },
      { x: '06:00', y: 51 },
      { x: '12:00', y: 95 },
      { x: '18:00', y: 81 }
    ]
  },
  {
    id: 'Wed',
    data: [
      { x: '00:00', y: 29 },
      { x: '06:00', y: 58 },
      { x: '12:00', y: 99 },
      { x: '18:00', y: 86 }
    ]
  },
  {
    id: 'Thu',
    data: [
      { x: '00:00', y: 22 },
      { x: '06:00', y: 49 },
      { x: '12:00', y: 91 },
      { x: '18:00', y: 78 }
    ]
  },
  {
    id: 'Fri',
    data: [
      { x: '00:00', y: 15 },
      { x: '06:00', y: 38 },
      { x: '12:00', y: 79 },
      { x: '18:00', y: 63 }
    ]
  }
];

export const SAMPLE_RADAR_DATA: RadarDatum[] = [
  { metric: 'Zero Reflow Text', ModernCharts: 98, TraditionalChart: 52 },
  { metric: 'AI Layer Streaming', ModernCharts: 96, TraditionalChart: 38 },
  { metric: 'Custom SVG Layers', ModernCharts: 94, TraditionalChart: 84 },
  { metric: 'Bundle Lightness', ModernCharts: 95, TraditionalChart: 61 },
  { metric: 'Label Customization', ModernCharts: 99, TraditionalChart: 55 },
  { metric: 'Framework Agnostic', ModernCharts: 100, TraditionalChart: 45 }
];

export const SAMPLE_SUNBURST_DATA: HierarchyNode = {
  name: 'modern-charts',
  children: [
    {
      name: 'Core Engine',
      children: [
        { name: 'Pretext LabelEngine', value: 320 },
        { name: 'D3 ScaleManager', value: 240 },
        { name: 'Layer Pipeline', value: 210 }
      ]
    },
    {
      name: 'Chart Components',
      children: [
        {
          name: 'Cartesian',
          children: [
            { name: 'Line & Area', value: 190 },
            { name: 'Bar & Stack', value: 175 },
            { name: 'Scatter Bubble', value: 130 }
          ]
        },
        {
          name: 'Radial & Flow',
          children: [
            { name: 'Sunburst', value: 165 },
            { name: 'Sankey DAG', value: 180 },
            { name: 'Radar & Gauge', value: 145 }
          ]
        }
      ]
    },
    {
      name: 'Capability Layers',
      children: [
        { name: 'mc-view-layer', value: 150 },
        { name: 'mc-theme-layer', value: 120 },
        { name: 'mc-custom-layer', value: 160 }
      ]
    }
  ]
};

export const SAMPLE_TREE_DATA: TreeNode = {
  name: 'Platform',
  children: [
    {
      name: 'Engineering',
      children: [
        {
          name: 'Core Runtime',
          children: [
            { name: 'Scheduler', value: 14 },
            { name: 'Memory Pool', value: 11 },
            { name: 'WASM Bridge', value: 9 }
          ]
        },
        {
          name: 'Frontend',
          children: [
            { name: 'Design System', value: 16 },
            { name: 'Chart Engine', value: 18 },
            { name: 'Accessibility', value: 10 }
          ]
        },
        { name: 'Infrastructure', value: 24 }
      ]
    },
    {
      name: 'Product',
      children: [
        {
          name: 'Analytics',
          children: [
            { name: 'Funnels', value: 12 },
            { name: 'Retention', value: 10 }
          ]
        },
        { name: 'Studio', value: 18 }
      ]
    },
    {
      name: 'Data & AI',
      children: [
        {
          name: 'Pipelines',
          children: [
            { name: 'Streaming', value: 15 },
            { name: 'Batch ETL', value: 13 }
          ]
        },
        { name: 'Eval Suite', value: 15 }
      ]
    }
  ]
};

export const SAMPLE_CIRCLE_PACKING_DATA: HierarchyNode = {
  name: 'modern-charts',
  children: [
    {
      name: 'Core Engine',
      children: [
        {
          name: 'Typography',
          children: [
            { name: 'Pretext Measure', value: 180 },
            { name: 'Label Truncate', value: 120 },
            { name: 'Curved Labels', value: 95 }
          ]
        },
        {
          name: 'Layout & Scales',
          children: [
            { name: 'Scale Manager', value: 165 },
            { name: 'Legend Engine', value: 115 },
            { name: 'AutoSize Layout', value: 90 }
          ]
        },
        {
          name: 'Interactivity',
          children: [
            { name: 'Event Engine', value: 130 },
            { name: 'ARIA Engine', value: 140 },
            { name: 'Selection Engine', value: 85 }
          ]
        }
      ]
    },
    {
      name: 'Chart Components',
      children: [
        {
          name: 'Hierarchy',
          children: [
            { name: 'Circle Packing', value: 145 },
            { name: 'Sunburst', value: 155 },
            { name: 'Treemap', value: 135 }
          ]
        },
        {
          name: 'Cartesian',
          children: [
            { name: 'Bar & Stack', value: 210 },
            { name: 'Line & Area', value: 225 },
            { name: 'Scatter Bubble', value: 150 },
            { name: 'Heatmap Matrix', value: 175 }
          ]
        },
        {
          name: 'Radial & Flow',
          children: [
            { name: 'Pie & Donut', value: 140 },
            { name: 'Radar Spider', value: 125 },
            { name: 'Sankey DAG', value: 165 },
            { name: 'Radial Gauge', value: 130 }
          ]
        }
      ]
    },
    {
      name: 'Optional Chunks',
      children: [
        {
          name: 'Export & View',
          children: [
            { name: 'Viewport Zoom', value: 105 },
            { name: 'CSV Export', value: 88 },
            { name: 'Image Export', value: 108 }
          ]
        },
        {
          name: 'Rendering',
          children: [
            { name: 'WebGL2 Engine', value: 260 },
            { name: 'Tooltip Overlay', value: 96 },
            { name: 'State Overlay', value: 84 }
          ]
        }
      ]
    }
  ]
};

export const SAMPLE_SANKEY_DATA: SankeyData = {
  nodes: [
    { id: 'AI Prompt', name: 'Prompt' },
    { id: 'DOM Stream', name: 'Stream' },
    { id: 'JS API', name: 'JS API' },
    { id: 'Pretext', name: 'Pretext' },
    { id: 'D3 Engine', name: 'D3' },
    { id: 'SVG Output', name: 'SVG' },
    { id: 'FO Output', name: 'HTML' }
  ],
  links: [
    { source: 'AI Prompt', target: 'DOM Stream', value: 460 },
    { source: 'JS API', target: 'D3 Engine', value: 280 },
    { source: 'DOM Stream', target: 'Pretext', value: 250 },
    { source: 'DOM Stream', target: 'D3 Engine', value: 210 },
    { source: 'Pretext', target: 'SVG Output', value: 140 },
    { source: 'Pretext', target: 'FO Output', value: 110 },
    { source: 'D3 Engine', target: 'SVG Output', value: 290 },
    { source: 'D3 Engine', target: 'FO Output', value: 200 }
  ]
};

export const SAMPLE_CHORD_DATA: ChordData = {
  keys: ['Americas', 'EMEA', 'APAC', 'LATAM', 'MEA'],
  matrix: [
    [0, 142, 96, 68, 24],
    [88, 0, 114, 32, 54],
    [118, 76, 0, 22, 38],
    [92, 26, 18, 0, 12],
    [16, 62, 29, 10, 0]
  ]
};

export const SAMPLE_SCATTER_DATA: ScatterSeries[] = [
  {
    id: 'Modern',
    data: [
      { x: 12, y: 88, size: 22, label: 'mc-line' },
      { x: 24, y: 92, size: 28, label: 'mc-sunburst' },
      { x: 35, y: 95, size: 32, label: 'mc-sankey' },
      { x: 48, y: 97, size: 26, label: 'mc-label' }
    ]
  },
  {
    id: 'Legacy',
    data: [
      { x: 18, y: 64, size: 18, label: 'V1 Chart' },
      { x: 32, y: 71, size: 24, label: 'V2 Chart' },
      { x: 52, y: 78, size: 20, label: 'V3 Chart' }
    ]
  }
];

export const SAMPLE_GAUGE_DATA: GaugeDatum = {
  value: 94,
  min: 0,
  max: 100,
  unit: '%',
  label: 'Zero-Reflow Layout Score',
  bands: [
    { from: 0, to: 50, color: '#ef4444' },
    { from: 50, to: 80, color: '#f59e0b' },
    { from: 80, to: 100, color: '#10b981' }
  ]
};

export const SAMPLE_FUNNEL_DATA: FunnelDatum[] = [
  { id: 'visits', label: 'Visits', value: 10000 },
  { id: 'signups', label: 'Sign-ups', value: 4200 },
  { id: 'activated', label: 'Activated', value: 1850 },
  { id: 'paid', label: 'Paid', value: 640 },
  { id: 'retained', label: 'Retained', value: 410 }
];

export const SAMPLE_FUNNEL_ZERO_STAGE_DATA: FunnelDatum[] = [
  { id: 'visits', label: 'Visits', value: 5000 },
  { id: 'signups', label: 'Sign-ups', value: 2400 },
  { id: 'paused', label: 'Paused Campaign', value: 0 },
  { id: 'paid', label: 'Paid', value: 350 },
  { id: 'retained', label: 'Retained', value: 180 }
];

export const SAMPLE_BUMP_DATA: BumpSeries[] = [
  {
    id: 'TypeScript',
    data: [
      { x: '2020', y: 4 },
      { x: '2021', y: 3 },
      { x: '2022', y: 2 },
      { x: '2023', y: 1 },
      { x: '2024', y: 1 },
      { x: '2025', y: 1 }
    ]
  },
  {
    id: 'Rust',
    data: [
      { x: '2020', y: 5 },
      { x: '2021', y: 4 },
      { x: '2022', y: 3 },
      { x: '2023', y: 2 },
      { x: '2024', y: 2 },
      { x: '2025', y: 2 }
    ]
  },
  {
    id: 'Python',
    data: [
      { x: '2020', y: 1 },
      { x: '2021', y: 1 },
      { x: '2022', y: 1 },
      { x: '2023', y: 4 },
      { x: '2024', y: 3 },
      { x: '2025', y: 3 }
    ]
  },
  {
    id: 'Go',
    data: [
      { x: '2020', y: 2 },
      { x: '2021', y: 2 },
      { x: '2022', y: 4 },
      { x: '2023', y: 2 },
      { x: '2024', y: 4 },
      { x: '2025', y: 4 }
    ]
  },
  {
    id: 'Kotlin',
    data: [
      { x: '2020', y: 3 },
      { x: '2021', y: 5 },
      { x: '2022', y: null },
      { x: '2023', y: 5 },
      { x: '2024', y: 5 },
      { x: '2025', y: 5 }
    ]
  }
];

export const SAMPLE_BOXPLOT_DATA: BoxplotDatum[] = [
  {
    category: 'Gateway',
    min: 18,
    q1: 32,
    median: 46,
    q3: 64,
    max: 92,
    outliers: [118, 134]
  },
  {
    category: 'Auth',
    min: 12,
    q1: 24,
    median: 35,
    q3: 51,
    max: 76,
    outliers: [104]
  },
  {
    category: 'Search',
    min: 28,
    q1: 48,
    median: 68,
    q3: 94,
    max: 128,
    outliers: [12, 156, 168]
  },
  {
    category: 'Checkout',
    min: 22,
    q1: 38,
    median: 54,
    q3: 75,
    max: 108,
    outliers: [142]
  },
  {
    category: 'Analytics',
    min: 35,
    q1: 58,
    median: 82,
    q3: 112,
    max: 148,
    outliers: [18, 179]
  }
];

export const SAMPLE_RADIAL_BAR_DATA: RadialBarGroup[] = [
  {
    id: 'Supermarket',
    data: [
      { x: 'Vegetables', y: 120 },
      { x: 'Fruits', y: 94 },
      { x: 'Meat', y: 68 }
    ]
  },
  {
    id: 'Combini',
    data: [
      { x: 'Vegetables', y: 62 },
      { x: 'Fruits', y: 108 },
      { x: 'Meat', y: 84 }
    ]
  },
  {
    id: 'Online',
    data: [
      { x: 'Vegetables', y: 146 },
      { x: 'Fruits', y: 112 },
      { x: 'Meat', y: 96 }
    ]
  },
  {
    id: 'Wholesale',
    data: [
      { x: 'Vegetables', y: 168 },
      { x: 'Fruits', y: 132 },
      { x: 'Meat', y: 114 }
    ]
  }
];

export const SAMPLE_RADIAL_BAR_SINGLE_DATA: RadialBarGroup[] = [
  { id: 'Design', data: [{ x: 'Progress', y: 84 }] },
  { id: 'Frontend', data: [{ x: 'Progress', y: 92 }] },
  { id: 'Backend', data: [{ x: 'Progress', y: 76 }] },
  { id: 'QA', data: [{ x: 'Progress', y: 68 }] },
  { id: 'Release', data: [{ x: 'Progress', y: 95 }] }
];
function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomizeHierarchy(node: HierarchyNode): HierarchyNode {
  if (node.children && node.children.length > 0) {
    return {
      ...node,
      children: node.children.map((child) => randomizeHierarchy(child))
    };
  }
  return {
    ...node,
    value: randInt(70, 380)
  };
}

export function generateRandomDataForChart(
  chartId: string,
  currentData: any
): any {
  switch (chartId) {
    case 'line': {
      const base: LineSeries[] =
        Array.isArray(currentData) && currentData.length > 0
          ? currentData
          : SAMPLE_LINE_DATA;
      return base.map((series) => ({
        ...series,
        data: (series.data ?? []).map((pt) => ({
          ...pt,
          y: randInt(55, 295)
        }))
      }));
    }

    case 'bar': {
      const base: BarDatum[] =
        Array.isArray(currentData) && currentData.length > 0
          ? currentData
          : SAMPLE_BAR_DATA;
      return base.map((row) => {
        const nextRow: BarDatum = { ...row };
        Object.keys(nextRow).forEach((k) => {
          if (k !== 'quarter' && typeof nextRow[k] === 'number') {
            nextRow[k] = randInt(35, 250);
          }
        });
        return nextRow;
      });
    }

    case 'candlestick': {
      const base: CandlestickDatum[] =
        Array.isArray(currentData) && currentData.length > 0
          ? currentData
          : SAMPLE_CANDLESTICK_DATA;
      let prevClose = Number(base[0]?.open) || 142;
      return base.map((row) => {
        const open = Number((prevClose + (Math.random() - 0.5) * 2.2).toFixed(2));
        const delta = (Math.random() - 0.46) * 7.5;
        const close = Number(Math.max(40, open + delta).toFixed(2));
        const high = Number(
          (Math.max(open, close) + Math.random() * 3.8 + 0.4).toFixed(2)
        );
        const low = Number(
          Math.max(10, Math.min(open, close) - Math.random() * 3.8 - 0.4).toFixed(2)
        );
        prevClose = close;
        return { ...row, open, high, low, close };
      });
    }

    case 'pie': {
      const base: PieDatum[] =
        Array.isArray(currentData) && currentData.length > 0
          ? currentData
          : SAMPLE_PIE_DATA;
      return base.map((slice) => ({
        ...slice,
        value: randInt(80, 480)
      }));
    }

    case 'heatmap': {
      const base: HeatmapRow[] =
        Array.isArray(currentData) && currentData.length > 0
          ? currentData
          : SAMPLE_HEATMAP_DATA;
      return base.map((row) => ({
        ...row,
        data: (row.data ?? []).map((cell) => ({
          ...cell,
          y: randInt(10, 100)
        }))
      }));
    }

    case 'radar': {
      const base: RadarDatum[] =
        Array.isArray(currentData) && currentData.length > 0
          ? currentData
          : SAMPLE_RADAR_DATA;
      return base.map((row) => {
        const nextRow: RadarDatum = { ...row };
        Object.keys(nextRow).forEach((k) => {
          if (k !== 'metric' && typeof nextRow[k] === 'number') {
            nextRow[k] = randInt(35, 100);
          }
        });
        return nextRow;
      });
    }

    case 'sunburst':
    case 'treemap': {
      const base: HierarchyNode =
        currentData && typeof currentData === 'object' && currentData.children
          ? currentData
          : SAMPLE_SUNBURST_DATA;
      return randomizeHierarchy(base);
    }

    case 'tree': {
      const base: TreeNode =
        currentData && typeof currentData === 'object' && currentData.children
          ? currentData
          : SAMPLE_TREE_DATA;
      return randomizeHierarchy(base);
    }

    case 'circle-packing': {
      const base: HierarchyNode =
        currentData && typeof currentData === 'object' && currentData.children
          ? currentData
          : SAMPLE_CIRCLE_PACKING_DATA;
      return randomizeHierarchy(base);
    }

    case 'sankey': {
      const base: SankeyData =
        currentData && Array.isArray(currentData.nodes)
          ? currentData
          : SAMPLE_SANKEY_DATA;
      const promptToDom = randInt(280, 560);
      const jsToD3 = randInt(180, 420);
      const domToPretext = Math.round(promptToDom * (randInt(40, 65) / 100));
      const domToD3 = promptToDom - domToPretext;
      const pretextToSvg = Math.round(domToPretext * (randInt(35, 65) / 100));
      const pretextToFo = domToPretext - pretextToSvg;
      const d3Total = jsToD3 + domToD3;
      const d3ToSvg = Math.round(d3Total * (randInt(45, 75) / 100));
      const d3ToFo = d3Total - d3ToSvg;

      return {
        nodes: base.nodes.map((n) => ({ ...n })),
        links: [
          { source: 'AI Prompt', target: 'DOM Stream', value: promptToDom },
          { source: 'JS API', target: 'D3 Engine', value: jsToD3 },
          { source: 'DOM Stream', target: 'Pretext', value: domToPretext },
          { source: 'DOM Stream', target: 'D3 Engine', value: domToD3 },
          { source: 'Pretext', target: 'SVG Output', value: pretextToSvg },
          { source: 'Pretext', target: 'FO Output', value: pretextToFo },
          { source: 'D3 Engine', target: 'SVG Output', value: d3ToSvg },
          { source: 'D3 Engine', target: 'FO Output', value: d3ToFo }
        ]
      };
    }

    case 'chord': {
      const base: ChordData =
        currentData &&
        Array.isArray(currentData.keys) &&
        currentData.keys.length > 0
          ? currentData
          : SAMPLE_CHORD_DATA;
      const n = base.keys.length;
      const matrix = Array.from({ length: n }, (_, i) =>
        Array.from({ length: n }, (_, j) => (i === j ? 0 : randInt(12, 160)))
      );
      return {
        ...base,
        keys: [...base.keys],
        matrix
      };
    }

    case 'scatter': {
      const base: ScatterSeries[] =
        Array.isArray(currentData) && currentData.length > 0
          ? currentData
          : SAMPLE_SCATTER_DATA;
      return base.map((series) => ({
        ...series,
        data: (series.data ?? []).map((pt) => ({
          ...pt,
          x: randInt(8, 56),
          y: randInt(48, 99),
          size: randInt(14, 36)
        }))
      }));
    }

    case 'gauge': {
      const base: GaugeDatum =
        currentData && typeof currentData === 'object'
          ? currentData
          : SAMPLE_GAUGE_DATA;
      return {
        ...base,
        value: randInt(15, 100)
      };
    }

    case 'funnel': {
      const base: FunnelDatum[] =
        Array.isArray(currentData) && currentData.length > 0
          ? currentData
          : SAMPLE_FUNNEL_DATA;
      let current = randInt(6000, 14000);
      return base.map((stage, idx) => {
        if (idx > 0) {
          current = Math.max(0, Math.round(current * (randInt(30, 75) / 100)));
        }
        return {
          ...stage,
          value: current
        };
      });
    }

    case 'bump': {
      const base: BumpSeries[] =
        Array.isArray(currentData) && currentData.length > 0
          ? currentData
          : SAMPLE_BUMP_DATA;
      const stepKeys = Array.from(
        new Set(base.flatMap((s) => (s.data ?? []).map((pt) => pt.x)))
      );
      const ranksByStep = new Map<string | number, number[]>();
      for (const step of stepKeys) {
        const pool = base.map((_, idx) => idx + 1);
        for (let i = pool.length - 1; i > 0; i -= 1) {
          const j = randInt(0, i);
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        ranksByStep.set(step, pool);
      }
      return base.map((series, sIdx) => ({
        ...series,
        data: (series.data ?? []).map((pt) => {
          if (pt.y === null || pt.y === undefined) {
            return { ...pt, y: null };
          }
          const ranks = ranksByStep.get(pt.x);
          return {
            ...pt,
            y: ranks ? ranks[sIdx] : randInt(1, Math.max(1, base.length))
          };
        })
      }));
    }

    case 'boxplot': {
      const base: BoxplotDatum[] =
        Array.isArray(currentData) && currentData.length > 0
          ? currentData
          : SAMPLE_BOXPLOT_DATA;
      return base.map((row) => {
        const min = randInt(10, 38);
        const q1 = min + randInt(10, 26);
        const median = q1 + randInt(10, 28);
        const q3 = median + randInt(12, 30);
        const max = q3 + randInt(14, 38);
        const outlierCount = randInt(0, 2);
        const outliers = Array.from({ length: outlierCount }, (_, idx) =>
          idx === 0 && Math.random() < 0.35
            ? Math.max(2, min - randInt(8, 22))
            : max + randInt(14, 42)
        );
        return { ...row, min, q1, median, q3, max, outliers };
      });
    }

    case 'radial-bar': {
      const base: RadialBarGroup[] =
        Array.isArray(currentData) && currentData.length > 0
          ? currentData
          : SAMPLE_RADIAL_BAR_DATA;
      const isSingle = base.every((g) => (g.data?.length ?? 0) <= 1);
      return base.map((group) => ({
        ...group,
        data: (group.data ?? []).map((datum) => ({
          ...datum,
          y: isSingle ? randInt(35, 98) : randInt(40, 180)
        }))
      }));
    }

    default:
      return currentData;
  }
}
