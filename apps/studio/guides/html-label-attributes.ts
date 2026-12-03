import { escapeHtml } from '../utils/html';

const colorValue = 'A CSS color, such as a hex value, a named color, or <code>rgb(…)</code>.';
const positivePixels = 'A positive number in pixels, without a unit suffix.';
const nonnegativePixels = 'A nonnegative number in pixels, without a unit suffix.';

const labelAttributes = [
  ['Target and content', [
    ['for', 'A target from the Config tab. Use <code>all</code> to match all targets.', 'arc'],
    ['format', 'A text template with placeholders such as <code>{{label}}</code> and <code>{{text}}</code>.', '{{label}} · {{text}}'],
    ['mode', '<code>svg</code> for SVG text or <code>foreignObject</code> for HTML content.', 'foreignObject']
  ]],
  ['Text appearance', [
    ['color', colorValue, '#ffffff'],
    ['font-size', positivePixels, '14'],
    ['font-weight', 'A CSS font weight, such as <code>normal</code>, <code>bold</code>, or <code>700</code>.', '700'],
    ['font-family', 'A font name or a comma-separated list of font families.', 'Inter, sans-serif'],
    ['line-height', 'A positive number in pixels for the distance between lines.', '20']
  ]],
  ['Label box', [
    ['bg-color', colorValue, '#1e293b'],
    ['border-color', colorValue, '#64748b'],
    ['border-radius', nonnegativePixels, '4'],
    ['padding', 'A nonnegative number in pixels. Left and right padding are 1.5 times that value.', '4']
  ]],
  ['Icons', [
    ['icon', 'An emoji, a text symbol, or inline HTML or SVG markup.', '★'],
    ['icon-position', '<code>start</code> before the label text or <code>end</code> after it.', 'start'],
    ['icon-size', positivePixels, '16'],
    ['icon-gap', nonnegativePixels, '6']
  ]]
] as const;

export function renderHtmlLabelAttributes(): HTMLElement {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  const groups = labelAttributes.map(([purpose, attributes]) => `
    <tbody>
      <tr><th scope="rowgroup" colspan="3">${purpose}</th></tr>
      ${attributes.map(([name, values, example]) => `
        <tr>
          <th scope="row" dir="ltr"><code>${name}</code></th>
          <td>${values}</td>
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
    <div tabindex="0" role="region" aria-labelledby="html-label-attributes" class="guide-table-wrap">
      <table class="guide-table guide-label-attributes-table" aria-labelledby="html-label-attributes">
        <thead>
          <tr>
            <th scope="col">Attribute</th>
            <th scope="col">Accepted values</th>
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
