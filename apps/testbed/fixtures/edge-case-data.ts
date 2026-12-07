import type { ChartConfig } from '../../../src/index';

export type EdgeCaseScenarioId =
  | 'empty'
  | 'single'
  | 'zeros'
  | 'negatives'
  | 'long-labels'
  | 'gaps'
  | 'extreme'
  | 'stress';

export interface EdgeCaseScenarioMeta {
  readonly id: EdgeCaseScenarioId;
  readonly label: string;
  readonly description: string;
}

export const EDGE_CASE_SCENARIOS: readonly EdgeCaseScenarioMeta[] = [
  {
    id: 'empty',
    label: 'Empty Dataset',
    description: 'Empty arrays/graphs — verifies graceful empty rendering without NaN geometry or exceptions.'
  },
  {
    id: 'single',
    label: 'Single Datum',
    description: 'One point, slice, stage, leaf, or bar — verifies degenerate scale domains and spacing.'
  },
  {
    id: 'zeros',
    label: 'All Zeros',
    description: 'Zero-valued magnitudes across categories, slices, or stages — guards divide-by-zero.'
  },
  {
    id: 'negatives',
    label: 'Negative & Mixed Signs',
    description: 'Negative, zero, and positive values together — tests baseline alignment and outer label placement.'
  },
  {
    id: 'long-labels',
    label: 'Ultra-Long Labels',
    description: 'Very long axis/legend/slice/node names — tests Pretext measurement, wrapping, truncation, and autoSize.'
  },
  {
    id: 'gaps',
    label: 'Missing / Null Gaps',
    description: 'Sparse/null/undefined entries — tests gap preservation in lines, bump ranks, and matrices.'
  },
  {
    id: 'extreme',
    label: 'Extreme Magnitudes',
    description: 'Very small (0.001) alongside huge (12,500,000) values — tests tick formatting and scale stability.'
  },
  {
    id: 'stress',
    label: 'Dense Stress Dataset',
    description: 'High-volume data (hundreds to thousands of marks) — exercises SVG & WebGL2 throughput.'
  }
];

function buildStressScatter(pointsPerSeries = 600) {
  return ['Cluster A', 'Cluster B', 'Cluster C'].map((id, sIdx) => ({
    id,
    data: Array.from({ length: pointsPerSeries }, (_, i) => {
      const t = (i / pointsPerSeries) * Math.PI * 6;
      const noise = Math.sin(i * 12.9898 + sIdx * 78.233) * 14;
      return {
        x: Math.round((sIdx * 35 + (i % 100) + Math.cos(t) * 18) * 10) / 10,
        y: Math.round((50 + Math.sin(t + sIdx) * 35 + noise) * 10) / 10,
        size: 6 + (i % 12)
      };
    })
  }));
}

function buildStressHeatmap(rows = 24, cols = 28) {
  return Array.from({ length: rows }, (_, r) => ({
    id: `R${String(r + 1).padStart(2, '0')}`,
    data: Array.from({ length: cols }, (_, c) => ({
      x: `C${String(c + 1).padStart(2, '0')}`,
      y: Math.round(50 + Math.sin(r * 0.45 + c * 0.35) * 45)
    }))
  }));
}

function buildStressLine(points = 240) {
  return ['Primary', 'Secondary', 'Baseline'].map((id, sIdx) => ({
    id,
    data: Array.from({ length: points }, (_, i) => ({
      x: `T${i + 1}`,
      y: Math.round(100 + Math.sin(i * 0.14 + sIdx * 1.4) * 55 + sIdx * 20)
    }))
  }));
}

function buildStressBar(bars = 48) {
  return Array.from({ length: bars }, (_, i) => ({
    quarter: `B${i + 1}`,
    Cloud: 40 + ((i * 37) % 160),
    Edge: 25 + ((i * 23) % 110),
    OnPrem: 15 + ((i * 19) % 70)
  }));
}

function buildStressCandles(count = 120) {
  let price = 140;
  return Array.from({ length: count }, (_, i) => {
    const delta = Math.sin(i * 0.37) * 4.5 + Math.cos(i * 0.19) * 2.5;
    const open = Math.round(price * 10) / 10;
    const close = Math.round((price + delta) * 10) / 10;
    const high = Math.round((Math.max(open, close) + 2.4 + (i % 3)) * 10) / 10;
    const low = Math.round((Math.min(open, close) - 2.2 - (i % 4)) * 10) / 10;
    price = close;
    return { date: `D${i + 1}`, open, high, low, close };
  });
}

function buildStressTree(branches = 8, leavesPerBranch = 16) {
  return {
    name: 'Root Cluster',
    children: Array.from({ length: branches }, (_, b) => ({
      name: `Zone ${b + 1}`,
      children: Array.from({ length: leavesPerBranch }, (_, l) => ({
        name: `Node ${b + 1}.${l + 1}`,
        value: 10 + ((b * 13 + l * 7) % 90)
      }))
    }))
  };
}

