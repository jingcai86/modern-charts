import { SAMPLE_CHORD_DATA } from '../../sample-data';
import type { ChartCatalogEntry } from '../types';

export const CHORD_CHART_ENTRY: ChartCatalogEntry = {
  id: 'chord',
  title: 'Chord Diagram',
  tagName: 'mc-chord-chart',
  status: 'stable',
  summary:
    'Circular relationship and transfer flow diagram built from an N × N matrix, supporting asymmetric tapered ribbons, directional arrow mode, configurable ribbon coloring, and group hover/focus highlighting.',
  subComponents: [
    'mc-theme-layer',
    'mc-view-layer',
    'mc-animation-layer',
    'mc-aria-layer',
    'mc-label',
    'mc-chord-arc-item',
    'mc-chord-ribbon-item'
  ],
  defaultLayers: ['ribbons', 'arcs', 'labels', 'legends'],
  supportsMarkers: false,
  supportsCartesianScales: false,
  supportsViewZoom: true,
  createDefaultConfig: (themeMode) => ({
    data: SAMPLE_CHORD_DATA,
    autoSize: true,
    title: 'Cross-Region Traffic Flows',
    padAngle: 0.04,
    innerRadiusRatio: 0.88,
    innerRadiusOffset: 0.02,
    ribbonOpacity: 0.55,
    activeRibbonOpacity: 0.85,
    inactiveRibbonOpacity: 0.12,
    ribbonColorMode: 'gradient',
    directed: false,
    sortGroups: 'none',
    arcBorderWidth: 1,
    enableLabels: true,
    themeMode,
    palette: 'shadcn',
    view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 },
    animate: true,
    motionConfig: 'default',
    ariaLabel: 'Cross-Region Traffic Flows Chord Diagram',
    isInteractive: true,
    isFocusable: true
  }),
  specificAttributes: [
    {
      configPath: 'padAngle',
      attrName: 'pad-angle',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 0.2,
      step: 0.01,
      description: 'Angular gap in radians between adjacent category arcs.',
      defaultValue: 0.04
    },
    {
      configPath: 'innerRadiusRatio',
      attrName: 'inner-radius-ratio',
      category: 'Chart-Specific',
      control: 'range',
      min: 0.65,
      max: 0.95,
      step: 0.01,
      description: 'Ratio of category arc inner radius to outer radius.',
      defaultValue: 0.88
    },
    {
      configPath: 'innerRadiusOffset',
      attrName: 'inner-radius-offset',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 0.12,
      step: 0.01,
      description: 'Radial inset ratio separating ribbon endpoints from category arcs.',
      defaultValue: 0.02
    },
    {
      configPath: 'ribbonOpacity',
      attrName: 'ribbon-opacity',
      category: 'Chart-Specific',
      control: 'range',
      min: 0.15,
      max: 0.95,
      step: 0.05,
      description: 'Default opacity of chord ribbons when no group is focused.',
      defaultValue: 0.55
    },
    {
      configPath: 'ribbonColorMode',
      attrName: 'ribbon-color-mode',
      category: 'Chart-Specific',
      control: 'select',
      description: 'Ribbon paint mode: source-to-target linear gradient, source category color, or target category color.',
      defaultValue: 'gradient',
      options: [
        { label: 'Gradient (Source → Target)', value: 'gradient' },
        { label: 'Source Category Color', value: 'source' },
        { label: 'Target Category Color', value: 'target' }
      ]
    },
    {
      configPath: 'directed',
      attrName: 'directed',
      category: 'Chart-Specific',
      control: 'boolean',
      description: 'Switches between paired asymmetric tapered ribbons (false) and separate directional arrow ribbons (true).',
      defaultValue: false
    },
    {
      configPath: 'sortGroups',
      attrName: 'sort-groups',
      category: 'Chart-Specific',
      control: 'select',
      description: 'Category arc ordering around the ring: preserve input keys order, ascending total, or descending total.',
      defaultValue: 'none',
      options: [
        { label: 'Input Order (None)', value: 'none' },
        { label: 'Descending Total', value: 'desc' },
        { label: 'Ascending Total', value: 'asc' }
      ]
    },
    {
      configPath: 'arcBorderWidth',
      attrName: 'arc-border-width',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 4,
      step: 0.5,
      description: 'Border stroke width around each category arc.',
      defaultValue: 1
    },
    {
      configPath: 'enableLabels',
      attrName: 'enable-labels',
      category: 'Chart-Specific',
      control: 'boolean',
      description: 'Renders outer category labels around the chord ring via <mc-label>.',
      defaultValue: true
    }
  ]
};
