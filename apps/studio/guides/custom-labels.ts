import { guideInstructionTitle } from './guide-instructions';
import { layoutWithLines, prepareWithSegments } from '@chenglou/pretext';
import { getGlobalPalette } from '../state/theme';
import type {
  LabelDescriptor,
  MCBaseChart,
  MeasuredLabel,
  ThemeModePreference
} from '../../../src/index';
import { guideCallback } from './callback-source';
import { createLiveConfigEditor } from './shared';

export function renderCustomLabelsGuide(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {

  // Example 1: Interactive 3-Mode Label Switcher on <mc-bar-chart>
  const ex1 = document.createElement('section');
  ex1.className = 'panel-card guide-section';
  ex1.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title" id="guide-label-demo-title">Formatters, Rich <code>&lt;foreignObject&gt;</code> Icons &amp; Custom <code>labelRenderer</code></h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          SVG is the default. Use <code>formatter</code> to format the text, or set <code>renderMode: 'foreignObject'</code>
          on a <code>labels</code> entry to render HTML and icons. Supply a <code>labelRenderer</code> callback
          to draw a custom label. Switch examples with the buttons and try each setting in the live config.
        </p>
      </div>
    </div>
    <div class="guide-pillars-grid guide-label-mode-options" role="group" aria-labelledby="guide-label-demo-title">
      <button type="button" class="guide-pillar-card guide-label-mode-option" id="btn-lbl-svg"
        aria-pressed="true" aria-controls="guide-label-preview"
        aria-labelledby="lbl-mode-svg-title" aria-describedby="lbl-mode-svg-description">
        <span class="guide-pillar-title" id="lbl-mode-svg-title" data-studio-message>${guideInstructionTitle(['Way', 1], "SVG Mode (<code>renderMode: 'svg'</code>)")}</span>
        <span class="guide-pillar-description" id="lbl-mode-svg-description" data-studio-message>Renders crisp SVG <code>&lt;text&gt;</code>/<code>&lt;tspan&gt;</code> with automatic Pretext line wrapping, custom <code>formatter</code> strings/functions, backgrounds, and padding.</span>
      </button>
      <button type="button" class="guide-pillar-card guide-label-mode-option" id="btn-lbl-fo"
        aria-pressed="false" aria-controls="guide-label-preview"
        aria-labelledby="lbl-mode-fo-title" aria-describedby="lbl-mode-fo-description">
        <span class="guide-pillar-title" id="lbl-mode-fo-title" data-studio-message>${guideInstructionTitle(['Way', 2], "Rich HTML Mode (<code>renderMode: 'foreignObject'</code>)")}</span>
        <span class="guide-pillar-description" id="lbl-mode-fo-description" data-studio-message>Renders Pretext-sized SVG <code>&lt;foreignObject&gt;</code> HTML pills with inline SVG icons (<code>icon</code>, <code>iconPosition</code>) and custom <code>templateHtml</code>.</span>
      </button>
      <button type="button" class="guide-pillar-card guide-label-mode-option" id="btn-lbl-custom"
        aria-pressed="false" aria-controls="guide-label-preview"
        aria-labelledby="lbl-mode-custom-title" aria-describedby="lbl-mode-custom-description">
        <span class="guide-pillar-title" id="lbl-mode-custom-title" data-studio-message>${guideInstructionTitle(['Way', 3], "Custom Renderer (<code>labelRenderer</code>)")}</span>
        <span class="guide-pillar-description" id="lbl-mode-custom-description" data-studio-message>Take complete programmatic control via <code>(descriptor, measured, defaultRender) =&gt; SVGElement | HTMLElement</code> with exact Pretext dimensions pre-computed for you.</span>
      </button>
    </div>
    <div class="guide-example-grid" id="guide-label-preview">
      <div class="guide-chart-stage" id="guide-label-chart-1"></div>
      <div id="guide-label-code-1"></div>
    </div>
  `;
  container.appendChild(ex1);

  const labelChart1 = document.createElement('mc-bar-chart') as MCBaseChart<any>;
  ex1.querySelector('#guide-label-chart-1')!.appendChild(labelChart1);

  const labelCode1 = ex1.querySelector('#guide-label-code-1') as HTMLElement;

  const defaultSalesData = [
    { quarter: 'Q1', Revenue: 142 },
    { quarter: 'Q2', Revenue: 168 },
    { quarter: 'Q3', Revenue: 196 },
    { quarter: 'Q4', Revenue: 248 }
  ];

  const TREND_UP_SVG = `<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 11L12 4M12 4H6M12 4V10"/></svg>`;

  type DemoLabelMode = 'svg' | 'foreignObject' | 'custom';
  let activeLabelDemo: DemoLabelMode = 'svg';
  let latestSalesData = defaultSalesData;

  const customPillRenderer = guideCallback((
    descriptor: LabelDescriptor,
    measured: MeasuredLabel
  ) => {
    if (descriptor.type !== 'data') return;

    const total = Math.max(
      1,
      latestSalesData.reduce((s, d) => s + Number(d.Revenue ?? 0), 0)
    );
    const datum = descriptor.datum as { value?: number } | undefined;
    const val = Number(datum?.value ?? descriptor.text);
    const share = Math.round((val / total) * 100);
    const isTop = val >= 200;
    const label = `${isTop ? '★ ' : ''}$${val}K (${share}%)`;
    const maxPillWidth = descriptor.maxWidth ?? Infinity;
    const paddingX = maxPillWidth < 80 ? 7 : 10;
    const { lines, height } = layoutWithLines(
      prepareWithSegments(label, measured.font),
      Math.max(24, maxPillWidth - 2 * paddingX),
      measured.lineHeight
    );
    const pillW = Math.ceil(Math.max(...lines.map(line => line.width))) + 2 * paddingX;
    const pillH = Math.max(24, height + 8);

    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');

    // Draw around local (0, 0). The label engine translates the group to the label anchor.
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('x', String(-pillW / 2));
    rect.setAttribute('y', String(-pillH / 2));
    rect.setAttribute('width', String(pillW));
    rect.setAttribute('height', String(pillH));
    rect.setAttribute('rx', String(pillH / 2));
    rect.setAttribute('fill', isTop ? '#f59e0b' : '#1e293b');
    rect.setAttribute('stroke', isTop ? '#fef3c7' : '#6366f1');
    rect.setAttribute('stroke-width', '1.4');
    g.appendChild(rect);

    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('dominant-baseline', 'central');
    text.setAttribute('aria-label', label);
    text.style.font = measured.font;
    text.setAttribute('fill', isTop ? '#0f172a' : '#f8fafc');
    lines.forEach((line, index) => {
      const tspan = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
      tspan.setAttribute('x', '0');
      tspan.setAttribute('y', String((index - (lines.length - 1) / 2) * measured.lineHeight));
      tspan.textContent = line.text;
      text.appendChild(tspan);
    });
    g.appendChild(text);

    return g;
  }, () => ({ latestSalesData, layoutWithLines, prepareWithSegments }));

  const buildLabelDemo1Config = (mode: DemoLabelMode): { title: string; cfg: Record<string, any> } => {
    if (mode === 'svg') {
      return {
        title: 'SVG Label Overrides & Formatters (Live)',
        cfg: {
          title: 'Mode 1: SVG Formatter + Pill Background',
          data: defaultSalesData,
          labels: [
            {
              target: 'data',
              formatter: '${{text}}K',
              textStyle: 'text-decoration: underline',
              textPart: 'bar-value-text',
              fontWeight: 700,
              fontSize: 12,
              color: '#ffffff',
              background: 'rgba(15, 23, 42, 0.55)',
              borderRadius: 5,
              padding: { top: 2, right: 6, bottom: 2, left: 6 }
            },
            {
              target: 'axis-tick',
              formatter: guideCallback((text: string) => (/^\d+$/.test(text) ? `$${text}K` : text))
            }
          ]
        }
      };
    }

    if (mode === 'foreignObject') {
      return {
        title: 'Rich <foreignObject> Labels with Icons (Live)',
        cfg: {
          title: 'Mode 2: Pretext-Measured <foreignObject> with SVG Icons',
          data: defaultSalesData,
          labels: [
            {
              target: 'data',
              renderMode: 'foreignObject',
              formatter: '${{text}}K',
              icon: TREND_UP_SVG,
              iconPosition: 'start',
              iconSize: 12,
              iconGap: 4,
              fontSize: 12,
              fontWeight: 700,
              color: '#ecfdf5',
              background: 'rgba(5, 150, 105, 0.85)',
              borderRadius: 999,
              padding: { top: 3, right: 8, bottom: 3, left: 7 }
            }
          ]
        }
      };
    }

    return {
      title: 'Custom Programmatic labelRenderer Config (Live)',
      cfg: {
        title: 'Mode 3: Custom labelRenderer (Pretext Measured)',
        data: defaultSalesData,
        labelRenderer: customPillRenderer
      }
    };
  };

  const applyLabelChart1 = (cfg: Record<string, any>) => {
    if (Array.isArray(cfg.data)) {
      latestSalesData = cfg.data;
    }
    if (cfg.labelRenderer === undefined && labelChart1.labelRenderer !== undefined) {
      labelChart1.labelRenderer = undefined;
    }
    labelChart1.setConfig({
      autoSize: true,
      themeMode,
      palette: getGlobalPalette(),
      indexBy: 'quarter',
      keys: ['Revenue'],
      enableLabels: true,
      borderRadius: 8,
      yScale: { type: 'linear', min: 0, max: 290 },
      margin: { top: 44, right: 24, bottom: 52, left: 54 },
      layers: ['grid', 'axes', 'bars', 'labels'],
      labelRenderer: undefined,
      ...cfg
    });
  };

  const initial1 = buildLabelDemo1Config('svg');
  applyLabelChart1(initial1.cfg);

  const editor1 = createLiveConfigEditor({
    title: initial1.title,
    initialConfig: initial1.cfg,
    hint: 'Edit formatter ("${{text}}K"), colors, icon, background, or data values — updates chart live.',
    onConfigChange: (nextCfg) => {
      applyLabelChart1(nextCfg);
    },
    onReset: () => {
      const next = buildLabelDemo1Config(activeLabelDemo);
      applyLabelChart1(next.cfg);
      editor1.syncConfig(next.cfg, { title: next.title });
    }
  });
  labelCode1.appendChild(editor1.element);

  const modeButtons = [
    ['svg', ex1.querySelector<HTMLButtonElement>('#btn-lbl-svg')!],
    ['foreignObject', ex1.querySelector<HTMLButtonElement>('#btn-lbl-fo')!],
    ['custom', ex1.querySelector<HTMLButtonElement>('#btn-lbl-custom')!]
  ] as const;

  const selectDemo1Mode = (mode: DemoLabelMode) => {
    if (mode === activeLabelDemo) return;
    activeLabelDemo = mode;
    for (const [option, button] of modeButtons) {
      button.setAttribute('aria-pressed', String(option === mode));
    }
    const next = buildLabelDemo1Config(mode);
    applyLabelChart1(next.cfg);
    editor1.syncConfig(next.cfg, { title: next.title });
  };

  for (const [mode, button] of modeButtons) {
    button.addEventListener('click', () => selectDemo1Mode(mode));
  }

  return [labelChart1];
}
