# `<mc-chord-chart>` — Chord Diagram

- **Tag**: `<mc-chord-chart>`
- **Subpath Import**: `import 'modern-charts/chord';`
- **Class / Item Exports**: `MCChordChart`, `MCChordArcItem`, `MCChordRibbonItem`, `computeChordChartModel`, `computeChordFocusSet`, `registerChordChart`
- **Default Layers**: `['ribbons', 'arcs', 'labels', 'legends']`
- **Supports Markers/Thresholds**: No
- **Supports Cartesian Scales**: No (circular relationship matrix layout)

## Data Schema (`ChordData`)

Object with an ordered `keys` array and a square `N × N` numeric `matrix` where `matrix[i][j]` is the outgoing weight from `keys[i]` to `keys[j]`.

```ts
interface ChordData {
  keys: string[];
  matrix: number[][];
  colors?: string[];
}
```

## Asymmetric Weight Representation

When `matrix[i][j] !== matrix[j][i]`, `<mc-chord-chart>` supports two explicit representations controlled by `directed`:

1. **Paired tapered ribbons (`directed: false`, default)**: Uses `d3.chord()` + `d3.ribbon()`. Each pair `{i, j}` with non-zero flow draws a single paired ribbon whose angular width on the source arc is proportional to `matrix[source][target]` and whose angular width on the target arc is proportional to `matrix[target][source]`. When weights differ, the ribbon visibly tapers from the larger flow end to the smaller flow end (or to a point if the reverse flow is `0`). Hovering a bilateral ribbon shows both `A → B` and `B → A` weights in the tooltip.
2. **Directional arrow ribbons (`directed: true`)**: Uses `d3.chordDirected()` + `d3.ribbonArrow()`. Every non-zero entry `matrix[i][j]` renders as its own separate directional arrow ribbon pointing from `keys[i]` into `keys[j]`, so opposing flows `i → j` and `j → i` appear as two distinct arrows.

## Chart-Specific Config Options & Attributes

| `chart.config` Key | HTML Attribute | Type | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `padAngle` | `pad-angle` | `number` (radians) | `0.04` | Angular gap in radians between adjacent category arcs |
| `innerRadiusRatio` | `inner-radius-ratio` | `number` (`0.35`–`0.96`) | `0.88` | Ratio of category arc inner radius to outer radius |
| `innerRadiusOffset` | `inner-radius-offset` | `number` (`0`–`0.25`) | `0.02` | Radial inset ratio separating ribbon endpoints from category arcs |
| `ribbonOpacity` | `ribbon-opacity` | `number` (`0.05`–`1`) | `0.55` | Base opacity of ribbons when no group is focused |
| `activeRibbonOpacity` | `active-ribbon-opacity` | `number` (`0.1`–`1`) | `0.85` | Opacity of connected ribbons when a category arc or ribbon is hovered/focused |
| `inactiveRibbonOpacity` | `inactive-ribbon-opacity` | `number` (`0`–`1`) | `0.12` | Opacity of unrelated ribbons dimmed during hover/focus |
| `ribbonColorMode` | `ribbon-color-mode` | `'gradient' \| 'source' \| 'target'` | `'gradient'` | Ribbon fill strategy: source-to-target linear gradient, source arc color, or target arc color |
| `directed` | `directed` | `boolean` | `false` | When `false`, renders paired asymmetric tapered ribbons (`d3.chord`). When `true`, renders separate directional arrow ribbons (`d3.chordDirected` + `d3.ribbonArrow`) |
| `sortGroups` | `sort-groups` | `'none' \| 'asc' \| 'desc'` | `'none'` | Category ordering around the circle (`'none'` preserves input `keys` order) |
| `arcBorderWidth` | `arc-border-width` | `number` | `1` | Stroke width around each category arc |
| `enableLabels` | `enable-labels` | `boolean` | `true` | Render outer category labels around the ring |

## Minimal Working Example

```html
<mc-chord-chart id="chord" style="width: 100%; height: 420px;"></mc-chord-chart>
<script type="module">
  import 'modern-charts/chord';

  document.getElementById('chord').config = {
    data: {
      keys: ['Americas', 'EMEA', 'APAC', 'LATAM'],
      matrix: [
        [0, 140, 95, 65],
        [85, 0, 110, 30],
        [115, 75, 0, 20],
        [90, 25, 18, 0]
      ]
    },
    padAngle: 0.04,
    ribbonColorMode: 'gradient',
    directed: false,
    title: 'Cross-Region Traffic Flows',
    ariaLabel: 'Cross-region traffic flows chord diagram'
  };
</script>
```

## Common Pitfalls

- `matrix` must be a **square `N × N` 2D array** matching `keys.length` with non-negative numeric weights; an all-zero matrix renders the empty state.
- Use `sortGroups: 'none'` (default) to preserve the exact order of `keys`, or `'asc'` / `'desc'` to order categories by total volume.
- Hovering or keyboard-focusing any category arc highlights its connected ribbons and adjacent arcs while dimming unrelated flows.
