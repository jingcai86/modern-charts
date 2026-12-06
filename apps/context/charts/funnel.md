# `<mc-funnel-chart>` — Ordered Conversion Funnel Chart

- **Tag**: `<mc-funnel-chart>`
- **Subpath Import**: `import 'modern-charts/funnel';`
- **Class / Item Exports**: `MCFunnelChart`, `MCFunnelItem`, `computeFunnelChartModel`, `funnelStagePath`, `registerFunnelChart`
- **Default Layers**: `['stages', 'labels', 'legends']`
- **Supports Markers/Thresholds**: No
- **Supports Cartesian Scales**: No (ordered stage layout along primary axis; value-proportional breadth centered along cross-axis)

## Data Schema (`FunnelDatum[]`)

Ordered array of funnel stages. **Input order is always preserved** (stages are never auto-sorted).

```ts
interface FunnelDatum {
  id: string;
  label?: string;
  value: number;
  color?: string;
}
```

## Computed Conversion Metrics & Explicit Zero-Stage Behavior

For each stage `i`, `computeFunnelChartModel` exposes:

- `conversionFromFirst: number | null` (aliases: `fromFirstPct`, `overallConversion`) — `(value[i] / value[0]) * 100` when `value[0] > 0`, otherwise **`null`**.
- `conversionFromPrevious: number | null` (aliases: `fromPreviousPct`, `stepConversion`) — for stage `0`, `100` when `value[0] > 0` else **`null`**; for stage `i > 0`, `(value[i] / value[i - 1]) * 100` when `value[i - 1] > 0`, otherwise **`null`**.
- `isZeroStage: boolean` — `true` when `value <= 0`.

**Zero-stage behavior (guaranteed, never `NaN` or `Infinity`):**

1. **Rendering**: A stage with `value === 0` renders cleanly in its exact input slot as a minimal centered hairline/sliver (`zeroStageMinSize` px, default `4`, dashed stroke) rather than collapsing out of the DOM, losing focusability, or falsely bulging toward neighbor stages.
2. **Conversion math**:
   - If the **first stage** has `value === 0`, `conversionFromFirst` is `null` for all stages (preventing `0 / 0 = NaN` and `>0 / 0 = Infinity`).
   - If the **previous stage** has `value === 0`, `conversionFromPrevious` is `null` for the following stage (preventing division by zero).
   - Tooltips and labels display `'—'` whenever a conversion percentage is `null`; CSV export outputs an empty cell (`''`).
3. **All-zero datasets**: A funnel whose stages all have `value === 0` is treated as plottable (not empty) and renders all stages as minimal slivers with `isZeroStage: true` and `null` conversion percentages.
4. **Interactivity & Accessibility**: Zero stages remain present in SVG DOM (`.mc-funnel-stage[data-zero-stage="true"]`), keyboard-focusable (`tabindex="0"`, `aria-roledescription="funnel stage"`), selectable, and hoverable with full unified tooltips and `funnelStage` events.

## Chart-Specific Config Options & Attributes

| `chart.config` Key | HTML Attribute | Type | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `layout` | `layout` | `'vertical' \| 'horizontal'` | `'vertical'` | Flow direction (`'vertical'` top-to-bottom or `'horizontal'` left-to-right) |
| `shapeBlending` | `shape-blending` | `number` | `0.66` | Curvature and edge blending between adjacent stages (`0` = straight rectangles, `1` = continuous smooth curves) |
| `spacing` | `spacing` | `number` | `4` | Gap between adjacent stages in pixels |
| `zeroStageMinSize` | `zero-stage-min-size` | `number` | `4` | Minimum visible hairline sliver size in pixels for stages with `value === 0` |
| `currentPartSizeExtension` | `current-part-size-extension` | `number` | `8` | Hover expansion in pixels applied along the value axis |
| `enableLabels` | `enable-labels` | `boolean` | `true` | Renders stage labels (`label: value (conversion%)`) |
| `showConversion` | `show-conversion` | `boolean` | `true` | Includes conversion percentage from first stage in default stage labels |
| `enableBeforeSeparators` | `enable-before-separators` | `boolean` | `false` | Draws subtle guide separators at the leading edge of each stage |
| `enableAfterSeparators` | `enable-after-separators` | `boolean` | `false` | Draws subtle guide separators at the trailing edge of each stage |
| `valueFormat` | — (JS only) | `(value, stage) => string` | grouped number | Custom formatter for stage count display |
| `labelFormat` | — (JS only) | `(stage) => string` | default label | Custom formatter for rendered stage label text |

## Minimal Working Example

```html
<mc-funnel-chart id="funnel" style="width: 100%; height: 380px;"></mc-funnel-chart>
<script type="module">
  import 'modern-charts/funnel';

  document.getElementById('funnel').config = {
    data: [
      { id: 'visits', label: 'Visits', value: 10000 },
      { id: 'signups', label: 'Sign-ups', value: 4200 },
      { id: 'activated', label: 'Activated', value: 1850 },
      { id: 'paid', label: 'Paid', value: 640 },
      { id: 'retained', label: 'Retained', value: 410 }
    ],
    layout: 'vertical',
    shapeBlending: 0.66,
    spacing: 4,
    showConversion: true,
    title: 'Product Conversion Funnel',
    ariaLabel: 'Product conversion funnel from Visits to Retained'
  };
</script>
```

## Common Pitfalls

- `data` is an **ordered `FunnelDatum[]` array** — stage order is preserved as given and never auto-sorted.
- Do not assume `conversionFromFirst` or `conversionFromPrevious` is always a number; handle `null` (displayed as `'—'`) whenever the first or previous stage has `value === 0`.
- Unified item events use `target: 'funnelStage'` (e.g. `chart.on('funnelStage:click', handler)`).
