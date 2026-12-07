import { createAttributeControls } from './attribute-controls';
import { LEGEND_POSITION_OPTIONS } from './legend-position-options';
import type { ChartAttributeSpec } from './types';

const legend = createAttributeControls('Legend (<mc-legend>)');
const view = createAttributeControls('View & Zoom (<mc-view-layer>)');

export const LEGEND_ATTRIBUTES: ChartAttributeSpec[] = [
  legend.toggle('legend.enabled', 'mc-legend[enabled]', true,
    'Shows or hides the unified Pretext-measured SVG legend shared across categorical charts.'),
  legend.select('legend.position', 'mc-legend[position]', 'bottom-center',
    'Choose one of twelve legend positions, three per side. The chart reserves space on the corresponding side.',
    LEGEND_POSITION_OPTIONS),
  legend.toggle('legend.wrap', 'mc-legend[wrap]', true,
    'Wraps legend items onto additional rows (top/bottom) or columns (left/right) by default using @chenglou/pretext measurements.'),
  legend.toggle('legend.enableTooltip', 'mc-legend[enable-tooltip]', true,
    'Shows a dedicated legend tooltip on pointer hover or keyboard Tab focus (independently customizable via legend.tooltip and ::part(legend-tooltip)).'),
  legend.range('legend.padding.top', 'mc-legend[padding-top]', 8,
    'Top padding around the SVG legend container in pixels.', { min: 0, max: 48, step: 2 }),
  legend.range('legend.padding.right', 'mc-legend[padding-right]', 12,
    'Right padding around the SVG legend container in pixels.', { min: 0, max: 48, step: 2 }),
  legend.range('legend.padding.bottom', 'mc-legend[padding-bottom]', 12,
    'Bottom padding around the SVG legend container in pixels.', { min: 0, max: 48, step: 2 }),
  legend.range('legend.padding.left', 'mc-legend[padding-left]', 12,
    'Left padding around the SVG legend container in pixels.', { min: 0, max: 48, step: 2 })
];

export const VIEW_ZOOM_ATTRIBUTES: ChartAttributeSpec[] = [
  view.toggle('view.zoomable', 'mc-view-layer[zoomable]', true,
    'Enables wheel and pinch zoom and activates the built-in zoom buttons.'),
  view.toggle('view.pannable', 'mc-view-layer[pannable]', true,
    'Enables click-and-drag panning across the chart viewport.'),
  view.toggle('view.showControls', 'mc-view-layer[show-controls]', true,
    'Shows Zoom In, Zoom Out, Reset, and any buttons added through the zoom-controls-extra slot.'),
  view.select('view.controlsPosition', 'mc-view-layer[controls-position]', 'bottom-right',
    'Places the floating zoom controls toolbar at any of 8 perimeter positions.', [
      'bottom-right',
      'bottom-center',
      'bottom-left',
      'top-right',
      'top-center',
      'top-left',
      'right-center',
      'left-center'
    ]),
  view.range('view.controlsPadding.top', 'mc-view-layer[controls-padding-top]', 10,
    'Top edge padding / inset for the zoom controls toolbar in pixels.', { min: 0, max: 64, step: 2 }),
  view.range('view.controlsPadding.right', 'mc-view-layer[controls-padding-right]', 12,
    'Right edge padding / inset for the zoom controls toolbar in pixels.', { min: 0, max: 64, step: 2 }),
  view.range('view.controlsPadding.bottom', 'mc-view-layer[controls-padding-bottom]', 10,
    'Bottom edge padding / inset for the zoom controls toolbar in pixels.', { min: 0, max: 64, step: 2 }),
  view.range('view.controlsPadding.left', 'mc-view-layer[controls-padding-left]', 12,
    'Left edge padding / inset for the zoom controls toolbar in pixels.', { min: 0, max: 64, step: 2 }),
  view.range('view.maxZoom', 'mc-view-layer[max-zoom]', 6,
    'Maximum zoom scale factor.', { min: 2, max: 16, step: 1 })
];
