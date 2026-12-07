# `<mc-bump-chart>` — Bump Chart (Rank Trajectories)

- **Tag**: `<mc-bump-chart>`
- **Subpath Import**: `import 'modern-charts/bump';`
- **Class / Item Exports**: `MCBumpChart`, `MCBumpSeriesItem`, `MCBumpPointItem`, `computeBumpChartModel`, `registerBumpChart`
- **Default Layers**: `['grid', 'axes', 'lines', 'points', 'labels', 'legends']`
- **Supports Markers/Thresholds**: No
- **Supports Cartesian Scales & View Zoom**: Yes (ordered X point scale, rank Y scale with rank `1` at the top by default)

## WebGL2 Rendering

Set `renderer: 'webgl'` to prefer WebGL2 or use `renderer: 'auto'` with `webglThreshold` to activate it for dense data. The chart falls back to SVG when WebGL2 is unavailable.

WebGL2 draws rank lines and points and preserves gaps for missing ranks. Axes, endpoint labels, and legends stay in SVG.

All visible points support pointer hit testing. Dense WebGL charts expose up to 500 keyboard targets sampled across the series. The SVG renderer supports keyed mark transitions.

## Data Schema (`BumpSeries[]`)

Array of series objects; each has `id`, optional `color`, and `data` array of `{ x, y, label? }` points representing the series' rank at each ordered step.

```ts
interface BumpPoint {
  x: string | number;
  y?: number | null;
  label?: string;
}

interface BumpSeries {
  id: string;
  color?: string;
  data: BumpPoint[];
}
```

## Missing Ranks & Equal Ranks (Ties)

- **Rank 1 at Top**: By default (`reverse: false`), the Y-axis places rank `#1` at the top and higher rank numbers (`#2`, `#3`, …) below it. Set `reverse: true` (or `yScale: { reverse: true }`) to invert the vertical rank order.
- **Missing Ranks (`y: null`, `y: undefined`, or an omitted step)**:
  - Each series is aligned across the union of ordered steps.
  - Any step with `y: null`, `y: undefined`, or omitted from `series.data` creates a **visible gap** in the SVG trajectory path via `d3.line().defined(pt => pt.defined)` rather than interpolating a misleading rank across absent steps.
  - Point markers are omitted for missing steps, and the trajectory cleanly resumes on the next defined step.
- **Equal Ranks (Ties)**:
  - Multiple series sharing the exact same numeric rank at the same step converge cleanly onto the **exact shared rank coordinate** `(px, py)` (matching Nivo Bump).
  - Hovering or keyboard-focusing a series elevates its curve and rank points above crossing/tied trajectories (`activeLineWidth`, `activePointSize`) while smoothly dimming inactive series (`inactiveLineWidth`, `inactivePointSize`, `inactiveOpacity`).
  - Point tooltips display the series name, step, rank (`#N`), and a tie badge listing peer series tied at that step (`Tied with ...`). Start/end labels for series tied at the first or last step are gently offset vertically so they never overlap.

## Chart-Specific Config Options & Attributes

| `chart.config` Key | HTML Attribute | Type | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `interpolation` | `interpolation` | `'smooth' \| 'linear'` | `'smooth'` | Curve interpolation (`curveBumpX` smooth S-curves vs. straight `curveLinear` ramps) |
| `lineWidth` | `line-width` | `number` | `3` | Default series stroke width in px |
| `activeLineWidth` | `active-line-width` | `number` | `5` | Highlighted series stroke width on hover or focus |
| `inactiveLineWidth` | `inactive-line-width` | `number` | `1.5` | Dimmed series stroke width while another series is active |
| `inactiveOpacity` | `inactive-opacity` | `number` (`0.05`–`1`) | `0.2` | Opacity applied to inactive series during hover or focus |
| `enablePoints` | `enable-points` | `boolean` | `true` | Render circular point markers at every defined rank step |
| `pointSize` | `point-size` | `number` | `10` | Default diameter of rank point markers in px (`0` hides points) |
| `activePointSize` | `active-point-size` | `number` | `14` | Diameter of point markers on the highlighted series |
| `inactivePointSize` | `inactive-point-size` | `number` | `6` | Diameter of point markers on dimmed series |
| `pointBorderWidth` | `point-border-width` | `number` | `2.5` | Stroke border width around rank point markers in px |
| `enableLabels` | `enable-labels` | `boolean` | `true` | Master toggle for start and end series labels |
| `startLabel` | `start-label` | `boolean` | `false` | Show each series name at the start of its trajectory |
| `endLabel` | `end-label` | `boolean` | `true` | Show each series name at the end of its trajectory |
| `reverse` | `reverse` | `boolean` | `false` | Invert vertical rank axis so rank `#1` sits at the bottom |
| `xPadding` | `x-padding` | `number` (`0`–`0.9`) | `0.6` | Flat horizontal plateau proportion around each rank step |
| `xOuterPadding` | `x-outer-padding` | `number` (`0`–`1`) | `0.5` | Outer horizontal padding on the X step scale |
| `yOuterPadding` | `y-outer-padding` | `number` (`0`–`2`) | `0.5` | Outer vertical padding above rank `#1` and below the lowest rank |
| `xTitle` | `x-title` | `string` | `undefined` | X-axis title |
| `yTitle` | `y-title` | `string` | `undefined` | Y-axis title |

## Minimal Working Example

```html
<mc-bump-chart id="bump" style="width: 100%; height: 380px;"></mc-bump-chart>
<script type="module">
  import 'modern-charts/bump';

  document.getElementById('bump').config = {
    data: [
      {
        id: 'TypeScript',
        data: [
          { x: '2021', y: 3 },
          { x: '2022', y: 2 },
          { x: '2023', y: 1 },
          { x: '2024', y: 1 }
        ]
      },
      {
        id: 'Rust',
        data: [
          { x: '2021', y: 4 },
          { x: '2022', y: 3 },
          { x: '2023', y: 2 },
          { x: '2024', y: 2 }
        ]
      },
      {
        id: 'Python',
        data: [
          { x: '2021', y: 1 },
          { x: '2022', y: 1 },
          { x: '2023', y: 2 }, // Tied at #2 with Rust
          { x: '2024', y: 3 }
        ]
      },
      {
        id: 'Kotlin',
        data: [
          { x: '2021', y: 2 },
          { x: '2022', y: null }, // Missing-rank gap (breaks trajectory cleanly)
          { x: '2023', y: 4 },
          { x: '2024', y: 4 }
        ]
      }
    ],
    interpolation: 'smooth',
    endLabel: true,
    title: 'Language Rankings',
    xTitle: 'Year',
    yTitle: 'Rank',
    ariaLabel: 'Language rankings bump chart'
  };
</script>
```

## Common Pitfalls

- `y` values are **ranks** (`1` is top by default), NOT arbitrary quantities — pass `null` (not `0`) when a series is unranked or absent at a step.
- To show series labels on both sides, set `startLabel: true, endLabel: true` (default margins automatically expand to fit enabled side labels).
- Focusable items are the defined rank points (`bumpPoint` / `bump-point` ARIA items); missing steps do not render focusable points.
