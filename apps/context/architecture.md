# `modern-charts` Core Architecture & Shared Config Reference

Every chart component (`<mc-bar-chart>`, `<mc-line-chart>`, etc.) extends `MCBaseChart` and shares the exact same unified configuration model, sub-component architecture, label engine, marker/threshold engine, ARIA accessibility system, and composable layer pipeline.

---

## 1. Installation & Imports

```bash
npm install modern-charts
```

Runtime dependencies are strictly `d3` and `@chenglou/pretext`.

```js
// Recommended: standalone per-chart subpath import (registers ONLY that chart + shared core)
import 'modern-charts/bar';
import 'modern-charts/line';
import 'modern-charts/pie';
import 'modern-charts/heatmap';
import 'modern-charts/radar';
import 'modern-charts/sunburst';
import 'modern-charts/sankey';
import 'modern-charts/scatter';
import 'modern-charts/treemap';
import 'modern-charts/gauge';
import 'modern-charts/candlestick';
import 'modern-charts/tree';
import 'modern-charts/funnel';
import 'modern-charts/chord';
import 'modern-charts/circle-packing';
import 'modern-charts/bump';
import 'modern-charts/boxplot';
import 'modern-charts/core'; // BaseChart, engines, and shared capability layers only

// Full library import (registers all 18 charts and supplies the complete `d3` namespace on `ctx.d3`)
import 'modern-charts';
```

