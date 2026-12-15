import { SAMPLE_CIRCLE_PACKING_DATA } from '../../sample-data';
import type { ChartCatalogEntry } from '../types';

export const CIRCLE_PACKING_CHART_ENTRY: ChartCatalogEntry = {
  id: 'circle-packing',
  title: 'Circle Packing Chart',
  tagName: 'mc-circle-packing-chart',
  status: 'stable',
  summary:
    'Nested hierarchical circle packing chart (d3-hierarchy + d3-pack) sizing leaves by value inside enclosing group circles with depth styling, radius-aware Pretext labels, and smooth click-to-zoom group focus.',
  subComponents: [
    'mc-theme-layer',
    'mc-view-layer',
    'mc-animation-layer',
    'mc-aria-layer',
    'mc-label',
    'mc-circle-packing-item'
  ],
  defaultLayers: ['circles', 'labels', 'legends'],
  supportsMarkers: false,
  supportsCartesianScales: false,
  supportsViewZoom: true,
  createDefaultConfig: (themeMode) => ({
    data: SAMPLE_CIRCLE_PACKING_DATA,
    autoSize: true,
    title: 'Package Size by Component & Module',
    padding: 4,
    leavesOnly: false,
    colorBy: 'branch',
    inheritColorFromParent: true,
    nodeOpacity: 0.9,
    enableLabels: true,
    minRadiusForLabel: 20,
    interactiveDrilldown: true,
    themeMode,
    palette: 'shadcn',
    view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 },
    animate: true,
    motionConfig: 'default',
    ariaLabel: 'Package Size Circle Packing Hierarchy',
    isInteractive: true,
    isFocusable: true
  }),
  specificAttributes: [
    {
      configPath: 'padding',
      attrName: 'padding',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 16,
      step: 1,
      description: 'Spacing in pixels between sibling circles and enclosing parent rings.',
      defaultValue: 4
    },
    {
      configPath: 'leavesOnly',
      attrName: 'leaves-only',
      category: 'Chart-Specific',
      control: 'boolean',
      description:
        'When true, hides enclosing parent group circles so only leaf circles are rendered.',
      defaultValue: false
    },
    {
      configPath: 'colorBy',
      attrName: 'color-by',
      category: 'Chart-Specific',
      control: 'select',
      description: 'Dimension used to assign palette colors to packed circles.',
      defaultValue: 'branch',
      options: [
        { label: 'Top-Level Branch', value: 'branch' },
        { label: 'Hierarchy Depth', value: 'depth' },
        { label: 'Individual Node', value: 'node' }
      ]
    },
    {
      configPath: 'inheritColorFromParent',
      attrName: 'inherit-color-from-parent',
      category: 'Chart-Specific',
      control: 'boolean',
      description:
        'Inherits the top-level branch color when colorBy is not explicitly set.',
      defaultValue: true
    },
    {
      configPath: 'nodeOpacity',
      attrName: 'node-opacity',
      category: 'Chart-Specific',
      control: 'range',
      min: 0.25,
      max: 1,
      step: 0.05,
      description: 'Fill opacity of leaf circles (parent group circles scale smoothly by depth).',
      defaultValue: 0.9
    },
    {
      configPath: 'enableLabels',
      attrName: 'enable-labels',
      category: 'Chart-Specific',
      control: 'boolean',
      description:
        'Renders Pretext-clamped labels inside circles whose radius meets minRadiusForLabel.',
      defaultValue: true
    },
    {
      configPath: 'minRadiusForLabel',
      attrName: 'min-radius-for-label',
      category: 'Chart-Specific',
      control: 'range',
      min: 8,
      max: 56,
      step: 2,
      description: 'Minimum circle radius in pixels required to display an inside label.',
      defaultValue: 20
    },
    {
      configPath: 'interactiveDrilldown',
      attrName: 'interactive-drilldown',
      category: 'Chart-Specific',
      control: 'boolean',
      description:
        'Allows clicking any parent group circle to smoothly zoom into it, and clicking the focused group or breadcrumb bar to zoom back out.',
      defaultValue: true
    }
  ]
};
