import { guideInstructionTitle } from './guide-instructions';
import { createCodeBlock } from './shared';

const layersPipelineAnimation = new URL(
  './assets/layers-pipeline-overview.webp',
  import.meta.url
).href;
const layersPipelinePoster = new URL(
  './assets/layers-pipeline-overview-poster.webp',
  import.meta.url
).href;

interface ChartLayerKeyRow {
  chart: string;
  tag: string;
  defaultKeys: readonly string[];
  optionalKeys?: readonly { key: string; note: string }[];
  itemTypes: string;
}

const BUILT_IN_LAYER_KEYS: readonly ChartLayerKeyRow[] = [
  {
    chart: 'Bar',
    tag: 'mc-bar-chart',
    defaultKeys: ['grid', 'axes', 'bars', 'markers', 'labels', 'legends'],
    optionalKeys: [{ key: 'outerLabels', note: 'optional in layers[]' }],
    itemTypes: '<code>bars</code>: ComputedBarItemModel · <code>labels</code>: BarLabelLayerItem · <code>outerLabels</code>: ComputedBarOuterLabelModel'
  },
  {
    chart: 'Candlestick',
    tag: 'mc-candlestick-chart',
    defaultKeys: ['grid', 'axes', 'candles', 'markers', 'legends'],
    itemTypes: '<code>candles</code>: ComputedCandlestickItemModel'
  },
  {
    chart: 'Line',
    tag: 'mc-line-chart',
    defaultKeys: ['grid', 'markers', 'axes', 'areas', 'lines', 'points', 'pointLabels', 'slices', 'legends'],
    itemTypes: '<code>areas</code> / <code>lines</code>: ComputedLineSeriesModel · <code>points</code> / <code>pointLabels</code>: ComputedLinePointModel · <code>slices</code>: LineSliceLayerItem'
  },
  {
    chart: 'Pie',
    tag: 'mc-pie-chart',
    defaultKeys: ['arcs', 'arcLabels', 'arcLinkLabels', 'center', 'legends'],
    itemTypes: '<code>arcs</code> / <code>arcLabels</code>: ComputedPieArcModel · <code>arcLinkLabels</code>: PieArcLinkLabelLayerItem · <code>center</code>: PieCenterLayerItem'
  },
  {
    chart: 'Scatter',
    tag: 'mc-scatter-chart',
    defaultKeys: ['grid', 'markers', 'axes', 'trendline', 'nodes', 'labels', 'legends'],
    itemTypes: '<code>nodes</code> / <code>labels</code>: ComputedScatterNodeModel · <code>trendline</code>: ScatterTrendlineLayerItem'
  },
  {
    chart: 'Heatmap',
    tag: 'mc-heatmap-chart',
    defaultKeys: ['axes', 'cells', 'labels', 'legends'],
    optionalKeys: [{ key: 'markers', note: 'auto-inserted when markers set' }],
    itemTypes: '<code>cells</code> / <code>labels</code>: ComputedHeatmapCellModel · <code>legends</code>: HeatmapLegendLayerItem'
  },
  {
    chart: 'Radar',
    tag: 'mc-radar-chart',
    defaultKeys: ['grid', 'axes', 'layers', 'dots', 'labels', 'legends'],
    itemTypes: '<code>layers</code> (polygons): ComputedRadarSeriesModel · <code>dots</code> / <code>labels</code>: ComputedRadarPointModel'
  },
  {
    chart: 'Gauge',
    tag: 'mc-gauge-chart',
    defaultKeys: ['track', 'bands', 'valueArc', 'ticks', 'needle', 'center', 'legends'],
    itemTypes: '<code>track</code> / <code>valueArc</code> / <code>needle</code>: ComputedGaugeSeriesModel · <code>bands</code>: ComputedGaugeBandModel · <code>ticks</code>: GaugeTickLayerItem'
  },
  {
    chart: 'Sankey',
    tag: 'mc-sankey-chart',
    defaultKeys: ['links', 'nodes', 'labels', 'legends'],
    itemTypes: '<code>links</code>: ComputedSankeyLinkModel · <code>nodes</code> / <code>labels</code>: ComputedSankeyNodeModel'
  },
  {
    chart: 'Chord',
    tag: 'mc-chord-chart',
    defaultKeys: ['ribbons', 'arcs', 'labels', 'legends'],
    itemTypes: '<code>ribbons</code>: ComputedChordRibbonModel · <code>arcs</code> / <code>labels</code>: ComputedChordArcModel'
  },
  {
    chart: 'Treemap',
    tag: 'mc-treemap-chart',
    defaultKeys: ['tiles', 'labels', 'legends'],
    itemTypes: '<code>tiles</code> / <code>labels</code>: TreemapTileLayerItem (<code>kind: \'leaf\' | \'parent\'</code>)'
  },
  {
    chart: 'Tree',
    tag: 'mc-tree-chart',
    defaultKeys: ['links', 'nodes', 'labels', 'legends'],
    itemTypes: '<code>links</code>: ComputedTreeLinkModel · <code>nodes</code> / <code>labels</code>: ComputedTreeNodeModel'
  },
  {
    chart: 'Circle Packing',
    tag: 'mc-circle-packing-chart',
    defaultKeys: ['circles', 'labels', 'legends'],
    itemTypes: '<code>circles</code> / <code>labels</code>: ComputedCirclePackingNodeModel'
  },
  {
    chart: 'Sunburst',
    tag: 'mc-sunburst-chart',
    defaultKeys: ['arcs', 'labels', 'center', 'legends'],
    itemTypes: '<code>arcs</code> / <code>labels</code>: ComputedSunburstArcModel · <code>center</code>: SunburstCenterLayerItem'
  },
  {
    chart: 'Funnel',
    tag: 'mc-funnel-chart',
    defaultKeys: ['stages', 'labels', 'legends'],
    itemTypes: '<code>stages</code> / <code>labels</code>: ComputedFunnelStageModel'
  },
  {
    chart: 'Bump',
    tag: 'mc-bump-chart',
    defaultKeys: ['grid', 'axes', 'lines', 'points', 'labels', 'legends'],
    itemTypes: '<code>lines</code>: ComputedBumpSeriesModel · <code>points</code>: ComputedBumpPointModel · <code>labels</code>: BumpLabelLayerItem'
  },
  {
    chart: 'Box Plot',
    tag: 'mc-boxplot-chart',
    defaultKeys: ['grid', 'axes', 'boxes', 'outliers', 'markers', 'labels', 'legends'],
    itemTypes: '<code>boxes</code> / <code>labels</code>: ComputedBoxplotItemModel · <code>outliers</code>: ComputedBoxplotOutlierModel'
  },
  {
    chart: 'Radial Bar',
    tag: 'mc-radial-bar-chart',
    defaultKeys: ['grid', 'tracks', 'bars', 'labels', 'legends'],
    itemTypes: '<code>grid</code>: RadialBarGridModel · <code>tracks</code>: ComputedRadialBarTrackModel · <code>bars</code>: ComputedRadialBarArcModel · <code>labels</code>: ComputedRadialBarLabelModel'
  }
];

