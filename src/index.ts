import { registerCuratedChartD3 } from './core/d3-curated';
import { registerComponentDefinitions } from './core/dom';
import './core/chart-view-controller';
import {
  CORE_COMPONENT_REGISTRY,
  configureChartFeatures
} from './core/registry';
import type { ChartBootstrapOptions, ChartFeaturesConfig } from './core/types';
import { MCBarItem } from './presentation/items/bar.item';
import { MCCandlestickItem } from './presentation/items/candlestick.item';
import { MCLineItem, MCPointItem } from './presentation/items/line.item';
import { MCArcItem } from './presentation/items/arc.item';
import { MCCellItem } from './presentation/items/cell.item';
import { MCRadarItem } from './presentation/items/radar.item';
import {
  MCSankeyLinkItem,
  MCSankeyNodeItem
} from './presentation/items/sankey.item';
import {
  MCChordArcItem,
  MCChordRibbonItem
} from './presentation/items/chord.item';
import { MCScatterItem } from './presentation/items/scatter.item';
import {
  MCTreeLinkItem,
  MCTreeNodeItem
} from './presentation/items/tree.item';
import { MCCirclePackingItem } from './presentation/items/circle-packing.item';
import { MCFunnelItem } from './presentation/items/funnel.item';
import {
  MCBumpPointItem,
  MCBumpSeriesItem
} from './presentation/items/bump.item';
import {
  MCBoxplotItem,
  MCBoxplotOutlierItem
} from './presentation/items/boxplot.item';
import { MCRadialBarItem } from './presentation/items/radial-bar.item';
import { MCLineChart } from './charts/mc-line-chart';
import { MCBarChart } from './charts/mc-bar-chart';
import { MCCandlestickChart } from './charts/mc-candlestick-chart';
import { MCPieChart } from './charts/mc-pie-chart';
import { MCHeatmapChart } from './charts/mc-heatmap-chart';
import { MCRadarChart } from './charts/mc-radar-chart';
import { MCSunburstChart } from './charts/mc-sunburst-chart';
import { MCSankeyChart } from './charts/mc-sankey-chart';
import { MCChordChart } from './charts/mc-chord-chart';
import { MCScatterChart } from './charts/mc-scatter-chart';
import { MCTreemapChart } from './charts/mc-treemap-chart';
import { MCTreeChart } from './charts/mc-tree-chart';
import { MCCirclePackingChart } from './charts/mc-circle-packing-chart';
import { MCGaugeChart } from './charts/mc-gauge-chart';
import { MCFunnelChart } from './charts/mc-funnel-chart';
import { MCBumpChart } from './charts/mc-bump-chart';
import { MCBoxplotChart } from './charts/mc-boxplot-chart';
import { MCRadialBarChart } from './charts/mc-radial-bar-chart';

registerCuratedChartD3();

// Core Engine
export * from './core/i18n';
export * from './core/format';
export * from './core/types';
export * from './core/features';
export * from './core/csv-export';
export * from './core/selection-engine';
export * from './core/theme';
export * from './core/label-truncate';
export * from './core/label-engine';
export * from './core/animation-engine';
export * from './core/aria-engine';
export * from './core/event-engine';
export * from './core/marker-engine';
export {
  PatternEngine,
  patternDots,
  patternLines,
  patternSquares,
  patternCrosshatch,
  linearGradientDef,
  radialGradientDef
} from './core/pattern-engine';
export * from './core/legend-engine';
export * from './core/threshold-clip';
export * from './core/scale-manager';
export * from './core/d3-context';
export * from './core/registry';
export * from './core/base-chart';

// Model Layer (Pure Data, Scale & Geometry Computation)
export * from './models/bar.model';
export * from './models/candlestick.model';
export * from './models/line.model';
export * from './models/pie.model';
export * from './models/heatmap.model';
export * from './models/radar.model';
export * from './models/sunburst.model';
export * from './models/sankey.model';
export * from './models/chord.model';
export * from './models/scatter.model';
export * from './models/treemap.model';
export * from './models/tree.model';
export * from './models/circle-packing.model';
export * from './models/gauge.model';
export * from './models/funnel.model';
export * from './models/bump.model';
export * from './models/boxplot.model';
export * from './models/radial-bar.model';

// Presentation Layer — Dumb Item Components & Renderers
export * from './presentation/items/bar.item';
export * from './presentation/items/candlestick.item';
export * from './presentation/items/line.item';
export * from './presentation/items/arc.item';
export * from './presentation/items/cell.item';
export * from './presentation/items/radar.item';
export * from './presentation/items/sankey.item';
export * from './presentation/items/chord.item';
export * from './presentation/items/scatter.item';
export * from './presentation/items/tree.item';
export * from './presentation/items/circle-packing.item';
export * from './presentation/items/funnel.item';
export * from './presentation/items/bump.item';
export * from './presentation/items/boxplot.item';
export * from './presentation/items/radial-bar.item';

