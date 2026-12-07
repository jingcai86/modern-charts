type StandardEventRow = [type: string, handler: string, trigger: string];

const STANDARD_EVENTS: readonly StandardEventRow[] = [
  ['click', 'onClick', 'Primary pointer click on any chart target or empty canvas'],
  ['dblclick', 'onDoubleClick', 'Double-click on any chart target or empty canvas'],
  ['contextmenu', 'onContextMenu', 'Right-click / context menu trigger on a chart target or canvas'],
  ['pointerdown', 'onPointerDown', 'Pointer button pressed down (mouse, touch, or pen)'],
  ['pointerup', 'onPointerUp', 'Pointer button released on a chart target or canvas'],
  ['mouseenter', 'onMouseEnter', 'Pointer enters a target (fires once on target change; no bubbling noise)'],
  ['mouseleave', 'onMouseLeave', 'Pointer leaves a target or exits the chart SVG'],
  ['mouseover', 'onMouseOver', 'Pointer moves onto a target (fires with target transition)'],
  ['mouseout', 'onMouseOut', 'Pointer moves off a target'],
  ['mousemove', 'onMouseMove', 'Continuous pointer movement across a target or canvas (includes chartX / chartY)'],
  ['focus', 'onFocus', 'Keyboard focus lands on a focusable item, legend, or interactive label'],
  ['blur', 'onBlur', 'Keyboard focus leaves a focused chart target'],
  ['keydown', 'onKeyDown', 'Key pressed while focus is inside the chart (arrows, Enter, Space, Escape, etc.)']
];

type ChartEventSupportRow = [chart: string, itemTargets: string, structuralTargets: string, supportedEvents: string];

const CARTESIAN_TARGETS = '<code>axis</code> (X/Y line, ticks, titles), <code>legend</code>, <code>marker</code>, <code>title</code>, <code>canvas</code>';
const SHARED_TARGETS = '<code>legend</code>, <code>title</code>, <code>canvas</code>';

