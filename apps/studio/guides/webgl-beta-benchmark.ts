import type {
  BumpSeries,
  CandlestickDatum,
  ChartRendererMode,
  MCBumpChart,
  MCCandlestickChart,
  MCTreeChart,
  ThemeModePreference
} from '../../../src/index';
import { generateTreeDataset } from '../tree-dataset';

type BetaBenchmarkChart = 'tree' | 'candlestick' | 'bump';

export function isBetaBenchmarkChart(kind: string): kind is BetaBenchmarkChart {
  return kind === 'tree' || kind === 'candlestick' || kind === 'bump';
}

export function createBetaBenchmarkChart(
  kind: BetaBenchmarkChart,
  stage: HTMLElement,
  count: number,
  options: { themeMode: ThemeModePreference; palette: string; renderer: ChartRendererMode }
): MCTreeChart | MCCandlestickChart | MCBumpChart {
  const common = {
    ...options,
    animate: false,
    view: { zoomable: true, pannable: true, showControls: true, maxZoom: 24 }
  };
  const height = 'display: block; width: 100%; height: 380px;';
  if (kind === 'tree') {
    const chart = document.createElement('mc-tree-chart') as MCTreeChart;
    chart.style.cssText = height;
    stage.appendChild(chart);
    chart.config = {
      ...common,
      data: generateTreeDataset(count),
      initialTreeDepth: -1,
      layout: 'radial',
      nodeSize: 4,
      linkWidth: 0.6,
      enableLabels: false
    };
    return chart;
  }
  if (kind === 'candlestick') {
    const data: CandlestickDatum[] = Array.from({ length: count }, (_, index) => {
      const open = 100 + index * 0.003 + 8 * Math.sin(index * 0.07);
      const close = open + 2.5 * Math.sin(index * 0.3);
      return { date: index + 1, open, close, high: Math.max(open, close) + 1, low: Math.min(open, close) - 1 };
    });
    const chart = document.createElement('mc-candlestick-chart') as MCCandlestickChart;
    chart.style.cssText = height;
    stage.appendChild(chart);
    chart.config = { ...common, data, wickWidth: 0.65 };
    return chart;
  }
  const seriesCount = 10;
  const data: BumpSeries[] = Array.from({ length: seriesCount }, (_, series) => ({
    id: `S${series + 1}`,
    data: Array.from({ length: count / seriesCount }, (_, step) => ({
      x: step + 1,
      y: 1 + (series + Math.floor(step / 8)) % seriesCount
    }))
  }));
  const chart = document.createElement('mc-bump-chart') as MCBumpChart;
  chart.style.cssText = height;
  stage.appendChild(chart);
  chart.config = { ...common, data, lineWidth: 1.2 };
  return chart;
}
