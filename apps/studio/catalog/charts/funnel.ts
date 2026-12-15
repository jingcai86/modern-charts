import { SAMPLE_FUNNEL_DATA } from '../../sample-data';
import type { ChartCatalogEntry } from '../types';

export const FUNNEL_CHART_ENTRY: ChartCatalogEntry = {
  id: 'funnel',
  title: 'Funnel Chart',
  tagName: 'mc-funnel-chart',
  status: 'stable',
  summary:
    'Ordered conversion funnel supporting vertical and horizontal layouts, Nivo-style shape blending, overall & step conversion rates, and explicit zero-stage handling.',
  subComponents: [
    'mc-theme-layer',
    'mc-view-layer',
    'mc-animation-layer',
    'mc-aria-layer',
    'mc-label',
    'mc-funnel-item'
  ],
  defaultLayers: ['stages', 'labels', 'legends'],
  supportsMarkers: false,
  supportsCartesianScales: false,
  supportsViewZoom: true,
  createDefaultConfig: (themeMode) => ({
    data: SAMPLE_FUNNEL_DATA.map((stage) => ({ ...stage })),
    autoSize: true,
    title: 'Product Conversion Funnel',
    layout: 'vertical',
    shapeBlending: 0.66,
    spacing: 4,
    zeroStageMinSize: 4,
    currentPartSizeExtension: 8,
    enableLabels: true,
    showConversion: true,
    enableBeforeSeparators: false,
    enableAfterSeparators: false,
    themeMode,
    palette: 'shadcn',
    view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 },
    animate: true,
    motionConfig: 'default',
    ariaLabel: 'Product Conversion Funnel Chart',
    isInteractive: true,
    isFocusable: true
  }),
  specificAttributes: [
    {
      configPath: 'layout',
      attrName: 'layout',
      category: 'Chart-Specific',
      control: 'select',
      description: 'Funnel flow direction (vertical top-to-bottom or horizontal left-to-right).',
      defaultValue: 'vertical',
      options: [
        { label: 'Vertical (Top → Bottom)', value: 'vertical' },
        { label: 'Horizontal (Left → Right)', value: 'horizontal' }
      ]
    },
    {
      configPath: 'shapeBlending',
      attrName: 'shape-blending',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 1,
      step: 0.05,
      description: 'Curvature and edge blending between adjacent stages (0 = straight rectangles, 1 = continuous curves).',
      defaultValue: 0.66
    },
    {
      configPath: 'spacing',
      attrName: 'spacing',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 24,
      step: 1,
      description: 'Gap between adjacent funnel stages in pixels.',
      defaultValue: 4
    },
    {
      configPath: 'zeroStageMinSize',
      attrName: 'zero-stage-min-size',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 16,
      step: 1,
      description: 'Minimum visible hairline sliver size in pixels rendered for stages with value 0.',
      defaultValue: 4
    },
    {
      configPath: 'currentPartSizeExtension',
      attrName: 'current-part-size-extension',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 24,
      step: 1,
      description: 'Expansion in pixels applied to a funnel stage when hovered.',
      defaultValue: 8
    },
    {
      configPath: 'enableLabels',
      attrName: 'enable-labels',
      category: 'Chart-Specific',
      control: 'boolean',
      description: 'Renders stage name, value, and conversion rate labels.',
      defaultValue: true
    },
    {
      configPath: 'showConversion',
      attrName: 'show-conversion',
      category: 'Chart-Specific',
      control: 'boolean',
      description: 'Includes conversion percentage from the first stage inside stage labels.',
      defaultValue: true
    },
    {
      configPath: 'enableBeforeSeparators',
      attrName: 'enable-before-separators',
      category: 'Chart-Specific',
      control: 'boolean',
      description: 'Draws subtle guide separator lines at the leading edge of each stage.',
      defaultValue: false
    },
    {
      configPath: 'enableAfterSeparators',
      attrName: 'enable-after-separators',
      category: 'Chart-Specific',
      control: 'boolean',
      description: 'Draws subtle guide separator lines at the trailing edge of each stage.',
      defaultValue: false
    }
  ]
};