function renderKeyChips(
  keys: readonly string[],
  optional?: readonly { key: string; note: string }[]
): string {
  const defaults = keys.map((k) => `<span class="layers-key-chip" translate="no">${k}</span>`);
  const extras = (optional ?? []).map(
    ({ key, note }) =>
      `<span class="layers-key-chip layers-key-chip--optional" title="${note}" translate="no">${key}*</span>`
  );
  return `<div class="layers-key-list">${[...defaults, ...extras].join('')}</div>`;
}

export function createPipelineConceptCard(): HTMLElement {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.innerHTML = `
    <div class="auto-size-split-grid auto-size-split-grid--media-wide" style="margin-bottom: 16px;">
      <div class="auto-size-copy-stack">
        <h2 class="panel-title">How the Layer Pipeline Works</h2>
        <p class="guide-prose">
          Every chart renders a sequence of named SVG <code>&lt;g class="mc-layer"&gt;</code> groups from back to front—later layers paint over earlier ones.
          All built-in layers, extensions, and custom layers share the same computed dimensions, scales (<code>ctx.xScale</code> / <code>ctx.yScale</code>), theme, localization (<code>ctx.i18n</code>), and Pretext label engine.
        </p>
        <p class="guide-prose">
          Toggle built-in layers on or off, reorder custom overlays behind or above data marks, or attach <code>layerExtensions</code> to decorate existing marks without giving up built-in transitions, tooltips, or keyboard focus.
        </p>
      </div>
      <figure class="auto-size-figure auto-size-card">
        <a href="${layersPipelineAnimation}" target="_blank" rel="noopener">
          <picture>
            <source srcset="${layersPipelinePoster}" type="image/webp" media="(prefers-reduced-motion: reduce)" />
            <img
              src="${layersPipelineAnimation}"
              width="800"
              height="445"
              loading="lazy"
              alt="Animated overview of the composable layer pipeline: starting with marks only (grid and axes off), enabling grid and axes behind data, inserting a custom Target SLO reference band behind the line, appending a Peak 184 ms callout badge on top, decorating built-in points with green halo rings via layerExtensions, and toggling the grid layer back off at runtime."
            />
          </picture>
        </a>
        <figcaption class="guide-prose">
          <strong>Back-to-front layer composition in action.</strong> Watch <code>config.layers</code> stack built-in chrome,
          data marks, custom overlays behind or above data, and <code>layerExtensions</code> halos without replacing built-in marks.
          Users with <code>prefers-reduced-motion: reduce</code> see a static frame.
        </figcaption>
      </figure>
    </div>
    <div class="guide-pillars-grid">
      <div class="guide-pillar-card">
        <h3>Extend a built-in layer</h3>
        <p>Pass <code>config.layerExtensions</code> (or call <code>chart.extendLayer(key, fn)</code>) to decorate existing marks in place using typed <code>ctx.items</code>. Default z-order, keyed transitions, tooltips, keyboard focus, and selection remain intact.</p>
      </div>
      <div class="guide-pillar-card">
        <h3>Replace a built-in layer</h3>
        <p>Put a custom renderer or <code>&lt;mc-custom-layer&gt;</code> in a built-in key’s slot inside <code>config.layers</code> when you want completely different geometry for that stage (such as a custom grid or custom marks).</p>
      </div>
      <div class="guide-pillar-card">
        <h3>Add a custom layer</h3>
        <p>Insert a function or <code>{ name, render }</code> object before or after any built-in key in <code>config.layers</code> to draw chart-level annotations like reference bands, peak callouts, or threshold alerts at an exact z-index.</p>
      </div>
      <div class="guide-pillar-card">
        <h3>Declarative HTML &amp; streaming</h3>
        <p>Compose <code>&lt;mc-chart-layer&gt;</code> and <code>&lt;mc-custom-layer&gt;</code> children in HTML, or append layer fragments progressively as they arrive from a server or AI tool.</p>
      </div>
    </div>
  `;
  return section;
}

