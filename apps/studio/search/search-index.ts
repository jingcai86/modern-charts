import { CHART_CATALOG, type ChartCatalogEntry, type ChartMaturityStatus } from '../catalog';
import { GUIDE_GROUPS, type GuideId, type GuideMeta } from '../guides/types';

export type StudioSearchKind = 'chart' | 'guide';
export type StudioSearchScope = 'all' | StudioSearchKind;
export type StudioTagCategory = 'chart-family' | 'capability' | 'status';

export interface StudioTagDefinition {
  readonly id: string;
  readonly label: string;
  readonly category: StudioTagCategory;
  readonly featured?: boolean;
}

export interface StudioTagSummary extends StudioTagDefinition {
  readonly count: number;
}

export interface StudioSearchItem {
  readonly key: string;
  readonly id: string;
  readonly kind: StudioSearchKind;
  readonly title: string;
  readonly shortLabel?: string;
  readonly href: string;
  readonly external?: boolean;
  readonly icon?: string;
  readonly tagName?: string;
  readonly status?: ChartMaturityStatus;
  readonly groupTitle?: string;
  readonly summary: string;
  readonly tags: readonly string[];
  readonly keywords: readonly string[];
  readonly order: number;
}

export interface StudioSearchQuery {
  query?: string;
  scope?: StudioSearchScope;
  tags?: readonly string[];
}

export interface StudioSearchResult {
  readonly items: StudioSearchItem[];
  readonly counts: Readonly<Record<StudioSearchScope, number>>;
  readonly activeTags: readonly string[];
  readonly inlineTags: readonly string[];
  readonly queryTokens: readonly string[];
}

export const STUDIO_TAG_DEFINITIONS: readonly StudioTagDefinition[] = [
  // Chart families & visual types
  { id: 'comparison', label: 'Comparison', category: 'chart-family', featured: true },
  { id: 'hierarchy', label: 'Hierarchy', category: 'chart-family', featured: true },
  { id: 'radial', label: 'Radial', category: 'chart-family', featured: true },
  { id: 'flow', label: 'Flow', category: 'chart-family', featured: true },
  { id: 'time-series', label: 'Time Series', category: 'chart-family', featured: true },
  { id: 'distribution', label: 'Distribution', category: 'chart-family', featured: true },
  { id: 'part-to-whole', label: 'Part to Whole', category: 'chart-family' },
  { id: 'cartesian', label: 'Cartesian', category: 'chart-family' },
  { id: 'ranking', label: 'Ranking', category: 'chart-family' },
  { id: 'matrix', label: 'Matrix', category: 'chart-family' },
  { id: 'financial', label: 'Financial', category: 'chart-family' },
  // Cross-cutting capabilities & guide topics
  { id: 'interactivity', label: 'Interactivity', category: 'capability', featured: true },
  { id: 'webgl', label: 'WebGL', category: 'capability', featured: true },
  { id: 'layout', label: 'Layout', category: 'capability', featured: true },
  { id: 'labels', label: 'Labels', category: 'capability', featured: true },
  { id: 'themes', label: 'Themes', category: 'capability', featured: true },
  { id: 'export', label: 'Export', category: 'capability', featured: true },
  { id: 'accessibility', label: 'Accessibility', category: 'capability', featured: true },
  { id: 'performance', label: 'Performance', category: 'capability' },
  { id: 'architecture', label: 'Architecture', category: 'capability' },
  { id: 'markers', label: 'Markers', category: 'capability' },
  { id: 'drilldown', label: 'Drilldown', category: 'capability' },
  // Chart maturity status
  { id: 'stable', label: 'Stable', category: 'status', featured: true },
  { id: 'beta', label: 'Beta', category: 'status', featured: true }
];

const TAG_MAP = new Map<string, StudioTagDefinition>(
  STUDIO_TAG_DEFINITIONS.map((tag) => [tag.id, tag])
);

const CHART_SEARCH_META: Record<
  string,
  { tags: readonly string[]; keywords: readonly string[] }
