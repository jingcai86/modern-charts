import type { LabelTargetType } from '../../../src/index';
import { escapeHtml } from '../utils/html';
import { createCodeBlock } from './guide-code-block';

interface LabelTargetReference {
  choices: string;
  fields: readonly string[];
}

const references: Record<LabelTargetType, LabelTargetReference> = {
  all: {
    choices: 'All labels on the chart.',
    fields: ['type']
  },
  'axis-tick': {
    choices: 'X and Y ticks. On gauges, major radial ticks.',
    fields: ["datum.axis: 'x' | 'y'", "datum.position: 'top' | 'bottom' | 'left' | 'right'", 'datum.value', 'id: gauge-tick-*']
  },
  'axis-title': {
    choices: 'X and Y axis titles.',
    fields: ['id: x-* | y-*']
  },
  data: {
    choices: 'Text inside bars and stack segments, line point values, and scatter point labels.',
    fields: ['datum.category', 'datum.id', 'datum.value', 'datum.x', 'datum.y', 'datum.label']
  },
  'bar-outer': {
    choices: 'Individual outer bar labels and positive or negative stack summaries.',
    fields: ["datum.scope: 'bar' | 'stack'", "datum.sign: 'positive' | 'negative'", 'datum.category', 'datum.value']
  },
  arc: {
    choices: 'Pie and donut slice percentages, and Sunburst ring names.',
    fields: ['datum.id', 'datum.label', 'datum.name', 'datum.value', 'datum.percentage', 'datum.depth']
  },
  'arc-link': {
    choices: 'Pie and donut labels at the ends of leader lines.',
    fields: ['datum.id', 'datum.label', 'datum.value']
  },
  cell: {
    choices: 'Heatmap cell values and Treemap leaf labels.',
    fields: ['datum.row', 'datum.col', 'datum.name', 'datum.value']
  },
  'radar-axis': {
    choices: 'Radar spoke names.',
    fields: ['datum.axis']
  },
  'radar-point': {
    choices: 'Radar point values by series and spoke.',
    fields: ['datum.id', 'datum.axis', 'datum.value']
  },
  node: {
    choices: 'Sankey node labels.',
    fields: ['datum.id', 'datum.name', 'datum.value']
  },
  link: {
    choices: 'Link labels supplied by a custom layer.',
    fields: ['id', 'datum']
  },
  legend: {
    choices: 'Series and marker legend entries, legend endpoints, and heatmap color boundaries.',
    fields: ["datum.kind: 'series' | 'marker'", 'datum.id', 'id: legend-*-min | legend-*-max', 'id: legend-discrete-tick-*']
  },
  title: {
    choices: 'Chart headings, gauge subtitles, and Treemap group headers and breadcrumbs.',
    fields: ['id: chart-title | gauge-subtitle-label', 'id: treemap-parent-label-* | treemap-breadcrumb-label']
  },
  center: {
    choices: 'Donut hole content, Sunburst center and drill-up text, and gauge values.',
    fields: ['datum.total', 'datum.formattedTotal', 'datum.totalLabel', 'datum.name', 'datum.value', 'datum.label']
  },
  marker: {
    choices: 'Line, area, and point marker labels and annotations.',
    fields: ["datum.type: 'line' | 'area' | 'point'", "datum.axis: 'x' | 'y'", 'datum.id', 'id: marker-label-* | marker-annotation-*']
  },
  custom: {
    choices: 'Labels drawn by a custom layer with this target.',
    fields: ['id', 'datum']
  }
};

export const labelTargets = Object.keys(references);

const xAxisExample = `chart.config = {
  ...chart.config,
  labels: [
    {
      target: 'axis-tick',
      renderer(descriptor) {
        if (descriptor.datum?.axis === 'x') {
          descriptor.color = '#2563eb';
        }
        return undefined;
      }
    }
  ]
};`;

export function renderLabelTargetReference(): HTMLElement {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  const rows = Object.entries(references).map(([target, { choices, fields }]) => `
    <tr>
      <th scope="row"><code>${target}</code></th>
      <td>${escapeHtml(choices)}</td>
      <td dir="ltr">${fields.map(field => `<code>${escapeHtml(field)}</code>`).join('<br>')}</td>
    </tr>
  `).join('');
  section.innerHTML = `
    <h2 id="labels-target-reference" class="panel-title">Label targets and choices</h2>
    <p class="guide-prose">
      Use <code>target</code> in config or <code>for</code> in HTML. JavaScript callbacks can refine
      the selection using fields on the label descriptor. Callback fields vary by chart and label.
    </p>
    <div tabindex="0" role="region" aria-labelledby="labels-target-reference" class="guide-table-wrap">
      <table class="guide-table" aria-labelledby="labels-target-reference">
        <thead>
          <tr>
            <th scope="col">Target</th>
            <th scope="col">Label choices</th>
            <th scope="col">Callback fields</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
  section.append(createCodeBlock(xAxisExample, 'Color only the X-axis ticks'));
  return section;
}
