import type { ChartConfig, HeatmapRow } from '../../../../src/index';
import { generateHeatmapDataset } from '../../heatmap-dataset';
import generatorSource from '../../heatmap-dataset.ts?raw';

export const LARGE_HEATMAP_CONFIG_KEY = 'heatmap:large';

const phases = new WeakMap<HeatmapRow[], number>();

export function createLargeHeatmapData(phase = 0): HeatmapRow[] {
  const data = generateHeatmapDataset(125, 200, phase);
  phases.set(data, phase);
  return data;
}

export function createLargeHeatmapConfig(defaults: ChartConfig<any>): ChartConfig<HeatmapRow[]> {
  return {
    ...defaults,
    renderer: 'webgl',
    animate: false,
    cellPadding: 0,
    borderRadius: 0,
    enableLabels: false,
    layers: ['cells', 'legends'],
    view: { zoomable: true, pannable: true, showControls: true, maxZoom: 24 },
    data: createLargeHeatmapData()
  };
}

/** Keep generated datasets reproducible without expanding their cells into the editor. */
export function describeLargeHeatmapData(data: unknown) {
  if (!Array.isArray(data)) return undefined;
  const phase = phases.get(data);
  if (phase === undefined) return undefined;
  const args = phase === 0 ? '' : `125, 200, ${phase}`;
  return {
    beforeConfig: "chart.style.height = '430px';",
    afterConfig: `chart.data = generateHeatmapDataset(${args});\n\n${generatorSource.replace(/^export /, '').trim()}`
  };
}

/** Preview the Studio generator call without executing the pasted script. */
export function readLargeHeatmapData(source: string, currentData: unknown): HeatmapRow[] | undefined {
  const assignment = source.trimStart().replace(/^;/, '').trimStart();
  const call = /^chart\.data\s*=\s*generateHeatmapDataset\s*\(/.exec(assignment);
  if (!call) return undefined;
  const argsStart = call[0].length;
  const argsEnd = assignment.indexOf(')', argsStart);
  if (argsEnd < 0) return undefined;

  const args = assignment.slice(argsStart, argsEnd).trim();
  const [rows, columns, phaseText = '0', ...extra] = args.split(',').map(part => part.trim());
  const phase = Number(phaseText);
  const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
  const validSize = rows === '125' && columns === '200' && extra.length === 0;
  const validPhase = decimal.test(phaseText) && Number.isFinite(phase);
  if (args && (!validSize || !validPhase)) {
    throw new SyntaxError('Use generateHeatmapDataset() or pass 125, 200, and an optional numeric phase.');
  }
  if (Array.isArray(currentData) && phases.get(currentData) === phase) return currentData;
  return createLargeHeatmapData(phase);
}
