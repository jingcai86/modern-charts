import { escapeHtml } from './shared';

export interface ChartDemoSpec {
  id: string;
  label: string;
  tag: string;
  config: Record<string, any>;
}

interface ChartTypeExampleOptions {
  idPrefix: string;
  title: string;
  description: string;
  controlsLabel: string;
  inspectorMarkup: string;
}

export function appendChartTypeExample(
  container: HTMLElement,
  { idPrefix, title, description, controlsLabel, inspectorMarkup }: ChartTypeExampleOptions
): HTMLElement {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.id = `${idPrefix}-chart-types`;
  section.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">${escapeHtml(title)}</h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          ${escapeHtml(description)}
        </p>
      </div>
      <div class="guide-controls-row" role="group" aria-label="${escapeHtml(controlsLabel)}" id="${idPrefix}-type-buttons"></div>
    </div>
    <div class="guide-example-grid">
      <div class="guide-chart-stage" id="${idPrefix}-chart-2"></div>
      <div id="${idPrefix}-editor-2"></div>
    </div>
    <div class="inspector-box" style="margin-top:12px;">${inspectorMarkup}</div>
  `;
  container.appendChild(section);
  return section;
}