const CHART_EVENT_MATRIX: readonly ChartEventSupportRow[] = [
  [
    'Bar',
    '<code>barItem</code> (each bar)',
    '<code>axis</code> (X/Y line, ticks, titles), <code>legend</code>, <code>marker</code> (annotation pill), <code>title</code>, <code>canvas</code>',
    'All 13 standard events on <code>barItem</code> (focusable, selectable, tooltips); pointer/click/hover on <code>axis</code>, <code>legend</code>, <code>marker</code>, <code>title</code>, <code>canvas</code>'
  ],
  [
    'Candlestick',
    '<code>candlestickItem</code> (OHLC wick &amp; body)',
    CARTESIAN_TARGETS,
    'All 13 standard events + focus/selection/OHLC tooltip on <code>candlestickItem</code>; pointer/click/hover on <code>axis</code>, <code>legend</code>, <code>marker</code>, <code>title</code>, <code>canvas</code>'
  ],
  [
    'Line',
    '<code>linePoint</code> (points), <code>lineSeries</code> (paths/areas), <code>lineSlice</code> (hover slice bands)',
    CARTESIAN_TARGETS,
    'All 13 standard events + focus/selection/tooltip on <code>linePoint</code>; pointer/click/hover on <code>lineSeries</code>, <code>lineSlice</code>, <code>axis</code>, <code>legend</code>, <code>marker</code>, <code>title</code>, <code>canvas</code>'
  ],
  [
    'Pie',
    '<code>pieSlice</code> (each slice / donut arc)',
    '<code>label</code> (<code>arc-link</code> callout labels), <code>legend</code>, <code>title</code>, <code>canvas</code>',
    'All 13 standard events + focus/selection/tooltip on <code>pieSlice</code>; pointer/click/hover on <code>label</code>, <code>legend</code>, <code>title</code>, <code>canvas</code> (inner <code>arcLabels</code> pass hover through to <code>pieSlice</code>)'
  ],
  [
    'Scatter',
    '<code>scatterPoint</code> (each symbol node)',
    CARTESIAN_TARGETS,
    'All 13 standard events + focus/selection/tooltip on <code>scatterPoint</code>; pointer/click/hover on <code>axis</code>, <code>legend</code>, <code>marker</code>, <code>title</code>, <code>canvas</code>'
  ],
  [
    'Heatmap',
    '<code>heatmapCell</code> (each matrix cell)',
    '<code>axis</code> (row/col ticks &amp; titles), <code>legend</code> (continuous or discrete), <code>marker</code>, <code>title</code>, <code>canvas</code>',
    'All 13 standard events + focus/selection/tooltip on <code>heatmapCell</code>; pointer/click/hover on <code>axis</code>, <code>legend</code>, <code>marker</code>, <code>title</code>, <code>canvas</code>'
  ],
  [
    'Radar',
    '<code>radarDot</code> (vertex dots), <code>radarPolygon</code> (series polygons)',
    '<code>axis</code> (radial spoke labels), <code>legend</code>, <code>title</code>, <code>canvas</code>',
    'All 13 standard events + focus/selection/tooltip on <code>radarDot</code>; pointer/click/hover/tooltip on <code>radarPolygon</code>; pointer/click/hover on <code>axis</code>, <code>legend</code>, <code>title</code>, <code>canvas</code>'
  ],
  [
    'Gauge',
    '<code>gaugeArc</code> (value arc), <code>gaugeNeedle</code> (pointer needle)',
    '<code>axis</code> (major tick labels), <code>legend</code>, <code>title</code>, <code>canvas</code>',
    'All 13 standard events + focus/selection/tooltip on <code>gaugeArc</code>; pointer/click/hover/tooltip on <code>gaugeNeedle</code>; pointer/click/hover on <code>axis</code>, <code>legend</code>, <code>title</code>, <code>canvas</code>'
  ],
  [
    'Sankey',
    '<code>sankeyNode</code> (node rects), <code>sankeyLink</code> (flow ribbons)',
    SHARED_TARGETS,
    'All 13 standard events + focus/selection/tooltip on both <code>sankeyNode</code> and <code>sankeyLink</code>; pointer/click/hover on <code>legend</code>, <code>title</code>, <code>canvas</code>'
  ],
  [
    'Chord',
    '<code>chordArc</code> (category arcs), <code>chordRibbon</code> (flow ribbons)',
    SHARED_TARGETS,
    'All 13 standard events + focus/selection/tooltip on both <code>chordArc</code> and <code>chordRibbon</code>; pointer/click/hover on <code>legend</code>, <code>title</code>, <code>canvas</code>'
  ],
  [
    'Treemap',
    '<code>treemapTile</code> (leaf tiles)',
    SHARED_TARGETS,
    'All 13 standard events + focus/selection/tooltip on <code>treemapTile</code>; pointer/click/hover on <code>legend</code>, <code>title</code>, <code>canvas</code>'
  ],
  [
    'Tree',
    '<code>treeNode</code> (branch and leaf nodes), <code>treeLink</code> (parent-child edges)',
    SHARED_TARGETS,
    'All 13 standard events + focus/selection/tooltip on <code>treeNode</code> (click/Enter toggles expand/collapse); hover/click/tooltip on <code>treeLink</code>, <code>legend</code>, <code>title</code>, <code>canvas</code>'
  ],
  [
    'Circle Packing',
    '<code>circlePackingNode</code> (group &amp; leaf circles)',
    SHARED_TARGETS,
    'All 13 standard events + focus/selection/tooltip on <code>circlePackingNode</code> (clicking groups zooms in; clicking focused group or backdrop zooms out); pointer/click/hover on <code>legend</code>, <code>title</code>, <code>canvas</code>'
  ],
  [
    'Sunburst',
    '<code>sunburstArc</code> (hierarchy wedges), <code>sunburstCenter</code> (center drill-up disc)',
    SHARED_TARGETS,
    'All 13 standard events + focus/selection/tooltip on <code>sunburstArc</code>; pointer/click/hover on <code>sunburstCenter</code> (triggers drill-up), <code>legend</code>, <code>title</code>, <code>canvas</code>'
  ],
  [
    'Funnel',
    '<code>funnelStage</code> (ordered stage segments)',
    SHARED_TARGETS,
    'All 13 standard events + focus/selection/tooltip on <code>funnelStage</code>; pointer/click/hover on <code>legend</code>, <code>title</code>, <code>canvas</code>'
  ],
  [
    'Bump',
    '<code>bumpPoint</code> (rank point markers), <code>bumpSeries</code> (rank trajectory curves)',
    '<code>axis</code> (X/Y line, ticks, titles), <code>legend</code>, <code>title</code>, <code>canvas</code>',
    'All 13 standard events + focus/selection/tooltip on <code>bumpPoint</code>; pointer/click/hover/tooltip on <code>bumpSeries</code>; pointer/click/hover on <code>axis</code>, <code>legend</code>, <code>title</code>, <code>canvas</code>'
  ],
  [
    'Box Plot',
    '<code>boxplotBox</code> (whisker, IQR box &amp; median), <code>boxplotOutlier</code> (outlier points)',
    CARTESIAN_TARGETS,
    'All 13 standard events + focus/selection/distribution tooltip on <code>boxplotBox</code> and <code>boxplotOutlier</code>; pointer/click/hover on <code>axis</code>, <code>legend</code>, <code>marker</code>, <code>title</code>, <code>canvas</code>'
  ],
  [
    'Radial Bar',
    '<code>radialBarArc</code> (concentric ring bar segments)',
    '<code>axis</code> (outer circular value ticks), <code>legend</code>, <code>title</code>, <code>canvas</code>',
    'All 13 standard events + focus/selection/tooltip on <code>radialBarArc</code>; interactive hover/toggle on <code>legend</code>; pointer/click/hover on <code>axis</code>, <code>title</code>, <code>canvas</code>'
  ]
];

