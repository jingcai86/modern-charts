import type { MCBaseChart, ThemeModePreference } from '../../../src/index';
import { renderChartFromJson } from '../../../src/core/chart-from-json';
import { createCodeBlock } from './shared';

const EXAMPLE_DOCUMENT = JSON.stringify(
  {
    type: 'bar',
    config: {
      title: 'Quarterly Sales',
      indexBy: 'quarter',
      keys: ['sales'],
      animate: false,
      width: 640,
      height: 360,
      data: [
        { quarter: 'Q1', sales: 120 },
        { quarter: 'Q2', sales: 160 },
        { quarter: 'Q3', sales: 90 },
        { quarter: 'Q4', sales: 210 }
      ]
    }
  },
  null,
  2
);

export function renderJsonRenderingGuide(
  container: HTMLElement,
  _themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  const explanation = document.createElement('section');
  explanation.className = 'panel-card guide-section';
  explanation.innerHTML = `
    <h2 class="panel-title">A required <code>type</code> field, never a guess</h2>
    <p class="guide-prose">
      <code>renderChartFromJson(input, target)</code> renders any chart from a plain JSON document.
      The document shape is <code>{ type, config? }</code>. The <code>type</code> field is
      <strong>required</strong>: a document without it is rejected with an error listing the 18 valid
      types instead of rendering a guessed chart, and an unknown value raises
      <code>Unknown chart type</code>.
    </p>
    <p class="guide-prose">
      With a valid <code>type</code>, the <code>config</code> data is validated against that type's
      documented schema and mismatches produce concrete messages (for example, sankey links that
      reference an unknown node id). Event hookup fields cannot be expressed in JSON, so
      <code>config.events</code> is ignored — strings there are never interpreted.
    </p>
  `;
  container.appendChild(explanation);

  const usage = document.createElement('section');
  usage.className = 'panel-card guide-section';
  usage.id = 'guide-json-usage';
  usage.innerHTML = `
    <h2 class="panel-title">Feed it a JSON document and a container</h2>
    <p class="guide-prose">
      <code>renderChartFromJson(input, container)</code> takes the JSON document (an object or a
      JSON string — the same shape you edit in the playground below) and any container element; the
      chart is registered, mounted into the container, and resolved as
      <code>{ chart, type }</code>.
    </p>
  `;
  const usageBlock = createCodeBlock(
    `import { renderChartFromJson } from 'modern-charts';

// Any container element — the chart is appended into it.
const container = document.getElementById('chart-container');

const jsonDocument = JSON.stringify({
  type: 'bar',
  config: {
    indexBy: 'quarter',
    keys: ['sales'],
    data: [{ quarter: 'Q1', sales: 120 }, { quarter: 'Q2', sales: 160 }]
  }
});

// Nothing renders without "type" — it throws instead of guessing.
const { chart, type } = await renderChartFromJson(jsonDocument, container);
// type === 'bar'; chart is the mounted <mc-bar-chart>`,
    'Render a JSON document into a container'
  );
  usage.appendChild(usageBlock);
  container.appendChild(usage);

  const playground = document.createElement('section');
  playground.className = 'panel-card guide-section';
  playground.id = 'guide-json-playground';
  playground.innerHTML = `
    <h2 class="panel-title">Live JSON Playground</h2>
    <p class="guide-prose">Edit the JSON document and choose <strong>Render chart</strong>. Remove
      the <code>"type"</code> line or change it to an unknown value to see the rejection errors.</p>
    <div class="guide-example-grid">
      <div class="guide-json-editor">
        <textarea
          class="config-editor-textarea guide-json-input"
          spellcheck="false"
          aria-label="JSON chart document"
        ></textarea>
        <button type="button" class="guide-reset-btn guide-json-render">Render chart</button>
        <p class="guide-json-status" role="status"></p>
      </div>
      <div class="guide-chart-stage"></div>
    </div>
  `;
  container.appendChild(playground);

  const input = playground.querySelector('.guide-json-input') as HTMLTextAreaElement;
  const renderButton = playground.querySelector('.guide-json-render') as HTMLButtonElement;
  const status = playground.querySelector('.guide-json-status') as HTMLParagraphElement;
  const stage = playground.querySelector('.guide-chart-stage') as HTMLElement;
  input.value = EXAMPLE_DOCUMENT;

  const render = async (): Promise<void> => {
    stage.replaceChildren();
    status.textContent = '';
    delete status.dataset.error;
    try {
      const result = await renderChartFromJson(input.value, stage);
      status.textContent = `Rendered ${result.type} chart → <${result.chart.tagName.toLowerCase()}>`;
    } catch (err) {
      status.textContent = err instanceof Error ? err.message : 'Could not render this document.';
      status.dataset.error = 'true';
    }
  };
  renderButton.addEventListener('click', () => {
    void render();
  });
  void render();

  return [];
}