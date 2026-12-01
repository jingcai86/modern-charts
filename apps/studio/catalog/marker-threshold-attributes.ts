import { createAttributeControls } from './attribute-controls';
import type { ChartAttributeSpec } from './types';

const marker = createAttributeControls('Marker & Threshold (<mc-marker-layer>)');

export const MARKER_THRESHOLD_ATTRIBUTES: ChartAttributeSpec[] = [
  marker.toggle('__markerEnabled', 'mc-marker-layer[enabled]', true,
    'Enables the threshold marker line & shaded area that restyles items under the threshold.'),
  marker.range('__markerThresholdValue', 'mc-marker[value]', 130,
    'Threshold value: items below (or matching condition) change color and styles automatically.', { min: 40, max: 240, step: 5 }),
  marker.select('__markerCondition', 'mc-marker[condition]', 'below',
    'Condition determining which items trigger threshold styling.', [
      { label: 'below (under threshold)', value: 'below' },
      { label: 'above (over threshold)', value: 'above' },
      { label: 'between (0 to threshold)', value: 'between' }
    ]),
  marker.select('__markerMatchScope', 'mc-marker[match-scope]', 'partial',
    'Controls whether threshold restyling splits partially across the marker boundary or applies to the whole item.', [
      { label: 'partial (split color/stroke at threshold boundary)', value: 'partial' },
      { label: 'item (restyle entire bar/line when matched)', value: 'item' }
    ]),
  marker.color('__markerMatchColor', 'mc-marker[match-color]', '#ef4444',
    'Fill/stroke color applied to bars, line segments, or points that trigger the threshold.'),
  marker.select('__markerLabelPosition', 'mc-marker[label-position]', 'top-right',
    'Places the marker label relative to the marker line/area.', [
      'top-right',
      'top-left',
      'top-center',
      'bottom-right',
      'bottom-left',
      'bottom-center'
    ]),
  marker.range('__markerLabelPadding', 'mc-marker[label-padding]', 10,
    'Distance (px) away from the marker line/area edge for inside label placement.', { min: 0, max: 36, step: 2 }),
  marker.range('__markerLabelEdgePadding', 'mc-marker[label-edge-padding]', 10,
    'Inset distance (px) from the left/right or top/bottom plot boundary when placed inside.', { min: 0, max: 40, step: 2 }),
  marker.toggle('__markerLineLegend', 'mc-marker[type="line"][legend]', false,
    'Shows the threshold line marker inside the unified chart legend with its own dashed line swatch and legend tooltip.'),
  marker.toggle('__markerBandLegend', 'mc-marker[type="area"][legend]', false,
    'Shows the threshold band (area) marker inside the unified chart legend with its own shaded swatch and legend tooltip.'),
  marker.toggle('__markerAnnotationEnabled', 'mc-marker[annotation]', false,
    'Displays an outside annotation callout (icon/text) where the mark line reaches the plot edge.'),
  marker.select('__markerAnnotationPosition', 'mc-marker[annotation-position]', 'right',
    'Plot edge where the outside marker annotation sits.', [
      'right',
      'left',
      'top',
      'bottom'
    ]),
  marker.range('__markerAnnotationPadding', 'mc-marker[annotation-padding]', 8,
    'Gap (px) between the plot edge where the mark line reaches and the outside annotation.', { min: 0, max: 36, step: 2 }),
  marker.toggle('__markerAnnotationTooltip', 'mc-marker[annotation-enable-tooltip]', true,
    'Enables interactive hover & focus tooltip on the outside marker annotation (default true).')
];
