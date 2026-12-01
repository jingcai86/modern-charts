import type {
  BarDatum,
  GaugeDatum,
  HeatmapRow,
  HierarchyNode,
  LineSeries,
  PieDatum,
  RadarDatum,
  SankeyData,
  ScatterSeries
} from '../../../src/index';

export const defaultBarRows = (): BarDatum[] => [
  { quarter: 'Q1', Cloud: 138, Edge: 84 },
  { quarter: 'Q2', Cloud: 172, Edge: 108 },
  { quarter: 'Q3', Cloud: 196, Edge: 124 },
  { quarter: 'Q4', Cloud: 234, Edge: 152 }
];

export const defaultPieRows = (): PieDatum[] => [
  { id: 'Compute', value: 420 },
  { id: 'Storage', value: 290 },
  { id: 'Network', value: 195 },
  { id: 'AI Ops', value: 310 }
];

export const defaultLineSeries = (): LineSeries[] => [
  {
    id: 'Cloud',
    data: [
      { x: 'Q1', y: 128 },
      { x: 'Q2', y: 164 },
      { x: 'Q3', y: 152 },
      { x: 'Q4', y: 214 }
    ]
  },
  {
    id: 'Edge',
    data: [
      { x: 'Q1', y: 82 },
      { x: 'Q2', y: 106 },
      { x: 'Q3', y: 128 },
      { x: 'Q4', y: 158 }
    ]
  }
];

export const defaultHeatmapRows = (): HeatmapRow[] => [
  {
    id: 'Mon',
    data: [
      { x: '00:00', y: 24 },
      { x: '08:00', y: 68 },
      { x: '16:00', y: 92 }
    ]
  },
  {
    id: 'Tue',
    data: [
      { x: '00:00', y: 31 },
      { x: '08:00', y: 74 },
      { x: '16:00', y: 88 }
    ]
  },
  {
    id: 'Wed',
    data: [
      { x: '00:00', y: 19 },
      { x: '08:00', y: 62 },
      { x: '16:00', y: 95 }
    ]
  }
];

export const defaultRadarRows = (): RadarDatum[] => [
  { metric: 'Speed', Modern: 92, Legacy: 58 },
  { metric: 'Safety', Modern: 88, Legacy: 64 },
  { metric: 'DX', Modern: 95, Legacy: 52 },
  { metric: 'Bundle', Modern: 90, Legacy: 61 }
];

export const defaultSunburstTree = (): HierarchyNode => ({
  name: 'Platform',
  children: [
    {
      name: 'Compute',
      children: [
        { name: 'GPU', value: 240 },
        { name: 'CPU', value: 180 }
      ]
    },
    {
      name: 'Storage',
      children: [
        { name: 'NVMe', value: 165 },
        { name: 'Object', value: 130 }
      ]
    }
  ]
});

export const defaultSankeyData = (): SankeyData => ({
  nodes: [
    { id: 'Ingest', name: 'Ingest' },
    { id: 'Engine', name: 'Engine' },
    { id: 'SVG', name: 'SVG' },
    { id: 'Canvas', name: 'Canvas' }
  ],
  links: [
    { source: 'Ingest', target: 'Engine', value: 360 },
    { source: 'Engine', target: 'SVG', value: 220 },
    { source: 'Engine', target: 'Canvas', value: 140 }
  ]
});

export const defaultScatterSeries = (): ScatterSeries[] => [
  {
    id: 'Cluster A',
    data: [
      { id: 'A1', x: 14, y: 78, size: 20, label: 'A1' },
      { id: 'A2', x: 28, y: 86, size: 26, label: 'A2' },
      { id: 'A3', x: 42, y: 92, size: 22, label: 'A3' }
    ]
  },
  {
    id: 'Cluster B',
    data: [
      { id: 'B1', x: 18, y: 54, size: 18, label: 'B1' },
      { id: 'B2', x: 34, y: 66, size: 24, label: 'B2' },
      { id: 'B3', x: 48, y: 72, size: 20, label: 'B3' }
    ]
  }
];

export const defaultTreemapTree = (): HierarchyNode => ({
  name: 'Clusters',
  children: [
    { name: 'US-East', value: 320 },
    { name: 'EU-West', value: 240 },
    { name: 'AP-South', value: 190 },
    { name: 'US-West', value: 260 }
  ]
});

export const defaultGaugeSeries = (): GaugeDatum[] => [
  { label: 'Primary', value: 84, min: 0, max: 100, unit: '%' },
  { label: 'Replica', value: 62, min: 0, max: 100, unit: '%' }
];
