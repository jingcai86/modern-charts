import type { LabelTargetType } from '../../../src/index';
import { escapeHtml } from '../utils/html';

const sharedPlaceholders: ReadonlyArray<readonly [names: readonly string[], description: string]> = [
  [['text'], 'In <code>format</code>, the current label text. In a <code>&lt;template&gt;</code>, the displayed text after overflow handling.'],
  [['fullText', 'originalText'], 'The full text before overflow handling. In a <code>&lt;template&gt;</code>, it includes any changes made by <code>format</code>.'],
  [['type'], 'The label target, such as <code>arc</code> or <code>center</code>.'],
  [['id'], 'The label ID, with the data ID as a fallback.'],
  [['color'], 'The current label text color.'],
  [['icon'], 'The icon when configured as a string, such as SVG markup or an emoji.']
];

const chartPlaceholders: ReadonlyArray<readonly [target: LabelTargetType, chart: string, names: readonly string[]]> = [
  ['arc', 'Pie & Donut Chart', ['label', 'value', 'percentage']],
  ['arc-link', 'Pie & Donut Chart', ['label', 'value']],
  ['center', 'Pie & Donut Chart', ['total', 'formattedTotal', 'totalLabel']],
  ['arc', 'Sunburst Hierarchy Chart', ['name', 'value', 'depth', 'percentage']],
  ['center', 'Sunburst Hierarchy Chart', ['name', 'total']],
  ['axis-tick', 'Cartesian axes', ['axis', 'position', 'value']],
  ['axis-tick', 'Radial Gauge Chart', ['value']],
  ['center', 'Radial Gauge Chart', ['value', 'label']],
  ['title', 'Gauge subtitle', ['value', 'label']],
  ['data', 'Bar & Stack Chart', ['category', 'value', 'isUnderThreshold']],
  ['bar-outer', 'Bar & Stack Chart', [
    'scope', 'sign', 'category', 'key', 'keys', 'value', 'positiveTotal', 'negativeTotal', 'netTotal', 'barCount', 'placement'
  ]],
  ['data', 'Line & Area Chart', ['x', 'y', 'value', 'isUnderThreshold']],
  ['data', 'Scatter & Bubble Chart', ['label', 'x', 'y', 'value']],
  ['cell', 'Heatmap Matrix Chart', ['row', 'col', 'value']],
  ['cell', 'Treemap Hierarchy Chart', ['name', 'category', 'value']],
  ['title', 'Treemap group headers', ['name', 'value']],
  ['radar-axis', 'Radar / Spider Chart', ['axis']],
  ['radar-point', 'Radar / Spider Chart', ['axis', 'value']],
  ['node', 'Sankey Flow Diagram', ['name', 'value']],
  ['legend', 'Legend entries', ['label', 'value', 'kind', 'index', 'total', 'swatch']],
  ['marker', 'Marker labels and annotations', ['label', 'axis', 'value', 'from', 'to', 'x', 'y', 'symbol', 'size']]
];

function renderPlaceholders(names: readonly string[]): string {
  return names.map(name => `<code>{{${escapeHtml(name)}}}</code>`).join(', ');
}

export function renderHtmlLabelPlaceholders(): HTMLElement {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  const sharedRows = sharedPlaceholders.map(([names, description]) => `
    <tr>
      <th scope="row" dir="ltr">${renderPlaceholders(names)}</th>
      <td>${description}</td>
    </tr>
  `).join('');
  const chartRows = chartPlaceholders.map(([target, chart, names]) => `
    <tr>
      <th scope="row"><code>${target}</code></th>
      <td>${escapeHtml(chart)}</td>
      <td dir="ltr">${renderPlaceholders(names)}</td>
    </tr>
  `).join('');

  section.innerHTML = `
    <h2 class="panel-title">Template placeholders</h2>
    <p class="guide-prose">
      Use <code>{{field}}</code> in <code>format</code> or inside a <code>&lt;template&gt;</code>.
      Use top-level field names. Missing values appear blank.
    </p>
    <div tabindex="0" role="region" aria-labelledby="html-label-shared-placeholders" class="guide-table-wrap">
      <table class="guide-table">
        <caption id="html-label-shared-placeholders">Shared placeholders</caption>
        <thead>
          <tr>
            <th scope="col">Placeholder</th>
            <th scope="col">Text it inserts</th>
          </tr>
        </thead>
        <tbody>${sharedRows}</tbody>
      </table>
    </div>
    <p class="guide-prose">
      In the Pie example’s <code>format</code> attribute, <code>{{label}}</code> is the slice name
      and <code>{{text}}</code> is the original percentage label.
    </p>
    <div tabindex="0" role="region" aria-labelledby="html-label-chart-placeholders" class="guide-table-wrap">
      <table class="guide-table">
        <caption id="html-label-chart-placeholders">Chart-specific placeholders</caption>
        <thead>
          <tr>
            <th scope="col">Target</th>
            <th scope="col">Chart or label</th>
            <th scope="col">Available placeholders</th>
          </tr>
        </thead>
        <tbody>${chartRows}</tbody>
      </table>
    </div>
    <p class="guide-prose">
      Bar labels can also read fields from the original data row. Custom layers can provide fields through
      <code>meta</code> or <code>datum</code>. Shared placeholders take priority, followed by <code>meta</code> and then <code>datum</code>.
    </p>
  `;
  return section;
}
