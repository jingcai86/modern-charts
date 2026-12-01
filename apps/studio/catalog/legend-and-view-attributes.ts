import type { ChartAttributeSpec } from './types';

export const LEGEND_ATTRIBUTES: ChartAttributeSpec[] = [
  {
    configPath: 'legend.enabled',
    attrName: 'mc-legend[enabled]',
    category: 'Legend (<mc-legend>)',
    control: 'boolean',
    description:
      'Shows or hides the unified Pretext-measured SVG legend shared across categorical charts.',
    defaultValue: true
  },
  {
    configPath: 'legend.position',
    attrName: 'mc-legend[position]',
    category: 'Legend (<mc-legend>)',
    control: 'select',
    options: [
      { label: 'bottom', value: 'bottom' },
      { label: 'top', value: 'top' },
      { label: 'left', value: 'left' },
      { label: 'right', value: 'right' }
    ],
    description:
      'Places the legend on any of the 4 sides (top, bottom, left, right) with automatic margin reservation.',
    defaultValue: 'bottom'
  },
  {
    configPath: 'legend.wrap',
    attrName: 'mc-legend[wrap]',
    category: 'Legend (<mc-legend>)',
    control: 'boolean',
    description:
      'Wraps legend items onto additional rows (top/bottom) or columns (left/right) by default using @chenglou/pretext measurements.',
    defaultValue: true
  },
  {
    configPath: 'legend.enableTooltip',
    attrName: 'mc-legend[enable-tooltip]',
    category: 'Legend (<mc-legend>)',
    control: 'boolean',
    description:
      'Shows a dedicated legend tooltip on pointer hover or keyboard Tab focus (independently customizable via legend.tooltip and ::part(legend-tooltip)).',
    defaultValue: true
  },
  {
    configPath: 'legend.padding.top',
    attrName: 'mc-legend[padding-top]',
    category: 'Legend (<mc-legend>)',
    control: 'range',
    min: 0,
    max: 48,
    step: 2,
    description: 'Top padding around the SVG legend container in pixels.',
    defaultValue: 8
  },
  {
    configPath: 'legend.padding.right',
    attrName: 'mc-legend[padding-right]',
    category: 'Legend (<mc-legend>)',
    control: 'range',
    min: 0,
    max: 48,
    step: 2,
    description: 'Right padding around the SVG legend container in pixels.',
    defaultValue: 12
  },
  {
    configPath: 'legend.padding.bottom',
    attrName: 'mc-legend[padding-bottom]',
    category: 'Legend (<mc-legend>)',
    control: 'range',
    min: 0,
    max: 48,
    step: 2,
    description: 'Bottom padding around the SVG legend container in pixels.',
    defaultValue: 12
  },
  {
    configPath: 'legend.padding.left',
    attrName: 'mc-legend[padding-left]',
    category: 'Legend (<mc-legend>)',
    control: 'range',
    min: 0,
    max: 48,
    step: 2,
    description: 'Left padding around the SVG legend container in pixels.',
    defaultValue: 12
  }
];

export const VIEW_ZOOM_ATTRIBUTES: ChartAttributeSpec[] = [
  {
    configPath: 'view.zoomable',
    attrName: 'mc-view-layer[zoomable]',
    category: 'View & Zoom (<mc-view-layer>)',
    control: 'boolean',
    description: 'Enables wheel and pinch zoom and activates the built-in zoom buttons.',
    defaultValue: true
  },
  {
    configPath: 'view.pannable',
    attrName: 'mc-view-layer[pannable]',
    category: 'View & Zoom (<mc-view-layer>)',
    control: 'boolean',
    description: 'Enables click-and-drag panning across the chart viewport.',
    defaultValue: true
  },
  {
    configPath: 'view.showControls',
    attrName: 'mc-view-layer[show-controls]',
    category: 'View & Zoom (<mc-view-layer>)',
    control: 'boolean',
    description: 'Shows Zoom In, Zoom Out, Reset, and any buttons added through the zoom-controls-extra slot.',
    defaultValue: true
  },
  {
    configPath: 'view.maxZoom',
    attrName: 'mc-view-layer[max-zoom]',
    category: 'View & Zoom (<mc-view-layer>)',
    control: 'range',
    min: 2,
    max: 16,
    step: 1,
    description: 'Maximum zoom scale factor.',
    defaultValue: 6
  }
];