export function createBuiltInLayerKeysCard(): HTMLElement {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  const rowsHtml = BUILT_IN_LAYER_KEYS.map(
    (row) => `
      <tr>
        <th scope="row">${row.chart}<br><span translate="no" style="font-weight:500;color:var(--text-muted);font-size:0.75rem;">&lt;${row.tag}&gt;</span></th>
        <td>${renderKeyChips(row.defaultKeys, row.optionalKeys)}</td>
        <td translate="no">${row.itemTypes}</td>
      </tr>`
  ).join('');

  section.innerHTML = `
    <h2 class="panel-title">Built-in Layer Keys by Chart</h2>
    <p class="guide-prose">
      Use any built-in layer key below in <code>chart.config.layers</code>, <code>chart.config.layerExtensions</code>, <code>chart.extendLayer(key, fn)</code>, or <code>&lt;mc-chart-layer name="…"&gt;</code>.
      Keys are listed in each chart’s default back-to-front paint order.
    </p>
    <div tabindex="0" role="region" aria-labelledby="layers-keys-table-caption" class="guide-table-wrap layers-table-wrap">
      <table class="guide-table layers-table" style="--label-2: 'Built-in Layer Keys (Back → Front)'; --label-3: 'Primary ctx.items Types';">
        <caption id="layers-keys-table-caption">Built-in layer keys by chart (all 16 charts)</caption>
        <thead>
          <tr>
            <th scope="col">Chart</th>
            <th scope="col">Built-in Layer Keys (Back → Front)</th>
            <th scope="col">Primary <code>ctx.items</code> Types</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
    <ul class="layers-note-list">
      <li><strong>Shared keys:</strong> Cartesian <code>grid</code> yields <code>CartesianGridLineItem</code>, Cartesian <code>axes</code> yields <code>CartesianAxisTickItem</code>, <code>markers</code> yields <code>ResolvedMarker</code>, and standard <code>legends</code> yields <code>LegendItem</code>.</li>
      <li><strong>Starred keys (*):</strong> On Bar, <code>outerLabels*</code> is an optional built-in layer—when <code>config.layers</code> is omitted, enabled outer labels render inside <code>labels</code>; when <code>config.layers</code> is set explicitly, include or omit <code>'outerLabels'</code> to show or hide them independently. On Heatmap, <code>markers*</code> is auto-inserted when <code>config.markers</code> / <code>&lt;mc-marker&gt;</code> is configured (for column/row lines, cell pins, and cell thresholds). Non-Cartesian charts (Pie, Radar, Gauge, Sankey, Chord, Treemap, Tree, Circle Packing, Sunburst, Funnel) do not have a <code>markers</code> layer.</li>
      <li><strong>Radar polygons key:</strong> Radar’s polygon layer key is <code>layers</code> (not <code>polygons</code>), matching Nivo’s naming convention.</li>
    </ul>
  `;
  return section;
}

