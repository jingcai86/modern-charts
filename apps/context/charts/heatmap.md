# `<mc-heatmap-chart>` — Matrix Heatmap Chart

- **Tag**: `<mc-heatmap-chart>`
- **Subpath Import**: `import 'modern-charts/heatmap';`
- **Class / Item Exports**: `MCHeatmapChart`, `MCCellItem`, `computeHeatmapChartModel`, `registerHeatmapChart`
- **Default Layers**: `['axes', 'cells', 'labels', 'legends']`
- **Supports Markers/Thresholds**: No
- **Supports Cartesian Scales**: Band X & Band Y + sequential color scale

## Data Schema (`HeatmapRow[]`)

Array of row objects where `id` is the Y-axis row label and `data` contains `{ x, y }` cells (`x` = column key, `y` = numeric intensity).

```ts
interface HeatmapRow {
  id: string;
  data: Array<{ x: string; y: number }>;
}
```

## Chart-Specific Config Options & Attributes

| `chart.config` Key | HTML Attribute | Type | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `colorScheme` | `color-scheme` | `'theme'` or `(count: number) => readonly string[]` | `'theme'` | Use the active palette or return custom colors from a JavaScript callback. |
| `colorRampAdjust` | `color-ramp-adjust` | `'start' \| 'end' \| 'both'` | `'both'` | Choose which ends to trim or pad when the callback returns a different number of colors. |
| `cellShape` | `cell-shape` | `'rect' \| 'circle'` | `'rect'` | Cell marker geometry |
| `cellPadding` | `cell-padding` | `number` (`0`–`0.5`) | `0.1` | Padding ratio between cells |
| `borderRadius` | `border-radius` | `number` | `6` | Corner radius for `'rect'` cells |
| `enableLabels` | `enable-labels` | `boolean` | `true` | Render numeric value inside each cell |

## Heatmap Color Legend

The heatmap color legend appears centered below the plot by default. Set `chart.config.legend` or add a direct `<mc-legend>` child to customize it. Continuous mode uses a smooth gradient. Discrete mode divides the color domain into `steps` equal ranges and gives the cells and their legend blocks the same colors.

| Config key under `legend` | `<mc-legend>` attribute | Behavior |
| :--- | :--- | :--- |
| `type` | `type` | `'continuous'` (default) or `'discrete'`. |
| `enabled` | `enabled` | Show the color legend. Defaults to `true`. |
| `steps` | `steps` | Requested custom color count and number of discrete color blocks (`1`–`100`). Defaults to `10`. |
| `min`, `max` | `min`, `max` | Override the shared color domain. Otherwise, the chart bounds or the data bounds apply. |
| `colorScheme` | `color-scheme` | Set to `'theme'` to use the active palette for both the cells and the legend. Omit to inherit the chart's ramp. |
| `position` | `position` | `top-left`, `top-center`, `top-right`, `right-top`, `right-center`, `right-bottom`, `bottom-right`, `bottom-center`, `bottom-left`, `left-bottom`, `left-center`, or `left-top`. The default is centered at the bottom. Bare sides remain supported. |
| `align` | `align` | With `top`, `bottom`, `left`, or `right`, choose `start`, `middle` (default), or `end` along the side. Named positions set their own alignment. Start and end are left and right on horizontal legends, and top and bottom on vertical legends, regardless of text direction. |
| `width`, `height` | `width`, `height` | Requested SVG dimensions in pixels, bounded by available space. Omit for position-specific sizing. |
| `borderRadius`, `blockGap` | `border-radius`, `block-gap` | Corner radius (default `4px`) and spacing between discrete blocks (default `2px`). Both accept `0`. |
| `labelPlacement` | `label-placement` | `'ends'` (default), `'ticks'` for discrete range boundaries, or `'none'`. Continuous mode uses end labels unless set to `'none'`. |
| `minLabel`, `maxLabel` | `min-label`, `max-label` | Custom text at the ends of the legend. |
| `tickFormat` | `tick-format` | Locale-aware `Intl.NumberFormatOptions`, such as `{ maximumFractionDigits: 1 }`. Use a JSON object in HTML. JavaScript also accepts `(value) => string`. |
| `fontSize`, `padding` | `font-size`, `padding` | Label font size (default `10px`) and outer spacing in pixels. Config padding accepts a number or an object with `top`, `right`, `bottom`, and `left`. |
| `enableTooltip`, `tooltip` | `enable-tooltip`, nested `<mc-tooltip>` | Show a dedicated legend tooltip on hover and keyboard focus. Set `enableTooltip: false` or `tooltip: false` to hide it. |

