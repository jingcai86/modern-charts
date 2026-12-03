import type { MCBaseChart, PieDatum, ThemeModePreference } from '../../../src/index';
import { getGlobalPalette } from '../state/theme';
import { createCodeBlock } from './guide-code-block';
import { createLiveCssEditor } from './guide-markup-editors';

const labelStyles = `mc-pie-chart.report {
  --slice-label-color: #fde68a;
  --center-label-color: #5b21b6;
}

mc-pie-chart.report::part(slice-text) {
  fill: var(--slice-label-color);
}`;

const chartConfig = `chart.config = {
  ...chart.config,
  label: {
    target: 'arc',
    textStyle: 'text-decoration: underline',
    textPart: 'slice-text'
  }
};`;

const centerContent = '<strong style="color: var(--center-label-color)">{{text}}</strong>';
const htmlExample = `<link rel="stylesheet" href="./report.css">

<mc-pie-chart class="report" auto-size style="height: 280px;"
  inner-radius="0.55" enable-arc-link-labels="false"
  data='[{"id":"Cloud","value":635},{"id":"Cache","value":345},{"id":"API","value":220}]'>
  <mc-label for="arc"
    text-style="text-decoration: underline"
    text-part="slice-text" font-size="13" bg-color="#1e293b"></mc-label>
  <mc-label for="center" mode="foreignObject"
    format="{{formattedTotal}}" font-size="20" bg-color="#f5f3ff">
    <template>${centerContent}</template>
  </mc-label>
</mc-pie-chart>

<script type="module">
  import { registerPieChart } from 'modern-charts/pie';
  await registerPieChart();
</script>`;

export function renderLabelCssGuide(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  const card = document.createElement('section');
  card.className = 'panel-card guide-section';
  card.setAttribute('data-label-css-preview', '');
  card.innerHTML = `
    <h2 class="panel-title">Style label text with CSS</h2>
    <p class="guide-prose">
      Set <code>textPart</code> in config or <code>text-part</code> in HTML to name the text part.
      Load your stylesheet in the page and target that name with <code>::part()</code>.
    </p>
    <p class="guide-prose">
      The <code>.report</code> class scopes the stylesheet to matching charts.
      The slice text and the custom center template read different CSS variables from the chart.
    </p>
    <div class="guide-example-grid">
      <div class="guide-chart-stage" data-label-css-chart></div>
      <div data-label-css-editor></div>
    </div>
  `;

  const chart = document.createElement('mc-pie-chart') as MCBaseChart<PieDatum[]>;
  chart.className = 'report guide-label-css-chart';
  chart.config = {
    autoSize: true,
    themeMode,
    palette: getGlobalPalette(),
    innerRadius: 0.55,
    enableArcLinkLabels: false,
    data: [
      { id: 'Cloud', value: 635 },
      { id: 'Cache', value: 345 },
      { id: 'API', value: 220 }
    ],
    label: [
      {
        target: 'arc',
        textStyle: 'text-decoration: underline',
        textPart: 'slice-text',
        background: '#1e293b',
        fontSize: 13
      },
      {
        target: 'center',
        renderMode: 'foreignObject',
        formatter: '{{formattedTotal}}',
        templateHtml: centerContent,
        background: '#f5f3ff',
        fontSize: 20
      }
    ]
  };
  card.querySelector('[data-label-css-chart]')!.append(chart);
  const editor = createLiveCssEditor({
    title: 'Label stylesheet',
    scopeKey: 'guide-label-css-api',
    hostSelector: 'mc-pie-chart',
    scopedSelector: 'mc-pie-chart.guide-label-css-chart',
    initialCss: labelStyles,
    hint: 'Edit either CSS variable to see the label color change.'
  });
  card.querySelector('[data-label-css-editor]')!.append(editor.element);

  const application = document.createElement('section');
  application.className = 'panel-card guide-section';
  application.innerHTML = `
    <h2 class="panel-title">Use label CSS in your app</h2>
    <p class="guide-prose">
      Use <code>textStyle</code> in config or <code>text-style</code> on <code>&lt;mc-label&gt;</code>
      to style generated SVG or HTML text. Use CSS for visual effects such as underlines.
    </p>
    <p class="guide-prose">
      Use <code>::part(label)</code> for all label wrappers or <code>::part(label-arc)</code>
      for slice label wrappers. Use <code>textPart</code> when you want to target the generated text directly.
    </p>
    <p class="guide-prose">
      Save the stylesheet above as <code>report.css</code>.
      The HTML example loads it and applies the center label color inside <code>&lt;template&gt;</code>.
    </p>
    <p class="guide-prose">
      Set font size, font family, and padding through label options so Pretext can measure the layout.
      Style custom templates and renderers where you write their markup.
      Calling <code>defaultRender()</code> uses the generated styles.
    </p>
    <div class="guide-example-grid" data-label-css-snippets></div>
  `;
  application.querySelector('[data-label-css-snippets]')!.append(
    createCodeBlock(chartConfig, 'Label config example'),
    createCodeBlock(htmlExample, 'HTML and CSS example')
  );

  container.append(card, application);
  return [chart];
}