The JavaScript entry points can be imported in Node without a DOM. Custom element registration and SVG rendering happen in the browser. In an SSR app, output a sized `<mc-*-chart>` host and assign `chart.config` after the element is defined on the client. Pass serializable chart data across the server/client boundary and create formatter or renderer functions in the client component. See the [SSR guide](https://jingcai86.github.io/modern-charts/#/guide/ssr).

### Feature Bootstrapping

Pass shared feature flags to `registerModernCharts()` or a per-chart registrar. `zoom`, `csvExport`, and `selection` default to `false`. `chartState` (loading and empty overlays) and `tooltip` (built-in `<mc-tooltip>` renderer) default to `true`. Explicit browser registration loads the enabled feature chunks. A side-effect import such as `import 'modern-charts/bar'` loads the state or tooltip renderer the first time a chart displays it.

Set `features.chartState: false` or `features.tooltip: false` during registration to skip those downloads. Top-level `chartState: false` and `tooltip: false` are also accepted as shorthands.

```js
import { registerBarChart } from 'modern-charts/bar';

await registerBarChart({
  features: { chartState: false, tooltip: false }
});
```

With `chartState` disabled, `chart.loading`, `chart.chartState`, the `mc-state-change` event, and `aria-busy` continue to work. With `tooltip` disabled, the chart skips downloading and mounting the chart-owned `<mc-tooltip>` hosts while preserving chart interactions, `mc-tooltip-show` / `mc-tooltip-hide`, `mc-legend-tooltip-show` / `mc-legend-tooltip-hide`, and custom tooltip elements mounted in `slot="tooltip"`. [Feature Bootstrapping guide](https://jingcai86.github.io/modern-charts/#/guide/bootstrapping) · [Loading & Empty States guide](https://jingcai86.github.io/modern-charts/#/guide/chart-state) · [Unified Tooltips guide](https://jingcai86.github.io/modern-charts/#/guide/tooltips).

Loading and empty state overlays plus chart chrome expose public CSS custom properties: `--mc-state-gap`, `--mc-state-padding`, `--mc-state-bg`, `--mc-state-bg-opacity`, and `--mc-state-message-max-width` style the overlay, while `--mc-z-controls` (default `5`), `--mc-z-state` (`15`), `--mc-z-tooltip` (`20`), and `--mc-z-legend-tooltip` (`21`) control the stacking order of controls, state overlays, item tooltips, and legend tooltips.

---

## 2. Shared `chart.config` Options (All 18 Charts)

Every chart accepts a single Nivo-style `chart.config = { ... }` object:

```ts
interface SharedChartConfig<TData> {
  data: TData;
  width?: number;
  height?: number;
  autoSize?: boolean; // default true; chart + legend fill the container (ResizeObserver re-renders on resize)
  margin?: { top?: number; right?: number; bottom?: number; left?: number }; // ignored while autoSize is true — computed clearances size the chart; applies when autoSize is false
  title?: string;
  loading?: boolean; // default false
  loadingText?: string; // defaults to the localized loading message
  emptyText?: string; // defaults to the localized empty message
  // Shared Intl formatters and translatable built-in messages; defaults: en-US, local timezone, ltr.
  // configureI18n(...) sets global defaults; config.i18n overrides them per chart.
  i18n?: { locale?: string; timeZone?: string; direction?: 'ltr' | 'rtl'; messages?: Partial<ChartMessages> };

  // Composable Layer Pipeline (built-in names or custom functions/objects)
  layers?: Array<
    | string
    | ((ctx: ChartRenderContext<TData>) => SVGElement | string | void)
    | { name: string; render: (ctx: ChartRenderContext<TData>) => SVGElement | string | void }
  >;
  // Built-in layer extensions (runs immediately after each named built-in layer renders with typed `ctx.items`)
  layerExtensions?: Record<
    string,
    | ((ctx: BuiltInLayerExtensionContext<TData, any>) => void)
    | Array<(ctx: BuiltInLayerExtensionContext<TData, any>) => void>
  >;

  // Theme (<mc-theme-layer>)
  themeMode?: 'light' | 'dark' | 'system'; // default 'light'
  palette?: 'shadcn' | 'material' | 'bootstrap' | 'antd' | string; // 20-color built-in palette or seed color string (auto-generates >=20 light-to-dark colors)
  colors?: string[];
  theme?: Partial<ChartTheme>;

  // Scales (<mc-scale-layer>) — applicable to Cartesian charts (bar, line, scatter, heatmap)
  xScale?: {
    type?: 'linear' | 'point' | 'band' | 'time' | 'log' | 'symlog' | 'sqrt';
    min?: number | 'auto';
    max?: number | 'auto';
    reverse?: boolean;
    nice?: boolean;
    clamp?: boolean;
    padding?: number;
    innerPadding?: number;
    outerPadding?: number;
    base?: number;
    constant?: number;
  };
  yScale?: {
    type?: 'linear' | 'point' | 'band' | 'time' | 'log' | 'symlog' | 'sqrt';
    min?: number | 'auto';
    max?: number | 'auto';
    stacked?: boolean;
    reverse?: boolean;
    nice?: boolean;
    clamp?: boolean;
    base?: number;
    constant?: number;
  };

  // Heatmap color ramp
  colorScheme?: 'theme' | ((count: number) => readonly string[]); // default 'theme'
  colorRampAdjust?: 'start' | 'end' | 'both'; // default 'both'

  // Pan & Zoom (<mc-view-layer>)
  view?: {
    enabled?: boolean;
    zoomable?: boolean;
    pannable?: boolean;
    minZoom?: number;
    maxZoom?: number;
    direction?: 'xy' | 'x' | 'y';
    showControls?: boolean; // Zoom In, Zoom Out, Reset, and any slotted extra controls
    controlsPosition?:
      | 'top-left' | 'top-center' | 'top-right'
      | 'right-center'
      | 'bottom-right' | 'bottom-center' | 'bottom-left'
      | 'left-center'; // default 'bottom-right'
    controlsPadding?: number | Partial<{ top: number; right: number; bottom: number; left: number }>;
    initialZoom?: number;
    initialPanX?: number;
    initialPanY?: number;
  };

  // Motion & Animation (<mc-animation-layer>)
  animate?: boolean; // default true (automatically respects prefers-reduced-motion)
  motionConfig?:
    | 'default'
    | 'gentle'
    | 'wobbly'
    | 'stiff'
    | 'slow'
    | 'molasses'
    | 'elastic'
    | 'bounce'
    | Partial<AnimationConfig>;
  animation?: {
    enabled?: boolean;
    duration?: number;
    easing?: 'cubic-out' | 'linear' | 'elastic-out' | 'back-out' | 'bounce-out' | 'quad-out';
    stagger?: number;
    streamDelay?: number;
  };

  // Markers & Thresholds (<mc-marker-layer> / <mc-marker>) — bar, line, scatter
  markers?: MarkerConfig[];

  // Universal Labels & Truncation (<mc-label> & <mc-truncate>, powered by @chenglou/pretext)
  enableLabels?: boolean;
  labels?: Partial<LabelStyleOverride>[];
  labelRenderer?: CustomLabelRenderer;
  labelOverflow?: 'truncate' | 'rotate' | 'both' | 'wrap' | 'wrap-truncate' | 'rotate-wrap-truncate' | 'skip' | 'skip-rotate' | 'skip-wrap' | 'none' | {
    strategy?: 'truncate' | 'rotate' | 'both' | 'wrap' | 'wrap-truncate' | 'rotate-wrap-truncate' | 'skip' | 'skip-rotate' | 'skip-wrap' | 'none'; // default 'truncate'
    maxWidth?: number;    // Pretext pixel width threshold
    maxChars?: number;    // grapheme character count threshold
    maxLines?: number;    // maximum lines in truncating modes
    ellipsis?: string;    // default '…'
    maxRotation?: number; // default 45 (supports negatives) for strategies that rotate
    skipGap?: number;     // default 6 (px) — spacing between axis tick labels kept by the 'skip' strategy
    enableTooltip?: boolean; // default false for truncated and automatically rotated labels
    tooltip?: boolean | TooltipConfig<LabelDescriptor>; // customizable full-text tooltip
  };

  // Unified Tooltip (<mc-tooltip> — one reusable instance per chart)
  tooltip?: boolean | {
    enabled?: boolean;
    position?: 'item' | 'follow'; // default 'item' (bar/scatter/radar/gauge) or 'follow' (line/pie/sunburst/heatmap/treemap/sankey)
    anchorGap?: number; // default 10 (px gap above/below item in 'item' mode)
    offsetX?: number;
    offsetY?: number;
    maxWidth?: number | string; // default 280px (number = px; string = any CSS <length> or 'none'); also reflected via the max-width attribute
    className?: string;
    formatter?: (payload: TooltipPayload) => string | null | undefined;
    renderer?: (payload: TooltipPayload, defaultRender: () => HTMLElement) => HTMLElement | DocumentFragment | string | null | undefined;
  };
  tooltipPosition?: 'item' | 'follow'; // shorthand also reflected via tooltip-position HTML attribute

  // Unified SVG Legend (<mc-legend>)
  legend?: boolean | {
    enabled?: boolean;
    type?: 'categorical' | 'continuous' | 'piecewise' | 'discrete';
    position?:
      | 'top-left' | 'top-center' | 'top-right'
      | 'right-top' | 'right-center' | 'right-bottom'
      | 'bottom-right' | 'bottom-center' | 'bottom-left'
      | 'left-bottom' | 'left-center' | 'left-top'
      | 'top' | 'bottom' | 'left' | 'right'; // defaults to 'bottom'
    min?: number;
    max?: number;
    colorScheme?: 'theme'; // overrides the Heatmap callback and uses the active palette
    steps?: number;
    // Heatmap color-legend appearance and labels
    align?: 'start' | 'middle' | 'end'; // Heatmap alignment for the four bare sides
    width?: number;
    height?: number;
    borderRadius?: number;
    blockGap?: number;
    labelPlacement?: 'ends' | 'ticks' | 'none';
    minLabel?: string;
    maxLabel?: string;
    tickFormat?: Intl.NumberFormatOptions | ((value: number) => string);
    padding?: number | { top?: number; right?: number; bottom?: number; left?: number };
    wrap?: boolean; // default true (Pretext-measured exact centering + row/column wrapping)
    enableTooltip?: boolean; // default true (hover + keyboard Tab focus dedicated legend tooltip)
    tooltip?: boolean | TooltipConfig<LegendItem>; // same customization shape as chart.config.tooltip
    itemGap?: number;
    rowGap?: number;
    swatchSize?: number;
    swatchGap?: number; // default 5, minimum 0 (px gap between a swatch and its label)
    lineSwatchWidth?: number; // default 16, minimum 4 (px width of line-style swatches)
    maxItemWidth?: number;
    fontSize?: number;
  };

  // Unified Event System (global + target-scoped callbacks for item, axis, legend, marker, title, label, canvas)
  events?: ChartEventsConfig;
  onClick?: ChartEventHandler;
  onFocus?: ChartEventHandler;
  onMouseOver?: ChartEventHandler;
  onMouseEnter?: ChartEventHandler;
  onMouseLeave?: ChartEventHandler;

  // W3C ARIA Accessibility (<mc-aria-layer> / <mc-aria>)
  role?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  isInteractive?: boolean; // default true; false renders a fully static chart (no tooltips, listeners, hover, or tabindex; overrides isFocusable)
  isFocusable?: boolean;   // default true; controls keyboard focus only when isInteractive is true (mouse-only: isInteractive: true, isFocusable: false)
  barAriaLabel?: string | ((item: AriaItemDescriptor) => string);
  pointAriaLabel?: string | ((item: AriaItemDescriptor) => string);
  arcAriaLabel?: string | ((item: AriaItemDescriptor) => string);
  cellAriaLabel?: string | ((item: AriaItemDescriptor) => string);
  nodeAriaLabel?: string | ((item: AriaItemDescriptor) => string);
  linkAriaLabel?: string | ((item: AriaItemDescriptor) => string);
  aria?: Partial<AriaConfig>;
}
```

### Shared HTML Attributes (All `<mc-*-chart>` Elements)

`width`, `height`, `auto-size`, `margin`, `theme-mode`, `palette`, `chart-title`, `layers`, `label-overflow`, `tooltip-position`, `animate`, `motion-config`, `aria-label`, `is-interactive`, `is-focusable`, `loading`, `loading-text`, `empty-text`.

---

## 3. Markers & Threshold Styling (`markers` / `<mc-marker>`)

Supported on Cartesian charts (`<mc-bar-chart>`, `<mc-line-chart>`, `<mc-scatter-chart>`). Marker lines, areas, and inside labels have `pointer-events: none` so tooltips on underlying data items are never blocked, while outside `annotation` callouts have `pointer-events: auto` with interactive hover/focus tooltips enabled by default.

```ts
interface MarkerConfig {
  id?: string;
  type?: 'line' | 'area'; // default 'line'
  axis?: 'x' | 'y';       // default 'y'
  value?: number | string; // for type: 'line'
  from?: number | string;  // for type: 'area'
  to?: number | string;    // for type: 'area'
  label?: string;
  labelPosition?:
    | 'start' | 'middle' | 'end'
    | 'top-left' | 'top-center' | 'top-right'
    | 'bottom-left' | 'bottom-center' | 'bottom-right';
  labelPadding?: number;     // px away from marker line/area edge for inside labels (default 10)
  labelEdgePadding?: number; // px inset from plot edge for inside labels (default 10)
  labelOffsetX?: number;
  labelOffsetY?: number;
  // Optional per-marker inside label styling (boxless text by default)
  labelStyle?: Partial<Omit<LabelStyleOverride, 'target'>>;
  icon?: string;
  // Outside callout (icon and/or text, boxless by default) placed where the mark line/area reaches the plot boundary
  annotation?: string | {
    text?: string;
    icon?: string | SVGElement | HTMLElement;
    position?: 'left' | 'right' | 'top' | 'bottom'; // defaults to 'right' for axis:'y', 'top' for axis:'x'
    padding?: number;       // px gap outside plot edge (default 8)
    offsetX?: number;
    offsetY?: number;
    color?: string;
    background?: string;
    borderColor?: string;
    borderRadius?: number;
    fontSize?: number;
    fontWeight?: string | number;
    fontFamily?: string;
    labelPadding?: LabelPadding;
    formatter?: LabelStyleOverride['formatter'];
    renderer?: CustomLabelRenderer;
    enableTooltip?: boolean; // default true (hover + keyboard Tab focus)
    tooltip?: boolean | string | TooltipConfig<ResolvedMarker>;
  };
  // Include this line or area marker in the unified <mc-legend> (with hover/focus legend tooltip)
  legend?: boolean | {
    enabled?: boolean;
    label?: string;
    color?: string;
    swatch?: 'auto' | 'line' | 'area' | 'square';
    tooltip?: string;
  };
  stroke?: string;
  strokeWidth?: number;
  strokeDasharray?: string;
  fill?: string;
  fillOpacity?: number;
  condition?: 'below' | 'under' | 'lte' | 'above' | 'over' | 'gte' | 'between' | 'outside' | ((value: number, datum?: any) => boolean);
  matchScope?: 'partial' | 'item'; // default 'partial' (clips fill/stroke/dasharray at exact threshold boundary using single ARIA host + aria-hidden segments)
  matchStyle?: {
    color?: string;
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    opacity?: number;
    radius?: number;
    icon?: string;
    labelColor?: string;
  };
}
```

Note: When any marker defines an outside `annotation` (`left`, `right`, `top`, or `bottom`), `MCBaseChart` automatically expands the corresponding chart margin so the annotation never clips.

---

## 4. Universal Labels & Truncation (`<mc-label>`, `<mc-truncate>` & `LabelEngine`)

Every text label in every chart (ticks, titles, bar/point/arc/cell values, markers, legends, center labels) renders via `@chenglou/pretext` with zero DOM reflow.

Label overflow defaults to `'truncate'`. Select a strategy to control how long labels render.

- `'truncate'` fits text to its limits and adds an ellipsis when text is removed.
- `'rotate'` turns overflowing labels by `maxRotation`, which defaults to 45° and accepts negative angles.
- `'both'` combines rotation and truncation.
- `'wrap'` breaks the label into lines based on available width and keeps the full text.
- `'wrap-truncate'` wraps the label and applies character or line limits. Use this strategy when migrating an existing `'wrap'` config that relied on truncation.
- `'rotate-wrap-truncate'` adds automatic rotation to the wrapping and truncation mode.
- `'skip'` on axis ticks drops (skips) labels that would collide instead of truncating, rotating, or wrapping them: every kept label is measured with pretext and spaced evenly so it fits with `skipGap` pixels (default 6) between labels. Axis ticks skip by default — picking any other strategy takes back control. On non-axis labels `'skip'` behaves like `'truncate'`.
- `'skip-rotate'` rotates overflowing axis tick labels (like `'rotate'`) and then skips ticks that still collide — the fit calculation uses the rotated label footprint plus `skipGap`.
- `'skip-wrap'` wraps axis tick labels into lines (like `'wrap'`) and then skips ticks that still collide — the fit calculation uses the wrapped label width plus `skipGap`.
- `'none'` leaves the label unchanged by automatic overflow handling.

Full-text tooltips default to off. Set `enableTooltip: true` or `enable-tooltip="true"` to reveal truncated or automatically rotated text on hover and keyboard focus. Set `tooltip: true` or supply a `tooltip` configuration to enable it. An explicit `false` takes precedence.

Use a `labels` array in chart config, even for a single override. Each entry can target its own label type.
To migrate a config that used `label`, rename the key to `labels` and wrap a single override object in an array.

Labels render as SVG by default. Set `renderMode: 'foreignObject'` on an entry in `labels` or `mode="foreignObject"` on `<mc-label>` to render HTML templates and markup icons. Pretext measures text in either mode.
Use a `labelRenderer` callback for custom rendering across the chart or a `renderer` callback on a label entry for its target.
Replace a chart-wide HTML mode with `labels: [{ target: 'all', renderMode: 'foreignObject' }]` or `<mc-label for="all" mode="foreignObject"></mc-label>`.

Target types (`for` attribute on `<mc-label>` / `<mc-truncate>` or `target` in a `config.labels` entry):
`'all' | 'axis-tick' | 'axis-title' | 'data' | 'bar-outer' | 'arc' | 'arc-link' | 'cell' | 'radar-axis' | 'radar-point' | 'node' | 'link' | 'legend' | 'title' | 'center' | 'marker' | 'custom'`.

```html
<mc-bar-chart>
  <mc-label for="data" mode="foreignObject" bg-color="#0f172a" color="#f8fafc" border-radius="6" padding="4" icon="✨"></mc-label>
  <mc-truncate for="axis-tick" max-width="72" max-chars="14" strategy="both" max-rotation="-45" enable-tooltip="true"></mc-truncate>
</mc-bar-chart>

<!-- Reusable standalone component -->
<mc-truncate text="Quarterly Cloud Infrastructure Analysis" max-width="120" max-chars="20"></mc-truncate>
```

### Style generated label text with CSS

Use `textStyle` for inline CSS declarations on the built-in SVG or HTML text element. Use `textPart` to expose one or more space-separated CSS part names on that element. A global class on the chart host can scope the selector.

```js
chart.config = {
  ...chart.config,
  labels: [{
    target: 'arc',
    textStyle: 'text-decoration: underline',
    textPart: 'slice-text'
  }]
};
```

In HTML, use `text-style` and `text-part` on a direct child `<mc-label>`. Load the stylesheet in the page.

```html
<link rel="stylesheet" href="./report.css">
<mc-pie-chart class="report">
  <mc-label for="arc" text-style="text-decoration: underline" text-part="slice-text"></mc-label>
</mc-pie-chart>
```

```css
mc-pie-chart.report::part(slice-text) {
  fill: #fef08a;
}
```

Keep layout settings such as font size, font family, line height, and padding in the typed label options so Pretext can measure the label. Style your markup directly in custom templates and renderers. A renderer that calls `defaultRender()` uses the built-in text styles.

---

## 5. Custom Layers (`layers` & `<mc-custom-layer>`)

Insert custom SVG or D3 visuals at any z-index in `config.layers`:

```js
chart.config = {
  ...baseConfig,
  layers: [
    'grid',
    'axes',
    'bars',
    {
      name: 'avg-callout',
      render: (ctx) => {
        // Available on ctx: i18n (formatNumber/formatDate/formatPercent/message), innerWidth, innerHeight, xScale, yScale, colorScale,
        // theme, data, markers, thresholds, layerGroup, svg, d3, renderLabel,
        // measureText, animateItem, decorateAriaItem, showTooltip, hideTooltip, state
        const y = ctx.yScale(150);
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', '0');
        line.setAttribute('x2', String(ctx.innerWidth));
        line.setAttribute('y1', String(y));
        line.setAttribute('y2', String(y));
        line.setAttribute('stroke', '#f59e0b');
        line.setAttribute('stroke-dasharray', '6 4');
        ctx.layerGroup.appendChild(line);
      }
    },
    'labels',
    'legends'
  ]
};
```

### Extending a Built-in Layer In Place (`layerExtensions` & `chart.extendLayer()`)

Decorate or augment a named built-in layer while preserving its default z-order, keyed data transitions, pointer/keyboard interactions, tooltips, and selection:

```js
chart.config = {
  ...baseConfig,
  layerExtensions: {
    bars: (ctx) => {
      // ctx extends ChartRenderContext with `ctx.layerName` and typed `ctx.items`
      // where each entry is `{ item, mark, group, index }`.
      for (const { item, mark } of ctx.items) {
        if (item.value < 75) continue;
        mark.setAttribute('stroke', ctx.theme.textColor);
        mark.setAttribute('stroke-width', '2');
        mark.setAttribute('vector-effect', 'non-scaling-stroke');
      }
    }
  }
};

// Imperative registration (returns a disposer):
const dispose = chart.extendLayer('bars', (ctx) => { /* ... */ });
```

---

## 6. AI Progressive Layer Streaming

For LLM interfaces that generate visualizations progressively:

```js
// Programmatic layer-by-layer reveal using animation.streamDelay (default 200ms)
await chart.streamLayers();

// Or stream specific layers one at a time via declarative children:
const layer = document.createElement('mc-chart-layer');
layer.setAttribute('name', 'bars');
chart.appendChild(layer);
```

---

## 7. Unified Tooltip (`<mc-tooltip>`), `slot="tooltip"` & CSS `::part()` Styling

When `features.tooltip` is `true` (default), every interactive chart lazy-loads the built-in tooltip renderer and owns strictly **one** item `<mc-tooltip>` and **one** legend `<mc-tooltip>` inside its Shadow DOM (reused in-place on pointer hover/move) and passes a structured `TooltipPayload` (`chartType`, `target`, `title`, `label`, `seriesId`, `category`, `value`, `formattedValue`, `color`, `percentage`, `badge`, `items[]`, `threshold`, `datum`, `data`).

- **Positioning modes (`item` vs `follow`)**: Configure via `chart.config.tooltip.position`, `chart.config.tooltipPosition`, HTML attribute `tooltip-position="item|follow"`, or `<mc-tooltip position="item|follow" anchor-gap="10">`. Per-chart defaults anchor on top of discrete items (`bar`, `scatter`, `radar`, `gauge`) and follow the cursor on continuous/radial/matrix/flow charts (`line`, `pie`, `sunburst`, `heatmap`, `treemap`, `sankey`), with automatic viewport/container edge flipping & clamping. Keyboard `Tab`/`Arrow` focus always anchors cleanly to the active item and dismisses on `Escape`/`blur`.
- **Customize via `chart.config.tooltip`**: `{ enabled, position, anchorGap, offsetX, offsetY, maxWidth, formatter, renderer }` (in `'item'` mode, `offsetX` shifts horizontally from item center and `offsetY` overrides `anchorGap` when set; `maxWidth` caps the tooltip width — number in px, or any CSS `<length>`/`'none'`, default `280px`, also reflected via the `max-width` attribute).
- **Style via CSS tokens**: `--mc-tooltip-max-width`, `--mc-tooltip-bg`, `--mc-tooltip-color`, `--mc-tooltip-border`, `--mc-tooltip-radius`, `--mc-tooltip-padding`, `--mc-tooltip-font-size`, and `--mc-tooltip-shadow` override the built-in tooltip look. They resolve inside an `@layer base` block, so ordinary page CSS and `::part(tooltip)` both win without `!important`.
- **Customize declaratively**: `<mc-tooltip position="item" offset-x="16"><template>{{title}}: {{value}}</template></mc-tooltip>`.
- **Style via CSS `::part()`**: `::part(tooltip)`, `::part(tooltip-header)`, `::part(tooltip-body)`, `::part(tooltip-row)`, `::part(tooltip-swatch)`, `::part(tooltip-label)`, `::part(tooltip-value)`, `::part(tooltip-badge)`.
- **Custom tooltip slot (`slot="tooltip"`) & opt-out (`features.tooltip: false`)**: Pass `{ features: { tooltip: false } }` at registration to skip downloading and mounting the chart-owned `<mc-tooltip>` elements, and mount your own tooltip element or markup in `<mc-bar-chart><dashboard-tooltip slot="tooltip"></dashboard-tooltip></mc-bar-chart>`. Slotted elements with `show(payload, theme, containerRect, config, i18n)` and `hide(target)` methods are invoked automatically alongside `mc-tooltip-show` / `mc-tooltip-hide` (`payload.target === 'item'`) and `mc-legend-tooltip-show` / `mc-legend-tooltip-hide` (`payload.target === 'legend'`).

---

## 8. Unified SVG Legend (`<mc-legend>`) & Dedicated Legend Tooltip

The unified legend serves categorical charts and heatmaps. Heatmaps default to a continuous gradient centered below the plot. Set `legend.type: 'discrete'` to color cells and legend blocks by the same value ranges. Use a named placement such as `legend.position: 'top-left'` to place the color legend directly. With a bare side such as `'left'`, `legend.align` still selects start, middle, or end. See the [Heatmap color legend](./charts/heatmap.md#heatmap-color-legend) for sizing, labels, and range tooltips.

- Choose any of the twelve perimeter positions with `legend.position` in config or `position` on a direct `<mc-legend>` child. The first word sets the side where the chart reserves space. For example, `top-left` puts a horizontal legend above the plot, and `left-top` puts a vertical legend beside the plot. A number or per-side `legend.padding` object controls the spacing.
- `@chenglou/pretext` measures every categorical legend label. Top and bottom legends wrap into rows aligned to the chosen position. Left and right legends wrap into columns aligned to the top, center, or bottom. Set `legend.wrap: false` to keep a single row or column.
- **Dedicated legend tooltip (hover + keyboard Tab)**: Hovering or Tab-focusing a legend item shows a separate singleton `<mc-tooltip class="mc-legend-tooltip">` (distinct from the chart item tooltip `.mc-tooltip`), disabled via `legend.enableTooltip: false` or `legend.tooltip: false`, and customizable via `chart.config.legend.tooltip` (`formatter`, `renderer`, `offsetX`, `offsetY`) or declarative `<mc-legend><mc-tooltip>...</mc-tooltip></mc-legend>`.
- **Style via CSS `::part()`**: `::part(legend-tooltip)`, `::part(legend-tooltip-header)`, `::part(legend-tooltip-body)`, `::part(legend-tooltip-row)`, `::part(legend-tooltip-swatch)`, `::part(legend-tooltip-label)`, `::part(legend-tooltip-value)`, `::part(legend-tooltip-badge)`.
- **Swatch sizing**: `legend.swatchGap` (default `5`, minimum `0`) sets the gap between a swatch and its label; `legend.lineSwatchWidth` (default `16`, minimum `4`) sets the width of line-style swatches. Both also reflect via `swatch-gap` / `line-swatch-width` attributes on `<mc-legend>`.

---

## 9. Unified Event System (`config.events`, `.on()` / `.off()`, & `mc-*` CustomEvents)

Every chart region is interactive and emits consistent `ChartEventPayload` objects across 13 event types (`click`, `dblclick`, `contextmenu`, `focus`, `blur`, `mouseover`, `mouseout`, `mouseenter`, `mouseleave`, `mousemove`, `pointerdown`, `pointerup`, `keydown`):

- **Data Items (`category: 'item'`)**: `barItem`, `linePoint`, `lineSeries`, `lineSlice`, `pieSlice`, `sunburstArc`, `sunburstCenter`, `heatmapCell`, `treemapTile`, `radarDot`, `radarPolygon`, `scatterPoint`, `sankeyNode`, `sankeyLink`, `gaugeArc`, `gaugeNeedle`, `funnelStage` — pass full datum, value, index, count, bounds, percentage/stack totals, and threshold state in `event.data`.
- **Axes (`target: 'axis'`, `category: 'axis'`)**: ticks, axis titles, and domain lines (`axis: 'x' | 'y' | 'radial'`, `part: 'tick' | 'title' | 'line'`, `value`, `label`, `index`, `count`).
- **Legends (`target: 'legend'`, `category: 'legend'`)**: series & marker legend entries (`id`, `label`, `color`, `index`, `count`, `kind`, `position`, `datum`).
- **Markers (`target: 'marker'`, `category: 'marker'`)**: outside marker annotations (`id`, `type`, `axis`, `value`/`from`/`to`, `matchedCount`, `matchedItems`).
- **Title & Labels (`target: 'title' | 'label'`)**: chart title and interactive labels.
- **Empty Chart Area (`target: 'canvas'`, `category: 'canvas'`)**: returns target and coordinates with `event.data === undefined`.

```js
// 1. Unified chart.config.events (global + scoped namespaces)
chart.config = {
  ...baseConfig,
  events: {
    onClick: (e) => console.log(e.target, e.data),
    item: { onClick: (e) => console.log(e.target, e.data.count, e.data.datum) },
    axis: { onClick: (e) => console.log(e.data.axis, e.data.value) },
    legend: { onMouseEnter: (e) => console.log(e.data.label) },
    canvas: { onClick: (e) => console.log(e.target, e.data) } // data === undefined
  }
};

// 2. Programmatic .on() / .off() (returns unsubscribe function)
const off = chart.on('barItem:click', (e) => console.log(e.data));
chart.on('axis:click', (e) => console.log(e.data));

// 3. Composed DOM CustomEvents
chart.addEventListener('mc-axis-click', (e) => console.log(e.detail));
chart.addEventListener('mc-click', (e) => console.log(e.detail));
chart.addEventListener('mc-event', (e) => console.log(e.detail));
```

---

## 10. Key Methods & Events

- `chart.render()` — Re-renders immediately.
- `chart.resize(width?, height?)` — Explicitly updates dimensions (especially when `autoSize: false`).
- `chart.on(eventName, handler)` / `chart.off(eventName, handler)` — Subscribe/unsubscribe to unified chart events (`'click'`, `'item:click'`, `'barItem:click'`, `'axis:click'`, `'legend:mouseenter'`, `'canvas:click'`, `'*'`).
- `chart.extendLayer(layerName, fn)` / `chart.clearLayerExtensions(layerName?)` — Register or clear imperative built-in layer extensions (returns a disposer function).
- `chart.streamLayers(delayMs?)` — Streams layers progressively, firing `mc-layer-stream` per layer and `mc-stream-complete` on finish.
- `chart.getTooltipElement()` — Returns the chart's singleton item `<mc-tooltip>` instance.
- `chart.getLegendTooltipElement()` — Returns the chart's dedicated singleton legend `<mc-tooltip>` instance.
- `chart.chartState` — Reports `'ready'`, `'loading'`, or `'empty'` synchronously. Listen for `mc-state-change` to track transitions.
- `chart.toggleZoom(force?)` / `chart.setZoomEnabled(enabled)` — Change whether zoom is enabled and return the new state. Listen for `mc-zoom-toggle` to track it.
- `chart.zoomIn(factor?)` / `chart.zoomOut(factor?)` / `chart.resetZoom()` — Scale or reset the viewport when zoom is enabled.
- Events: `mc-event`, `mc-click`, `mc-focus`, `mc-blur`, `mc-mouseover`, `mc-mouseenter`, `mc-mouseleave`, `mc-item-*`, `mc-axis-*`, `mc-legend-*`, `mc-marker-*`, `mc-title-*`, `mc-canvas-*`, `mc-zoom`, `mc-aria-focus`, `mc-item-activate`, `mc-tooltip-show`, `mc-tooltip-hide`, `mc-legend-tooltip-show`, `mc-legend-tooltip-hide`, `mc-layer-stream`, `mc-stream-complete`.

---

## 11. Customizing Zoom Controls

Enable the zoom feature at registration with `{ features: { zoom: true } }`. Set `view.showControls: true` or use `<mc-view-layer show-controls>` to display **Zoom In**, **Zoom Out**, and **Reset**. `chart.toggleZoom()` remains available for programmatic control.

- Replace a button icon with a direct chart child such as an `<svg>` or `<img>` assigned to `zoom-in-icon`, `zoom-out-icon`, or `zoom-reset-icon`. The built-in button keeps its action and accessible name. Use `aria-hidden="true"` on decorative SVGs and `alt=""` on decorative images.
- Add a direct child `<button type="button" slot="zoom-controls-extra">` to place an action after the built-in buttons. Style it as ordinary page HTML and attach a click handler that calls a chart method.
- Style the built-in wrapper with `::part(controls)` and the three buttons with `::part(zoom-button)`. Target an individual button with `::part(zoom-in)`, `::part(zoom-out)`, or `::part(zoom-reset)`.

Add this example to an HTML page served by a JavaScript bundler with `modern-charts` installed.

```html
<style>
  #zoom-example::part(controls) { gap: 6px; }
  #zoom-example::part(zoom-button) { border-radius: 6px; }
  #zoom-example::part(zoom-reset) { font-weight: 700; }
  #zoom-example > button[slot="zoom-controls-extra"] { border-radius: 6px; }
</style>

<mc-bar-chart id="zoom-example" style="height: 300px">
  <svg slot="zoom-in-icon" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 8h10M8 3v10" stroke="currentColor" stroke-width="2" />
  </svg>
  <button id="zoom-double" type="button" slot="zoom-controls-extra">Zoom 2×</button>
</mc-bar-chart>

<script type="module">
  import { registerBarChart } from 'modern-charts/bar';
  await registerBarChart({ features: { zoom: true } });

  const chart = document.querySelector('#zoom-example');
  chart.config = {
    data: [{ month: 'May', sales: 12 }, { month: 'June', sales: 18 }],
    indexBy: 'month',
    keys: ['sales'],
    view: { zoomable: true, showControls: true }
  };
  document.querySelector('#zoom-double').addEventListener('click', () => chart.zoomIn(2));
</script>
```

## 12. Demo Apps & Hosting

Standalone demo apps live in `apps/examples/` (HTML is zero-build; Angular and Next.js have their own lockfiles and are excluded from the root TS project and Sonar):

- `apps/examples/html` — zero-build plain HTML demo (scatter; config as a JS object in a module script).
- `apps/examples/angular` — Angular 22 demo (treemap; declarative `config` attribute; built with `--base-href /angular/`).
- `apps/examples/nextjs-react` — Next.js static export (sankey; server component emits the host, client `Bootstrap` imports the library; `basePath: '/next'`).

Hosting (`hosting/nginx.conf`; Docker `docker compose up --build` on port 8080) serves all four sites from one origin:

| Route | Site |
| :--- | :--- |
| `/` | Studio playground (`apps/studio`) |
| `/html/` | Plain HTML demo |
| `/angular/` | Angular demo |
| `/next/` | Next.js static export |

Slash-less `/html`, `/angular`, `/next` are 301-redirected to their trailing-slash forms, query string preserved. The GitHub Pages workflow (`.github/workflows/deploy-pages.yml`) assembles the same tree on `main` (Studio at root, demos under `/html/`, `/angular/`, `/next/`) and publishes CI-measured shields.io endpoint JSON under `/badges/{tests,bundle}.json` for the README badges.

Local development: `npm run demo:dev:{html,angular,next}` (per-demo dev servers), `npm run demo:build[:angular|:next]`, `npm run demo:serve` (Docker Compose full site on port 8080), `npm run studio:serve` (Docker Compose Studio only on port 8081).

## 13. Chart Generation from JSON (`renderChartFromJson`)

For LLM-driven or config-as-data workflows, `renderChartFromJson(input, target)` (exported from `modern-charts`) renders a chart from a plain JSON document. Callers do not register chart components themselves — the helper registers every chart's components before mounting:

```ts
import { renderChartFromJson } from 'modern-charts';

// The "type" field is required and validated against the type's data schema:
const { chart, type } = await renderChartFromJson(
  {
    type: 'bar',
    config: {
      indexBy: 'quarter',
      keys: ['sales'],
      data: [
        { quarter: 'Q1', sales: 120 },
        { quarter: 'Q2', sales: 160 }
      ]
    }
  },
  document.getElementById('host')!
);
```

`input` accepts an object or a JSON string. Document shape: `{ type: ChartJsonType, config?: Record<string, any> }` — `config` is the usual `chart.config` object. **`type` is required**: a document without it throws `Missing required "type" field. Set it to one of: …` (with all 18 valid types listed) rather than guessing a chart type, and an unrecognized value throws `Unknown chart type`. `validateChartJsonConfig(type, config)` (also exported) checks the data against the documented schema and reports concrete mismatches (e.g. sankey links referencing unknown node ids, scatter points with a non-numeric `x`).

Notes: event hookup fields (`config.events`) are ignored — JSON cannot carry callbacks, so strings there are never interpreted; when the document supplies no `width`/`height`/`autoSize`, a 640×400 default size is applied; the resolved result exposes `{ chart, type }`.
