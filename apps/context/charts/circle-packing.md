# `<mc-circle-packing-chart>` — Nested Circle Packing Hierarchy Chart

- **Tag**: `<mc-circle-packing-chart>`
- **Subpath Import**: `import 'modern-charts/circle-packing';`
- **Class / Item Exports**: `MCCirclePackingChart`, `MCCirclePackingItem`, `computeCirclePackingChartModel`, `registerCirclePackingChart`
- **Default Layers**: `['circles', 'labels', 'legends']`
- **Supports Markers/Thresholds**: No
- **Supports Cartesian Scales**: No (`d3.hierarchy` + `d3.pack` nested circle enclosure)
- **Supports Interactive Drilldown / Group Focus**: Yes (click any parent group circle to smoothly zoom in; click the focused group circle, backdrop, or breadcrumb bar — or call `chart.zoomOut()` / `chart.resetDrilldown()` / `chart.resetZoomFocus()` — to zoom back out)

## Data Schema (`HierarchyNode`)

Single root tree node (same `HierarchyNode` schema as `<mc-sunburst-chart>` and `<mc-treemap-chart>`). Leaf nodes carry numeric `value`; parent group circles automatically enclose their children and derive their total from descendant leaves.

```ts
interface HierarchyNode {
  name: string;
  value?: number;
  color?: string;
  children?: HierarchyNode[];
}
```

## Chart-Specific Config Options & Attributes

| `chart.config` Key | HTML Attribute | Type | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `padding` | `padding` | `number` | `4` | Padding in px between sibling circles and parent borders |
| `leavesOnly` | `leaves-only` | `boolean` | `false` | Hide enclosing parent group circles and render leaf circles only |
| `colorBy` | `color-by` | `'branch' \| 'depth' \| 'node'` | `'branch'` | Coloring dimension for packed circles (`'branch'`, `'depth'`, or `'node'`) |
| `inheritColorFromParent` | `inherit-color-from-parent` | `boolean` | `true` | Inherit top-level branch color when `colorBy` is omitted |
| `nodeOpacity` | `node-opacity` | `number` (`0.15`–`1`) | `0.9` | Fill opacity of leaf circles (parent circles scale smoothly by depth) |
| `minRadiusForLabel` | `min-radius-for-label` | `number` | `20` | Minimum circle radius in px required to render a Pretext-clamped label |
| `enableLabels` | `enable-labels` | `boolean` | `true` | Render Pretext-clamped labels inside circles whose radius meets `minRadiusForLabel` |
| `interactiveDrilldown` | `interactive-drilldown` | `boolean` | `true` | Allow clicking a parent group circle to zoom into it and clicking focused group / breadcrumb to zoom back out |

## Minimal Working Example

```html
<mc-circle-packing-chart id="pack" style="width: 100%; height: 420px;"></mc-circle-packing-chart>
<script type="module">
  import 'modern-charts/circle-packing';

  document.getElementById('pack').config = {
    data: {
      name: 'modern-charts',
      children: [
        {
          name: 'Core',
          children: [
            { name: 'Pretext Engine', value: 320 },
            { name: 'Scale Manager', value: 240 },
            { name: 'Event Engine', value: 180 }
          ]
        },
        {
          name: 'Charts',
          children: [
            {
              name: 'Hierarchy',
              children: [
                { name: 'Circle Packing', value: 195 },
                { name: 'Sunburst', value: 165 },
                { name: 'Treemap', value: 170 }
              ]
            },
            {
              name: 'Cartesian',
              children: [
                { name: 'Bar', value: 210 },
                { name: 'Line', value: 225 }
              ]
            }
          ]
        }
      ]
    },
    padding: 4,
    colorBy: 'branch',
    minRadiusForLabel: 20,
    enableLabels: true,
    interactiveDrilldown: true,
    title: 'Package Size by Module',
    ariaLabel: 'Package size circle packing hierarchy'
  };
</script>
```

## Common Pitfalls

- `data` is a **single `HierarchyNode` object** (NOT an array).
- The circle layer is named `'circles'` in `defaultLayers`: `['circles', 'labels', 'legends']`.
- Put numeric `value` on leaf nodes only; parent totals are summed automatically.
- Use `chart.focusGroup(['Charts', 'Hierarchy'])`, `chart.zoomOut()`, `chart.resetDrilldown()`, or `chart.resetZoomFocus()` for programmatic group zoom control.
