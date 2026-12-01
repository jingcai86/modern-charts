import { getGlobalPalette } from '../state/theme';
import type {
  BarDatum,
  GaugeDatum,
  HeatmapRow,
  HierarchyNode,
  LineSeries,
  PieDatum,
  RadarDatum,
  SankeyData,
  ScatterSeries,
  ThemeModePreference
} from '../../../src/index';
import {
  defaultBarRows,
  defaultPieRows,
  defaultLineSeries,
  defaultHeatmapRows,
  defaultRadarRows,
  defaultSunburstTree,
  defaultSankeyData,
  defaultScatterSeries,
  defaultTreemapTree,
  defaultGaugeSeries
} from './dynamic-updates-tab-data';

export type DynamicChartTabId =
  | 'bar'
  | 'pie'
  | 'line'
  | 'heatmap'
  | 'radar'
  | 'sunburst'
  | 'sankey'
  | 'scatter'
  | 'treemap'
  | 'gauge';

export interface DynamicChartTabSpec<TData = any> {
  id: DynamicChartTabId;
  label: string;
  tag: string;
  itemSingular: string;
  createDefaultData: () => TData;
  createConfig: (data: TData) => Record<string, any>;
  randomize: (data: TData) => TData;
  addItem: (data: TData) => TData;
  removeItem: (data: TData) => TData;
  canRemove: (data: TData) => boolean;
}

function nextItemId(prefix: string, currentIds: Array<string | number>): string {
  const ids = new Set(currentIds.map(String));
  let sequence = currentIds.length + 1;
  while (ids.has(`${prefix}${sequence}`)) sequence++;
  return `${prefix}${sequence}`;
}