> = {
  bar: {
    tags: ['comparison', 'cartesian', 'ranking', 'markers', 'webgl'],
    keywords: ['column', 'stacked', 'grouped', 'horizontal', 'vertical', 'outerLabels', 'threshold', 'histogram']
  },
  line: {
    tags: ['time-series', 'comparison', 'cartesian', 'markers', 'webgl'],
    keywords: ['area', 'trend', 'spline', 'curve', 'crosshair', 'slice', 'streaming', 'threshold']
  },
  pie: {
    tags: ['part-to-whole', 'radial'],
    keywords: ['donut', 'doughnut', 'half-donut', 'nightingale', 'rose', 'arc', 'slice', 'percentage', 'curved labels']
  },
  heatmap: {
    tags: ['distribution', 'matrix', 'webgl'],
    keywords: ['grid', 'calendar', 'density', 'color scale', 'gradient', 'cells', 'correlation']
  },
  radar: {
    tags: ['comparison', 'radial'],
    keywords: ['spider', 'web', 'polar', 'multivariate', 'polygon', 'star', 'benchmark']
  },
  sunburst: {
    tags: ['hierarchy', 'part-to-whole', 'radial', 'drilldown', 'webgl'],
    keywords: ['partition', 'nested', 'rings', 'curved labels', 'ancestors']
  },
  sankey: {
    tags: ['flow', 'webgl'],
    keywords: ['alluvial', 'nodes', 'links', 'pipeline', 'energy', 'traffic', 'bezier', 'dag']
  },
  scatter: {
    tags: ['distribution', 'cartesian', 'markers', 'webgl'],
    keywords: ['bubble', 'xy', 'correlation', 'regression', 'trendline', 'jitter', 'symbols', 'mesh']
  },
  treemap: {
    tags: ['hierarchy', 'part-to-whole', 'drilldown', 'webgl'],
    keywords: ['tiles', 'squarify', 'nested', 'rectangles', 'partition']
  },
  gauge: {
    tags: ['radial'],
    keywords: ['kpi', 'meter', 'dial', 'speedometer', 'needle', 'progress', 'ticks', 'arc']
  },
  candlestick: {
    tags: ['financial', 'time-series', 'cartesian', 'markers', 'webgl'],
    keywords: ['ohlc', 'stock', 'trading', 'price', 'bullish', 'bearish', 'wick', 'hollow']
  },
  tree: {
    tags: ['hierarchy', 'drilldown', 'webgl'],
    keywords: ['node-link', 'dendrogram', 'org chart', 'branch', 'expand', 'collapse', 'radial', 'orthogonal']
  },
  funnel: {
    tags: ['flow', 'part-to-whole', 'ranking'],
    keywords: ['conversion', 'stages', 'pipeline', 'drop-off', 'marketing', 'sales']
  },
  chord: {
    tags: ['flow', 'radial', 'matrix'],
    keywords: ['ribbon', 'relationship', 'transfer', 'circular', 'arrows', 'migration']
  },
  'circle-packing': {
    tags: ['hierarchy', 'part-to-whole', 'drilldown'],
    keywords: ['bubble', 'nested', 'pack', 'circles', 'clusters']
  },
  bump: {
    tags: ['ranking', 'time-series', 'comparison', 'cartesian', 'webgl'],
    keywords: ['rank', 'leaderboard', 'trajectory', 'ties', 'order', 'nivo']
  },
  boxplot: {
    tags: ['distribution', 'comparison', 'cartesian', 'markers'],
    keywords: ['whisker', 'quartile', 'median', 'outlier', 'iqr', 'statistics', 'five-number']
  },
  'radial-bar': {
    tags: ['comparison', 'radial', 'ranking'],
    keywords: ['concentric', 'circular bar', 'polar', 'stacked', 'grouped', 'ring', 'tracks']
  }
};

const GUIDE_SEARCH_META: Record<
  GuideId | 'ai-context',
  { tags: readonly string[]; keywords: readonly string[] }
