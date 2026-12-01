interface StandardEventRow {
  type: string;
  handler: string;
  domEvent: string;
  trigger: string;
}

const STANDARD_EVENTS: readonly StandardEventRow[] = [
  {
    type: 'click',
    handler: 'onClick',
    domEvent: 'mc-click / mc-&lt;category&gt;-click',
    trigger: 'Primary pointer click on any chart target or empty canvas'
  },
  {
    type: 'dblclick',
    handler: 'onDoubleClick',
    domEvent: 'mc-dblclick / mc-&lt;category&gt;-dblclick',
    trigger: 'Double-click on any chart target or empty canvas'
  },
  {
    type: 'contextmenu',
    handler: 'onContextMenu',
    domEvent: 'mc-contextmenu / mc-&lt;category&gt;-contextmenu',
    trigger: 'Right-click / context menu trigger on a chart target or canvas'
  },
  {
    type: 'pointerdown',
    handler: 'onPointerDown',
    domEvent: 'mc-pointerdown / mc-&lt;category&gt;-pointerdown',
    trigger: 'Pointer button pressed down (mouse, touch, or pen)'
  },
  {
    type: 'pointerup',
    handler: 'onPointerUp',
    domEvent: 'mc-pointerup / mc-&lt;category&gt;-pointerup',
    trigger: 'Pointer button released on a chart target or canvas'
  },
  {
    type: 'mouseenter',
    handler: 'onMouseEnter',
    domEvent: 'mc-mouseenter / mc-&lt;category&gt;-mouseenter',
    trigger: 'Pointer enters a target (fires once on target change; no bubbling noise)'
  },
  {
    type: 'mouseleave',
    handler: 'onMouseLeave',
    domEvent: 'mc-mouseleave / mc-&lt;category&gt;-mouseleave',
    trigger: 'Pointer leaves a target or exits the chart SVG'
  },
  {
    type: 'mouseover',
    handler: 'onMouseOver',
    domEvent: 'mc-mouseover / mc-&lt;category&gt;-mouseover',
    trigger: 'Pointer moves onto a target (fires with target transition)'
  },
  {
    type: 'mouseout',
    handler: 'onMouseOut',
    domEvent: 'mc-mouseout / mc-&lt;category&gt;-mouseout',
    trigger: 'Pointer moves off a target'
  },
  {
    type: 'mousemove',
    handler: 'onMouseMove',
    domEvent: 'mc-mousemove / mc-&lt;category&gt;-mousemove',
    trigger: 'Continuous pointer movement across a target or canvas (includes chartX / chartY)'
  },
  {
    type: 'focus',
    handler: 'onFocus',
    domEvent: 'mc-focus / mc-&lt;category&gt;-focus',
    trigger: 'Keyboard focus lands on a focusable item, legend, or interactive label'
  },
  {
    type: 'blur',
    handler: 'onBlur',
    domEvent: 'mc-blur / mc-&lt;category&gt;-blur',
    trigger: 'Keyboard focus leaves a focused chart target'
  },
  {
    type: 'keydown',
    handler: 'onKeyDown',
    domEvent: 'mc-keydown / mc-&lt;category&gt;-keydown',
    trigger: 'Key pressed while focus is inside the chart (arrows, Enter, Space, Escape, etc.)'
  }
];

interface ChartEventSupportRow {
  chart: string;
  tag: string;
  itemTargets: string;
  structuralTargets: string;
  supportedEvents: string;
}