// Presentation Layer — Dumb Layer Renderers
export * from './presentation/layers/bar.layers';
export * from './presentation/layers/candlestick.layers';
export * from './presentation/layers/line.layers';
export * from './presentation/layers/pie.layers';
export * from './presentation/layers/heatmap.layers';
export * from './presentation/layers/radar.layers';
export * from './presentation/layers/sunburst.layers';
export * from './presentation/layers/sankey.layers';
export * from './presentation/layers/chord.layers';
export * from './presentation/layers/scatter.layers';
export * from './presentation/layers/treemap.layers';
export * from './presentation/layers/tree.layers';
export * from './presentation/layers/circle-packing.layers';
export * from './presentation/layers/gauge.layers';
export * from './presentation/layers/funnel.layers';
export * from './presentation/layers/bump.layers';
export * from './presentation/layers/boxplot.layers';
export * from './presentation/layers/radial-bar.layers';

// Capability Layer Web Components
export * from './components/mc-label';
export * from './components/mc-truncate';
export * from './components/mc-tooltip';
export * from './components/mc-def';
export * from './components/mc-chart-state';
export * from './components/mc-legend';
export * from './components/mc-animation';
export * from './components/mc-aria';
export * from './components/mc-marker';
export * from './components/layers/mc-layers';

// Chart Orchestrator Web Components
export * from './charts/mc-line-chart';
export * from './charts/mc-bar-chart';
export * from './charts/mc-candlestick-chart';
export * from './charts/mc-pie-chart';
export * from './charts/mc-heatmap-chart';
export * from './charts/mc-radar-chart';
export * from './charts/mc-sunburst-chart';
export * from './charts/mc-sankey-chart';
export * from './charts/mc-chord-chart';
export * from './charts/mc-scatter-chart';
export * from './charts/mc-treemap-chart';
export * from './charts/mc-tree-chart';
export * from './charts/mc-circle-packing-chart';
export * from './charts/mc-gauge-chart';
export * from './charts/mc-funnel-chart';
export * from './charts/mc-bump-chart';
export * from './charts/mc-boxplot-chart';
export * from './charts/mc-radial-bar-chart';

export const COMPONENT_REGISTRY: Record<string, CustomElementConstructor> = {
  // Capability & Layer Components
  ...CORE_COMPONENT_REGISTRY,

  // Dumb Presentation Item Components
  'mc-bar-item': MCBarItem,
  'mc-candlestick-item': MCCandlestickItem,
  'mc-line-item': MCLineItem,
  'mc-point-item': MCPointItem,
  'mc-arc-item': MCArcItem,
  'mc-cell-item': MCCellItem,
  'mc-radar-item': MCRadarItem,
  'mc-sankey-node-item': MCSankeyNodeItem,
  'mc-sankey-link-item': MCSankeyLinkItem,
  'mc-chord-arc-item': MCChordArcItem,
  'mc-chord-ribbon-item': MCChordRibbonItem,
  'mc-scatter-item': MCScatterItem,
  'mc-tree-node-item': MCTreeNodeItem,
  'mc-tree-link-item': MCTreeLinkItem,
  'mc-circle-packing-item': MCCirclePackingItem,
  'mc-funnel-item': MCFunnelItem,
  'mc-bump-series-item': MCBumpSeriesItem,
  'mc-bump-point-item': MCBumpPointItem,
  'mc-boxplot-item': MCBoxplotItem,
  'mc-boxplot-outlier': MCBoxplotOutlierItem,
  'mc-radial-bar-item': MCRadialBarItem,

  // Chart Orchestrator Components
  'mc-line-chart': MCLineChart,
  'mc-bar-chart': MCBarChart,
  'mc-candlestick-chart': MCCandlestickChart,
  'mc-pie-chart': MCPieChart,
  'mc-heatmap-chart': MCHeatmapChart,
  'mc-radar-chart': MCRadarChart,
  'mc-sunburst-chart': MCSunburstChart,
  'mc-sankey-chart': MCSankeyChart,
  'mc-chord-chart': MCChordChart,
  'mc-scatter-chart': MCScatterChart,
  'mc-treemap-chart': MCTreemapChart,
  'mc-tree-chart': MCTreeChart,
  'mc-circle-packing-chart': MCCirclePackingChart,
  'mc-gauge-chart': MCGaugeChart,
  'mc-funnel-chart': MCFunnelChart,
  'mc-bump-chart': MCBumpChart,
  'mc-boxplot-chart': MCBoxplotChart,
  'mc-radial-bar-chart': MCRadialBarChart
};

/**
 * Registers all modern-charts custom elements idempotently and loads enabled features.
 */
export function registerModernCharts(
  options?: ChartBootstrapOptions | ChartFeaturesConfig
): Promise<void> {
  registerComponentDefinitions(COMPONENT_REGISTRY);
  return configureChartFeatures(options);
}

registerComponentDefinitions(COMPONENT_REGISTRY);
