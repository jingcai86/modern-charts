# `<mc-radial-bar-chart>` — Radial Bar Chart

- **Tag**: `<mc-radial-bar-chart>`
- **Subpath Import**: `import 'modern-charts/radial-bar';`
- **Class / Item Exports**: `MCRadialBarChart`, `MCRadialBarItem`, `computeRadialBarChartModel`, `registerRadialBarChart`
- **Default Layers**: `['grid', 'tracks', 'bars', 'labels', 'legends']`
- **Supports Markers/Thresholds**: No
- **Supports Cartesian Scales & View Zoom**: Polar concentric ring layout with full viewport zoom & pan support

## Data Schema (`RadialBarGroup[]`)

Array of category ring groups following Nivo's Radial Bar shape; each group has `id` (category / ring label), optional `color`, and `data` array of `{ x, y, color? }` series values.

```ts
interface RadialBarDatum {
  x: string; // series / segment key
  y: number; // non-negative numeric value
  color?: string;
}

interface RadialBarGroup {
  id: string; // category / ring label
  data: RadialBarDatum[];
  color?: string;
}
```

## Modes, Geometry & Interactions

- **Single-Series, Stacked, and Grouped Layouts**:
  - `groupMode: 'stacked'` (default) places each series end-to-end around its category ring on a shared common value scale, separated by `padAngle` degrees.
  - `groupMode: 'grouped'` subdivides each category ring into parallel sub-rings starting from `startAngle` on the same common value scale.
  - Passing one datum per ring yields a clean single-series concentric comparison.
- **Common Angular Value Scale & Grid**:
  - `startAngle` (`0°` at 12 o'clock) and `endAngle` (default `270°`, leaving a clean top-left quadrant for ring category labels) control the angular sweep.
  - `maxValue` (`'auto'` or positive number) sets the shared angular ceiling across all rings.
  - Toggle concentric radial grid arcs (`enableRadialGrid`), angular spoke lines (`enableCircularGrid`), outer value tick labels (`enableValueTicks`), and full-sweep background tracks (`enableTracks`, `trackColor`, `trackOpacity`).
- **Interactive Legends, Tooltips, ARIA & CSV**:
  - Hovering or focusing a legend series highlights its matching arcs across all rings; clicking or pressing `Enter`/`Space` toggles series visibility dynamically (or call `chart.toggleSeries(id)` / `chart.showAllSeries()`).
  - Tooltips display category, series, formatted value, and ring share percentage.
  - Each arc exposes ARIA role `radial-bar-arc`, event target `radialBarArc`, item selection, keyed transitions, and CSV export (`category,series,value`).

## Chart-Specific Config Options & Attributes

| `chart.config` Key | HTML Attribute | Type | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `startAngle` | `start-angle` | `number` | `0` | Starting angle in degrees (`0` at 12 o'clock) |
| `endAngle` | `end-angle` | `number` | `270` | Ending angle in degrees (`270` leaves room for ring category labels) |
| `innerRadius` | `inner-radius` | `number` (`0`–`0.9`) | `0.3` | Inner hollow radius ratio relative to outer radius |
| `padding` | `padding` | `number` (`0`–`0.8`) | `0.28` | Spacing ratio between concentric category rings |
| `padAngle` | `pad-angle` | `number` | `1` | Angular gap in degrees between adjacent stacked segments |
| `cornerRadius` | `corner-radius` | `number` | `3` | Arc corner rounding radius in pixels |
| `groupMode` | `group-mode` | `'stacked' \| 'grouped'` | `'stacked'` | Stacked end-to-end segments vs. grouped parallel sub-rings |
| `maxValue` | `max-value` | `number \| 'auto'` | `'auto'` | Common angular value scale ceiling |
| `enableTracks` | `enable-tracks` | `boolean` | `true` | Render full-sweep background track arcs behind every ring |
| `trackColor` | `track-color` | `string` | `theme.gridColor` | Fill color for background track arcs |
| `trackOpacity` | `track-opacity` | `number` (`0`–`1`) | `0.45` (`0.35` dark) | Opacity for background track arcs |
| `enableRadialGrid` | `enable-radial-grid` | `boolean` | `true` | Draw concentric grid arcs across the sweep |
| `enableCircularGrid` | `enable-circular-grid` | `boolean` | `true` | Draw angular spoke grid lines at each scale tick |
| `enableValueTicks` | `enable-value-ticks` | `boolean` | `true` | Show outer numeric value tick labels around the circular arc |
| `enableLabels` | `enable-labels` | `boolean` | `true` | Show ring category labels at start angle and inline arc values |

## Minimal Working Example

```html
<mc-radial-bar-chart id="radial-bar" style="width: 100%; height: 400px;"></mc-radial-bar-chart>
<script type="module">
  import 'modern-charts/radial-bar';

  document.getElementById('radial-bar').config = {
    data: [
      {
        id: 'Supermarket',
        data: [
          { x: 'Vegetables', y: 120 },
          { x: 'Fruits', y: 94 },
          { x: 'Meat', y: 68 }
        ]
      },
      {
        id: 'Online',
        data: [
          { x: 'Vegetables', y: 146 },
          { x: 'Fruits', y: 112 },
          { x: 'Meat', y: 96 }
        ]
      }
    ],
    groupMode: 'stacked',
    startAngle: 0,
    endAngle: 270,
    innerRadius: 0.3,
    enableTracks: true,
    title: 'Channel Sales by Product Mix',
    ariaLabel: 'Channel sales by product mix radial bar chart'
  };
</script>
```

## Common Pitfalls

- Setting `endAngle: 360` closes the full circle; leave a gap such as `startAngle: 0, endAngle: 270` when displaying category labels at the ring start.
- In `grouped` mode, each ring is subdivided into parallel sub-rings; keep the number of series moderate (2–4) or reduce `innerRadius` / `padding` so sub-rings stay comfortably legible.
- Negative `y` values are clamped to `0` and omitted from arc rendering; pass non-negative quantities.
