import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { renderGuidePage } from '../apps/studio/guides';
import { createStudioCopyTranslator } from '../apps/studio/state/interface-copy';
import { formatConfigAssignment, parseConfigObjectLiteral } from '../apps/studio/utils/code-sync';
import { registerModernCharts } from '../src/index';

beforeAll(async () => {
  await registerModernCharts();
});

afterEach(() => {
  document.body.replaceChildren();
});

it('shares all overflow modes between the axis and centered labels on one bar chart', () => {
  const root = document.createElement('div');
  document.body.appendChild(root);
  const charts = renderGuidePage(root, 'custom-labels', 'dark');
  expect(charts).toHaveLength(2);
  const [, bar] = charts;
  const editor = root.querySelector<HTMLTextAreaElement>('#guide-label-code-2 textarea')!;
  const readConfig = () => parseConfigObjectLiteral(editor.value);
  const axisLabel = () => bar.shadowRoot!.querySelector('[data-label-id="x-tick-0"]')!;
  const centerLabel = () => bar.shadowRoot!.querySelector('[data-label-id="bar-label-0"]')!;

  const initial = readConfig();
  expect(axisLabel().getAttribute('data-label-type')).toBe('axis-tick');
  expect(centerLabel().getAttribute('data-label-type')).toBe('data');
  expect(axisLabel().getAttribute('data-truncated')).toBe('true');
  expect(centerLabel().getAttribute('data-truncated')).toBe('true');
  expect(centerLabel().getAttribute('data-full-text')).toBe(initial.data[0].centerLabel);
  const firstBar = bar.shadowRoot!.querySelector<SVGRectElement>('[data-layer-name="bars"] rect')!;
  const x = Number(firstBar.getAttribute('x')) + Number(firstBar.getAttribute('width')) / 2;
  const y = Number(firstBar.getAttribute('y')) + Number(firstBar.getAttribute('height')) / 2;
  expect(centerLabel().getAttribute('transform')).toBe(`translate(${x}, ${y})`);

  const axisText = 'Onboarding workflow improvements for distributed platform teams';
  const centerText = 'Yearly cloud infrastructure and engineering team investment summary';
  const edited = readConfig();
  edited.data[0].dept = axisText;
  edited.data[0].centerLabel = centerText;
  editor.value = formatConfigAssignment(edited);
  editor.dispatchEvent(new Event('input'));
  expect(editor.getAttribute('aria-invalid')).toBe('false');
  expect(axisLabel().getAttribute('data-full-text')).toBe(axisText);
  expect(centerLabel().getAttribute('data-full-text')).toBe(centerText);

  const strategies = [
    ['none', false, null, 1],
    ['truncate', true, null, 1],
    ['rotate', false, '-45', 1],
    ['both', true, '-45', 1],
    ['wrap', false, null, null],
    ['wrap-truncate', true, null, 2],
    ['rotate-wrap-truncate', true, '-45', 2]
  ] as const;

  for (const [strategy, truncated, rotation, lines] of strategies) {
    root.querySelector<HTMLButtonElement>(`[data-ov-strat="${strategy}"]`)!.click();
    expect(readConfig().data[0].dept).toBe(axisText);
    expect(readConfig().data[0].centerLabel).toBe(centerText);

    for (const [label, fullText] of [[axisLabel(), axisText], [centerLabel(), centerText]] as const) {
      expect(label.getAttribute('data-overflow-strategy')).toBe(strategy);
      expect(label.getAttribute('data-truncated')).toBe(String(truncated));
      expect(label.getAttribute('data-applied-rotation')).toBe(rotation);
      const text = label.querySelector('text')!;
      const lineCount = text.querySelectorAll('tspan').length || 1;
      if (lines === null) expect(lineCount).toBeGreaterThan(2);
      else expect(lineCount).toBe(lines);
      if (!truncated && lines === 1) expect(text.textContent).toBe(fullText);
      if (truncated || rotation) expect(label.getAttribute('data-full-text')).toBe(fullText);
    }
  }

  const rotationSlider = root.querySelector<HTMLInputElement>('#lbl-maxrot-slider')!;
  rotationSlider.value = '30';
  rotationSlider.dispatchEvent(new Event('input'));
  for (const label of [axisLabel(), centerLabel()]) {
    expect(label.getAttribute('data-applied-rotation')).toBe('30');
    expect(label.classList.contains('mc-label--interactive')).toBe(true);
  }

  root.querySelector<HTMLInputElement>('#lbl-tooltip-toggle')!.click();
  for (const label of [axisLabel(), centerLabel()]) {
    expect(label.classList.contains('mc-label--interactive')).toBe(false);
  }

  editor.closest('.guide-code-wrap')!.querySelector<HTMLButtonElement>('.guide-reset-btn')!.click();
  expect(readConfig().data[0].dept).toBe(initial.data[0].dept);
  expect(readConfig().data[0].centerLabel).toBe(initial.data[0].centerLabel);
  for (const label of [axisLabel(), centerLabel()]) {
    expect(label.getAttribute('data-overflow-strategy')).toBe('truncate');
    expect(label.classList.contains('mc-label--interactive')).toBe(true);
  }
  expect(centerLabel().getAttribute('data-full-text')).toBe(initial.data[0].centerLabel);
});

