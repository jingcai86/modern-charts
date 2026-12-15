import { SAMPLE_RADIAL_BAR_DATA } from '../../sample-data';
import type { ChartCatalogEntry } from '../types';

export const RADIAL_BAR_CHART_ENTRY: ChartCatalogEntry = {
  id: 'radial-bar',
  title: 'Radial Bar Chart',
  tagName: 'mc-radial-bar-chart',
  status: 'stable',
  summary:
    'Nivo-style concentric radial bar chart comparing categorical values on a common angular scale with single-series, stacked, and grouped modes, background tracks, radial & circular grids, outer value ticks, and interactive series legends.',
  subComponents: [
    'mc-theme-layer',
    'mc-scale-layer',
    'mc-view-layer',
    'mc-animation-layer',
    'mc-aria-layer',
    'mc-label',
    'mc-radial-bar-item'
  ],
  defaultLayers: ['grid', 'tracks', 'bars', 'labels', 'legends'],
  supportsMarkers: false,
  supportsCartesianScales: false,
  supportsViewZoom: true,
  createDefaultConfig: (themeMode) => ({
    data: SAMPLE_RADIAL_BAR_DATA,
    autoSize: true,
    title: 'Channel Sales by Product Mix',
    groupMode: 'stacked',
    startAngle: 0,
    endAngle: 270,
    innerRadius: 0.3,
    padding: 0.28,
    padAngle: 1,
    cornerRadius: 3,
    enableTracks: true,
    trackOpacity: themeMode === 'dark' ? 0.35 : 0.45,
    enableRadialGrid: true,
    enableCircularGrid: true,
    enableValueTicks: true,
    enableLabels: true,
    themeMode,
    palette: 'shadcn',
    view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 },
    animate: true,
    motionConfig: 'default',
    ariaLabel: 'Channel sales by product mix radial bar chart',
    isInteractive: true,
    isFocusable: true
  }),
  specificAttributes: [
    {
      configPath: 'groupMode',
      attrName: 'group-mode',
      category: 'Chart-Specific',
      control: 'select',
      options: [
        { label: 'Stacked', value: 'stacked' },
        { label: 'Grouped', value: 'grouped' }
      ],
      description:
        'Places series end-to-end along each ring (stacked) or subdivides each ring into parallel sub-rings (grouped).',
      defaultValue: 'stacked'
    },
    {
      configPath: 'startAngle',
      attrName: 'start-angle',
      category: 'Chart-Specific',
      control: 'range',
      min: -180,
      max: 360,
      step: 5,
      description: 'Sweep starting angle in degrees (0° at 12 o’clock).',
      defaultValue: 0
    },
    {
      configPath: 'endAngle',
      attrName: 'end-angle',
      category: 'Chart-Specific',
      control: 'range',
      min: -180,
      max: 360,
      step: 5,
      description:
        'Sweep ending angle in degrees (default 270° leaves room for ring category labels).',
      defaultValue: 270
    },
    {
      configPath: 'innerRadius',
      attrName: 'inner-radius',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 0.9,
      step: 0.05,
      description: 'Inner hollow radius ratio relative to outer radius (0 to 0.9).',
      defaultValue: 0.3
    },
    {
      configPath: 'padding',
      attrName: 'padding',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 0.8,
      step: 0.02,
      description: 'Radial spacing ratio between concentric category rings (0 to 0.8).',
      defaultValue: 0.28
    },
    {
      configPath: 'padAngle',
      attrName: 'pad-angle',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 10,
      step: 0.5,
      description: 'Angular gap in degrees between adjacent stacked segments.',
      defaultValue: 1
    },
    {
      configPath: 'cornerRadius',
      attrName: 'corner-radius',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 16,
      step: 1,
      description: 'Corner rounding radius for radial bar arcs in pixels.',
      defaultValue: 3
    },
    {
      configPath: 'enableTracks',
      attrName: 'enable-tracks',
      category: 'Chart-Specific',
      control: 'boolean',
      description: 'Renders full-sweep background track arcs behind every category ring.',
      defaultValue: true
    },
    {
      configPath: 'trackOpacity',
      attrName: 'track-opacity',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 1,
      step: 0.05,
      description: 'Opacity of full-sweep background track arcs.',
      defaultValue: 0.45
    },
    {
      configPath: 'enableRadialGrid',
      attrName: 'enable-radial-grid',
      category: 'Chart-Specific',
      control: 'boolean',
      description: 'Draws concentric grid arcs across the active angular sweep.',
      defaultValue: true
    },
    {
      configPath: 'enableCircularGrid',
      attrName: 'enable-circular-grid',
      category: 'Chart-Specific',
      control: 'boolean',
      description: 'Draws angular spoke grid lines at each value scale tick.',
      defaultValue: true
    },
    {
      configPath: 'enableValueTicks',
      attrName: 'enable-value-ticks',
      category: 'Chart-Specific',
      control: 'boolean',
      description: 'Displays numeric value tick labels around the outer circular arc.',
      defaultValue: true
    },
    {
      configPath: 'enableLabels',
      attrName: 'enable-labels',
      category: 'Chart-Specific',
      control: 'boolean',
      description: 'Displays category labels at ring start and inline arc value labels.',
      defaultValue: true
    }
  ]
};