type SpecialEventRow = [name: string, targets: string, payload: string];

const SPECIAL_EVENTS: readonly SpecialEventRow[] = [
  [
    '<code>mc-tooltip-show</code> / <code>mc-tooltip-hide</code>',
    ': data items (<code>barItem</code>, <code>candlestickItem</code>, <code>linePoint</code>/<code>lineSlice</code>, <code>pieSlice</code>, <code>scatterPoint</code>, <code>heatmapCell</code>, <code>radarDot</code>/<code>radarPolygon</code>, <code>gaugeArc</code>/<code>gaugeNeedle</code>, <code>sankeyNode</code>/<code>sankeyLink</code>, <code>chordArc</code>/<code>chordRibbon</code>, <code>treemapTile</code>, <code>treeNode</code>/<code>treeLink</code>, <code>circlePackingNode</code>, <code>sunburstArc</code>, <code>funnelStage</code>, <code>bumpPoint</code>/<code>bumpSeries</code>, <code>boxplotBox</code>/<code>boxplotOutlier</code>, <code>radialBarArc</code>), truncated labels, and marker annotations (Bar, Candlestick, Box Plot, Line, Scatter, Heatmap)',
    '<code>TooltipPayload</code> (<code>chartType</code>, <code>seriesId</code>, <code>category</code>, <code>value</code>, <code>datum</code>, <code>positionMode</code>, <code>source</code>, <code>clientX</code>, <code>clientY</code>)'
  ],
  [
    '<code>mc-legend-tooltip-show</code> / <code>mc-legend-tooltip-hide</code>',
    ': series &amp; marker <code>legend</code> entries (and discrete/continuous legend on Heatmap)',
    '<code>TooltipPayload&lt;LegendItem&gt;</code> (<code>title</code>, <code>seriesId</code>, <code>color</code>, <code>datum</code>)'
  ],
  [
    '<code>mc-aria-focus</code>',
    ': keyboard-focused items (<code>barItem</code>, <code>candlestickItem</code>, <code>linePoint</code>, <code>pieSlice</code>, <code>scatterPoint</code>, <code>heatmapCell</code>, <code>radarDot</code>, <code>gaugeArc</code>, <code>sankeyNode</code>, <code>sankeyLink</code>, <code>chordArc</code>, <code>chordRibbon</code>, <code>treemapTile</code>, <code>treeNode</code>, <code>circlePackingNode</code>, <code>sunburstArc</code>, <code>funnelStage</code>, <code>bumpPoint</code>, <code>boxplotBox</code>, <code>boxplotOutlier</code>, <code>radialBarArc</code>)',
    '<code>{ item, label, description, chartType }</code>'
  ],
  [
    '<code>mc-item-activate</code>',
    ': <code>Enter</code> / <code>Space</code> on any focused item target listed above',
    '<code>{ item, label, chartType }</code>'
  ],
  [
    '<code>mc-selection-change</code>',
    ' (when <code>features.selection: true</code> + <code>selectable</code>): pointer click, keyboard activation, or selection API on focusable item targets',
    '<code>SelectionChangeDetail</code> (<code>selectedIds</code>, <code>selectedItems</code>, <code>item?</code>, <code>action</code>, <code>mode</code>, <code>source</code>, <code>chartType</code>)'
  ],
  [
    '<code>mc-zoom</code>',
    ' (when <code>features.zoom: true</code>): wheel zoom, drag pan, or <code>+</code>/<code>−</code>/<code>Reset</code> controls',
    '<code>{ k, x, y }</code>'
  ],
  [
    '<code>mc-zoom-toggle</code>',
    ' (when <code>features.zoom: true</code>): zoom lock toggle button or <code>chart.toggleZoom()</code>',
    '<code>{ zoomable, chartType }</code>'
  ],
  [
    '<code>mc-brush</code>',
    ' (when <code>features.zoom: true</code> + brush zoom): drag-to-brush region selection',
    '<code>{ x0, y0, x1, y1, start, end, k, x, y }</code>'
  ],
  [
    '<code>mc-export</code>',
    ' (when <code>features.csvExport: true</code>): <code>chart.exportCsv()</code> (cancelable via <code>e.preventDefault()</code>)',
    '<code>CsvExportPayload</code> (<code>csv</code>, <code>filename</code>, <code>rows</code>, <code>columns</code>, <code>headers</code>, <code>chartType</code>, <code>mimeType</code>)'
  ],
  [
    '<code>mc-state-change</code>',
    ' (fires even if <code>features.chartState: false</code>): transitions between <code>ready</code>, <code>loading</code>, and <code>empty</code>',
    '<code>ChartStateChangeDetail</code> (<code>state</code>, <code>previousState</code>, <code>chartType</code>)'
  ],
  [
    '<code>mc-layer-rendered</code>',
    ': each built-in or custom layer mounted on render or <code>streamLayers()</code>',
    '<code>{ layerName, index, total, chartType }</code>'
  ],
  [
    '<code>mc-layer-change</code>',
    ': declarative sub-components (<code>&lt;mc-theme-layer&gt;</code>, <code>&lt;mc-label&gt;</code>, <code>&lt;mc-legend&gt;</code>, <code>&lt;mc-tooltip&gt;</code>, <code>&lt;mc-truncate&gt;</code>, <code>&lt;mc-animation-layer&gt;</code>, <code>&lt;mc-aria-layer&gt;</code>, <code>&lt;mc-def&gt;</code>; plus <code>&lt;mc-marker&gt;</code> on Bar, Line, Scatter, Heatmap)',
    'Internal change notification bubbling to the parent chart host'
  ],
  [
    '<code>mc-event</code> / <code>mc-&lt;type&gt;</code> / <code>mc-&lt;category&gt;-&lt;type&gt;</code>',
    ': composed DOM mirror of every Unified Standard Event on any target in the chart-by-chart matrix',
    '<code>ChartEventPayload</code> (<code>type</code>, <code>target</code>, <code>category</code>, <code>data</code>, <code>element</code>, <code>chartX</code>, <code>chartY</code>)'
  ]
];