> = {
  layers: {
    tags: ['architecture', 'layout', 'markers'],
    keywords: ['custom-layers', 'overlay', 'pipeline', 'extend', 'replace', 'order', 'stream', 'slot', 'declarative']
  },
  themes: {
    tags: ['themes', 'layout'],
    keywords: ['dark mode', 'light mode', 'palette', 'shadcn', 'material', 'antd', 'bootstrap', 'neutral', 'brand', 'color generator', 'gradient', 'mc-theme-layer']
  },
  d3: {
    tags: ['architecture'],
    keywords: ['ctx.d3', 'scales', 'xScale', 'yScale', 'svg', 'generator', 'custom', 'd3-scale']
  },
  labels: {
    tags: ['labels', 'layout'],
    keywords: ['truncation', 'overflow', 'ellipsis', 'wrap', 'html', 'css', 'custom-labels', 'curved', 'pretext', 'mc-label', 'outerLabels']
  },
  tooltips: {
    tags: ['interactivity'],
    keywords: ['hover', 'popover', 'formatter', 'renderer', 'slot', 'part', 'mc-tooltip', 'follow']
  },
  events: {
    tags: ['interactivity'],
    keywords: ['click', 'hover', 'listener', 'mc-item-click', 'mc-legend-click', 'callbacks', 'event log', 'composed']
  },
  accessibility: {
    tags: ['accessibility', 'interactivity'],
    keywords: ['a11y', 'aria', 'wcag', 'screen reader', 'keyboard', 'tab', 'arrow', 'data table', 'reduced motion', 'static', 'isInteractive', 'isFocusable', 'mc-aria-layer']
  },
  'auto-size': {
    tags: ['layout', 'labels'],
    keywords: ['responsive', 'resize', 'margin', 'legend', 'wrap', 'pretext', 'freeze', 'overflow', 'autoSize']
  },
  ssr: {
    tags: ['architecture', 'performance'],
    keywords: ['server', 'hydration', 'nextjs', 'next.js', 'node', 'seo', 'html', 'data table']
  },
  i18n: {
    tags: ['accessibility', 'labels'],
    keywords: ['locale', 'rtl', 'arabic', 'timezone', 'currency', 'date', 'number', 'percent', 'messages', 'translation', 'intl']
  },
  'dynamic-updates': {
    tags: ['interactivity', 'performance', 'time-series'],
    keywords: ['streaming', 'realtime', 'live', 'setConfig', 'batch', 'react', 'vue', 'mutation', 'sliding window']
  },
  'json-rendering': {
    tags: ['architecture', 'time-series'],
    keywords: ['renderChartFromJson', 'json document', 'config as data', 'type required', 'validate', 'schema', 'llm', 'parse', 'chart from json']
  },
  'chart-state': {
    tags: ['architecture', 'interactivity'],
    keywords: ['loading', 'empty', 'spinner', 'skeleton', 'no data', 'overlay', 'mc-chart-state']
  },
  patterns: {
    tags: ['themes', 'accessibility'],
    keywords: ['hatch', 'crosshatch', 'stripes', 'dots', 'squares', 'color-blind', 'defs', 'mc-def', 'svg', 'gradient']
  },
  'view-zoom': {
    tags: ['interactivity', 'layout'],
    keywords: ['pan', 'zoom', 'wheel', 'controlsPosition', 'controlsPadding', 'lock', 'toolbar', 'reset', 'mc-view-layer']
  },
  'csv-export': {
    tags: ['export'],
    keywords: ['csv', 'download', 'spreadsheet', 'excel', 'rfc 4180', 'columns', 'serializer', 'data export']
  },
  'image-export': {
    tags: ['export', 'webgl'],
    keywords: ['svg', 'png', 'jpeg', 'webp', 'screenshot', 'download', 'retina', 'dpr', 'save image']
  },
  selection: {
    tags: ['interactivity'],
    keywords: ['select', 'multi-select', 'single-select', 'highlight', 'active', 'click', 'keyboard', 'mc-selection-change']
  },
  bootstrapping: {
    tags: ['architecture', 'performance'],
    keywords: ['lazy', 'bundle', 'size', 'tree-shaking', 'code splitting', 'registerModernCharts', 'features', 'memory']
  },
  webgl: {
    tags: ['webgl', 'performance'],
    keywords: ['gpu', 'canvas', 'instanced', 'benchmark', 'large dataset', 'fast', 'webglThreshold']
  },
  'ai-context': {
    tags: ['architecture'],
    keywords: ['llms.txt', 'llm', 'ai', 'agent', 'schema', 'json', 'specs', 'machine-readable']
  }
};

function dedupeStrings(values: readonly string[]): string[] {
  return [...new Set(values)];
}

