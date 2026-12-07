import type { ChartFeaturesConfig } from '../../../src/core/types';
import { parseConfigObjectLiteral } from './code-sync';

export type BootstrapFeatures = Required<ChartFeaturesConfig>;

export const BOOTSTRAP_DEFAULTS: BootstrapFeatures = {
  zoom: false,
  csvExport: false,
  imageExport: false,
  selection: false,
  chartState: true,
  tooltip: true,
  webgl: false
};

const REGISTER_FN_BY_ID: Record<string, string> = {
  bar: 'registerBarChart',
  candlestick: 'registerCandlestickChart',
  line: 'registerLineChart',
  pie: 'registerPieChart',
  heatmap: 'registerHeatmapChart',
  radar: 'registerRadarChart',
  sunburst: 'registerSunburstChart',
  sankey: 'registerSankeyChart',
  chord: 'registerChordChart',
  scatter: 'registerScatterChart',
  treemap: 'registerTreemapChart',
  tree: 'registerTreeChart',
  'circle-packing': 'registerCirclePackingChart',
  gauge: 'registerGaugeChart',
  funnel: 'registerFunnelChart',
  bump: 'registerBumpChart',
  boxplot: 'registerBoxplotChart',
  'radial-bar': 'registerRadialBarChart'
};

const BOOTSTRAP_IMPORT = /^import\s*\{\s*(register\w+)\s*\}\s*from\s*(['"])(modern-charts(?:\/[a-z-]+)?)\2/;

export function parseBootstrap(source: string) {
  const code = source.trim();
  const declaration = BOOTSTRAP_IMPORT.exec(code);
  if (!declaration) throw new SyntaxError('Use a Modern Charts import followed by its registration call.');

  const [, registrar, , modulePath] = declaration;
  const chartId = modulePath === 'modern-charts' ? undefined : modulePath.slice('modern-charts/'.length);
  const expectedRegistrar = chartId ? REGISTER_FN_BY_ID[chartId] : 'registerModernCharts';
  const call = code.slice(declaration[0].length).trim().replace(/^;|;$/g, '').trim();
  const registration = /^(?:await\s+)?(register\w+)\s*\(([\s\S]*)\)$/.exec(call);
  if (registrar !== expectedRegistrar || registration?.[1] !== registrar) {
    throw new SyntaxError('Match the registration function to its Modern Charts import.');
  }

  const rawOptions = registration[2].trim();
  const literal = rawOptions.replace(/,$/, '').trimEnd();
  if (rawOptions && (!literal.startsWith('{') || !literal.endsWith('}'))) {
    throw new SyntaxError('Pass feature options as an object.');
  }
  const options: Record<string, unknown> = literal ? parseConfigObjectLiteral(literal) : {};
  const features: unknown = 'features' in options ? options.features : options;
  if (!features || typeof features !== 'object' || Array.isArray(features) ||
      Object.entries(features).some(([key, value]) =>
        !Object.hasOwn(BOOTSTRAP_DEFAULTS, key) || typeof value !== 'boolean')) {
    throw new SyntaxError('Set supported chart feature flags to true or false.');
  }
  return { chartId, ...BOOTSTRAP_DEFAULTS, ...features };
}

/** Reads the registration preamble from the markup editor's module script. */
export function parseMarkupBootstrap(markup: string, selectedChartId: string): BootstrapFeatures | undefined {
  const scriptTag = /<script\b/g;
  while (scriptTag.test(markup)) {
    const openingEnd = markup.indexOf('>', scriptTag.lastIndex);
    if (openingEnd === -1) break;

    const nextTag = markup.indexOf('<', openingEnd + 1);
    // Resume at the next tag instead of rescanning this script body.
    scriptTag.lastIndex = nextTag === -1 ? markup.length : nextTag;
    const script = markup.slice(openingEnd + 1, scriptTag.lastIndex).trimStart();
    if (!BOOTSTRAP_IMPORT.test(script)) continue;

    const chartStart = script.search(/\sconst\s+chart\s*=/);
    if (chartStart === -1) continue;

    const { chartId, ...features } = parseBootstrap(script.slice(0, chartStart));
    if (chartId && chartId !== selectedChartId) {
      throw new SyntaxError('Use the selected chart’s subpath or the full library import.');
    }
    return features;
  }
  return undefined;
}

export function formatBootstrap(
  chartId: string | undefined,
  features: BootstrapFeatures,
  showChartStateOptOut = false,
  showTooltipOptOut = false
): string {
  const registrar = chartId ? REGISTER_FN_BY_ID[chartId] : 'registerModernCharts';
  const modulePath = chartId ? `modern-charts/${chartId}` : 'modern-charts';
  const featureLines = showChartStateOptOut && showTooltipOptOut
    ? [
        '  features: {',
        `    zoom: ${features.zoom},`,
        `    csvExport: ${features.csvExport},`,
        `    imageExport: ${features.imageExport},`,
        `    selection: ${features.selection},`,
        features.chartState
          ? '    // chartState: false, // Uncomment to disable the loading and empty overlay.'
          : '    chartState: false,',
        features.tooltip
          ? '    // tooltip: false // Uncomment to disable the built-in tooltip.'
          : '    tooltip: false',
        '  }'
      ]
    : showChartStateOptOut
    ? [
        '  features: {',
        `    zoom: ${features.zoom},`,
        `    csvExport: ${features.csvExport},`,
        `    imageExport: ${features.imageExport},`,
        `    selection: ${features.selection},`,
        `    tooltip: ${features.tooltip},`,
        features.chartState
          ? '    // chartState: false // Uncomment to disable the loading and empty overlay.'
          : '    chartState: false',
        '  }'
      ]
    : showTooltipOptOut
    ? [
        '  features: {',
        `    zoom: ${features.zoom},`,
        `    csvExport: ${features.csvExport},`,
        `    imageExport: ${features.imageExport},`,
        `    selection: ${features.selection},`,
        `    chartState: ${features.chartState},`,
        features.tooltip
          ? '    // tooltip: false // Uncomment to disable the built-in tooltip.'
          : '    tooltip: false',
        '  }'
      ]
    : [`  features: { zoom: ${features.zoom}, csvExport: ${features.csvExport}, imageExport: ${features.imageExport}, selection: ${features.selection}, chartState: ${features.chartState}, tooltip: ${features.tooltip} }`];
  return [
    `import { ${registrar} } from '${modulePath}';`,
    '',
    `await ${registrar}({`,
    ...featureLines,
    '});'
  ].join('\n');
}