export function createEventsOverviewCard(): HTMLElement {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.innerHTML = `
    <h2 class="panel-title">How the Event System Works</h2>
    <p class="guide-prose">
      Every <code>modern-charts</code> Web Component exposes two complementary event surfaces: the
      <strong>Unified Standard Event System</strong> (for pointer, mouse, focus, and keyboard interactions on every target inside the chart)
      and <strong>Chart Lifecycle &amp; Feature Events</strong> (composed <code>mc-*</code> DOM <code>CustomEvent</code>s for tooltips, selection, zoom, CSV export, chart states, and layer streaming).
      All DOM events use <code>bubbles: true, composed: true</code> so they cross Shadow DOM boundaries cleanly in Vanilla JS, React, Vue, Angular, or Svelte.
    </p>
    <div class="guide-pillars-grid">
      <div class="guide-pillar-card">
        <h3><code>chart.on(eventName, fn)</code></h3>
        <p>Subscribe to any standard event globally (<code>'click'</code>), by category (<code>'legend:mouseenter'</code>), by exact chart target (<code>'barItem:click'</code>), or wildcard (<code>'*'</code>). Returns an unsubscribe function.</p>
      </div>
      <div class="guide-pillar-card">
        <h3><code>config.events</code> &amp; <code>on*</code> shorthands</h3>
        <p>Pass camelCase handlers directly in <code>chart.config</code> (such as <code>onClick</code>, <code>onMouseEnter</code>, <code>onPointerUp</code>) or scoped maps under <code>config.events.item</code>, <code>axis</code>, <code>legend</code>, <code>marker</code>, and <code>canvas</code>.</p>
      </div>
      <div class="guide-pillar-card">
        <h3>Composed DOM <code>CustomEvent</code>s</h3>
        <p>Listen with standard <code>chart.addEventListener(...)</code> for mirrored standard events (<code>mc-click</code>, <code>mc-item-click</code>, <code>mc-event</code>) and feature events (<code>mc-tooltip-show</code>, <code>mc-selection-change</code>, <code>mc-zoom</code>, <code>mc-export</code>).</p>
      </div>
      <div class="guide-pillar-card">
        <h3>Static &amp; keyboard control</h3>
        <p>Set <code>isInteractive: false</code> to disable all pointer/keyboard listeners and events completely, or <code>isFocusable: false</code> for mouse-only interactivity without Tab stops.</p>
      </div>
    </div>
  `;
  return section;
}

