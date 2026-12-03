import type { LabelTargetType } from '../../../src/index';

const cartesianTargets = ['axis-tick', 'axis-title'] as const;

const chartLabelSupport: readonly {
  chart: string;
  targets: readonly LabelTargetType[];
  htmlSupport?: string;
  notes: string;
}[] = [
  {
    chart: 'Bar & Stack Chart',
    targets: [...cartesianTargets, 'data', 'bar-outer', 'marker'],
    notes: 'Outer and stack-summary labels are optional.'
  },
  {
    chart: 'Line & Area Chart',
    targets: [...cartesianTargets, 'data', 'marker'],
    notes: 'Point labels are optional.'
  },
  {
    chart: 'Pie & Donut Chart',
    targets: ['arc', 'arc-link', 'center'],
    htmlSupport: 'Straight labels',
    notes: 'Curved sector text uses SVG. Donut center content is opt-in.'
  },
  {
    chart: 'Heatmap Matrix Chart',
    targets: [...cartesianTargets, 'cell', 'marker'],
    notes: 'Color legend endpoints and discrete boundary labels use the <code>legend</code> target.'
  },
  {
    chart: 'Radar / Spider Chart',
    targets: ['radar-axis', 'radar-point'],
    notes: 'Radar axis names and optional point values have separate targets.'
  },
  {
    chart: 'Sunburst Hierarchy Chart',
    targets: ['arc', 'center'],
    htmlSupport: 'Straight labels',
    notes: 'Curved ring text uses SVG. The center serves as a drill-up control after drilling into a branch.'
  },
  {
    chart: 'Sankey Flow Diagram',
    targets: ['node'],
    notes: 'Node labels are separate from link tooltips.'
  },
  {
    chart: 'Scatter & Bubble Chart',
    targets: [...cartesianTargets, 'data', 'marker'],
    notes: 'Point labels use the point name or ID.'
  },
  {
    chart: 'Treemap Hierarchy Chart',
    targets: ['cell', 'title'],
    notes: 'Group headers and drilldown breadcrumbs use the <code>title</code> target.'
  },
  {
    chart: 'Radial Gauge Chart',
    targets: ['axis-tick', 'center', 'title'],
    notes: 'Major tick labels and center values can be styled separately. The subtitle uses the <code>title</code> target.'
  }
];

export function renderLabelsOverview(container: HTMLElement): void {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  const rows = chartLabelSupport.map(({ chart, targets, htmlSupport = 'Yes', notes }) => `
    <tr>
      <th scope="row">${chart}</th>
      <td dir="ltr">${targets.map(target => `<code>${target}</code>`).join(', ')}</td>
      <td>Yes</td>
      <td>${htmlSupport}</td>
      <td>${notes}</td>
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
            <th scope="col">Rendering notes</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <p class="guide-prose">
      Label visibility depends on chart options, enabled layers, and available space.
      Dense WebGL views may hide or cap item labels.
    </p>
  `;
  container.append(section);
}