const CHART_EVENT_MATRIX: readonly ChartEventSupportRow[] = [
  {
    chart: 'Bar',
    tag: 'mc-bar-chart',
    itemTargets: '<code>barItem</code> (each bar)',
    structuralTargets: '<code>axis</code> (X/Y line, ticks, titles), <code>legend</code>, <code>marker</code> (annotation pill), <code>title</code>, <code>canvas</code>',
    supportedEvents: 'All 13 standard events on <code>barItem</code> (focusable, selectable, tooltips); pointer/click/hover on <code>axis</code>, <code>legend</code>, <code>marker</code>, <code>title</code>, <code>canvas</code>'
  },
  {
    chart: 'Line',
    tag: 'mc-line-chart',
    itemTargets: '<code>linePoint</code> (points), <code>lineSeries</code> (paths/areas), <code>lineSlice</code> (hover slice bands)',
    structuralTargets: '<code>axis</code> (X/Y line, ticks, titles), <code>legend</code>, <code>marker</code>, <code>title</code>, <code>canvas</code>',
    supportedEvents: 'All 13 standard events + focus/selection/tooltip on <code>linePoint</code>; pointer/click/hover on <code>lineSeries</code>, <code>lineSlice</code>, <code>axis</code>, <code>legend</code>, <code>marker</code>, <code>title</code>, <code>canvas</code>'
  },
  {
    chart: 'Pie',
    tag: 'mc-pie-chart',
    itemTargets: '<code>pieSlice</code> (each slice / donut arc)',
    structuralTargets: '<code>label</code> (<code>arc-link</code> callout labels), <code>legend</code>, <code>title</code>, <code>canvas</code>',
    supportedEvents: 'All 13 standard events + focus/selection/tooltip on <code>pieSlice</code>; pointer/click/hover on <code>label</code>, <code>legend</code>, <code>title</code>, <code>canvas</code> (inner <code>arcLabels</code> pass hover through to <code>pieSlice</code>)'
  },
  {
    chart: 'Scatter',
    tag: 'mc-scatter-chart',
    itemTargets: '<code>scatterPoint</code> (each symbol node)',
    structuralTargets: '<code>axis</code> (X/Y line, ticks, titles), <code>legend</code>, <code>marker</code>, <code>title</code>, <code>canvas</code>',
    supportedEvents: 'All 13 standard events + focus/selection/tooltip on <code>scatterPoint</code>; pointer/click/hover on <code>axis</code>, <code>legend</code>, <code>marker</code>, <code>title</code>, <code>canvas</code>'
  },
  {
    chart: 'Heatmap',
    tag: 'mc-heatmap-chart',
    itemTargets: '<code>heatmapCell</code> (each matrix cell)',
    structuralTargets: '<code>axis</code> (row/col ticks &amp; titles), <code>legend</code> (continuous or discrete), <code>marker</code>, <code>title</code>, <code>canvas</code>',
    supportedEvents: 'All 13 standard events + focus/selection/tooltip on <code>heatmapCell</code>; pointer/click/hover on <code>axis</code>, <code>legend</code>, <code>marker</code>, <code>title</code>, <code>canvas</code>'
  },
  {
    chart: 'Radar',
    tag: 'mc-radar-chart',
    itemTargets: '<code>radarDot</code> (vertex dots), <code>radarPolygon</code> (series polygons)',
    structuralTargets: '<code>axis</code> (radial spoke labels), <code>legend</code>, <code>title</code>, <code>canvas</code>',
    supportedEvents: 'All 13 standard events + focus/selection/tooltip on <code>radarDot</code>; pointer/click/hover/tooltip on <code>radarPolygon</code>; pointer/click/hover on <code>axis</code>, <code>legend</code>, <code>title</code>, <code>canvas</code>'
  },
  {
    chart: 'Gauge',
    tag: 'mc-gauge-chart',
    itemTargets: '<code>gaugeArc</code> (value arc), <code>gaugeNeedle</code> (pointer needle)',
    structuralTargets: '<code>axis</code> (major tick labels), <code>legend</code>, <code>title</code>, <code>canvas</code>',
    supportedEvents: 'All 13 standard events + focus/selection/tooltip on <code>gaugeArc</code>; pointer/click/hover/tooltip on <code>gaugeNeedle</code>; pointer/click/hover on <code>axis</code>, <code>legend</code>, <code>title</code>, <code>canvas</code>'
  },
  {
    chart: 'Sankey',
    tag: 'mc-sankey-chart',
    itemTargets: '<code>sankeyNode</code> (node rects), <code>sankeyLink</code> (flow ribbons)',
    structuralTargets: '<code>legend</code>, <code>title</code>, <code>canvas</code>',
    supportedEvents: 'All 13 standard events + focus/selection/tooltip on both <code>sankeyNode</code> and <code>sankeyLink</code>; pointer/click/hover on <code>legend</code>, <code>title</code>, <code>canvas</code>'
  },
  {
    chart: 'Treemap',
    tag: 'mc-treemap-chart',
    itemTargets: '<code>treemapTile</code> (leaf tiles)',
    structuralTargets: '<code>legend</code>, <code>title</code>, <code>canvas</code>',
    supportedEvents: 'All 13 standard events + focus/selection/tooltip on <code>treemapTile</code>; pointer/click/hover on <code>legend</code>, <code>title</code>, <code>canvas</code>'
  },
  {
    chart: 'Sunburst',
    tag: 'mc-sunburst-chart',
    itemTargets: '<code>sunburstArc</code> (hierarchy wedges), <code>sunburstCenter</code> (center drill-up disc)',
    structuralTargets: '<code>legend</code>, <code>title</code>, <code>canvas</code>',
    supportedEvents: 'All 13 standard events + focus/selection/tooltip on <code>sunburstArc</code>; pointer/click/hover on <code>sunburstCenter</code> (triggers drill-up), <code>legend</code>, <code>title</code>, <code>canvas</code>'
  }
];

