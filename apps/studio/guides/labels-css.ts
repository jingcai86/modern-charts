import { guideInstructionPrefix } from './guide-instructions';
import type { ChartConfig, MCBaseChart, PieDatum, ThemeModePreference } from '../../../src/index';
import { getGlobalPalette } from '../state/theme';
import { createLiveConfigEditor } from './guide-live-editor';
import { createLiveCssEditor, createLiveHtmlEditor } from './guide-markup-editors';

const labelStyles = `mc-pie-chart.report::part(slice-text) {
  fill: #ffffff;
}`;

const data: PieDatum[] = [
  { id: 'Cloud', value: 635 },
  { id: 'Cache', value: 345 },
  { id: 'API', value: 220 }
];
const initialConfig: ChartConfig<PieDatum[]> = {
  data,
  labels: [{ target: 'arc', textPart: 'slice-text' }]
};
const htmlExample = `<link rel="stylesheet" href="./report.css">

<mc-pie-chart class="report" data='${JSON.stringify(data)}'>
  <mc-label for="arc" text-part="slice-text"></mc-label>
</mc-pie-chart>

<script type="module">
  import { registerPieChart } from 'modern-charts/pie';
  await registerPieChart();
</script>`;
const markupAttributes = ['data', 'auto-size', 'inner-radius', 'enable-arc-link-labels'] as const;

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
      The <code>.report</code> selector matches the chart’s <code>report</code> class.
    </p>
    <div class="guide-example-grid">
      <div class="guide-chart-stage" data-label-css-chart></div>
      <div data-label-css-editor></div>
    </div>
    <div class="guide-controls-row">
      <label class="control-group">
        Preview source
        <select data-label-css-source>
          <option value="config">Config</option>
          <option value="html">HTML</option>
        </select>
      </label>
    </div>
    <div class="guide-example-grid guide-label-css-setup">
      <fieldset data-label-css-config aria-label="Label config example"></fieldset>
      <fieldset data-label-css-html aria-label="HTML and CSS example" disabled></fieldset>
    </div>
  `;

  const chart = document.createElement('mc-pie-chart') as MCBaseChart<PieDatum[]>;
  const source = card.querySelector<HTMLSelectElement>('[data-label-css-source]')!;
  const previewDefaults: ChartConfig<PieDatum[]> = {
    data: [],
    markers: [],
    themeMode,
    palette: getGlobalPalette()
  };
  const updateChartConfig = (config?: ChartConfig<PieDatum[]>) => {
    if (config?.labelRenderer === undefined && chart.labelRenderer !== undefined) {
      chart.labelRenderer = undefined;
    }
    chart.setConfig({ ...previewDefaults, ...config });
    if (config?.autoSize === undefined) chart.removeAttribute('auto-size');
  };
  let previewSource: 'config' | 'html' = 'config';
  const applyConfig = (config: ChartConfig<PieDatum[]>) => {
    if (source.value !== 'config') return;
    if (previewSource === 'html') {
      for (const attribute of markupAttributes) chart.removeAttribute(attribute);
      chart.replaceChildren();
      previewSource = 'config';
    }
    chart.className = 'report guide-label-css-chart';
    updateChartConfig(config);
  };
  applyConfig(initialConfig);
  card.querySelector('[data-label-css-chart]')!.append(chart);

  const stylesheet = createLiveCssEditor({
    title: 'Label stylesheet',
    scopeKey: 'guide-label-css-api',
    hostSelector: 'mc-pie-chart',
    scopedSelector: 'mc-pie-chart.guide-label-css-chart',
    initialCss: labelStyles,
    hint: 'Change the fill color to recolor the slice labels.'
  });
  card.querySelector('[data-label-css-editor]')!.append(stylesheet.element);

  const configEditor = createLiveConfigEditor({
    title: 'Label config example',
    initialConfig,
    hint: 'Edit the label config to update the preview.',
    onConfigChange: applyConfig
  });
  const htmlEditor = createLiveHtmlEditor({
    title: 'HTML and CSS example',
    chartTag: 'mc-pie-chart',
    initialMarkup: htmlExample,
    hint: 'Edit the label markup to update the preview.',
    onMarkupApply: ({ chartAttrs, children }) => {
      if (source.value !== 'html') return;
      if (previewSource === 'config') {
        updateChartConfig();
        previewSource = 'html';
      }
      chart.className = `guide-label-css-chart ${chartAttrs.class ?? ''}`;
      for (const attribute of markupAttributes) {
        const value = chartAttrs[attribute];
        if (value === undefined) chart.removeAttribute(attribute);
        else if (chart.getAttribute(attribute) !== value) chart.setAttribute(attribute, value);
      }
      chart.replaceChildren(...children);
    }
  });

  const configPanel = card.querySelector<HTMLFieldSetElement>('[data-label-css-config]')!;
  const htmlPanel = card.querySelector<HTMLFieldSetElement>('[data-label-css-html]')!;
  for (const editor of [configEditor, htmlEditor]) {
    const inactiveBadge = document.createElement('span');
    inactiveBadge.className = 'guide-code-live-badge guide-label-editor-inactive';
    inactiveBadge.textContent = 'Inactive';
    editor.element.querySelector('.guide-code-title-group')!.prepend(inactiveBadge);
  }
  configEditor.element.querySelector('.guide-code-title')!
    .insertAdjacentHTML('afterbegin', guideInstructionPrefix(['Way', 1]));
  htmlEditor.element.querySelector('.guide-code-title')!
    .insertAdjacentHTML('afterbegin', guideInstructionPrefix(['Way', 2]));
  configPanel.append(configEditor.element);
  htmlPanel.append(htmlEditor.element);
  source.addEventListener('change', () => {
    const useHtml = source.value === 'html';
    configPanel.disabled = useHtml;
    htmlPanel.disabled = !useHtml;
    (useHtml ? htmlEditor : configEditor).applyCurrent();
  });

  container.append(card);
  return [chart];
}