export function createEventPayloadCard(): HTMLElement {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.innerHTML = `
    <h2 class="panel-title">Unified <code>ChartEventPayload</code> Shape</h2>
    <p class="guide-prose">
      Every standard event handler (<code>chart.on</code>, <code>config.events</code>, and <code>mc-event</code> / <code>mc-&lt;type&gt;</code> <code>event.detail</code>) receives the same strongly typed payload:
    </p>
    <div tabindex="0" role="region" aria-labelledby="events-payload-caption" class="guide-table-wrap layers-table-wrap">
      <table class="guide-table layers-table" style="--label-2: 'Type'; --label-3: 'Description';">
        <caption id="events-payload-caption">ChartEventPayload fields</caption>
        <thead>
          <tr>
            <th scope="col">Field</th>
            <th scope="col">Type</th>
            <th scope="col">Description</th>
          </tr>
        </thead>
        <tbody>
          <tr><th scope="row"><code>type</code></th><td><code>ChartEventType</code></td><td>Standard event name: <code>'click'</code>, <code>'dblclick'</code>, <code>'contextmenu'</code>, <code>'focus'</code>, <code>'blur'</code>, <code>'mouseover'</code>, <code>'mouseout'</code>, <code>'mouseenter'</code>, <code>'mouseleave'</code>, <code>'mousemove'</code>, <code>'pointerdown'</code>, <code>'pointerup'</code>, or <code>'keydown'</code>.</td></tr>
          <tr><th scope="row"><code>target</code></th><td><code>ChartEventTargetKind</code></td><td>Specific element kind (for example <code>'barItem'</code>, <code>'pieSlice'</code>, <code>'axis'</code>, <code>'legend'</code>, or <code>'canvas'</code>).</td></tr>
          <tr><th scope="row"><code>category</code></th><td><code>ChartEventCategory</code></td><td>High-level group: <code>'item'</code>, <code>'axis'</code>, <code>'legend'</code>, <code>'marker'</code>, <code>'title'</code>, <code>'label'</code>, or <code>'canvas'</code>.</td></tr>
          <tr><th scope="row"><code>chartType</code></th><td><code>string</code></td><td>Chart identifier such as <code>'bar'</code>, <code>'line'</code>, <code>'pie'</code>, or <code>'heatmap'</code>.</td></tr>
          <tr><th scope="row"><code>targetId</code></th><td><code>string | undefined</code></td><td>Stable identifier for the interacted target (when registered).</td></tr>
          <tr><th scope="row"><code>data</code></th><td><code>TData | undefined</code></td><td>Computed datum/metadata for the target. Explicitly <code>undefined</code> when interacting with empty <code>'canvas'</code> area.</td></tr>
          <tr><th scope="row"><code>element</code></th><td><code>Element</code></td><td>Underlying SVG element inside the chart Shadow DOM.</td></tr>
          <tr><th scope="row"><code>nativeEvent</code></th><td><code>Event</code></td><td>Original DOM <code>MouseEvent</code>, <code>PointerEvent</code>, <code>FocusEvent</code>, or <code>KeyboardEvent</code>.</td></tr>
          <tr><th scope="row"><code>clientX</code> / <code>clientY</code></th><td><code>number</code></td><td>Viewport coordinates of the interaction.</td></tr>
          <tr><th scope="row"><code>chartX</code> / <code>chartY</code></th><td><code>number</code></td><td>Coordinates relative to the chart SVG origin.</td></tr>
        </tbody>
      </table>
    </div>
  `;
  return section;
}