it('localizes Custom Labels Example 2 around the same edited chart and source', async () => {
  const root = document.createElement('div');
  document.body.appendChild(root);
  const [, chart] = renderGuidePage(root, 'custom-labels', 'dark');
  const stage = root.querySelector('#guide-label-chart-2')!;
  const example = stage.closest('section')!;
  const prose = example.querySelector('.guide-prose')!;
  const inlineCode = Array.from(prose.querySelectorAll('code'));
  const editor = example.querySelector<HTMLTextAreaElement>('textarea')!;
  const wrapButton = example.querySelector<HTMLButtonElement>('[data-ov-strat="wrap-truncate"]')!;
  const width = example.querySelector<HTMLInputElement>('#lbl-maxwidth-slider')!;
  const previewText = 'Cloud Operations and Security Infrastructure Preview Text';
  const edited = parseConfigObjectLiteral(editor.value);
  edited.data[0].centerLabel = previewText;
  editor.value = formatConfigAssignment(edited, 'const config =');
  editor.dispatchEvent(new Event('input'));
  const source = editor.value;
  const data = chart.data;
  const apply = createStudioCopyTranslator(root);

  try {
    apply({
      'Example 2: Overflow on Axis and Bar Labels': 'Beispiel 2: Überlauf bei Achsen- und Balkenbeschriftungen',
      'The same {{0}} settings apply to the axis labels and the text centered inside each bar. Edit a row’s {{1}} or {{2}} to change its text.':
        'Dieselben {{0}}-Einstellungen gelten für die Achsenbeschriftungen und den Text in der Balkenmitte. Ändern Sie {{1}} oder {{2}} in einer Zeile, um den Text anzupassen.',
      'Wrap + truncate': 'Umbrechen und kürzen',
      'Max width': 'Maximale Breite',
      'Full-text tooltip': 'Tooltip mit vollständigem Text',
      off: 'aus',
      'Shared Label Overflow Config (Live)': 'Gemeinsame Überlaufeinstellungen (Live)',
      'Edit label.overflow to update both sets of labels.': 'Bearbeiten Sie label.overflow, um beide Beschriftungen zu aktualisieren.',
      'Live editable Shared Label Overflow Config (Live)': 'Bearbeitbare gemeinsame Überlaufeinstellungen',
      'label.overflow': 'LEAVE_INLINE_CODE_UNCHANGED',
      [previewText]: 'LEAVE_CHART_DATA_UNCHANGED'
    });

    expect(example.querySelector('h2')!.textContent).toBe('Beispiel 2: Überlauf bei Achsen- und Balkenbeschriftungen');
    expect(prose.textContent).toContain('Dieselben label.overflow-Einstellungen');
    const translatedCode = Array.from(prose.querySelectorAll('code'));
    expect(translatedCode).toHaveLength(inlineCode.length);
    translatedCode.forEach((node, index) => expect(node).toBe(inlineCode[index]));
    expect(inlineCode.map((node) => node.textContent)).toEqual(['label.overflow', 'dept', 'centerLabel']);
    expect(wrapButton.textContent).toBe('Umbrechen und kürzen');
    expect(width.closest('label')!.querySelector('[title="maxWidth"]')!.textContent).toBe('Maximale Breite');
    expect(example.querySelector('[title="enableTooltip"]')!.textContent).toBe('Tooltip mit vollständigem Text');
    expect(example.querySelector('.guide-code-title')!.textContent).toBe('Gemeinsame Überlaufeinstellungen (Live)');
    expect(example.querySelector('.guide-code-status')!.textContent).toContain('Bearbeiten Sie label.overflow');
    expect(editor.getAttribute('aria-label')).toBe('Bearbeitbare gemeinsame Überlaufeinstellungen');
    expect(example.querySelector('textarea')).toBe(editor);
    expect(editor.value).toBe(source);
    expect(stage.querySelector('mc-bar-chart')).toBe(chart);
    expect(chart.data).toBe(data);
    const fullLabel = () => chart.shadowRoot!.querySelector('[data-label-id="bar-label-0"]')!.getAttribute('data-full-text');
    expect(fullLabel()).toBe(previewText);

    wrapButton.click();
    width.value = '100';
    width.dispatchEvent(new Event('input'));
    expect(wrapButton.getAttribute('aria-pressed')).toBe('true');
    const current = parseConfigObjectLiteral(editor.value);
    expect(current.label.overflow).toMatchObject({ strategy: 'wrap-truncate', maxWidth: 100 });
    expect(current.data).toEqual(edited.data);
    expect(chart.data).toBe(data);
    expect(fullLabel()).toBe(previewText);
    for (const id of ['x-tick-0', 'bar-label-0']) {
      const label = chart.shadowRoot!.querySelector(`[data-label-id="${id}"]`)!;
      expect(label.getAttribute('data-overflow-strategy')).toBe('wrap-truncate');
    }
    const chars = example.querySelector<HTMLInputElement>('#lbl-maxchars-slider')!;
    const charsValue = example.querySelector('#lbl-maxchars-val')!;
    chars.value = '12';
    chars.dispatchEvent(new Event('input'));
    expect(charsValue.textContent).toBe('12');
    chars.value = '0';
    chars.dispatchEvent(new Event('input'));
    await vi.waitFor(() => expect(charsValue.textContent).toBe('aus'));
  } finally {
    apply({});
  }
});
