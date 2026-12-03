const labelAttributes = [
  ['Target and content', ['for', 'format', 'mode']],
  ['Text appearance', ['color', 'font-size', 'font-weight', 'font-family', 'line-height']],
  ['Label box', ['bg-color', 'border-color', 'border-radius', 'padding']],
  ['Icons', ['icon', 'icon-position', 'icon-size', 'icon-gap']]
] as const;

export function renderHtmlLabelAttributes(): HTMLElement {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  const rows = labelAttributes.map(([purpose, attributes]) => `
    <tr>
      <th scope="row">${purpose}</th>
      <td dir="ltr">${attributes.map(attribute => `<code>${attribute}</code>`).join(', ')}</td>
    </tr>
  `).join('');

  section.innerHTML = `
    <h2 id="html-label-attributes" class="panel-title">Label attributes</h2>
    <p class="guide-prose">
      Use these attributes on <code>&lt;mc-label&gt;</code> directly inside a chart.
      The <code>bg-color</code> attribute sets the label background and maps to <code>background</code> in config.
    </p>
    <div tabindex="0" role="region" aria-labelledby="html-label-attributes" class="guide-table-wrap">
      <table class="guide-table" aria-labelledby="html-label-attributes">
        <thead>
          <tr>
            <th scope="col">Purpose</th>
            <th scope="col">Attributes</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <p class="guide-prose">The Studio preview accepts a subset of the attributes in this table.</p>
  `;
  return section;
}