export function createContextApiReferenceCard(): HTMLElement {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.innerHTML = `
    <h2 class="panel-title">Context API Reference</h2>
    <p class="guide-prose">
      Every custom layer renderer receives a <code>ChartRenderContext</code>. Built-in layer extensions receive a <code>BuiltInLayerExtensionContext</code>, which adds <code>ctx.layerName</code> and typed <code>ctx.items</code>.
    </p>
    <div tabindex="0" role="region" aria-labelledby="layers-ext-ctx-caption" class="guide-table-wrap layers-table-wrap">
      <table class="guide-table layers-table" style="--label-2: 'Type'; --label-3: 'Description';">
        <caption id="layers-ext-ctx-caption">BuiltInLayerExtensionContext &amp; RenderedLayerItem fields</caption>
        <thead>
          <tr>
            <th scope="col">Field</th>
            <th scope="col">Type</th>
            <th scope="col">Description</th>
          </tr>
        </thead>
        <tbody>
          <tr><th scope="row"><code>ctx.layerName</code></th><td><code>string</code></td><td>The built-in layer key currently being extended (for example <code>'bars'</code>, <code>'arcs'</code>, or <code>'markers'</code>).</td></tr>
          <tr><th scope="row"><code>ctx.items</code></th><td><code>readonly RenderedLayerItem&lt;TItem&gt;[]</code></td><td>Active computed items paired 1:1 with their rendered SVG marks. Exiting transition ghosts are excluded automatically.</td></tr>
          <tr><th scope="row"><code>entry.item</code></th><td><code>TItem</code></td><td>Strongly typed computed model item (for example <code>ComputedBarItemModel</code> on <code>MCBarChart</code>’s <code>bars</code> layer).</td></tr>
          <tr><th scope="row"><code>entry.mark</code></th><td><code>SVGElement</code></td><td>Primary rendered SVG mark element (also the ARIA, tooltip, event, and selection host). Mutate visual attributes here.</td></tr>
          <tr><th scope="row"><code>entry.group</code></th><td><code>SVGGElement</code></td><td>Wrapper <code>&lt;g&gt;</code> owning keyed transition transforms for joined layers (or containing <code>&lt;g&gt;</code> otherwise). Sibling SVG nodes appended here animate with the item.</td></tr>
          <tr><th scope="row"><code>entry.index</code></th><td><code>number</code></td><td>Zero-based position within <code>ctx.items</code> for this render pass.</td></tr>
        </tbody>
      </table>
    </div>
    <div tabindex="0" role="region" aria-labelledby="layers-ctx-table-caption" class="guide-table-wrap layers-table-wrap">
      <table class="guide-table layers-table" style="--label-2: 'Type'; --label-3: 'Description';">
        <caption id="layers-ctx-table-caption">ChartRenderContext properties and helper methods</caption>
        <thead>
          <tr>
            <th scope="col">Property</th>
            <th scope="col">Type</th>
            <th scope="col">Description</th>
          </tr>
        </thead>
        <tbody>
          <tr><th scope="row"><code>ctx.data</code></th><td><code>TData</code></td><td>Current dataset bound to the chart.</td></tr>
          <tr><th scope="row"><code>ctx.xScale</code> / <code>ctx.yScale</code></th><td>D3 Scale</td><td>Computed X/Y scales mapping domain values to inner plot pixels.</td></tr>
          <tr><th scope="row"><code>ctx.colorScale</code></th><td><code>(key) =&gt; string</code></td><td>Active ordinal color scale derived from the chart’s theme and palette.</td></tr>
          <tr><th scope="row"><code>ctx.innerWidth</code> / <code>ctx.innerHeight</code></th><td><code>number</code></td><td>Drawable plot area dimensions inside chart margins.</td></tr>
          <tr><th scope="row"><code>ctx.theme</code> / <code>ctx.i18n</code></th><td><code>ChartTheme</code> / <code>ChartI18n</code></td><td>Active theme colors/typography and locale-aware number, date, and percent formatters.</td></tr>
          <tr><th scope="row"><code>ctx.d3</code></th><td><code>typeof d3</code></td><td>Bundled D3 namespace for selections, shape generators, and statistics.</td></tr>
          <tr><th scope="row"><code>ctx.layerGroup</code></th><td><code>SVGGElement</code></td><td>Dedicated SVG <code>&lt;g&gt;</code> container for the current custom or extended built-in layer.</td></tr>
          <tr><th scope="row"><code>ctx.renderLabel()</code> / <code>ctx.measureText()</code></th><td>Function</td><td>Pretext-powered zero-reflow text measurement and SVG/HTML label rendering.</td></tr>
          <tr><th scope="row"><code>ctx.markers</code> / <code>ctx.thresholds</code></th><td><code>ResolvedMarker[]</code> / <code>ThresholdContextInfo</code></td><td>Resolved markers and matched items with pixel positions and threshold styles.</td></tr>
          <tr><th scope="row"><code>ctx.registerEventTarget()</code> / <code>ctx.decorateAriaItem()</code></th><td>Function</td><td>Wire custom SVG elements into unified chart events, keyboard focus, and screen-reader metadata.</td></tr>
          <tr><th scope="row"><code>ctx.showTooltip()</code> / <code>ctx.hideTooltip()</code></th><td>Function</td><td>Show or hide the chart’s styled floating tooltip at pointer coordinates.</td></tr>
          <tr><th scope="row"><code>ctx.resolveFill()</code> / <code>ctx.resolveDefUrl()</code></th><td>Function</td><td>Resolve configured SVG patterns/gradients into chart-scoped <code>url(#…)</code> references.</td></tr>
        </tbody>
      </table>
    </div>
  `;
  return section;
}

