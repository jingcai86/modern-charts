# `<mc-boxplot-chart>` — Box Plot Chart

- **Tag**: `<mc-boxplot-chart>`
- **Subpath Import**: `import 'modern-charts/boxplot';`
- **Class / Item Exports**: `MCBoxplotChart`, `MCBoxplotItem`, `MCBoxplotOutlierItem`, `computeBoxplotChartModel`, `registerBoxplotChart`
- **Default Layers**: `['grid', 'axes', 'boxes', 'outliers', 'markers', 'labels', 'legends']`
- **Supports Markers/Thresholds**: Yes (`markers` / `<mc-marker>`)
- **Supports Cartesian Scales**: Yes (band category scale + linear/log/symlog/sqrt value scale; swaps axes in horizontal layout)

## Data Schema (`BoxplotDatum[]`)

Array of statistical five-number summary records with optional individual outlier values.

```ts
interface BoxplotDatum {
  category: string;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  outliers?: number[];
  color?: string;
  label?: string;
}
```

## Chart-Specific Config Options & Attributes

| `chart.config` Key | HTML Attribute | Type | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `layout` | `layout` | `'vertical' \| 'horizontal'` | `'vertical'` | Orientation (vertical: categories on X; horizontal: categories on Y) |
| `indexBy` | `index-by` | `string` | `'category'` | Property key used for categorical axis labels |
| `padding` | `padding` | `number` (`0.05`–`0.85`) | `0.36` | Band padding between adjacent categories |
| `boxWidth` | `box-width` | `number` | Auto | Explicit IQR box thickness in pixels |
| `boxFillOpacity` | `box-fill-opacity` | `number` (`0`–`1`) | `0.32` | Fill opacity of the Q1–Q3 interquartile range box |
| `boxBorderWidth` | `box-border-width` | `number` | `1.75` | Border stroke width around the Q1–Q3 box |
| `whiskerWidth` | `whisker-width` | `number` | `1.75` | Stroke width of whisker stems and end caps |
| `whiskerCapRatio` | `whisker-cap-ratio` | `number` (`0`–`1`) | `0.55` | Whisker end-cap width relative to box thickness |
| `medianWidth` | `median-width` | `number` | `2.5` | Stroke width of the median indicator line |
| `borderRadius` | `border-radius` | `number` | `3` | Corner radius of each IQR box rectangle |
| `showOutliers` | `show-outliers` | `boolean` | `true` | Render individual outlier circle points from `datum.outliers` |
| `outlierRadius` | `outlier-radius` | `number` | `4` | Circle radius of outlier points in pixels |
| `enableLabels` | `enable-labels` | `boolean` | `false` | Render numeric median labels beside each box |
| `min` / `max` | `min` / `max` | `number` | Auto | Explicit lower / upper numeric domain bounds |
| `xTitle` | `x-title` | `string` | `undefined` | Horizontal axis title |
| `yTitle` | `y-title` | `string` | `undefined` | Vertical axis title |

## Minimal Working Example

```html
<mc-boxplot-chart id="latency" style="width: 100%; height: 380px;"></mc-boxplot-chart>
<script type="module">
  import 'modern-charts/boxplot';

  document.getElementById('latency').config = {
    data: [
      { category: 'Gateway', min: 18, q1: 32, median: 46, q3: 64, max: 92, outliers: [118, 134] },
      { category: 'Auth', min: 12, q1: 24, median: 35, q3: 51, max: 76, outliers: [104] },
      { category: 'Search', min: 28, q1: 48, median: 68, q3: 94, max: 128, outliers: [12, 156] },
      { category: 'Checkout', min: 22, q1: 38, median: 54, q3: 75, max: 108, outliers: [142] }
    ],
    layout: 'vertical',
    showOutliers: true,
    title: 'API Latency Distribution (ms)',
    xTitle: 'Service',
    yTitle: 'Latency (ms)',
    ariaLabel: 'API latency distribution box plot chart'
  };
</script>
```

## Common Pitfalls

- Each datum must provide finite numeric `min`, `q1`, `median`, `q3`, and `max` values; `outliers` is an optional numeric array.
- The value scale automatically fits all whiskers and visible outliers with 8% padding; set `showOutliers: false` to hide outliers and tighten the scale to whisker bounds.
- Both boxes (`boxplotBox` / `boxplot-box`) and outliers (`boxplotOutlier` / `boxplot-outlier`) are keyboard-focusable, selectable, and emit dedicated tooltips.
