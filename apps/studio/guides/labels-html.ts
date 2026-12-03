import type { MCBaseChart, PieDatum, ThemeModePreference } from '../../../src/index';
import { getGlobalPalette } from '../state/theme';
import { renderHtmlLabelAttributes } from './html-label-attributes';
import { renderHtmlLabelPlaceholders } from './html-label-placeholders';
import { createLiveHtmlEditor } from './shared';

const INITIAL_MARKUP = `<mc-pie-chart
  auto-size
  style="width: 100%; height: 380px;"
  inner-radius="0.6"
  enable-arc-link-labels="false"
  data='[
    { "id": "Cloud infrastructure", "value": 635 },
    { "id": "Cache", "value": 345 },
    { "id": "API", "value": 220 }
  ]'
>
  <mc-label
    for="arc"
    format="{{label}} · {{text}}"
    color="#ffffff"
    bg-color="#1e293b"
    border-radius="4"
    strategy="truncate"
    max-width="76"
    enable-tooltip="true"
  ></mc-label>
  <mc-label
    for="center"
    mode="foreignObject"
    format="{{totalLabel}}&#10;{{formattedTotal}}"
    color="#075985"
    bg-color="#e0f2fe"
    border-radius="8"
  >
    <template>
      <svg viewBox="0 0 16 16" width="14" height="14"
           fill="currentColor" aria-hidden="true">
        <path d="M8 0 10.4 5.5 16 8 10.4 10.5
                 8 16 5.6 10.5 0 8 5.6 5.5Z"></path>
      </svg>
      <strong style="white-space: pre-line">{{text}}</strong>
    </template>
  </mc-label>
</mc-pie-chart>

<script type="module">
  import { registerPieChart } from 'modern-charts/pie';
  await registerPieChart();
</script>`;

export function renderHtmlLabelsGuide(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  const card = document.createElement('section');
  card.className = 'panel-card guide-section';
  card.innerHTML = `
    <h2 class="panel-title">Labels in HTML</h2>
    <p class="guide-prose">
      Add <code>&lt;mc-label&gt;</code> directly inside the chart. Use <code>for</code> to choose which labels
      to style and <code>format</code> to change their text. A <code>&lt;template&gt;</code> can contain HTML
      and inline icons.
    </p>
    <div class="guide-example-grid">
      <div class="guide-chart-stage" data-html-labels-chart></div>
      <div data-html-labels-editor></div>
    </div>
  `;

  const chart = document.createElement('mc-pie-chart') as MCBaseChart<PieDatum[]>;
  chart.setAttribute('auto-size', '');
  chart.setAttribute('theme-mode', themeMode);
  chart.setAttribute('palette', getGlobalPalette());
  card.querySelector('[data-html-labels-chart]')!.append(chart);

  const editor = createLiveHtmlEditor({
    title: 'HTML label example',
    chartTag: 'mc-pie-chart',
    initialMarkup: INITIAL_MARKUP,
    hint: 'Edit the markup to change the labels. Hover or focus a truncated slice label to see its full text.',
    onMarkupApply: ({ chartAttrs, children }) => {
      for (const name of ['data', 'inner-radius', 'enable-arc-link-labels']) {
        const value = chartAttrs[name];
        if (value === undefined) chart.removeAttribute(name);
        else if (chart.getAttribute(name) !== value) chart.setAttribute(name, value);
      }
      chart.replaceChildren(...children);
    }
  });
  editor.applyCurrent();
  card.querySelector('[data-html-labels-editor]')!.append(editor.element);
  container.append(card, renderHtmlLabelAttributes(), renderHtmlLabelPlaceholders());
  return [chart];
}