export function createDynamicChartTabSpecs(themeMode: ThemeModePreference): readonly DynamicChartTabSpec[] {
  return [
    {
      id: 'bar',
      label: 'Bar',
      tag: 'mc-bar-chart',
      itemSingular: 'Quarter',
      createDefaultData: defaultBarRows,
      createConfig: (data) => ({
        data,
        autoSize: true,
        motionConfig: 'stiff',
        themeMode,
        palette: getGlobalPalette(),
        title: 'Live Bar Dataset',
        indexBy: 'quarter',
        keys: ['Cloud', 'Edge'],
        borderRadius: 6,
        margin: { top: 44, right: 20, bottom: 70, left: 48 }
      }),
      randomize: (rows: BarDatum[]) =>
        rows.map((row) => ({
          ...row,
          Cloud: Math.round(70 + Math.random() * 210),
          Edge: Math.round(45 + Math.random() * 145)
        })),
      addItem: (rows: BarDatum[]) => [
        ...rows,
        {
          quarter: nextItemId('Q', rows.map((row) => row.quarter)),
          Cloud: Math.round(90 + Math.random() * 190),
          Edge: Math.round(55 + Math.random() * 130)
        }
      ],
      removeItem: (rows: BarDatum[]) => (rows.length > 2 ? rows.slice(0, -1) : rows),
      canRemove: (rows: BarDatum[]) => rows.length > 2
    },
    {
      id: 'pie',
      label: 'Pie',
      tag: 'mc-pie-chart',
      itemSingular: 'Slice',
      createDefaultData: defaultPieRows,
      createConfig: (data) => ({
        data,
        autoSize: true,
        motionConfig: 'stiff',
        themeMode,
        palette: 'material',
        title: 'Live Donut Dataset',
        innerRadius: 0.5
      }),
      randomize: (rows: PieDatum[]) =>
        rows.map((row) => ({ ...row, value: Math.round(90 + Math.random() * 420) })),
      addItem: (rows: PieDatum[]) => [
        ...rows,
        {
          id: nextItemId('Region ', rows.map((row) => row.id)),
          value: Math.round(100 + Math.random() * 260)
        }
      ],
      removeItem: (rows: PieDatum[]) => (rows.length > 2 ? rows.slice(0, -1) : rows),
      canRemove: (rows: PieDatum[]) => rows.length > 2
    },
    {
      id: 'line',
      label: 'Line',
      tag: 'mc-line-chart',
      itemSingular: 'Point',
      createDefaultData: defaultLineSeries,
      createConfig: (data) => ({
        data,
        autoSize: true,
        motionConfig: 'stiff',
        themeMode,
        palette: getGlobalPalette(),
        title: 'Live Line Series',
        enableArea: true,
        areaOpacity: 0.14,
        curve: 'monotoneX',
        margin: { top: 44, right: 24, bottom: 70, left: 48 }
      }),
      randomize: (series: LineSeries[]) =>
        series.map((s) => ({
          ...s,
          data: s.data.map((pt) => ({
            ...pt,
            y: Math.round(65 + Math.random() * 185)
          }))
        })),
      addItem: (series: LineSeries[]) => {
        const nextX = nextItemId(
          'Q',
          (series[0]?.data ?? []).map((pt) => String(pt.x))
        );
        return series.map((s) => ({
          ...s,
          data: [
            ...s.data,
            { x: nextX, y: Math.round(75 + Math.random() * 175) }
          ]
        }));
      },
      removeItem: (series: LineSeries[]) =>
        (series[0]?.data.length ?? 0) > 2
          ? series.map((s) => ({ ...s, data: s.data.slice(0, -1) }))
          : series,
      canRemove: (series: LineSeries[]) => (series[0]?.data.length ?? 0) > 2
    },
    {
      id: 'heatmap',
      label: 'Heatmap',
      tag: 'mc-heatmap-chart',
      itemSingular: 'Row',
      createDefaultData: defaultHeatmapRows,
      createConfig: (data) => ({
        data,
        autoSize: true,
        motionConfig: 'stiff',
        themeMode,
        palette: getGlobalPalette(),
        title: 'Live Heatmap Matrix',
        margin: { top: 44, right: 24, bottom: 70, left: 54 }
      }),
      randomize: (rows: HeatmapRow[]) =>
        rows.map((row) => ({
          ...row,
          data: row.data.map((cell) => ({
            ...cell,
            y: Math.round(15 + Math.random() * 85)
          }))
        })),
      addItem: (rows: HeatmapRow[]) => {
        const cols = (rows[0]?.data ?? []).map((cell) => cell.x);
        const nextRowId = nextItemId('Day ', rows.map((row) => row.id));
        return [
          ...rows,
          {
            id: nextRowId,
            data: cols.map((x) => ({ x, y: Math.round(15 + Math.random() * 85) }))
          }
        ];
      },
      removeItem: (rows: HeatmapRow[]) => (rows.length > 2 ? rows.slice(0, -1) : rows),
      canRemove: (rows: HeatmapRow[]) => rows.length > 2
    },
    {
      id: 'radar',
      label: 'Radar',
      tag: 'mc-radar-chart',
      itemSingular: 'Metric',
      createDefaultData: defaultRadarRows,
      createConfig: (data) => ({
        data,
        autoSize: true,
        motionConfig: 'stiff',
        themeMode,
        palette: getGlobalPalette(),
        title: 'Live Radar Metrics',
        indexBy: 'metric',
        keys: ['Modern', 'Legacy'],
        maxValue: 100
      }),
      randomize: (rows: RadarDatum[]) =>
        rows.map((row) => ({
          ...row,
          Modern: Math.round(55 + Math.random() * 45),
          Legacy: Math.round(35 + Math.random() * 55)
        })),
      addItem: (rows: RadarDatum[]) => [
        ...rows,
        {
          metric: nextItemId('Axis ', rows.map((row) => row.metric)),
          Modern: Math.round(60 + Math.random() * 40),
          Legacy: Math.round(40 + Math.random() * 50)
        }
      ],
      removeItem: (rows: RadarDatum[]) => (rows.length > 3 ? rows.slice(0, -1) : rows),
      canRemove: (rows: RadarDatum[]) => rows.length > 3
    },
    {
      id: 'sunburst',
      label: 'Sunburst',
      tag: 'mc-sunburst-chart',
      itemSingular: 'Node',
      createDefaultData: defaultSunburstTree,
      createConfig: (data) => ({
        data,
        autoSize: true,
        motionConfig: 'stiff',
        themeMode,
        palette: getGlobalPalette(),
        title: 'Live Sunburst Hierarchy'
      }),
      randomize: (tree: HierarchyNode) => ({
        ...tree,
        children: (tree.children ?? []).map((branch) =>
          branch.children?.length
            ? {
                ...branch,
                children: branch.children.map((leaf) => ({
                  ...leaf,
                  value: Math.round(85 + Math.random() * 240)
                }))
              }
            : { ...branch, value: Math.round(85 + Math.random() * 240) }
        )
      }),
      addItem: (tree: HierarchyNode) => {
        const branches = [...(tree.children ?? [])];
        const first = branches[0];
        if (!first) return tree;
        const leaves = [...(first.children ?? [])];
        const nextName = nextItemId('Node ', leaves.map((l) => l.name));
        branches[0] = {
          ...first,
          children: [...leaves, { name: nextName, value: Math.round(95 + Math.random() * 210) }]
        };
        return { ...tree, children: branches };
      },
      removeItem: (tree: HierarchyNode) => {
        const branches = [...(tree.children ?? [])];
        const first = branches[0];
        if (!first || (first.children?.length ?? 0) <= 1) return tree;
        branches[0] = {
          ...first,
          children: first.children!.slice(0, -1)
        };
        return { ...tree, children: branches };
      },
      canRemove: (tree: HierarchyNode) => ((tree.children?.[0]?.children?.length ?? 0) > 1)
    },
    {
      id: 'sankey',
      label: 'Sankey',
      tag: 'mc-sankey-chart',
      itemSingular: 'Node',
      createDefaultData: defaultSankeyData,
      createConfig: (data) => ({
        data,
        autoSize: true,
        motionConfig: 'stiff',
        themeMode,
        palette: getGlobalPalette(),
        title: 'Live Sankey Flow',
        margin: { top: 44, right: 32, bottom: 32, left: 32 }
      }),
      randomize: (sankey: SankeyData) => {
        const links = sankey.links.map((link) =>
          link.source === 'Engine'
            ? { ...link, value: Math.round(90 + Math.random() * 220) }
            : link
        );
        const totalOut = links
          .filter((link) => link.source === 'Engine')
          .reduce((sum, link) => sum + link.value, 0);
        return {
          nodes: sankey.nodes.map((node) => ({ ...node })),
          links: links.map((link) =>
            link.source === 'Ingest' && link.target === 'Engine'
              ? { ...link, value: totalOut }
              : link
          )
        };
      },
      addItem: (sankey: SankeyData) => {
        const id = nextItemId('Out ', sankey.nodes.map((n) => n.id));
        const val = Math.round(90 + Math.random() * 180);
        const nextLinks = [
          ...sankey.links,
          { source: 'Engine', target: id, value: val }
        ];
        const totalOut = nextLinks
          .filter((l) => l.source === 'Engine')
          .reduce((sum, l) => sum + l.value, 0);
        return {
          nodes: [...sankey.nodes, { id, name: id }],
          links: nextLinks.map((l) =>
            l.source === 'Ingest' && l.target === 'Engine'
              ? { ...l, value: totalOut }
              : l
          )
        };
      },
      removeItem: (sankey: SankeyData) => {
        if (sankey.nodes.length <= 3) return sankey;
        const removedNode = sankey.nodes[sankey.nodes.length - 1];
        const remainingNodes = sankey.nodes.slice(0, -1);
        const remainingLinks = sankey.links.filter(
          (l) => l.target !== removedNode.id && l.source !== removedNode.id
        );
        const totalOut = remainingLinks
          .filter((l) => l.source === 'Engine')
          .reduce((sum, l) => sum + l.value, 0);
        return {
          nodes: remainingNodes,
          links: remainingLinks.map((l) =>
            l.source === 'Ingest' && l.target === 'Engine'
              ? { ...l, value: totalOut }
              : l
          )
        };
      },
      canRemove: (sankey: SankeyData) => sankey.nodes.length > 3
    },
    {
      id: 'scatter',
      label: 'Scatter',
      tag: 'mc-scatter-chart',
      itemSingular: 'Point',
      createDefaultData: defaultScatterSeries,
      createConfig: (data) => ({
        data,
        autoSize: true,
        motionConfig: 'stiff',
        themeMode,
        palette: getGlobalPalette(),
        title: 'Live Scatter Clusters',
        margin: { top: 44, right: 24, bottom: 70, left: 48 }
      }),
      randomize: (series: ScatterSeries[]) =>
        series.map((s) => ({
          ...s,
          data: s.data.map((pt) => ({
            ...pt,
            x: Math.round(10 + Math.random() * 48),
            y: Math.round(45 + Math.random() * 52),
            size: Math.round(16 + Math.random() * 18)
          }))
        })),
      addItem: (series: ScatterSeries[]) =>
        series.map((s, idx) => {
          const prefix = idx === 0 ? 'A' : 'B';
          const id = nextItemId(
            prefix,
            s.data.map((pt) => pt.id ?? pt.label ?? '')
          );
          return {
            ...s,
            data: [
              ...s.data,
              {
                id,
                label: id,
                x: Math.round(12 + Math.random() * 46),
                y: Math.round(48 + Math.random() * 48),
                size: Math.round(16 + Math.random() * 18)
              }
            ]
          };
        }),
      removeItem: (series: ScatterSeries[]) =>
        (series[0]?.data.length ?? 0) > 2
          ? series.map((s) => ({ ...s, data: s.data.slice(0, -1) }))
          : series,
      canRemove: (series: ScatterSeries[]) => (series[0]?.data.length ?? 0) > 2
    },
    {
      id: 'treemap',
      label: 'Treemap',
      tag: 'mc-treemap-chart',
      itemSingular: 'Tile',
      createDefaultData: defaultTreemapTree,
      createConfig: (data) => ({
        data,
        autoSize: true,
        motionConfig: 'stiff',
        themeMode,
        palette: getGlobalPalette(),
        title: 'Live Treemap Tiles'
      }),
      randomize: (tree: HierarchyNode) => ({
        ...tree,
        children: (tree.children ?? []).map((child) => ({
          ...child,
          value: Math.round(90 + Math.random() * 280)
        }))
      }),
      addItem: (tree: HierarchyNode) => {
        const children = [...(tree.children ?? [])];
        const nextName = nextItemId('Tile ', children.map((c) => c.name));
        return {
          ...tree,
          children: [
            ...children,
            { name: nextName, value: Math.round(100 + Math.random() * 230) }
          ]
        };
      },
      removeItem: (tree: HierarchyNode) =>
        (tree.children?.length ?? 0) > 2
          ? { ...tree, children: tree.children!.slice(0, -1) }
          : tree,
      canRemove: (tree: HierarchyNode) => (tree.children?.length ?? 0) > 2
    },
    {
      id: 'gauge',
      label: 'Gauge',
      tag: 'mc-gauge-chart',
      itemSingular: 'Arc',
      createDefaultData: defaultGaugeSeries,
      createConfig: (data) => ({
        data,
        autoSize: true,
        motionConfig: 'stiff',
        themeMode,
        palette: getGlobalPalette(),
        title: 'Live Multi-Arc Gauge'
      }),
      randomize: (series: GaugeDatum[]) =>
        series.map((item) => ({
          ...item,
          value: Math.round(20 + Math.random() * 78)
        })),
      addItem: (series: GaugeDatum[]) => {
        const nextLabel = nextItemId(
          'Node ',
          series.map((s) => s.label ?? '')
        );
        return [
          ...series,
          {
            label: nextLabel,
            value: Math.round(25 + Math.random() * 72),
            min: 0,
            max: 100,
            unit: '%'
          }
        ];
      },
      removeItem: (series: GaugeDatum[]) =>
        series.length > 1 ? series.slice(0, -1) : series,
      canRemove: (series: GaugeDatum[]) => series.length > 1
    }
  ];
}
