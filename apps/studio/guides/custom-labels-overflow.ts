import type {
  LabelOverflowConfig,
  LabelOverflowStrategy,
  LabelStyleOverride,
  MCBaseChart,
  ThemeModePreference
} from '../../../src/index';
import { resolveLabelOverflowConfig } from '../../../src/core/label-truncate';
import { getLabelOverrides } from '../utils/label-config';
import { getLabelOverflowCapabilities, LABEL_OVERFLOW_MODES } from './label-overflow-controls';
import { createLiveConfigEditor } from './shared';

export function appendLabelOverflowExample(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any> {
  const ex2 = document.createElement('section');
  ex2.className = 'panel-card guide-section';
  ex2.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">Example 3: Overflow on Axis and Bar Labels</h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          The same <code>overflow</code> settings apply to the axis labels and the text centered inside each bar.
          With <code>autoSize: true</code>, rotated and wrapped X-axis ticks automatically expand margins via Pretext
          without hardcoded margins. The <code>skip</code> strategies instead drop colliding axis tick labels —
          measured via Pretext and spaced evenly with a configurable <code>skipGap</code>.
          Edit a row’s <code>dept</code> or <code>centerLabel</code> to change its text.
        </p>
      </div>
      <div class="guide-controls-row" role="group" aria-label="Label overflow strategy" style="flex-wrap:wrap;gap:8px;">
        ${LABEL_OVERFLOW_MODES.map(({ strategy, label }) =>
          `<button type="button" data-ov-strat="${strategy}">${label}</button>`
        ).join('')}
      </div>
    </div>
    <div class="guide-controls-row" style="flex-wrap:wrap;gap:14px;margin:0 0 12px;">
      <label for="lbl-maxwidth-slider" style="font-size:0.82rem;color:var(--text-muted);font-weight:600;">
        <span title="maxWidth">Max width</span>: <strong id="lbl-maxwidth-val">82px</strong>
        <input type="range" id="lbl-maxwidth-slider" min="48" max="170" step="2" value="82" style="vertical-align:middle;margin-left:6px;" />
      </label>
      <label for="lbl-maxchars-slider" style="font-size:0.82rem;color:var(--text-muted);font-weight:600;">
        <span title="maxChars">Max characters</span>: <strong id="lbl-maxchars-val">off</strong>
        <input type="range" id="lbl-maxchars-slider" min="0" max="26" step="1" value="0" style="vertical-align:middle;margin-left:6px;" />
      </label>
      <label for="lbl-maxlines-slider" style="font-size:0.82rem;color:var(--text-muted);font-weight:600;">
        <span title="maxLines">Max lines</span>: <strong id="lbl-maxlines-val">2</strong>
        <input type="range" id="lbl-maxlines-slider" min="0" max="6" step="1" value="2" style="vertical-align:middle;margin-left:6px;" />
      </label>
      <label for="lbl-maxrot-slider" style="font-size:0.82rem;color:var(--text-muted);font-weight:600;">
        <span title="maxRotation">Max rotation</span>: <strong id="lbl-maxrot-val">-45°</strong>
        <input type="range" id="lbl-maxrot-slider" min="-90" max="90" step="5" value="-45" style="vertical-align:middle;margin-left:6px;" />
      </label>
      <label for="lbl-skipgap-slider" style="font-size:0.82rem;color:var(--text-muted);font-weight:600;">
        <span title="skipGap">Skip gap</span>: <strong id="lbl-skipgap-val">6px</strong>
        <input type="range" id="lbl-skipgap-slider" min="0" max="32" step="2" value="6" style="vertical-align:middle;margin-left:6px;" />
      </label>
      <label style="font-size:0.82rem;color:var(--text-muted);font-weight:600;cursor:pointer;">
        <input type="checkbox" id="lbl-tooltip-toggle" />
        <span title="enableTooltip">Full-text tooltip</span>
      </label>
    </div>
    <div style="overflow-x:auto;">
      <div class="guide-chart-stage" id="guide-label-chart-2" style="min-width:490px;"></div>
    </div>
    <div id="guide-label-code-2" style="margin-top:16px;"></div>
  `;
  container.appendChild(ex2);

  const overflowChart = document.createElement('mc-bar-chart') as MCBaseChart<any>;
  ex2.querySelector('#guide-label-chart-2')!.appendChild(overflowChart);

  const code2Host = ex2.querySelector('#guide-label-code-2') as HTMLElement;

  let overflowStrategy: LabelOverflowStrategy = 'truncate';
  let labelMaxWidth = 82;
  let labelMaxChars = 0;
  let labelMaxLines = 2;
  let labelMaxRotation = -45;
  let labelSkipGap = 6;
  let labelEnableTooltip = false;

  const defaultLabels: LabelStyleOverride[] = [
    { target: 'axis-tick', fontSize: 11 },
    {
      target: 'data',
      formatter: '{{centerLabel}}',
      background: 'rgba(15, 23, 42, 0.8)',
      color: '#fff',
      borderRadius: 5,
      padding: { top: 3, right: 3, bottom: 3, left: 3 },
      fontSize: 11
    }
  ];
  const defaultPreview = {
    title: 'Technology spending',
    data: [
      { dept: 'Cloud Platform Engineering', Spend: 214, centerLabel: 'Global Cloud Infrastructure Spending' },
      { dept: 'Applied Machine Learning', Spend: 186, centerLabel: 'Machine Learning Model Training' },
      { dept: 'Security & Compliance Ops', Spend: 129, centerLabel: 'Application Security Operations' },
      { dept: 'Developer Experience Tools', Spend: 158, centerLabel: 'Developer Tools and Build Systems' }
    ],
    labels: defaultLabels
  };
  let activePreview: Record<string, any> = defaultPreview;

  const buildOverflowConfig = () => {
    const capabilities = getLabelOverflowCapabilities(overflowStrategy);
    const overflowCfg: LabelOverflowConfig = { strategy: overflowStrategy };
    if (capabilities.maxWidth) overflowCfg.maxWidth = labelMaxWidth;
    if (capabilities.maxChars && labelMaxChars > 0) overflowCfg.maxChars = labelMaxChars;
    if (capabilities.maxLines && labelMaxLines > 0) overflowCfg.maxLines = labelMaxLines;
    if (capabilities.maxRotation) overflowCfg.maxRotation = labelMaxRotation;
    if (capabilities.skipGap) overflowCfg.skipGap = labelSkipGap;
    if (capabilities.enableTooltip) overflowCfg.enableTooltip = labelEnableTooltip;

    const labels = getLabelOverrides(activePreview);
    for (const label of defaultLabels) {
      const index = labels.findLastIndex(entry => entry.target === label.target);
      if (index === -1) {
        labels.push({ ...label, overflow: overflowCfg });
      } else {
        labels[index] = { ...labels[index], overflow: overflowCfg };
      }
    }
    return { ...activePreview, labels };
  };

  const applyOverflowConfig = (cfg: Record<string, any>) => {
    activePreview = cfg;
    const { data, ...chartOptions } = cfg;
    overflowChart.setConfig({
      autoSize: true,
      animate: false,
      themeMode,
      palette: 'material',
      indexBy: 'dept',
      keys: ['Spend'],
      enableLabels: true,
      borderRadius: 6,
      layers: ['grid', 'axes', 'bars', 'labels'],
      ...chartOptions,
      data: Array.isArray(data) ? data : [],
      labels: getLabelOverrides(cfg)
    });
  };

  const stratButtons = Array.from(
    ex2.querySelectorAll<HTMLButtonElement>('[data-ov-strat]')
  );
  const mwSlider = ex2.querySelector('#lbl-maxwidth-slider') as HTMLInputElement;
  const mwVal = ex2.querySelector('#lbl-maxwidth-val') as HTMLElement;
  const mcSlider = ex2.querySelector('#lbl-maxchars-slider') as HTMLInputElement;
  const mcVal = ex2.querySelector('#lbl-maxchars-val') as HTMLElement;
  const linesSlider = ex2.querySelector('#lbl-maxlines-slider') as HTMLInputElement;
  const linesVal = ex2.querySelector('#lbl-maxlines-val') as HTMLElement;
  const rotSlider = ex2.querySelector('#lbl-maxrot-slider') as HTMLInputElement;
  const rotVal = ex2.querySelector('#lbl-maxrot-val') as HTMLElement;
  const gapSlider = ex2.querySelector('#lbl-skipgap-slider') as HTMLInputElement;
  const gapVal = ex2.querySelector('#lbl-skipgap-val') as HTMLElement;
  const tipToggle = ex2.querySelector('#lbl-tooltip-toggle') as HTMLInputElement;
  const overflowControls = {
    maxWidth: mwSlider,
    maxChars: mcSlider,
    maxLines: linesSlider,
    maxRotation: rotSlider,
    skipGap: gapSlider,
    enableTooltip: tipToggle
  };

  const syncOverflowControls = () => {
    const capabilities = getLabelOverflowCapabilities(overflowStrategy);
    for (const [key, input] of Object.entries(overflowControls)) {
      input.closest('label')!.hidden = !capabilities[key as keyof typeof overflowControls];
    }
    for (const button of stratButtons) {
      const selected = button.dataset.ovStrat === overflowStrategy;
      button.classList.toggle('btn-primary', selected);
      button.setAttribute('aria-pressed', String(selected));
    }
    mwSlider.value = String(labelMaxWidth);
    mwVal.textContent = `${labelMaxWidth}px`;
    mcSlider.value = String(labelMaxChars);
    mcVal.textContent = labelMaxChars > 0 ? String(labelMaxChars) : 'off';
    linesSlider.value = String(labelMaxLines);
    linesVal.textContent = labelMaxLines > 0 ? String(labelMaxLines) : 'off';
    rotSlider.value = String(labelMaxRotation);
    rotVal.textContent = `${labelMaxRotation}°`;
    gapSlider.value = String(labelSkipGap);
    gapVal.textContent = `${labelSkipGap}px`;
    tipToggle.checked = labelEnableTooltip;
  };

  syncOverflowControls();
  const initialOvCfg = buildOverflowConfig();
  applyOverflowConfig(initialOvCfg);

  const editor2 = createLiveConfigEditor({
    title: 'Shared Label Overflow Config (Live)',
    initialConfig: initialOvCfg,
    assignPrefix: 'const config =',
    hint: 'Edit the overflow settings for either label target.',
    onConfigChange: (nextCfg) => {
      const labels = getLabelOverrides(nextCfg);
      const label = labels.findLast(entry => entry.target === 'axis-tick')
        ?? labels.findLast(entry => entry.target === 'data');
      const overflow = resolveLabelOverflowConfig(label);
      overflowStrategy = overflow.strategy;
      if (overflow.maxWidth !== undefined) labelMaxWidth = overflow.maxWidth;
      labelMaxChars = overflow.maxChars ?? 0;
      labelMaxLines = overflow.maxLines ?? 0;
      labelMaxRotation = overflow.maxRotation;
      labelSkipGap = overflow.skipGap ?? 6;
      labelEnableTooltip = overflow.enableTooltip;
      syncOverflowControls();
      applyOverflowConfig(nextCfg);
    },
    onReset: () => {
      overflowStrategy = 'truncate';
      labelMaxWidth = 82;
      labelMaxChars = 0;
      labelMaxLines = 2;
      labelMaxRotation = -45;
      labelSkipGap = 6;
      labelEnableTooltip = false;
      activePreview = defaultPreview;
      syncOverflowControls();
      const resetCfg = buildOverflowConfig();
      applyOverflowConfig(resetCfg);
      editor2.syncConfig(resetCfg);
    }
  });
  code2Host.appendChild(editor2.element);

  const updateFromControls = () => {
    syncOverflowControls();
    const nextCfg = buildOverflowConfig();
    applyOverflowConfig(nextCfg);
    editor2.syncConfig(nextCfg);
  };

  stratButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      overflowStrategy = btn.dataset.ovStrat as LabelOverflowStrategy;
      updateFromControls();
    });
  });

  mwSlider.addEventListener('input', () => {
    labelMaxWidth = Number(mwSlider.value);
    updateFromControls();
  });

  mcSlider.addEventListener('input', () => {
    labelMaxChars = Number(mcSlider.value);
    updateFromControls();
  });

  linesSlider.addEventListener('input', () => {
    labelMaxLines = Number(linesSlider.value);
    updateFromControls();
  });

  rotSlider.addEventListener('input', () => {
    labelMaxRotation = Number(rotSlider.value);
    updateFromControls();
  });

  gapSlider.addEventListener('input', () => {
    labelSkipGap = Number(gapSlider.value);
    updateFromControls();
  });

  tipToggle.addEventListener('change', () => {
    labelEnableTooltip = tipToggle.checked;
    updateFromControls();
  });

  return overflowChart;
}