function buildChartItem(entry: ChartCatalogEntry, order: number): StudioSearchItem {
  const meta = CHART_SEARCH_META[entry.id];
  const tags = dedupeStrings([
    ...(meta?.tags ?? []),
    ...(entry.supportsMarkers ? ['markers'] : []),
    entry.status
  ]);
  const keywords = dedupeStrings([
    ...(meta?.keywords ?? []),
    entry.tagName,
    ...(entry.supportsViewZoom ? ['zoom', 'pan'] : []),
    ...entry.subComponents,
    ...entry.defaultLayers
  ]);

  return {
    key: `chart:${entry.id}`,
    id: entry.id,
    kind: 'chart',
    title: entry.title,
    href: `#/chart/${entry.id}`,
    tagName: entry.tagName,
    status: entry.status,
    summary: entry.summary,
    tags,
    keywords,
    order
  };
}

function buildGuideItem(guide: GuideMeta, groupTitle: string, order: number): StudioSearchItem {
  const meta = GUIDE_SEARCH_META[guide.id];
  return {
    key: `guide:${guide.id}`,
    id: guide.id,
    kind: 'guide',
    title: guide.title,
    shortLabel: guide.shortLabel,
    href: `#/guide/${guide.id}`,
    icon: guide.icon,
    groupTitle,
    summary: guide.summary,
    tags: dedupeStrings(meta?.tags ?? []),
    keywords: dedupeStrings([...(meta?.keywords ?? []), groupTitle]),
    order
  };
}

function buildStudioSearchItems(): StudioSearchItem[] {
  const items: StudioSearchItem[] = [];
  let order = 0;

  for (const entry of CHART_CATALOG) {
    items.push(buildChartItem(entry, order++));
  }

  for (const group of GUIDE_GROUPS) {
    for (const guide of group.guides) {
      items.push(buildGuideItem(guide, group.title, order++));
    }
  }

  items.push({
    key: 'guide:ai-context',
    id: 'ai-context',
    kind: 'guide',
    title: 'AI Context (llms.txt)',
    shortLabel: 'AI Context',
    href: './llms.txt',
    external: true,
    icon: '🤖',
    groupTitle: 'Resources',
    summary:
      'Machine-readable llms.txt index, full reference, per-chart specs, and JSON schema for coding agents.',
    tags: [...GUIDE_SEARCH_META['ai-context'].tags],
    keywords: [...GUIDE_SEARCH_META['ai-context'].keywords, 'Resources'],
    order: order++
  });

  return items;
}

export const STUDIO_SEARCH_ITEMS: readonly StudioSearchItem[] = buildStudioSearchItems();

export function getStudioTagLabel(tagId: string): string {
  return TAG_MAP.get(tagId)?.label ?? tagId;
}

export const STUDIO_SEARCH_TAGS: readonly StudioTagSummary[] = STUDIO_TAG_DEFINITIONS.map((tag) => ({
  ...tag,
  count: STUDIO_SEARCH_ITEMS.filter((item) => item.tags.includes(tag.id)).length
})).filter((tag) => tag.count > 0);

interface PreparedSearchEntry {
  item: StudioSearchItem;
  idLower: string;
  titleLower: string;
  shortLabelLower: string;
  tagNameLower: string;
  groupLower: string;
  summaryLower: string;
  tagsLower: readonly string[];
  tagLabelsLower: readonly string[];
  keywordsLower: readonly string[];
}

const PREPARED_ITEMS: readonly PreparedSearchEntry[] = STUDIO_SEARCH_ITEMS.map((item) => ({
  item,
  idLower: item.id.toLowerCase(),
  titleLower: item.title.toLowerCase(),
  shortLabelLower: (item.shortLabel ?? '').toLowerCase(),
  tagNameLower: (item.tagName ?? '').toLowerCase(),
  groupLower: (item.groupTitle ?? '').toLowerCase(),
  summaryLower: item.summary.toLowerCase(),
  tagsLower: item.tags.map((tag) => tag.toLowerCase()),
  tagLabelsLower: item.tags.map((tag) => getStudioTagLabel(tag).toLowerCase()),
  keywordsLower: item.keywords.map((keyword) => keyword.toLowerCase())
}));

