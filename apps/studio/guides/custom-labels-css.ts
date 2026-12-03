import { createCodeBlock } from './guide-code-block';

const cssExample = `<style>
  mc-pie-chart.report::part(slice-text) {
    fill: #fef08a;
  }
</style>

<mc-pie-chart class="report" style="height: 280px;" enable-arc-link-labels="false"
  data='[{"id":"Cloud","value":635},{"id":"Cache","value":345}]'>
  <mc-label for="arc"
    text-style="text-decoration: underline"
    text-part="slice-text">
  </mc-label>
</mc-pie-chart>

<script type="module">
  import { registerPieChart } from 'modern-charts/pie';
  await registerPieChart();
</script>`;

export function appendLabelCssExample(container: HTMLElement): void {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.innerHTML = `
    <h2 class="panel-title">Style label text with CSS</h2>
    <p class="guide-prose">
      Use <code>textStyle</code> in config or <code>text-style</code> on <code>&lt;mc-label&gt;</code>
      to style generated SVG or HTML text. Use CSS for visual effects such as underlines.
    </p>
    <p class="guide-prose">
      Set <code>textPart</code> in config or <code>text-part</code> in HTML to name the text part.
      Load your stylesheet in the page and target that name with <code>::part()</code>.
    </p>
    <p class="guide-prose">
      Set font size, font family, and padding through label options so Pretext can measure the layout.
      Style custom templates and renderers where you write their markup.
      Calling <code>defaultRender()</code> uses the generated styles.
    </p>
  `;
  section.append(createCodeBlock(cssExample, 'HTML and CSS example'));
  container.append(section);
}
