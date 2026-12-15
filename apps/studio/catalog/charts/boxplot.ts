import { SAMPLE_BOXPLOT_DATA } from '../../sample-data';
import type { ChartCatalogEntry } from '../types';

export const BOXPLOT_CHART_ENTRY: ChartCatalogEntry = {
  id: 'boxplot',
  title: 'Box Plot Chart',
  tagName: 'mc-boxplot-chart',
  status: 'stable',
  summary:
    'Statistical distribution box-and-whisker chart comparing five-number summaries (min, Q1, median, Q3, max) and individual outlier points across categories in vertical or horizontal layouts.',
  subComponents: [
    'mc-theme-layer',
    'mc-scale-layer',
    'mc-view-layer',
    'mc-animation-layer',
    'mc-aria-layer',
    'mc-marker-layer',
    'mc-label',
    'mc-boxplot-item',
    'mc-boxplot-outlier'
  ],
  defaultLayers: [
    'grid',
    'axes',
    'boxes',
    'outliers',
    'markers',
    'labels',
    'legends'
  ],
  supportsMarkers: true,
  supportsCartesianScales: true,
  supportsViewZoom: true,
  createDefaultConfig: (themeMode) => ({
    data: SAMPLE_BOXPLOT_DATA,
    autoSize: true,
    title: 'API Latency Distribution (ms)',
    xTitle: 'Service',
    yTitle: 'Latency (ms)',
    layout: 'vertical',
    padding: 0.36,
    boxFillOpacity: 0.32,
    boxBorderWidth: 1.75,
    whiskerWidth: 1.75,
    whiskerCapRatio: 0.55,
    medianWidth: 2.5,
    borderRadius: 3,
    showOutliers: true,
    outlierRadius: 4,
    enableLabels: false,
    themeMode,
    palette: 'shadcn',
    view: { zoomable: true, pannable: true, showControls: true, maxZoom: 8 },
    animate: true,
    motionConfig: 'default',
    ariaLabel: 'API latency distribution box plot chart',
    isInteractive: true,
    isFocusable: true
  }),
  specificAttributes: [
    {
      configPath: 'layout',
      attrName: 'layout',
      category: 'Chart-Specific',
      control: 'select',
      options: [
        { value: 'vertical', label: 'Vertical' },
        { value: 'horizontal', label: 'Horizontal' }
      ],
      description:
        'Switches between vertical (categories on X) and horizontal (categories on Y) box plot orientation.',
      defaultValue: 'vertical'
    },
    {
      configPath: 'showOutliers',
      attrName: 'show-outliers',
      category: 'Chart-Specific',
      control: 'boolean',
      description:
        'Displays individual outlier points beyond the lower and upper whiskers.',
      defaultValue: true
    },
    {
      configPath: 'outlierRadius',
      attrName: 'outlier-radius',
      category: 'Chart-Specific',
      control: 'range',
      min: 2,
      max: 8,
      step: 0.5,
      description: 'Circle radius of rendered outlier points in pixels.',
      defaultValue: 4
    },
    {
      configPath: 'boxFillOpacity',
      attrName: 'box-fill-opacity',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 1,
      step: 0.05,
      description: 'Fill opacity applied to the Q1–Q3 interquartile range box.',
      defaultValue: 0.32
    },
    {
      configPath: 'boxBorderWidth',
      attrName: 'box-border-width',
      category: 'Chart-Specific',
      control: 'range',
      min: 0.5,
      max: 4,
      step: 0.25,
      description: 'Border stroke width around the Q1–Q3 box in pixels.',
      defaultValue: 1.75
    },
    {
      configPath: 'whiskerWidth',
      attrName: 'whisker-width',
      category: 'Chart-Specific',
      control: 'range',
      min: 0.75,
      max: 4,
      step: 0.25,
      description: 'Stroke width of the lower and upper whisker stems and caps.',
      defaultValue: 1.75
    },
    {
      configPath: 'whiskerCapRatio',
      attrName: 'whisker-cap-ratio',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 1,
      step: 0.05,
      description: 'Width of the whisker end caps relative to the box thickness.',
      defaultValue: 0.55
    },
    {
      configPath: 'medianWidth',
      attrName: 'median-width',
      category: 'Chart-Specific',
      control: 'range',
      min: 1,
      max: 5,
      step: 0.25,
      description: 'Stroke width of the median indicator line inside each box.',
      defaultValue: 2.5
    },
    {
      configPath: 'borderRadius',
      attrName: 'border-radius',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 10,
      step: 1,
      description: 'Corner radius applied to each IQR box rectangle.',
      defaultValue: 3
    },
    {
      configPath: 'padding',
      attrName: 'padding',
      category: 'Chart-Specific',
      control: 'range',
      min: 0.1,
      max: 0.75,
      step: 0.05,
      description: 'Band padding ratio between adjacent box plot categories.',
      defaultValue: 0.36
    },
    {
      configPath: 'enableLabels',
      attrName: 'enable-labels',
      category: 'Chart-Specific',
      control: 'boolean',
      description: 'Displays numeric median value labels beside each box plot.',
      defaultValue: false
    },
    {
      configPath: 'xTitle',
      attrName: 'x-title',
      category: 'Chart-Specific',
      control: 'text',
      description: 'Label title displayed along the horizontal axis.',
      defaultValue: 'Service'
    },
    {
      configPath: 'yTitle',
      attrName: 'y-title',
      category: 'Chart-Specific',
      control: 'text',
      description: 'Label title displayed along the vertical axis.',
      defaultValue: 'Latency (ms)'
    }
  ]
};