function normalizeToken(raw: string): string {
  return raw.trim().toLowerCase();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesWordBoundary(text: string, token: string): boolean {
  if (!text || !token) return false;
  return new RegExp(`(?:^|[\\s/(&<-])${escapeRegExp(token)}`).test(text);
}

function scoreToken(entry: PreparedSearchEntry, token: string): number {
  let score = 0;

  if (entry.idLower === token || entry.titleLower === token) {
    score = Math.max(score, 120);
  } else if (entry.titleLower.startsWith(token)) {
    score = Math.max(score, 85);
  } else if (matchesWordBoundary(entry.titleLower, token)) {
    score = Math.max(score, 65);
  } else if (entry.titleLower.includes(token)) {
    score = Math.max(score, 48);
  }

  if (entry.shortLabelLower) {
    if (entry.shortLabelLower === token) {
      score = Math.max(score, 95);
    } else if (entry.shortLabelLower.includes(token)) {
      score = Math.max(score, 52);
    }
  }

  if (entry.tagsLower.includes(token) || entry.tagLabelsLower.includes(token)) {
    score = Math.max(score, 55);
  } else if (
    entry.tagsLower.some((tag) => tag.startsWith(token)) ||
    entry.tagLabelsLower.some((label) => label.startsWith(token))
  ) {
    score = Math.max(score, 36);
  }

  if (entry.tagNameLower && entry.tagNameLower.includes(token)) {
    score = Math.max(score, 44);
  }

  if (entry.keywordsLower.some((keyword) => keyword === token)) {
    score = Math.max(score, 42);
  } else if (entry.keywordsLower.some((keyword) => keyword.includes(token))) {
    score = Math.max(score, 26);
  }

  if (entry.groupLower && entry.groupLower.includes(token)) {
    score = Math.max(score, 24);
  }

  if (entry.summaryLower.includes(token)) {
    score = Math.max(score, 16);
  }

  return score;
}

export function searchStudioItems(input: StudioSearchQuery = {}): StudioSearchResult {
  const scope: StudioSearchScope = input.scope ?? 'all';
  const rawTokens = (input.query ?? '')
    .trim()
    .split(/\s+/)
    .map(normalizeToken)
    .filter(Boolean);

  const inlineTags: string[] = [];
  const queryTokens: string[] = [];
  for (const token of rawTokens) {
    if (token.startsWith('#') && token.length > 1) {
      inlineTags.push(token.slice(1));
    } else {
      queryTokens.push(token);
    }
  }

  const selectedTags = dedupeStrings(
    (input.tags ?? []).map(normalizeToken).filter(Boolean)
  );
  const allRequiredTags = dedupeStrings([...selectedTags, ...inlineTags]);

  const scoredAll: Array<{ item: StudioSearchItem; score: number }> = [];

  for (const entry of PREPARED_ITEMS) {
    if (allRequiredTags.length > 0) {
      const matchesTags = allRequiredTags.every(
        (tag) =>
          entry.tagsLower.includes(tag) ||
          entry.tagsLower.some((candidate) => candidate.startsWith(tag)) ||
          entry.tagLabelsLower.some((label) => label === tag || label.startsWith(tag))
      );
      if (!matchesTags) continue;
    }

    let totalScore = 0;
    let matchedAllTokens = true;
    for (const token of queryTokens) {
      const tokenScore = scoreToken(entry, token);
      if (tokenScore === 0) {
        matchedAllTokens = false;
        break;
      }
      totalScore += tokenScore;
    }

    if (!matchedAllTokens) continue;

    // Slight boost for title/tag relevance when multiple tokens match in order
    if (queryTokens.length > 1) {
      const phrase = queryTokens.join(' ');
      if (entry.titleLower.includes(phrase)) totalScore += 30;
      else if (entry.summaryLower.includes(phrase)) totalScore += 10;
    }

    scoredAll.push({ item: entry.item, score: totalScore });
  }

  if (queryTokens.length > 0) {
    scoredAll.sort((a, b) => b.score - a.score || a.item.order - b.item.order);
  }

  let chartCount = 0;
  let guideCount = 0;
  for (const entry of scoredAll) {
    if (entry.item.kind === 'chart') chartCount++;
    else guideCount++;
  }

  const items = scoredAll
    .filter((entry) => scope === 'all' || entry.item.kind === scope)
    .map((entry) => entry.item);

  return {
    items,
    counts: {
      all: scoredAll.length,
      chart: chartCount,
      guide: guideCount
    },
    activeTags: selectedTags,
    inlineTags,
    queryTokens
  };
}
