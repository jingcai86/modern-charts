import { SAMPLE_BUMP_DATA } from '../../sample-data';
import type { ChartCatalogEntry } from '../types';

export const BUMP_CHART_ENTRY: ChartCatalogEntry = {
  id: 'bump',
  title: 'Bump Chart',
  tagName: 'mc-bump-chart',
  status: 'stable',
  summary:
    'Nivo-style rank trajectory chart with rank 1 at top, smooth S-curve or linear transitions, gap-preserving missing ranks, shared-coordinate ties, series hover/focus highlighting, and start/end labels.',
  subComponents: [
    'mc-theme-layer',
    'mc-scale-layer',
    'mc-view-layer',
    'mc-animation-layer',
    'mc-aria-layer',
    'mc-label',
    'mc-bump-series-item',
    'mc-bump-point-item'
  ],
  defaultLayers: ['grid', 'axes', 'lines', 'points', 'labels', 'legends'],
  supportsMarkers: false,
  supportsCartesianScales: true,
  supportsViewZoom: true,
  createDefaultConfig: (themeMode) => ({
    data: SAMPLE_BUMP_DATA,
    autoSize: true,
    title: 'Language Ecosystem Rankings (2020–2025)',
    xTitle: 'Year',
    yTitle: 'Rank',
    interpolation: 'smooth',
    lineWidth: 3,
    activeLineWidth: 5,
    inactiveLineWidth: 1.5,
    inactiveOpacity: 0.2,
    enablePoints: true,
    pointSize: 10,
    activePointSize: 14,
    inactivePointSize: 6,
    pointBorderWidth: 2.5,
    enableLabels: true,
    startLabel: false,
    endLabel: true,
    reverse: false,
    xPadding: 0.6,
    xOuterPadding: 0.5,
    yOuterPadding: 0.5,
    themeMode,
    palette: 'shadcn',
    view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 },
    animate: true,
    motionConfig: 'default',
    ariaLabel: 'Language ecosystem rank trajectories bump chart (2020 to 2025)',
    isInteractive: true,
    isFocusable: true
  }),
  specificAttributes: [
    {
      configPath: 'interpolation',
      attrName: 'interpolation',
      category: 'Chart-Specific',
      control: 'select',
      options: [
        { label: 'Smooth (curveBumpX)', value: 'smooth' },
        { label: 'Linear', value: 'linear' }
      ],
      description: 'Curve interpolation mode between rank steps.',
      defaultValue: 'smooth'
    },
    {
      configPath: 'lineWidth',
      attrName: 'line-width',
      category: 'Chart-Specific',
      control: 'range',
      min: 1,
      max: 10,
      step: 0.5,
      description: 'Default stroke width of each series trajectory in pixels.',
      defaultValue: 3
    },
    {
      configPath: 'activeLineWidth',
      attrName: 'active-line-width',
      category: 'Chart-Specific',
      control: 'range',
      min: 2,
      max: 14,
      step: 0.5,
      description: 'Stroke width of the highlighted series on hover or focus.',
      defaultValue: 5
    },
    {
      configPath: 'inactiveLineWidth',
      attrName: 'inactive-line-width',
      category: 'Chart-Specific',
      control: 'range',
      min: 0.5,
      max: 6,
      step: 0.5,
      description: 'Stroke width of dimmed series while another series is active.',
      defaultValue: 1.5
    },
    {
      configPath: 'inactiveOpacity',
      attrName: 'inactive-opacity',
      category: 'Chart-Specific',
      control: 'range',
      min: 0.05,
      max: 0.9,
      step: 0.05,
      description: 'Opacity applied to inactive series when highlighting a hovered/focused series.',
      defaultValue: 0.2
    },
    {
      configPath: 'enablePoints',
      attrName: 'enable-points',
      category: 'Chart-Specific',
      control: 'boolean',
      description: 'Renders rank point markers at every defined step.',
      defaultValue: true
    },
    {
      configPath: 'pointSize',
      attrName: 'point-size',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 22,
      step: 1,
      description: 'Diameter of each rank point marker in pixels.',
      defaultValue: 10
    },
    {
      configPath: 'activePointSize',
      attrName: 'active-point-size',
      category: 'Chart-Specific',
      control: 'range',
      min: 4,
      max: 26,
      step: 1,
      description: 'Diameter of rank point markers for the active series.',
      defaultValue: 14
    },
    {
      configPath: 'inactivePointSize',
      attrName: 'inactive-point-size',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 16,
      step: 1,
      description: 'Diameter of rank point markers for dimmed series.',
      defaultValue: 6
    },
    {
      configPath: 'pointBorderWidth',
      attrName: 'point-border-width',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 6,
      step: 0.5,
      description: 'Stroke border width around rank point markers in pixels.',
      defaultValue: 2.5
    },
    {
      configPath: 'enableLabels',
      attrName: 'enable-labels',
      category: 'Chart-Specific',
      control: 'boolean',
      description: 'Master toggle for start and end series labels.',
      defaultValue: true
    },
    {
      configPath: 'startLabel',
      attrName: 'start-label',
      category: 'Chart-Specific',
      control: 'boolean',
      description: 'Shows each series name at the start of its trajectory.',
      defaultValue: false
    },
    {
      configPath: 'endLabel',
      attrName: 'end-label',
      category: 'Chart-Specific',
      control: 'boolean',
      description: 'Shows each series name at the end of its trajectory.',
      defaultValue: true
    },
    {
      configPath: 'reverse',
      attrName: 'reverse',
      category: 'Chart-Specific',
      control: 'boolean',
      description: 'Inverts the vertical rank axis so rank 1 sits at the bottom.',
      defaultValue: false
    },
    {
      configPath: 'xPadding',
      attrName: 'x-padding',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 0.9,
      step: 0.05,
      description: 'Flat horizontal plateau proportion around each rank step.',
      defaultValue: 0.6
    },
    {
      configPath: 'xOuterPadding',
      attrName: 'x-outer-padding',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 1,
      step: 0.05,
      description: 'Outer horizontal padding on the ordered X step scale.',
      defaultValue: 0.5
    },
    {
      configPath: 'yOuterPadding',
      attrName: 'y-outer-padding',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 1.5,
      step: 0.05,
      description: 'Outer vertical padding above rank 1 and below the lowest rank.',
      defaultValue: 0.5
    },
    {
      configPath: 'xTitle',
      attrName: 'x-title',
      category: 'Chart-Specific',
      control: 'text',
      description: 'Bottom X-axis title.',
      defaultValue: 'Year'
    },
    {
      configPath: 'yTitle',
      attrName: 'y-title',
      category: 'Chart-Specific',
      control: 'text',
      description: 'Left Y-axis title.',
      defaultValue: 'Rank'
    }
  ]
};
