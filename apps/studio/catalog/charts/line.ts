import { SAMPLE_LINE_DATA } from '../../sample-data';
import { SVG_ICON_PRESETS } from '../shared-attributes';
import type { ChartCatalogEntry } from '../types';

export const LINE_CHART_ENTRY: ChartCatalogEntry = {
  id: 'line',
  title: 'Line & Area Chart',
  tagName: 'mc-line-chart',
  status: 'stable',
  summary:
    'Multi-series Cartesian line & area chart with threshold gradient splitting, crosshair slice tooltips, pan/zoom view layer, and AI progressive layer streaming.',
  subComponents: [
    'mc-theme-layer',
    'mc-scale-layer',
    'mc-view-layer',
    'mc-animation-layer',
    'mc-marker-layer',
    'mc-aria-layer',
    'mc-label',
    'mc-line-item',
    'mc-point-item'
  ],
  defaultLayers: [
    'grid',
    'markers',
    'axes',
    'areas',
    'lines',
    'points',
    'pointLabels',
    'slices',
    'legends'
  ],
  supportsMarkers: true,
  supportsCartesianScales: true,
  supportsViewZoom: true,
  createDefaultConfig: (themeMode) => ({
    data: SAMPLE_LINE_DATA,
    autoSize: true,
    title: 'Throughput (req/s)',
    xTitle: 'Month',
    yTitle: 'Throughput (req/s)',
    curve: 'monotoneX',
    enableArea: true,
    areaOpacity: 0.22,
    lineWidth: 2.5,
    pointSize: 9,
    enablePointLabels: true,
    enableSlices: true,
    themeMode,
    palette: 'shadcn',
    xScale: { type: 'point' },
    yScale: { type: 'linear', min: 0, max: 320, stacked: false },
    view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 },
    animate: true,
    motionConfig: 'default',
    markers: [
      {
        id: 'sla-danger-area',
        type: 'area',
        axis: 'y',
        from: 0,
        to: 90,
        fill: '#ef4444',
        fillOpacity: 0.09
      },
      {
        id: 'sla-min-line',
        type: 'line',
        axis: 'y',
        value: 90,
        label: 'SLA < 90',
        icon: SVG_ICON_PRESETS.warn,
        stroke: '#ef4444',
        strokeWidth: 2,
        strokeDasharray: '6 4',
        condition: 'below',
        legend: {
          label: 'Threshold (SLA < 90)',
          tooltip: 'Line segments and points below 90 req/s are highlighted in red'
        },
        matchStyle: {
          color: '#ef4444',
          fill: '#ef4444',
          stroke: '#ef4444',
          radius: 6
        }
      }
    ],
    ariaLabel: 'Monthly AI Inference Throughput Line Chart',
    isInteractive: true,
    isFocusable: true
  }),
  specificAttributes: [
    {
      configPath: 'curve',
      attrName: 'curve',
      category: 'Chart-Specific',
      control: 'select',
      options: [
        { label: 'monotoneX', value: 'monotoneX' },
        { label: 'catmullRom', value: 'catmullRom' },
        { label: 'natural', value: 'natural' },
        { label: 'linear', value: 'linear' },
        { label: 'step', value: 'step' },
        { label: 'stepAfter', value: 'stepAfter' },
        { label: 'stepBefore', value: 'stepBefore' }
      ],
      description: 'D3 curve interpolation factory for lines and areas.',
      defaultValue: 'monotoneX'
    },
    {
      configPath: 'enableArea',
      attrName: 'enable-area',
      category: 'Chart-Specific',
      control: 'boolean',
      description: 'Renders gradient area fills beneath each line series.',
      defaultValue: true
    },
    {
      configPath: 'areaOpacity',
      attrName: 'area-opacity',
      category: 'Chart-Specific',
      control: 'range',
      min: 0.05,
      max: 0.85,
      step: 0.05,
      description: 'Base opacity for the area fill gradient.',
      defaultValue: 0.22
    },
    {
      configPath: 'lineWidth',
      attrName: 'line-width',
      category: 'Chart-Specific',
      control: 'range',
      min: 1,
      max: 8,
      step: 0.5,
      description: 'Stroke width of each series path in pixels.',
      defaultValue: 2.5
    },
    {
      configPath: 'lineStyle',
      attrName: 'line-style',
      category: 'Chart-Specific',
      control: 'select',
      description: 'Stroke dash pattern for line series paths.',
      defaultValue: 'solid',
      options: [
        { label: 'Solid', value: 'solid' },
        { label: 'Dashed', value: 'dashed' },
        { label: 'Dotted', value: 'dotted' }
      ]
    },
    {
      configPath: 'stacked',
      attrName: 'stacked',
      category: 'Chart-Specific',
      control: 'boolean',
      description: 'Stacks Y values across all line and area series.',
      defaultValue: false
    },
    {
      configPath: 'connectNulls',
      attrName: 'connect-nulls',
      category: 'Chart-Specific',
      control: 'boolean',
      description:
        'When true, connects lines across null/missing points; when false, leaves a visual gap.',
      defaultValue: true
    },
    {
      configPath: 'areaBaselineValue',
      attrName: 'area-baseline-value',
      category: 'Chart-Specific',
      control: 'number',
      min: -200,
      max: 500,
      step: 10,
      description: 'Custom Y baseline value for area fills.',
      defaultValue: 0
    },
    {
      configPath: 'pointSize',
      attrName: 'point-size',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 20,
      step: 1,
      description: 'Diameter of each data point marker in pixels.',
      defaultValue: 9
    },
    {
      configPath: 'pointBorderWidth',
      attrName: 'point-border-width',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 6,
      step: 0.5,
      description: 'Stroke border width of data point markers in pixels.',
      defaultValue: 2.2
    },
    {
      configPath: 'symbol',
      attrName: 'symbol',
      category: 'Chart-Specific',
      control: 'select',
      description: 'Marker shape rendered at each data point.',
      defaultValue: 'circle',
      options: [
        { label: 'Circle', value: 'circle' },
        { label: 'Diamond', value: 'diamond' },
        { label: 'Rectangle', value: 'rect' },
        { label: 'Rounded Rect', value: 'roundRect' },
        { label: 'Triangle', value: 'triangle' },
        { label: 'Cross', value: 'cross' },
        { label: 'Star', value: 'star' }
      ]
    },
    {
      configPath: 'crosshairType',
      attrName: 'crosshair-type',
      category: 'Chart-Specific',
      control: 'select',
      description: 'Crosshair guide lines shown when hovering slices.',
      defaultValue: 'x',
      options: [
        { label: 'X (Vertical Slice)', value: 'x' },
        { label: 'Y (Horizontal Value)', value: 'y' },
        { label: 'Cross (Both X & Y)', value: 'cross' }
      ]
    },
    {
      configPath: 'enablePointLabels',
      attrName: 'enable-point-labels',
      category: 'Chart-Specific',
      control: 'boolean',
      description:
        'Renders value labels above data points using <mc-label> and @chenglou/pretext.',
      defaultValue: true
    },
    {
      configPath: 'showMax',
      attrName: 'show-max',
      category: 'Chart-Specific',
      control: 'boolean',
      description:
        'Shows each series maximum value as a text label (Issue #381). Suppressed while all-point labels are on.',
      defaultValue: false
    },
    {
      configPath: 'showMin',
      attrName: 'show-min',
      category: 'Chart-Specific',
      control: 'boolean',
      description:
        'Shows each series minimum value as a text label (Issue #381). Suppressed while all-point labels are on.',
      defaultValue: false
    },
    {
      configPath: 'enableSlices',
      attrName: 'enable-slices',
      category: 'Chart-Specific',
      control: 'boolean',
      description:
        'Enables vertical crosshair slice hover across all series.',
      defaultValue: true
    },
    {
      configPath: 'yScale.stacked',
      attrName: 'mc-scale-layer[y-stacked]',
      category: 'Scale Layer (<mc-scale-layer>)',
      control: 'boolean',
      description: 'Stacks Y values across all line series.',
      defaultValue: false
    },
    {
      configPath: 'yScale.reverse',
      attrName: 'mc-scale-layer[y-reverse]',
      category: 'Scale Layer (<mc-scale-layer>)',
      control: 'boolean',
      description: 'Reverses the Y scale direction.',
      defaultValue: false
    },
    {
      configPath: 'xTitle',
      attrName: 'x-title',
      category: 'Chart-Specific',
      control: 'text',
      description: 'Bottom X-axis title.',
      defaultValue: 'Month'
    },
    {
      configPath: 'yTitle',
      attrName: 'y-title',
      category: 'Chart-Specific',
      control: 'text',
      description: 'Left Y-axis title.',
      defaultValue: 'Throughput (req/s)'
    }
  ]
};
