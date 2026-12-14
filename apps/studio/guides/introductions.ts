import type { GuideId } from './types';

export const GUIDE_INTRODUCTIONS: Record<GuideId, string> = {
  'layers':
    'Explore every part of the layer pipeline one topic at a time: browse every chart’s built-in layer keys, extend built-in layers in place with typed items and marks, replace built-in layers with JavaScript or HTML, stack custom overlays, stream declarative HTML layers, and look up the full render context API.',
  'themes':
    'Choose chart colors independently of the light or dark theme. Compare the built-in palettes, generate a range of shades from one color, or make directional gradients for positive and negative values. The examples also show how to apply your own colors, typography, and surface styles in chart config or HTML.',
  'd3':
    'Use the D3 helpers and scales passed to a custom layer to draw in the same coordinate system as the chart. Follow two editable examples that compute a confidence ribbon for a line chart and an interquartile range and centroid for a scatter plot. The examples show how to attach tooltips to your own SVG shapes.',
  'labels':
    'Format chart labels, add HTML and icons, and style the generated text with CSS. The API tabs show which targets and settings are available in config, HTML, and stylesheets. Try overflow strategies and custom renderers in the live examples.',
  'tooltips':
    'Customize the built-in tooltip with CSS, an HTML template, or a JavaScript renderer that receives the hovered item’s data. Compare tooltips that anchor to the item with tooltips that follow the pointer. The guide also shows how to disable the built-in tooltip at registration and mount your own interface in its slot.',
  'events':
    'Inspect what the chart sends when a user clicks, hovers, or moves keyboard focus. The live log shows which item, axis, legend, marker, or other chart element fired the event and what data it carries. Use those details to connect a chart to surrounding controls, a detail view, or another component.',
  'accessibility':
    'Try keyboard navigation and inspect the labels, live announcements, and data table available to assistive technology. The examples show how charts respond to reduced-motion preferences and how to configure focus and interaction independently. Use the option matrix to choose the behavior that fits your chart.',
  'auto-size':
    'Compare dynamic 4-side Pretext layout reflow (autoSize: true, which owns all four margins and measures wrapped legends plus rotated/wrapped X-axis ticks) against the frozen snapshot contract (autoSize: false, where explicit margins apply). Follow container resizes, legend changes, and rotated ticks to see how margins, plots, and radial sizes adapt—or stay locked in place.',
  'ssr':
    'See how server-rendered HTML tables plus a pre-sized chart host eliminate blank loading states and layout shifts compared to client-only rendering, then compare Next.js App Router and regular HTML + JS setups side by side.',
  'i18n':
    'Set a locale, timezone, text direction, and translated messages for your application or an individual chart. The live examples cover numbers, percentages, and currency, show how the same timestamp appears in different timezones, and preview right-to-left labels, legends, and screen-reader text.',
  'dynamic-updates':
    'Send a new series to a line chart every second, then add or remove individual items and watch the transition on each chart type. The examples update charts in place and show how to batch related changes with setConfig(). Use the React and Vue snippets to connect these update patterns to application state.',
  'json-rendering':
    'Render any chart from a plain JSON document with renderChartFromJson(). The required "type" field selects the chart and its data is validated against the type’s documented schema, while callbacks stay out of JSON. Try the live playground: remove the "type" line or set an unknown value to see the concrete rejection errors.',
  'chart-state':
    'Show a loading message while data is pending and an empty state when there is nothing to plot. Follow the chart’s transitions between loading, empty, and ready, then style the built-in overlay or supply your own content through HTML slots. The examples show how to opt out of the overlay when registering a chart.',
  'patterns':
    'Use patterns and gradients to distinguish series, highlight thresholds, or fill specific chart items. Try dots, lines, crosshatch, and custom SVG in the examples. Learn how to define a reusable fill for one chart and apply it to matching data through chart config or a declarative <mc-def> element.',
  'view-zoom':
    'Enable zoom when registering a chart, then try zooming and panning across all ten chart types. Replace the toolbar icons with your own SVG or images and add an action alongside the built-in controls. The examples show how to lock zoom while keeping the current view and reset the viewport when zoom is enabled.',
  'csv-export':
    'Enable CSV export at registration and inspect what each chart type produces from its data. Start with the built-in CSV output, then choose columns, rename headers, format values, and set a filename. The live examples also show how to supply a serializer or export handler for an application-specific download.',
  'image-export':
    'Opt in to lazy-loaded chart image export (default false, 0 B when unused) to save any chart as standalone SVG, Retina PNG, JPEG, or WebP. Preview both SVG charts and WebGL2-composited charts live with configurable DPR scaling, backgrounds, custom handlers, and CORS guidance.',
  'selection':
    'Turn on item selection at registration and try single-select and multi-select with a mouse or keyboard. Compare what a selection represents across chart types, from a bar to a heatmap cell. Use selection-change events and selected IDs to keep the chart’s highlights in sync with the rest of your application.',
  'bootstrapping':
    'Choose which optional features to load when you register a chart. Zoom, CSV export, and item selection are opt-in, while tooltips and chart state overlays load by default. Use the live example to compare registrations and see how skipping unused features reduces the code and per-chart resources the browser needs.',
  'webgl':
    'Offload high-density scatter plots and heatmap matrices to an instanced WebGL2 canvas while keeping crisp SVG axes, Pretext labels, legends, markers, and tooltips on top. Compare measured SVG vs. WebGL2 render timings on identical large datasets, inspect supported charts, and benchmark live in your browser.'
};
