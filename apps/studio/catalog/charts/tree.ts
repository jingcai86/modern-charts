import { SAMPLE_TREE_DATA } from '../../sample-data';
import type { ChartCatalogEntry } from '../types';

export const TREE_CHART_ENTRY: ChartCatalogEntry = {
  id: 'tree',
  title: 'Tree Hierarchy Chart',
  tagName: 'mc-tree-chart',
  status: 'stable',
  summary:
    'Apache ECharts-style hierarchical node-link tree chart (d3-hierarchy + d3-tree) with horizontal, vertical, and radial layouts, curved or orthogonal edges, interactive branch expand/collapse, configurable initial depth, shared themes, tooltips, and node events.',
  subComponents: [
    'mc-theme-layer',
    'mc-view-layer',
    'mc-animation-layer',
    'mc-aria-layer',
    'mc-label',
    'mc-tree-node-item',
    'mc-tree-link-item'
  ],
  defaultLayers: ['links', 'nodes', 'labels', 'legends'],
  supportsMarkers: false,
  supportsCartesianScales: false,
  supportsViewZoom: true,
  createDefaultConfig: (themeMode) => ({
    data: SAMPLE_TREE_DATA,
    autoSize: true,
    title: 'Platform Organization Tree',
    layout: 'horizontal',
    edgeShape: 'curve',
    edgeForkPosition: 0.5,
    initialTreeDepth: 2,
    expandAndCollapse: true,
    nodeSize: 10,
    linkWidth: 1.75,
    linkOpacity: 0.65,
    curveness: 0.5,
    inheritColorFromParent: true,
    focusMode: 'none',
    enableLabels: true,
    themeMode,
    palette: 'shadcn',
    view: { zoomable: true, pannable: true, showControls: true, maxZoom: 6 },
    animate: true,
    motionConfig: 'default',
    ariaLabel: 'Platform organization hierarchy tree chart',
    isInteractive: true,
    isFocusable: true
  }),
  specificAttributes: [
    {
      configPath: 'layout',
      attrName: 'layout',
      category: 'Chart-Specific',
      control: 'select',
      description:
        'Tree geometry: horizontal orthogonal, vertical orthogonal, or radial polar layout.',
      defaultValue: 'horizontal',
      options: [
        { label: 'Horizontal', value: 'horizontal' },
        { label: 'Vertical', value: 'vertical' },
        { label: 'Radial', value: 'radial' }
      ]
    },
    {
      configPath: 'orient',
      attrName: 'orient',
      category: 'Chart-Specific',
      control: 'select',
      description:
        'Growth direction for orthogonal layouts (LR/RL for horizontal, TB/BT for vertical).',
      defaultValue: 'LR',
      options: [
        { label: 'Left to Right (LR)', value: 'LR' },
        { label: 'Right to Left (RL)', value: 'RL' },
        { label: 'Top to Bottom (TB)', value: 'TB' },
        { label: 'Bottom to Top (BT)', value: 'BT' }
      ]
    },
    {
      configPath: 'edgeShape',
      attrName: 'edge-shape',
      category: 'Chart-Specific',
      control: 'select',
      description:
        'Parent-child link path style: smooth cubic curves or orthogonal/radial polylines.',
      defaultValue: 'curve',
      options: [
        { label: 'Curve', value: 'curve' },
        { label: 'Polyline', value: 'polyline' }
      ]
    },
    {
      configPath: 'initialTreeDepth',
      attrName: 'initial-tree-depth',
      category: 'Chart-Specific',
      control: 'range',
      min: -1,
      max: 6,
      step: 1,
      description:
        'Initial expansion depth (-1 expands all levels; 0 shows root only; 2 expands two levels).',
      defaultValue: 2
    },
    {
      configPath: 'expandAndCollapse',
      attrName: 'expand-and-collapse',
      category: 'Chart-Specific',
      control: 'boolean',
      description:
        'Allows clicking or keyboard-activating any branch node to expand or collapse its subtree.',
      defaultValue: true
    },
    {
      configPath: 'nodeSize',
      attrName: 'node-size',
      category: 'Chart-Specific',
      control: 'range',
      min: 4,
      max: 22,
      step: 1,
      description: 'Diameter of each tree node circle in pixels.',
      defaultValue: 10
    },
    {
      configPath: 'linkWidth',
      attrName: 'link-width',
      category: 'Chart-Specific',
      control: 'range',
      min: 0.5,
      max: 5,
      step: 0.25,
      description: 'Stroke width of parent-child links in pixels.',
      defaultValue: 1.75
    },
    {
      configPath: 'linkOpacity',
      attrName: 'link-opacity',
      category: 'Chart-Specific',
      control: 'range',
      min: 0.15,
      max: 1,
      step: 0.05,
      description: 'Base stroke opacity of parent-child tree links.',
      defaultValue: 0.65
    },
    {
      configPath: 'curveness',
      attrName: 'curveness',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 1,
      step: 0.05,
      description: 'Bezier curvature tension for curved parent-child edges.',
      defaultValue: 0.5
    },
    {
      configPath: 'edgeForkPosition',
      attrName: 'edge-fork-position',
      category: 'Chart-Specific',
      control: 'range',
      min: 0.1,
      max: 0.9,
      step: 0.05,
      description: 'Fork position along parent-child span when edgeShape is polyline.',
      defaultValue: 0.5
    },
    {
      configPath: 'inheritColorFromParent',
      attrName: 'inherit-color-from-parent',
      category: 'Chart-Specific',
      control: 'boolean',
      description:
        'When true, descendants inherit their top-level branch color; when false, colors vary by depth.',
      defaultValue: true
    },
    {
      configPath: 'focusMode',
      attrName: 'focus-mode',
      category: 'Chart-Specific',
      control: 'select',
      description:
        'Hover/focus highlight scope (ancestor = path to root, descendant = visible subtree).',
      defaultValue: 'none',
      options: [
        { label: 'None (Hovered Node Only)', value: 'none' },
        { label: 'Ancestor (Path to Root)', value: 'ancestor' },
        { label: 'Descendant (Visible Subtree)', value: 'descendant' }
      ]
    },
    {
      configPath: 'enableLabels',
      attrName: 'enable-labels',
      category: 'Chart-Specific',
      control: 'boolean',
      description:
        'Renders Pretext-clamped node labels alongside each node across all layouts.',
      defaultValue: true
    }
  ]
};