export function createRuntimeLayerControlCard(): HTMLElement {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.innerHTML = `
    <h2 class="panel-title">Inspecting &amp; Mutating Active Layers at Runtime</h2>
    <ul class="layers-note-list">
      <li><code>chart.defaultLayers</code> — returns the chart’s built-in default layer keys in paint order.</li>
      <li><code>chart.getActiveLayers()</code> — returns the resolved sequence of layer names currently painted (including custom layers and auto-inserted <code>markers</code>).</li>
      <li><code>chart.appendLayer(layer)</code> / <code>chart.removeLayer(name)</code> — add or remove a layer dynamically and re-render.</li>
      <li><strong>Explicit layers vs. auto-inserted markers:</strong> On Heatmap, leaving <code>config.layers</code> unset and adding <code>config.markers</code> automatically inserts <code>'markers'</code> before <code>'labels'</code> / <code>'legends'</code>. Once you pass an explicit <code>config.layers</code> array (on Bar, Line, Scatter, or Heatmap), include <code>'markers'</code> wherever you want markers to sit in the stack.</li>
    </ul>
  `;
  section.append(
    createCodeBlock(
      `// Inspect default vs. active layer keys at runtime
console.log(chart.defaultLayers);    // ['grid', 'axes', 'bars', 'markers', 'labels', 'legends']
console.log(chart.getActiveLayers());

// Append a custom annotation layer on top, or remove a built-in layer
chart.appendLayer({ name: 'badge', render: (ctx) => { /* ... */ } });
chart.removeLayer('grid');`,
      'Runtime Layer Inspection & Mutation'
    )
  );
  return section;
}

