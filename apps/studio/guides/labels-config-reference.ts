import type { LabelTargetType } from '../../../src/index';
import { renderLabelTargetReference } from './label-target-reference';

const cartesianTargets = ['axis-tick', 'axis-title'] as const;

const chartLabelSupport: readonly {
  chart: string;
  targets: readonly LabelTargetType[];
  htmlSupport?: string;
}[] = [
  {
    chart: 'Bar & Stack Chart',
    targets: [...cartesianTargets, 'data', 'bar-outer', 'marker']
  },
  {
    chart: 'Line & Area Chart',
    targets: [...cartesianTargets, 'data', 'marker']
  },
  {
    chart: 'Pie & Donut Chart',
    targets: ['arc', 'arc-link', 'center'],
    htmlSupport: 'Straight labels'
  },
  {
    chart: 'Heatmap Matrix Chart',
    targets: [...cartesianTargets, 'cell', 'legend', 'marker']
  },
  {
    chart: 'Radar / Spider Chart',
    targets: ['radar-axis', 'radar-point']
  },
  {
    chart: 'Sunburst Hierarchy Chart',
    targets: ['arc', 'center'],
    htmlSupport: 'Straight labels'
  },
  {
    chart: 'Sankey Flow Diagram',
    targets: ['node']
  },
  {
    chart: 'Scatter & Bubble Chart',
    targets: [...cartesianTargets, 'data', 'marker']
  },
  {
    chart: 'Treemap Hierarchy Chart',
    targets: ['cell', 'title']
  },
  {
    chart: 'Radial Gauge Chart',
    targets: ['axis-tick', 'center', 'title']
  }
];

export function appendLabelConfigReference(container: HTMLElement): void {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  const rows = chartLabelSupport.map(({ chart, targets, htmlSupport = 'Yes' }) => `
    <tr>
      <th scope="row">${chart}</th>
      <td dir="ltr">${targets.map(target => `<code>${target}</code>`).join(', ')}</td>
      <td>Yes</td>
      <td>${htmlSupport}</td>
    </tr>
  `).join('');

  section.innerHTML = `
    <h2 class="panel-title">Label support by chart</h2>
    <p class="guide-prose">
      Choose <code>svg</code> for SVG text or <code>foreignObject</code> for HTML labels and inline icons.
      Both modes use the same label targets.
    </p>
    <p class="guide-prose">
      Set <code>label.target</code> or <code>&lt;mc-label for="…"&gt;</code> to style a label type.
      Chart titles and visible legend labels use <code>title</code> and <code>legend</code>.
    </p>
    <div tabindex="0" role="region" aria-labelledby="labels-support-caption" class="guide-table-wrap">
      <table class="guide-table">
        <caption id="labels-support-caption">Chart-specific label targets</caption>
        <thead>
          <tr>
            <th scope="col">Chart</th>
            <th scope="col">Label targets</th>
            <th scope="col">SVG text</th>
            <th scope="col"><code>&lt;foreignObject&gt;</code> + icons</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
  container.append(section, renderLabelTargetReference());
}
