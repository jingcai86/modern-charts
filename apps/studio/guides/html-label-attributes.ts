import { escapeHtml } from '../utils/html';
import { labelTargets } from './label-target-reference';

const colorValue = 'A CSS color.';
const colorChoices = ['#1e293b', 'white', 'rgb(30, 41, 59)'];
const positivePixels = 'A positive number in pixels, without a unit suffix.';
const nonnegativePixels = 'A nonnegative number in pixels, without a unit suffix.';

const labelAttributes = [
  ['Target and content', [
    [
      'for',
      'See the chart-specific template targets below, such as <code>arc</code> and <code>arc-link</code>. Use <code>all</code> for all targets.',
      labelTargets,
      'arc'
    ],
    [
      'format',
      'Text with shared or chart-specific placeholders.',
      ['{{text}}', '{{label}}', '{{value}}', '{{formattedTotal}}'],
      '{{label}} · {{text}}'
    ],
    ['mode', 'SVG text or rich HTML.', ['svg', 'foreignObject'], 'foreignObject']
  ]],
  ['Text appearance', [
    ['color', colorValue, colorChoices, '#ffffff'],
    ['font-size', positivePixels, ['12', '14', '18'], '14'],
    ['font-weight', 'A CSS font weight.', ['normal', 'bold', '400', '600', '700'], '700'],
    ['font-family', 'A font name or a comma-separated list of font families.', ['Inter', 'Arial', 'sans-serif', 'serif'], 'Inter, sans-serif'],
    ['line-height', 'A positive number in pixels for the distance between lines.', ['16', '20', '24'], '20']
  ]],
  ['Label box', [
    ['bg-color', colorValue, colorChoices, '#1e293b'],
    ['border-color', colorValue, colorChoices, '#64748b'],
    ['border-radius', nonnegativePixels, ['0', '4', '8'], '4'],
    ['padding', 'A nonnegative number in pixels. Left and right padding are 1.5 times that value.', ['0', '4', '8'], '4']
  ]],
  ['Icons', [
    ['icon', 'An emoji, a text symbol, or inline HTML or SVG markup.', ['★', '✨', '<span>✓</span>'], '★'],
    ['icon-position', 'Position relative to the label text.', ['start', 'end'], 'start'],
    ['icon-size', positivePixels, ['12', '16', '20'], '16'],
    ['icon-gap', nonnegativePixels, ['0', '4', '6'], '6']
  ]]
] as const;

export function renderHtmlLabelAttributes(): HTMLElement {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  const groups = labelAttributes.map(([group, attributes]) => `
    <tbody>
      ${attributes.map(([name, type, choices, example], index) => `
        <tr>
          ${index === 0 ? `<th scope="rowgroup" rowspan="${attributes.length}">${group}</th>` : ''}
          <th scope="row" dir="ltr"><code>${name}</code></th>
          <td>${type}</td>
          <td dir="ltr">${choices.map(choice => `<code>${escapeHtml(choice)}</code>`).join(', ')}</td>
          <td dir="ltr"><code>${name}=&quot;${escapeHtml(example)}&quot;</code></td>
        </tr>
      `).join('')}
    </tbody>
  `).join('');

  section.innerHTML = `
    <h2 id="html-label-attributes" class="panel-title">Label attributes</h2>
    <p class="guide-prose">
      Use these attributes on <code>&lt;mc-label&gt;</code> directly inside a chart.
      The <code>bg-color</code> attribute sets the label background and maps to <code>background</code> in config.
    </p>
    <p class="guide-prose">For free-form values, the Choices column shows examples.</p>
    <div tabindex="0" role="region" aria-labelledby="html-label-attributes" class="guide-table-wrap">
      <table class="guide-table guide-label-attributes-table" aria-labelledby="html-label-attributes">
        <thead>
          <tr>
            <th scope="col">Group</th>
            <th scope="col">Attribute</th>
            <th scope="col">Value type</th>
            <th scope="col">Choices</th>
            <th scope="col">HTML example</th>
          </tr>
        </thead>
        ${groups}
      </table>
    </div>
    <p class="guide-prose">The Studio preview accepts a subset of the attributes in this table.</p>
  `;
  return section;
}