export function createReplacementTradeoffsCard(): HTMLElement {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.innerHTML = `
    <h2 class="panel-title">Replacement Rules &amp; Trade-offs</h2>
    <p class="guide-prose">
      Replacing a built-in key in <code>chart.config.layers</code> skips that built-in renderer completely and gives you a blank <code>ctx.layerGroup</code> in that exact z-order slot.
    </p>
    <ul class="layers-note-list">
      <li><strong>Best for structural layers:</strong> Replacing <code>grid</code>, <code>axes</code>, <code>center</code>, or <code>trendline</code> is clean and low-risk because those layers have minimal per-item interaction state.</li>
      <li><strong>Replacing interactive data layers:</strong> If you replace <code>bars</code>, <code>arcs</code>, or <code>nodes</code>, the chart no longer runs keyed <code>joinChartItems</code> transitions, ARIA decoration, hover tooltips, or selection for those marks unless your renderer wires them via <code>ctx.decorateAriaItem()</code>, <code>ctx.registerEventTarget()</code>, and <code>ctx.showTooltip()</code>.</li>
      <li><strong>Rule of thumb:</strong> If you only want to add outlines, badges, patterns, or conditional styling to existing marks, use the <strong>Extend Built-in Layers</strong> use case instead.</li>
    </ul>
  `;
  return section;
}

export function createCustomOverlayModesCard(): HTMLElement {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.innerHTML = `
    <h2 class="panel-title">Custom Layer Return Modes &amp; Relative Ordering</h2>
    <p class="guide-prose">
      A custom layer callback can produce SVG in three ways, and declarative <code>&lt;mc-custom-layer&gt;</code> elements can position themselves relative to any built-in layer key without replacing the full <code>layers</code> array:
    </p>
    <ul class="layers-note-list">
      <li>${guideInstructionTitle(['Way', 1], `<strong>Mutate layerGroup directly:</strong> Append SVG nodes or call <code>ctx.renderLabel(ctx.layerGroup, descriptor)</code> and return <code>void</code>.`)}</li>
      <li>${guideInstructionTitle(['Way', 2], `<strong>Return an SVGElement:</strong> Build a detached <code>&lt;g&gt;</code> (for example with D3 or <code>document.createElementNS</code>) and return it; the chart appends it to <code>ctx.layerGroup</code>.`)}</li>
      <li>${guideInstructionTitle(['Way', 3], `<strong>Return an SVG markup string:</strong> Return trusted SVG markup (avoid interpolating untrusted user text) to populate <code>ctx.layerGroup.innerHTML</code>.`)}</li>
      <li><strong>Declarative relative ordering:</strong> Add <code>order="before:bars"</code> or <code>order="after:bars"</code> on <code>&lt;mc-custom-layer&gt;</code> to splice it before or after a named layer while keeping the chart’s default stack intact.</li>
    </ul>
  `;
  section.append(
    createCodeBlock(
      `<mc-bar-chart id="ordered-overlay" auto-size style="height: 360px">
  <!-- Splices right behind the built-in bars layer without repeating defaultLayers -->
  <mc-custom-layer name="target-band" order="before:bars">
    <template>
      <line data-y="75" data-x1="0%" data-x2="100%" stroke="#6366f1" stroke-dasharray="6 4"></line>
    </template>
  </mc-custom-layer>
</mc-bar-chart>`,
      'Relative Declarative Layer Ordering (order="before:|after:")'
    )
  );
  return section;
}

