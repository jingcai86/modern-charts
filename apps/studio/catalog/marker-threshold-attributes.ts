import type { ChartAttributeSpec } from './types';

export const MARKER_THRESHOLD_ATTRIBUTES: ChartAttributeSpec[] = [
  {
    configPath: '__markerEnabled',
    attrName: 'mc-marker-layer[enabled]',
    category: 'Marker & Threshold (<mc-marker-layer>)',
    control: 'boolean',
    description:
      'Enables the threshold marker line & shaded area that restyles items under the threshold.',
    defaultValue: true
  },
  {
    configPath: '__markerThresholdValue',
    attrName: 'mc-marker[value]',
    category: 'Marker & Threshold (<mc-marker-layer>)',
    control: 'range',
    min: 40,
    max: 240,
    step: 5,
    description:
      'Threshold value: items below (or matching condition) change color and styles automatically.',
    defaultValue: 130
  },
  {
    configPath: '__markerCondition',
    attrName: 'mc-marker[condition]',
    category: 'Marker & Threshold (<mc-marker-layer>)',
    control: 'select',
    options: [
      { label: 'below (under threshold)', value: 'below' },
      { label: 'above (over threshold)', value: 'above' },
      { label: 'between (0 to threshold)', value: 'between' }
    ],
    description: 'Condition determining which items trigger threshold styling.',
    defaultValue: 'below'
  },
  {
    configPath: '__markerMatchScope',
    attrName: 'mc-marker[match-scope]',
    category: 'Marker & Threshold (<mc-marker-layer>)',
    control: 'select',
    options: [
      { label: 'partial (split color/stroke at threshold boundary)', value: 'partial' },
      { label: 'item (restyle entire bar/line when matched)', value: 'item' }
    ],
    description:
      'Controls whether threshold restyling splits partially across the marker boundary or applies to the whole item.',
    defaultValue: 'partial'
  },
  {
    configPath: '__markerMatchColor',
    attrName: 'mc-marker[match-color]',
    category: 'Marker & Threshold (<mc-marker-layer>)',
    control: 'color',
    description:
      'Fill/stroke color applied to bars, line segments, or points that trigger the threshold.',
    defaultValue: '#ef4444'
  },
  {
    configPath: '__markerLabelPosition',
    attrName: 'mc-marker[label-position]',
    category: 'Marker & Threshold (<mc-marker-layer>)',
    control: 'select',
    options: [
      { label: 'top-right', value: 'top-right' },
      { label: 'top-left', value: 'top-left' },
      { label: 'top-center', value: 'top-center' },
      { label: 'bottom-right', value: 'bottom-right' },
      { label: 'bottom-left', value: 'bottom-left' },
      { label: 'bottom-center', value: 'bottom-center' }
    ],
    description:
      'Places the marker label relative to the marker line/area.',
    defaultValue: 'top-right'
  },
  {
    configPath: '__markerLabelPadding',
    attrName: 'mc-marker[label-padding]',
    category: 'Marker & Threshold (<mc-marker-layer>)',
    control: 'range',
    min: 0,
    max: 36,
    step: 2,
    description:
      'Distance (px) away from the marker line/area edge for inside label placement.',
    defaultValue: 10
  },
  {
    configPath: '__markerLabelEdgePadding',
    attrName: 'mc-marker[label-edge-padding]',
    category: 'Marker & Threshold (<mc-marker-layer>)',
    control: 'range',
    min: 0,
    max: 40,
    step: 2,
    description:
      'Inset distance (px) from the left/right or top/bottom plot boundary when placed inside.',
    defaultValue: 10
  },
  {
    configPath: '__markerLineLegend',
    attrName: 'mc-marker[type="line"][legend]',
    category: 'Marker & Threshold (<mc-marker-layer>)',
    control: 'boolean',
    description:
      'Shows the threshold line marker inside the unified chart legend with its own dashed line swatch and legend tooltip.',
    defaultValue: false
  },
  {
    configPath: '__markerBandLegend',
    attrName: 'mc-marker[type="area"][legend]',
    category: 'Marker & Threshold (<mc-marker-layer>)',
    control: 'boolean',
    description:
      'Shows the threshold band (area) marker inside the unified chart legend with its own shaded swatch and legend tooltip.',
    defaultValue: false
  },
  {
    configPath: '__markerAnnotationEnabled',
    attrName: 'mc-marker[annotation]',
    category: 'Marker & Threshold (<mc-marker-layer>)',
    control: 'boolean',
    description:
      'Displays an outside annotation callout (icon/text) where the mark line reaches the plot edge.',
    defaultValue: false
  },
  {
    configPath: '__markerAnnotationPosition',
    attrName: 'mc-marker[annotation-position]',
    category: 'Marker & Threshold (<mc-marker-layer>)',
    control: 'select',
    options: [
      { label: 'right', value: 'right' },
      { label: 'left', value: 'left' },
      { label: 'top', value: 'top' },
      { label: 'bottom', value: 'bottom' }
    ],
    description:
      'Plot edge where the outside marker annotation sits.',
    defaultValue: 'right'
  },
  {
    configPath: '__markerAnnotationPadding',
    attrName: 'mc-marker[annotation-padding]',
    category: 'Marker & Threshold (<mc-marker-layer>)',
    control: 'range',
    min: 0,
    max: 36,
    step: 2,
    description:
      'Gap (px) between the plot edge where the mark line reaches and the outside annotation.',
    defaultValue: 8
  },
  {
    configPath: '__markerAnnotationTooltip',
    attrName: 'mc-marker[annotation-enable-tooltip]',
    category: 'Marker & Threshold (<mc-marker-layer>)',
    control: 'boolean',
    description:
      'Enables interactive hover & focus tooltip on the outside marker annotation (default true).',
    defaultValue: true
  }
];