interface SpecialEventRow {
  name: string;
  chartsAndTargets: string;
  payload: string;
}

const SPECIAL_EVENTS: readonly SpecialEventRow[] = [
  {
    name: '<code>mc-tooltip-show</code> / <code>mc-tooltip-hide</code>',
    chartsAndTargets: '<strong>All 10 charts</strong>: data items (<code>barItem</code>, <code>linePoint</code>/<code>lineSlice</code>, <code>pieSlice</code>, <code>scatterPoint</code>, <code>heatmapCell</code>, <code>radarDot</code>/<code>radarPolygon</code>, <code>gaugeArc</code>/<code>gaugeNeedle</code>, <code>sankeyNode</code>/<code>sankeyLink</code>, <code>treemapTile</code>, <code>sunburstArc</code>), truncated labels, and marker annotations (Bar, Line, Scatter, Heatmap)',
    payload: '<code>TooltipPayload</code> (<code>chartType</code>, <code>seriesId</code>, <code>category</code>, <code>value</code>, <code>datum</code>, <code>positionMode</code>, <code>source</code>, <code>clientX</code>, <code>clientY</code>)'
  },
  {
    name: '<code>mc-legend-tooltip-show</code> / <code>mc-legend-tooltip-hide</code>',
    chartsAndTargets: '<strong>All 10 charts</strong>: series &amp; marker <code>legend</code> entries (and discrete/continuous legend on Heatmap)',
    payload: '<code>TooltipPayload&lt;LegendItem&gt;</code> (<code>title</code>, <code>seriesId</code>, <code>color</code>, <code>datum</code>)'
  },
  {
    name: '<code>mc-aria-focus</code>',
    chartsAndTargets: '<strong>All 10 charts</strong>: keyboard-focused items (<code>barItem</code>, <code>linePoint</code>, <code>pieSlice</code>, <code>scatterPoint</code>, <code>heatmapCell</code>, <code>radarDot</code>, <code>gaugeArc</code>, <code>sankeyNode</code>, <code>sankeyLink</code>, <code>treemapTile</code>, <code>sunburstArc</code>)',
    payload: '<code>{ item, label, description, chartType }</code>'
  },
  {
    name: '<code>mc-item-activate</code>',
    chartsAndTargets: '<strong>All 10 charts</strong>: <code>Enter</code> / <code>Space</code> on any focused item target listed above',
    payload: '<code>{ item, label, chartType }</code>'
  },
  {
    name: '<code>mc-selection-change</code>',
    chartsAndTargets: '<strong>All 10 charts</strong> (when <code>features.selection: true</code> + <code>selectable</code>): pointer click, keyboard activation, or selection API on focusable item targets',
    payload: '<code>SelectionChangeDetail</code> (<code>selectedIds</code>, <code>selectedItems</code>, <code>item?</code>, <code>action</code>, <code>mode</code>, <code>source</code>, <code>chartType</code>)'
  },
  {
    name: '<code>mc-zoom</code>',
    chartsAndTargets: '<strong>All 10 charts</strong> (when <code>features.zoom: true</code>): wheel zoom, drag pan, or <code>+</code>/<code>−</code>/<code>Reset</code> controls',
    payload: '<code>{ k, x, y }</code>'
  },
  {
    name: '<code>mc-zoom-toggle</code>',
    chartsAndTargets: '<strong>All 10 charts</strong> (when <code>features.zoom: true</code>): zoom lock toggle button or <code>chart.toggleZoom()</code>',
    payload: '<code>{ zoomable, chartType }</code>'
  },
  {
    name: '<code>mc-brush</code>',
    chartsAndTargets: '<strong>All 10 charts</strong> (when <code>features.zoom: true</code> + brush zoom): drag-to-brush region selection',
    payload: '<code>{ x0, y0, x1, y1, start, end, k, x, y }</code>'
  },
  {
    name: '<code>mc-export</code>',
    chartsAndTargets: '<strong>All 10 charts</strong> (when <code>features.csvExport: true</code>): <code>chart.exportCsv()</code> (cancelable via <code>e.preventDefault()</code>)',
    payload: '<code>CsvExportPayload</code> (<code>csv</code>, <code>filename</code>, <code>rows</code>, <code>columns</code>, <code>headers</code>, <code>chartType</code>, <code>mimeType</code>)'
  },
  {
    name: '<code>mc-state-change</code>',
    chartsAndTargets: '<strong>All 10 charts</strong> (fires even if <code>features.chartState: false</code>): transitions between <code>ready</code>, <code>loading</code>, and <code>empty</code>',
    payload: '<code>ChartStateChangeDetail</code> (<code>state</code>, <code>previousState</code>, <code>chartType</code>)'
  },
  {
    name: '<code>mc-layer-rendered</code>',
    chartsAndTargets: '<strong>All 10 charts</strong>: each built-in or custom layer mounted on render or <code>streamLayers()</code>',
    payload: '<code>{ layerName, index, total, chartType }</code>'
  },
  {
    name: '<code>mc-layer-change</code>',
    chartsAndTargets: '<strong>All 10 charts</strong>: declarative sub-components (<code>&lt;mc-theme-layer&gt;</code>, <code>&lt;mc-label&gt;</code>, <code>&lt;mc-legend&gt;</code>, <code>&lt;mc-tooltip&gt;</code>, <code>&lt;mc-truncate&gt;</code>, <code>&lt;mc-animation-layer&gt;</code>, <code>&lt;mc-aria-layer&gt;</code>, <code>&lt;mc-def&gt;</code>; plus <code>&lt;mc-marker&gt;</code> on Bar, Line, Scatter, Heatmap)',
    payload: 'Internal change notification bubbling to the parent chart host'
  },
  {
    name: '<code>mc-event</code> / <code>mc-&lt;type&gt;</code> / <code>mc-&lt;category&gt;-&lt;type&gt;</code>',
    chartsAndTargets: '<strong>All 10 charts</strong>: composed DOM mirror of every Unified Standard Event on any target in the chart-by-chart matrix',
    payload: '<code>ChartEventPayload</code> (<code>type</code>, <code>target</code>, <code>category</code>, <code>data</code>, <code>element</code>, <code>chartX</code>, <code>chartY</code>)'
  }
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
    (row) => `
      <tr>
        <th scope="row"><code>${row.type}</code></th>
        <td><code>${row.handler}</code></td>
        <td><code>${row.domEvent}</code></td>
        <td>${row.trigger}</td>
      </tr>`
  ).join('');

  section.innerHTML = `
    <h2 class="panel-title">Standard Unified Events (13 Event Types)</h2>
    <p class="guide-prose">
      All 13 standard interaction events work identically across all 10 charts. Subscribe with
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
    (row) => `
      <tr>
        <th scope="row">${row.chart}<br><span translate="no" style="font-weight:500;color:var(--text-muted);font-size:0.75rem;">&lt;${row.tag}&gt;</span></th>
        <td>${row.itemTargets}</td>
        <td>${row.structuralTargets}</td>
        <td>${row.supportedEvents}</td>
      </tr>`
  ).join('');

  section.innerHTML = `
    <h2 class="panel-title">Interactive Targets &amp; Events by Chart (All 10 Charts)</h2>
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
    (row) => `
      <tr>
        <th scope="row">${row.name}</th>
        <td>${row.chartsAndTargets}</td>
        <td>${row.payload}</td>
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