export function createDeclarativeHtmlReferenceCard(): HTMLElement {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.innerHTML = `
    <h2 class="panel-title">Declarative Coordinate Attributes &amp; Programmatic Streaming</h2>
    <p class="guide-prose">
      Inside <code>&lt;mc-custom-layer&gt;&lt;template&gt;…&lt;/template&gt;&lt;/mc-custom-layer&gt;</code>, data attributes resolve automatically against the chart’s computed plot scales and dimensions:
    </p>
    <div tabindex="0" role="region" aria-labelledby="layers-html-attrs-caption" class="guide-table-wrap layers-table-wrap">
      <table class="guide-table layers-table" style="--label-2: 'Resolves To'; --label-3: 'Notes';">
        <caption id="layers-html-attrs-caption">Declarative &lt;mc-custom-layer&gt; coordinate attributes</caption>
        <thead>
          <tr>
            <th scope="col">Attribute</th>
            <th scope="col">Resolves To</th>
            <th scope="col">Notes</th>
          </tr>
        </thead>
        <tbody>
          <tr><th scope="row"><code>data-x</code> / <code>data-y</code></th><td><code>x</code>/<code>y</code> (and <code>cx</code>/<code>cy</code> on <code>&lt;circle&gt;</code>, <code>y1</code>/<code>y2</code> on <code>&lt;line&gt;</code>)</td><td>Maps domain values through <code>xScale</code>/<code>yScale</code> (centering band scales) or percentages like <code>50%</code> / <code>98%</code>.</td></tr>
          <tr><th scope="row"><code>data-x1</code> / <code>data-x2</code></th><td><code>x1</code> / <code>x2</code></td><td>Span full plot width with <code>data-x1="0%" data-x2="100%"</code> or domain values.</td></tr>
          <tr><th scope="row"><code>data-y1</code> / <code>data-y2</code></th><td><code>y1</code> / <code>y2</code></td><td>Span plot height with percentages or Y-scale domain values.</td></tr>
          <tr><th scope="row"><code>&lt;mc-label&gt;</code></th><td>Pretext-measured SVG or HTML label</td><td>Supports <code>text</code>, <code>data-x</code>, <code>data-y</code>, <code>anchor</code>, <code>color</code>, <code>bg-color</code>, <code>padding</code>, and <code>border-radius</code>.</td></tr>
          <tr><th scope="row"><code>order="before:key|after:key"</code></th><td>Relative layer insertion</td><td>Inserts the custom HTML layer before or after any named layer without overriding <code>defaultLayers</code>.</td></tr>
        </tbody>
      </table>
    </div>
  `;
  section.append(
    createCodeBlock(
      `// Programmatic progressive reveal from JavaScript (fires mc-layer-rendered per layer)
await chart.streamLayers(['grid', 'axes', 'bars', 'markers', 'labels'], 300);`,
      'Programmatic Layer Streaming'
    )
  );
  return section;
}
