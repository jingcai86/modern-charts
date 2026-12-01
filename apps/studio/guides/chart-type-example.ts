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
  renderInspector: (inspector: HTMLDivElement) => void;
}

export function appendChartTypeExample(
  container: HTMLElement,
  { idPrefix, title, description, controlsLabel, renderInspector }: ChartTypeExampleOptions
): HTMLElement {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.id = `${idPrefix}-chart-types`;

  const header = document.createElement('div');
  header.className = 'panel-header';
  const intro = document.createElement('div');
  const heading = document.createElement('h2');
  heading.className = 'panel-title';
  heading.textContent = title;
  const prose = document.createElement('p');
  prose.className = 'guide-prose';
  prose.style.margin = '4px 0 0';
  prose.textContent = description;
  intro.append(heading, prose);

  const controls = document.createElement('div');
  controls.className = 'guide-controls-row';
  controls.id = `${idPrefix}-type-buttons`;
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', controlsLabel);
  header.append(intro, controls);

  const grid = document.createElement('div');
  grid.className = 'guide-example-grid';
  const chartStage = document.createElement('div');
  chartStage.className = 'guide-chart-stage';
  chartStage.id = `${idPrefix}-chart-2`;
  const editor = document.createElement('div');
  editor.id = `${idPrefix}-editor-2`;
  grid.append(chartStage, editor);

  const inspector = document.createElement('div');
  inspector.className = 'inspector-box';
  inspector.style.marginTop = '12px';
  renderInspector(inspector);

  section.append(header, grid, inspector);
  container.appendChild(section);
  return section;
}
