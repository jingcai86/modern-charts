# `<mc-tree-chart>` — Tree Hierarchy Chart

- **Tag**: `<mc-tree-chart>`
- **Subpath Import**: `import 'modern-charts/tree';`
- **Class / Item Exports**: `MCTreeChart`, `MCTreeNodeItem`, `MCTreeLinkItem`, `computeTreeChartModel`, `registerTreeChart`
- **Default Layers**: `['links', 'nodes', 'labels', 'legends']`
- **Supports Markers/Thresholds**: No
- **Supports Expand/Collapse**: Yes (click or press Enter/Space on any branch node to toggle its subtree, or call `expandNode()`, `collapseNode()`, `toggleNode()`, `expandAll()`, `collapseAll()`, `resetExpansion()`)

## WebGL2 Rendering

Set `renderer: 'webgl'` to prefer WebGL2 or use `renderer: 'auto'` with `webglThreshold` to activate it for dense data. The chart falls back to SVG when WebGL2 is unavailable.

WebGL2 draws the visible nodes and links. The chart keeps labels and legends in SVG and supports branch expansion, tooltips, and selection. The Studio Tree playground includes a generated 2,500-node dataset.

Arrow keys reach every visible node through a single keyboard focus target. Branch expansion and collapse update GPU geometry directly. SVG handles paint servers and keyed transitions.

## Data Schema (`TreeNode`)

Single root node of a nested hierarchy. Values are optional (ideal for org charts, file trees, or dependency graphs). Any branch node may optionally set `collapsed: true` to start collapsed.

```ts
interface TreeNode {
  name: string;
  value?: number;
  color?: string;
  collapsed?: boolean;
  children?: TreeNode[];
}
```

## Chart-Specific Config Options & Attributes

| `chart.config` Key | HTML Attribute | Type | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `layout` | `layout` | `'horizontal' \| 'vertical' \| 'radial'` | `'horizontal'` | Tree geometry (orthogonal horizontal, orthogonal vertical, or polar radial) |
| `orient` | `orient` | `'LR' \| 'RL' \| 'TB' \| 'BT'` | `'LR'` / `'TB'` | Growth direction for orthogonal layouts |
| `edgeShape` | `edge-shape` | `'curve' \| 'polyline'` | `'curve'` | Smooth Bezier curves or orthogonal/radial fork polylines |
| `edgeForkPosition` | `edge-fork-position` | `number` (`0.05`–`0.95`) | `0.5` | Fork bend position along parent-child span in `polyline` mode |
| `initialTreeDepth` | `initial-tree-depth` | `number` | `2` | Depth expanded initially (`-1` expands all levels; `0` shows root only) |
| `expandAndCollapse` | `expand-and-collapse` | `boolean` | `true` | Enable interactive branch expand/collapse on click & keyboard activation |
| `nodeSize` | `node-size` | `number` | `10` | Diameter of node circles in pixels |
| `linkWidth` | `link-width` | `number` | `1.75` | Stroke width of parent-child links |
| `linkOpacity` | `link-opacity` | `number` | `0.65` | Stroke opacity of parent-child links |
| `curveness` | `curveness` | `number` (`0`–`1`) | `0.5` | Curvature tension for curved links |
| `inheritColorFromParent` | `inherit-color-from-parent` | `boolean` | `true` | Inherit top-level branch colors (`false` colors by depth) |
| `focusMode` | `focus-mode` | `'none' \| 'ancestor' \| 'descendant'` | `'none'` | Hover/focus highlight scope |
| `enableLabels` | `enable-labels` | `boolean` | `true` | Render Pretext-clamped node labels |

## Minimal Working Example

```html
<mc-tree-chart id="tree" style="width: 100%; height: 420px;"></mc-tree-chart>
<script type="module">
  import 'modern-charts/tree';

  document.getElementById('tree').config = {
    data: {
      name: 'Platform',
      children: [
        {
          name: 'Engineering',
          children: [
            {
              name: 'Runtime',
              children: [
                { name: 'Scheduler', value: 14 },
                { name: 'Memory', value: 11 }
              ]
            },
            { name: 'Frontend', value: 18 }
          ]
        },
        {
          name: 'Product',
          children: [
            { name: 'Analytics', value: 12 },
            { name: 'Studio', value: 16 }
          ]
        }
      ]
    },
    layout: 'horizontal',
    initialTreeDepth: 2,
    expandAndCollapse: true,
    title: 'Organization Tree',
    ariaLabel: 'Platform organization hierarchy tree'
  };
</script>
```

## Common Pitfalls

- `data` is a **single `TreeNode` object** (NOT an array).
- Collapsed branches are filled solid in their branch color and expose `aria-expanded="false"`, while expanded branches use a hollow fill with `aria-expanded="true"`.
- Set `initialTreeDepth: -1` to start with every branch expanded.

When a branch name contains a path separator such as `/` or a literal suffix such as `#2`, pass the original names as an array to `expandNode()` or `collapseNode()` (for example, `['Root', 'Team/Platform']`). You can also pass the exact path key from `getExpandedPaths()` or `getCollapsedPaths()`.