function buildStressHierarchy(groups = 6, leaves = 18) {
  return {
    name: 'Platform',
    children: Array.from({ length: groups }, (_, g) => ({
      name: `Domain ${g + 1}`,
      children: Array.from({ length: leaves }, (_, l) => ({
        name: `Mod ${g + 1}-${l + 1}`,
        value: 20 + ((g * 29 + l * 17) % 180)
      }))
    }))
  };
}

/**
 * Produces a patched chart config for a given chart ID and edge-case scenario.
 * Always clones the base config so shared fixtures are never mutated.
 */
export function buildEdgeCaseConfig(
  chartId: string,
  scenario: EdgeCaseScenarioId,
  baseConfig: ChartConfig<any>
): ChartConfig<any> {
  const cfg: ChartConfig<any> = {
    ...baseConfig,
    animate: false,
    title: `${baseConfig.title ?? chartId} [${scenario}]`
  };

  if (scenario === 'empty') {
    if (chartId === 'sankey') return { ...cfg, data: { nodes: [], links: [] } };
    if (chartId === 'chord') return { ...cfg, data: { keys: [], matrix: [] } };
    if (chartId === 'sunburst' || chartId === 'treemap' || chartId === 'circle-packing' || chartId === 'tree') {
      return { ...cfg, data: { name: 'Empty', children: [] } };
    }
    return { ...cfg, data: [] };
  }

  if (scenario === 'single') {
    switch (chartId) {
      case 'bar':
        return { ...cfg, data: [{ quarter: 'Q1', Cloud: 120, Edge: 80, OnPrem: 40 }] };
      case 'line':
        return { ...cfg, data: [{ id: 'Only', data: [{ x: 'Jan', y: 145 }] }] };
      case 'pie':
        return { ...cfg, data: [{ id: 'Sole Slice', value: 100 }] };
      case 'heatmap':
        return { ...cfg, data: [{ id: 'Mon', data: [{ x: '12:00', y: 72 }] }] };
      case 'radar':
        return { ...cfg, data: [{ metric: 'Speed', Core: 88, Legacy: 54 }] };
      case 'scatter':
        return { ...cfg, data: [{ id: 'Single', data: [{ x: 42, y: 64, size: 12 }] }] };
      case 'gauge':
        return { ...cfg, data: [{ name: 'Score', value: 74 }] };
      case 'candlestick':
        return { ...cfg, data: [{ date: 'Day 1', open: 100, high: 112, low: 95, close: 108 }] };
      case 'funnel':
        return { ...cfg, data: [{ id: 'Visits', label: 'Visits', value: 1000 }] };
      case 'bump':
        return { ...cfg, data: [{ id: 'TypeScript', data: [{ x: '2025', y: 1 }] }] };
      case 'boxplot':
        return { ...cfg, data: [{ group: 'API', values: [12, 18, 24, 30, 42] }] };
      case 'radial-bar':
        return { ...cfg, data: [{ id: 'Web', data: [{ x: 'Direct', y: 78 }] }] };
      case 'sankey':
        return {
          ...cfg,
          data: {
            nodes: [{ id: 'Source' }, { id: 'Target' }],
            links: [{ source: 'Source', target: 'Target', value: 100 }]
          }
        };
      case 'chord':
        return {
          ...cfg,
          data: { keys: ['Alpha', 'Beta'], matrix: [[0, 42], [28, 0]] }
        };
      case 'sunburst':
      case 'treemap':
      case 'circle-packing':
      case 'tree':
        return { ...cfg, data: { name: 'Root', children: [{ name: 'Only Leaf', value: 100 }] } };
      default:
        return cfg;
    }
  }

  if (scenario === 'zeros') {
    switch (chartId) {
      case 'bar':
        return {
          ...cfg,
          data: [
            { quarter: 'Q1', Cloud: 0, Edge: 0, OnPrem: 0 },
            { quarter: 'Q2', Cloud: 0, Edge: 0, OnPrem: 0 }
          ]
        };
      case 'line':
        return {
          ...cfg,
          data: [{ id: 'Flat', data: [{ x: 'Jan', y: 0 }, { x: 'Feb', y: 0 }, { x: 'Mar', y: 0 }] }]
        };
      case 'pie':
        return {
          ...cfg,
          data: [{ id: 'A', value: 0 }, { id: 'B', value: 0 }, { id: 'C', value: 0 }]
        };
      case 'funnel':
        return {
          ...cfg,
          data: [
            { id: 'Visits', label: 'Visits', value: 1200 },
            { id: 'Signups', label: 'Signups', value: 0 },
            { id: 'Paid', label: 'Paid', value: 0 }
          ]
        };
      case 'gauge':
        return { ...cfg, data: [{ name: 'Zero', value: 0 }] };
      case 'heatmap':
        return {
          ...cfg,
          data: [
            { id: 'R1', data: [{ x: 'C1', y: 0 }, { x: 'C2', y: 0 }] },
            { id: 'R2', data: [{ x: 'C1', y: 0 }, { x: 'C2', y: 0 }] }
          ]
        };
      case 'radial-bar':
        return {
          ...cfg,
          data: [
            { id: 'A', data: [{ x: 'X', y: 0 }, { x: 'Y', y: 0 }] },
            { id: 'B', data: [{ x: 'X', y: 0 }, { x: 'Y', y: 0 }] }
          ]
        };
      default:
        return cfg;
    }
  }

  if (scenario === 'negatives') {
    switch (chartId) {
      case 'bar':
        return {
          ...cfg,
          data: [
            { quarter: 'Q1', Cloud: 120, Edge: -48, OnPrem: -22 },
            { quarter: 'Q2', Cloud: -35, Edge: 95, OnPrem: 40 },
            { quarter: 'Q3', Cloud: 85, Edge: -72, OnPrem: 15 },
            { quarter: 'Q4', Cloud: -60, Edge: -30, OnPrem: 110 }
          ]
        };
      case 'line':
        return {
          ...cfg,
          data: [
            {
              id: 'Delta',
              data: [
                { x: 'Jan', y: -45 },
                { x: 'Feb', y: 20 },
                { x: 'Mar', y: -15 },
                { x: 'Apr', y: 80 },
                { x: 'May', y: -62 }
              ]
            },
            {
              id: 'Drift',
              data: [
                { x: 'Jan', y: 12 },
                { x: 'Feb', y: -38 },
                { x: 'Mar', y: 44 },
                { x: 'Apr', y: -22 },
                { x: 'May', y: 55 }
              ]
            }
          ]
        };
      case 'scatter':
        return {
          ...cfg,
          data: [
            {
              id: 'Quadrants',
              data: [
                { x: -42, y: -35, size: 10 },
                { x: -18, y: 28, size: 14 },
                { x: 0, y: 0, size: 8 },
                { x: 24, y: -19, size: 12 },
                { x: 55, y: 48, size: 16 }
              ]
            }
          ]
        };
      case 'heatmap':
        return {
          ...cfg,
          data: [
            { id: 'North', data: [{ x: 'Q1', y: -80 }, { x: 'Q2', y: -15 }, { x: 'Q3', y: 42 }, { x: 'Q4', y: 95 }] },
            { id: 'South', data: [{ x: 'Q1', y: 65 }, { x: 'Q2', y: 0 }, { x: 'Q3', y: -50 }, { x: 'Q4', y: -90 }] }
          ]
        };
      case 'boxplot':
        return {
          ...cfg,
          data: [
            { group: 'Region A', values: [-48, -22, -10, -4, 6, 14, 32] },
            { group: 'Region B', values: [-65, -30, -18, -12, -2, 8, 22] }
          ]
        };
      case 'gauge':
        return { ...cfg, min: -100, max: 100, data: [{ name: 'Balance', value: -36 }] };
      default:
        return cfg;
    }
  }

  if (scenario === 'long-labels') {
    switch (chartId) {
      case 'bar':
        return {
          ...cfg,
          keys: ['Enterprise Multi-Region Cloud Infrastructure', 'Distributed Global Edge Compute', 'Legacy On-Premises Datacenter'],
          data: [
            {
              quarter: 'Fiscal Quarter 1 (North America & EMEA)',
              'Enterprise Multi-Region Cloud Infrastructure': 142,
              'Distributed Global Edge Compute': 94,
              'Legacy On-Premises Datacenter': 58
            },
            {
              quarter: 'Fiscal Quarter 2 (APAC Expansion Wave)',
              'Enterprise Multi-Region Cloud Infrastructure': 196,
              'Distributed Global Edge Compute': 145,
              'Legacy On-Premises Datacenter': 49
            }
          ]
        };
      case 'pie':
        return {
          ...cfg,
          data: [
            { id: 'Core D3 Scale & Axis Transformation Pipeline', value: 420 },
            { id: 'Zero-Reflow Pretext Text Wrapping & Ellipsis Engine', value: 310 },
            { id: 'Composable Declarative Shadow DOM Layer Architecture', value: 245 },
            { id: 'GPU-Accelerated Instanced WebGL2 Rendering Backend', value: 185 }
          ]
        };
      case 'line':
        return {
          ...cfg,
          data: [
            {
              id: 'Primary Production Inference Pipeline (US-West-2)',
              data: [
                { x: 'January 2026 Reporting Period', y: 120 },
                { x: 'February 2026 Reporting Period', y: 168 },
                { x: 'March 2026 Reporting Period', y: 215 }
              ]
            },
            {
              id: 'Secondary Failover Edge Routing Mesh (EU-Central-1)',
              data: [
                { x: 'January 2026 Reporting Period', y: 84 },
                { x: 'February 2026 Reporting Period', y: 132 },
                { x: 'March 2026 Reporting Period', y: 174 }
              ]
            }
          ]
        };
      case 'funnel':
        return {
          ...cfg,
          data: [
            { id: 'a', label: 'Organic & Paid Top-of-Funnel Landing Page Visitors', value: 12400 },
            { id: 'b', label: 'Interactive Product Demo & Sandbox Participants', value: 5800 },
            { id: 'c', label: 'Enterprise Multi-Seat Annual Subscription Conversions', value: 1450 }
          ]
        };
      default:
        return {
          ...cfg,
          title: 'Ultra-Long Chart Title Testing Automatic Wrapping, Truncation, and Margin Clearance Across All Container Widths',
          legend: {
            ...(typeof cfg.legend === 'object' && cfg.legend ? cfg.legend : {}),
            position: 'right',
            wrap: true
          }
        };
    }
  }

  if (scenario === 'gaps') {
    switch (chartId) {
      case 'line':
        return {
          ...cfg,
          data: [
            {
              id: 'Telemetry',
              data: [
                { x: 'Jan', y: 120 },
                { x: 'Feb', y: 155 },
                { x: 'Mar', y: null as any },
                { x: 'Apr', y: 180 },
                { x: 'May', y: null as any },
                { x: 'Jun', y: 225 }
              ]
            }
          ]
        };
      case 'bump':
        return {
          ...cfg,
          data: [
            { id: 'Rust', data: [{ x: '2022', y: 3 }, { x: '2023', y: null }, { x: '2024', y: 2 }, { x: '2025', y: 1 }] },
            { id: 'TypeScript', data: [{ x: '2022', y: 1 }, { x: '2023', y: 1 }, { x: '2024', y: 1 }, { x: '2025', y: 2 }] },
            { id: 'Go', data: [{ x: '2022', y: 2 }, { x: '2023', y: 2 }, { x: '2024', y: null }, { x: '2025', y: 3 }] }
          ]
        };
      case 'heatmap':
        return {
          ...cfg,
          data: [
            { id: 'Mon', data: [{ x: '00:00', y: 20 }, { x: '06:00', y: null as any }, { x: '12:00', y: 88 }] },
            { id: 'Tue', data: [{ x: '00:00', y: null as any }, { x: '06:00', y: 54 }, { x: '12:00', y: 76 }] }
          ]
        };
      default:
        return cfg;
    }
  }

  if (scenario === 'extreme') {
    switch (chartId) {
      case 'bar':
        return {
          ...cfg,
          data: [
            { quarter: 'Micro', Cloud: 0.005, Edge: 120, OnPrem: 500000 },
            { quarter: 'Macro', Cloud: 12500000, Edge: 4200000, OnPrem: 0.02 }
          ]
        };
      case 'line':
        return {
          ...cfg,
          data: [
            {
              id: 'Extreme',
              data: [
                { x: 'P1', y: 0.001 },
                { x: 'P2', y: 45000 },
                { x: 'P3', y: 12500000 },
                { x: 'P4', y: 800 }
              ]
            }
          ]
        };
      case 'pie':
        return {
          ...cfg,
          data: [
            { id: 'Giant', value: 9950000 },
            { id: 'Medium', value: 49900 },
            { id: 'Tiny', value: 100 }
          ]
        };
      default:
        return cfg;
    }
  }

  // scenario === 'stress'
  switch (chartId) {
    case 'scatter':
      return { ...cfg, data: buildStressScatter(600), renderer: 'auto' };
    case 'heatmap':
      return { ...cfg, data: buildStressHeatmap(24, 28), renderer: 'auto', enableLabels: false };
    case 'line':
      return { ...cfg, data: buildStressLine(240), enablePoints: false, enableLabels: false, renderer: 'auto' };
    case 'bar':
      return { ...cfg, data: buildStressBar(48), enableLabels: false, renderer: 'auto' };
    case 'candlestick':
      return { ...cfg, data: buildStressCandles(120), renderer: 'auto' };
    case 'tree':
      return { ...cfg, data: buildStressTree(8, 16), initialTreeDepth: 3, renderer: 'auto' };
    case 'sunburst':
    case 'treemap':
    case 'circle-packing':
      return { ...cfg, data: buildStressHierarchy(6, 18), renderer: 'auto' };
    default:
      return cfg;
  }
}