Each discrete range includes its lower bound and excludes its upper bound. The last range also includes the domain maximum. Values outside the domain take the nearest end color. Set `legend.enabled: false` or remove `'legends'` from `layers` to hide the legend while keeping the cell colors.

Each discrete legend tooltip receives the range on `datum.meta`, with numeric `min`, `max`, and boolean `maxInclusive`.

```ts
chart.config = {
  ...chart.config,
  legend: {
    type: 'discrete',
    position: 'bottom-left',
    min: 0,
    max: 100,
    steps: 5,
    width: 240,
    height: 14,
    borderRadius: 3,
    blockGap: 2,
    labelPlacement: 'ticks',
    tickFormat: { minimumFractionDigits: 1, maximumFractionDigits: 1 },
    tooltip: {
      formatter: ({ datum }) => {
        const range = datum?.meta;
        if (!range) return undefined;
        return `${range.min}% ≤ load ${range.maxInclusive ? '≤' : '<'} ${range.max}%`;
      }
    }
  }
};
```

The corresponding declarative legend goes inside `<mc-heatmap-chart>`.

```html
<mc-legend type="discrete" position="bottom-left" min="0" max="100" steps="5"
  width="240" height="14" border-radius="3" block-gap="2"
  label-placement="ticks"
  tick-format='{"minimumFractionDigits":1,"maximumFractionDigits":1}'></mc-legend>
```

## Custom Colors

The heatmap defaults to **Active palette**. Two or more configured `colors` become ramp stops. A single configured color seeds a ramp, and omitting `colors` uses the first theme color.

In Studio, choose **Custom colors** to define a ramp. In JavaScript, set `chart.config.colorScheme` to a function that receives the requested number of colors from `legend.steps`, which defaults to 10. A discrete legend with equal domain endpoints requests one color. Return hex, RGB, or HSL colors ordered from low to high. Heatmap cells and their continuous or discrete color legend share the resulting ramp.

The chart adjusts the callback's array to the requested count. `'start'` trims colors at the beginning or repeats the first color. `'end'` trims colors at the end or repeats the last color. `'both'` splits the adjustment evenly and applies an odd remainder at the end. If the callback returns three colors for five steps, the default repeats the first and last colors once each. If it returns six colors for five steps, the default drops the last color.

An explicit `legend.colorScheme: 'theme'` takes precedence over the chart callback. Omit the override to use the custom ramp for both cells and legend. An empty or invalid return value or a thrown error falls back to the active palette. In HTML, use `color-scheme="theme"`.

```js
import { registerHeatmapChart } from 'modern-charts/heatmap';

await registerHeatmapChart();

const chart = document.createElement('mc-heatmap-chart');
chart.style.height = '320px';
document.body.append(chart);

chart.config = {
  title: 'API Load by Hour',
  data: [
    { id: 'Mon', data: [{ x: '09:00', y: 24 }, { x: '12:00', y: 78 }] },
    { id: 'Tue', data: [{ x: '09:00', y: 31 }, { x: '12:00', y: 92 }] }
  ],
  colorScheme: (count) => ['#18365c', '#207c80', '#f8d477'].slice(0, count),
  colorRampAdjust: 'both',
  legend: { type: 'discrete', steps: 5 }
};
```

## Minimal Working Example

```html
<mc-heatmap-chart id="hm" style="width: 100%; height: 380px;"></mc-heatmap-chart>
<script type="module">
  import 'modern-charts/heatmap';

  document.getElementById('hm').config = {
    data: [
      { id: 'Mon', data: [{ x: '09:00', y: 24 }, { x: '12:00', y: 78 }, { x: '15:00', y: 65 }] },
      { id: 'Tue', data: [{ x: '09:00', y: 31 }, { x: '12:00', y: 92 }, { x: '15:00', y: 54 }] },
      { id: 'Wed', data: [{ x: '09:00', y: 18 }, { x: '12:00', y: 61 }, { x: '15:00', y: 88 }] }
    ],
    colorScheme: 'theme',
    cellShape: 'rect',
    borderRadius: 6,
    enableLabels: true,
    title: 'API Load by Day & Hour',
    ariaLabel: 'API load heatmap matrix'
  };
</script>
```

## Common Pitfalls

- Each cell uses `{ x: '<column>', y: <number> }` (NOT `value`).
- Saved scheme names now resolve to the active palette. A saved `legend.colorScheme` still overrides a chart callback. Remove that legend setting when migrating to a custom ramp.