export function createStandardEventsApiCard(): HTMLElement {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  const rowsHtml = STANDARD_EVENTS.map(
    ([type, handler, trigger]) => `
      <tr>
        <th scope="row"><code>${type}</code></th>
        <td><code>${handler}</code></td>
        <td><code>mc-${type} / mc-&lt;category&gt;-${type}</code></td>
        <td>${trigger}</td>
      </tr>`
  ).join('');

  section.innerHTML = `
    <h2 class="panel-title">Standard Unified Events (13 Event Types)</h2>
    <p class="guide-prose">
      All 13 standard interaction events work identically across all 16 charts. Subscribe with
      <code>chart.on('&lt;type&gt;', fn)</code>, <code>chart.on('&lt;category&gt;:&lt;type&gt;', fn)</code>,
      <code>chart.on('&lt;target&gt;:&lt;type&gt;', fn)</code>, or <code>chart.on('*', fn)</code>,
      or configure the corresponding camelCase <code>on*</code> callback in <code>chart.config</code> / <code>chart.config.events</code>.
    </p>
    <div tabindex="0" role="region" aria-labelledby="events-standard-caption" class="guide-table-wrap layers-table-wrap">
      <table class="guide-table layers-table" style="--label-2: 'Config Handler'; --label-3: 'DOM CustomEvent'; --label-4: 'Trigger';">
        <caption id="events-standard-caption">All standard chart interaction events</caption>
        <thead>
          <tr>
            <th scope="col">Event Type</th>
            <th scope="col">Config Handler</th>
            <th scope="col">DOM CustomEvent</th>
            <th scope="col">Trigger</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
  return section;
}

export function createTargetCategoriesCard(): HTMLElement {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  const rowsHtml = CHART_EVENT_MATRIX.map(
    ([chart, itemTargets, structuralTargets, supportedEvents]) => {
      const slug =
        chart === 'Box Plot'
          ? 'boxplot'
          : chart.toLowerCase().replace(/\s+/g, '-');
      return `
      <tr>
        <th scope="row">${chart}<br><span translate="no" style="font-weight:500;color:var(--text-muted);font-size:0.75rem;">&lt;mc-${slug}-chart&gt;</span></th>
        <td>${itemTargets}</td>
        <td>${structuralTargets}</td>
        <td>${supportedEvents}</td>
      </tr>`;
    }
  ).join('');

  section.innerHTML = `
    <h2 class="panel-title">Interactive Targets &amp; Events by Chart (All 16 Charts)</h2>
    <p class="guide-prose">
      Every chart exposes its own data item targets (under <code>category: 'item'</code>) alongside structural targets.
      Use any target name directly in <code>chart.on('&lt;target&gt;:&lt;event&gt;', fn)</code> (for example <code>'barItem:click'</code>, <code>'pieSlice:mouseenter'</code>, <code>'sankeyLink:click'</code>, or <code>'sunburstCenter:click'</code>),
      or group by category in <code>chart.config.events</code> (<code>item</code>, <code>axis</code>, <code>legend</code>, <code>marker</code>, <code>title</code>, <code>label</code>, <code>canvas</code>).
    </p>
    <div tabindex="0" role="region" aria-labelledby="events-targets-caption" class="guide-table-wrap layers-table-wrap">
      <table class="guide-table layers-table" style="--label-2: 'Data Item Targets'; --label-3: 'Structural Targets'; --label-4: 'Supported Events';">
        <caption id="events-targets-caption">Interactive targets and supported events by chart</caption>
        <thead>
          <tr>
            <th scope="col">Chart</th>
            <th scope="col">Data Item Targets (<code>category: 'item'</code>)</th>
            <th scope="col">Structural Targets</th>
            <th scope="col">Supported Events</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
    <ul class="layers-note-list">
      <li><strong>Category payload shapes:</strong> <code>axis</code> → <code>AxisEventData</code>, <code>legend</code> → <code>LegendEventData</code>, <code>marker</code> → <code>MarkerEventData</code>, <code>title</code> → <code>TitleEventData</code>, <code>label</code> → <code>LabelEventData</code>, <code>canvas</code> → <code>undefined</code>.</li>
      <li><strong>Keyboard focus &amp; activation:</strong> <code>focus</code>, <code>blur</code>, <code>keydown</code>, <code>mc-aria-focus</code>, <code>mc-item-activate</code>, and <code>mc-selection-change</code> fire on keyboard-focusable data items when <code>isInteractive</code> and <code>isFocusable</code> are enabled.</li>
    </ul>
  `;
  return section;
}

export function createSpecialEventsApiCard(): HTMLElement {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  const rowsHtml = SPECIAL_EVENTS.map(
    ([name, targets, payload]) => `
      <tr>
        <th scope="row">${name}</th>
        <td><strong>All 16 charts</strong>${targets}</td>
        <td>${payload}</td>
      </tr>`
  ).join('');

  section.innerHTML = `
    <h2 class="panel-title">Chart Lifecycle &amp; Feature Events (<code>mc-*</code>)</h2>
    <p class="guide-prose">
      Specialized feature and lifecycle events are dispatched as standard composed DOM <code>CustomEvent</code>s directly on the
      <code>&lt;mc-*-chart&gt;</code> host element. Listen with <code>chart.addEventListener('mc-…', handler)</code> and read <code>event.detail</code>.
    </p>
    <div tabindex="0" role="region" aria-labelledby="events-special-caption" class="guide-table-wrap layers-table-wrap">
      <table class="guide-table layers-table" style="--label-2: 'Charts &amp; Emitting Targets'; --label-3: 'event.detail Payload';">
        <caption id="events-special-caption">Specialized mc-* chart lifecycle and feature events by chart</caption>
        <thead>
          <tr>
            <th scope="col">Event Name</th>
            <th scope="col">Charts &amp; Emitting Targets</th>
            <th scope="col"><code>event.detail</code> Payload</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
  return section;
}
