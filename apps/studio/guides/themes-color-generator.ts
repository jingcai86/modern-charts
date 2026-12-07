import { generateColorPalette } from '../../../src/core/theme-palette';
import type { MCBaseChart, ThemeModePreference } from '../../../src/index';
import { createCodeBlock, createLiveConfigEditor } from './shared';

export function appendColorGenerator(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any> {
  const genCard = document.createElement('section');
  genCard.className = 'panel-card guide-section';
  genCard.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">Example 2: Single-Color Light-to-Dark Generator (<code>generateColorPalette</code>)</h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          Pass any brand color to <code>generateColorPalette(baseColor, count = 20)</code> (or directly to <code>config.palette</code>).
          Your seed color is anchored as the exact <strong>middle value</strong>, generating a smooth light-to-dark scale (default <strong>20 colors</strong>, customizable from 5 to 50).
        </p>
      </div>
      <div class="guide-controls-row" style="flex-wrap:wrap;gap:10px;">
        <label style="font-size:0.82rem;color:var(--text-muted);font-weight:600;display:inline-flex;align-items:center;gap:6px;">
          Seed Color:
          <input type="color" id="gen-seed-picker" value="#2563eb" style="width:32px;height:26px;border:none;background:transparent;cursor:pointer;" />
          <input type="text" id="gen-seed-text" value="#2563eb" aria-label="Seed color hex" style="width:86px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:0.78rem;padding:4px 6px;border-radius:6px;border:1px solid var(--border-subtle);background:var(--bg-code);color:var(--text-main);" />
        </label>
        <label style="font-size:0.82rem;color:var(--text-muted);font-weight:600;">
          Colors: <strong id="gen-count-val">20</strong>
          <input type="range" id="gen-count-slider" min="5" max="50" step="1" value="20" style="vertical-align:middle;margin-left:6px;" />
        </label>
        <button type="button" data-seed-preset="#2563eb">#2563eb</button>
        <button type="button" data-seed-preset="#10b981">#10b981</button>
        <button type="button" data-seed-preset="#e91e63">#e91e63</button>
        <button type="button" data-seed-preset="#fa8c16">#fa8c16</button>
      </div>
    </div>
    <div id="gen-swatch-strip" translate="no" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(28px,1fr));gap:4px;"></div>
    <div class="guide-example-grid">
      <div class="guide-chart-stage" id="guide-gen-chart"></div>
      <div id="guide-gen-code"></div>
    </div>
    <div id="guide-gen-usage"></div>
  `;
  container.appendChild(genCard);

  const genChartEl = document.createElement('mc-bar-chart') as MCBaseChart<any>;
  genCard.querySelector('#guide-gen-chart')!.appendChild(genChartEl);

  const seedPicker = genCard.querySelector('#gen-seed-picker') as HTMLInputElement;
  const seedText = genCard.querySelector('#gen-seed-text') as HTMLInputElement;
  const countSlider = genCard.querySelector('#gen-count-slider') as HTMLInputElement;
  const countVal = genCard.querySelector('#gen-count-val') as HTMLElement;
  const swatchStrip = genCard.querySelector('#gen-swatch-strip') as HTMLElement;
  const genCodeHost = genCard.querySelector('#guide-gen-code') as HTMLElement;
  const genUsageHost = genCard.querySelector('#guide-gen-usage') as HTMLElement;

  let seedColor = '#2563eb';
  let genCount = 20;

  const getSampleIndices = (len: number): [number, number, number, number, number] => {
    if (len <= 5) return [0, 1, 2, 3, Math.min(4, len - 1)];
    const mid = Math.floor((len - 1) / 2);
    return [
      Math.max(0, Math.round(len * 0.1)),
      Math.max(1, Math.round(len * 0.28)),
      mid,
      Math.min(len - 2, Math.round(len * 0.72)),
      Math.min(len - 1, Math.round(len * 0.9))
    ];
  };

  const renderUsageSnippet = (seed: string, count: number, ramp: string[]) => {
    const [i0, i1, midIdx, i3, i4] = getSampleIndices(ramp.length);
    const snippet = `
import { generateColorPalette } from 'modern-charts';

// Way 1 · Generate ${ramp.length} colors ordered light → dark (exact midpoint at index ${midIdx} = '${ramp[midIdx]}')
const ramp = generateColorPalette('${seed}', ${count});
// ramp[0]  = '${ramp[0]}' (lightest)
// ramp[${midIdx}]  = '${ramp[midIdx]}' (exact seed color)
// ramp[${ramp.length - 1}] = '${ramp[ramp.length - 1]}' (darkest)

// A) Use all ${ramp.length} colors directly (great for charts with many slices/series):
chart.config = { data, colors: ramp };

// B) Or pick evenly spaced stops when you have 5 series:
chart.config = {
  data,
  indexBy: 'tier',
  keys: ['Light', 'Soft', 'Mid (Seed)', 'Rich', 'Deep'],
  colors: [ramp[${i0}], ramp[${i1}], ramp[${midIdx}], ramp[${i3}], ramp[${i4}]]
};

// Way 2 · Zero-import shorthand — pass any seed color directly to palette:
// chart.config = { data, palette: '${seed}' };
// <mc-bar-chart palette="${seed}"></mc-bar-chart>
`;
    genUsageHost.replaceChildren(
      createCodeBlock(snippet, 'How to Use generateColorPalette() & palette Shorthand')
    );
  };

  const renderSwatchStrip = (colors: string[]) => {
    const midIdx = Math.floor((colors.length - 1) / 2);
    const frag = document.createDocumentFragment();
    colors.forEach((hex, idx) => {
      const cell = document.createElement('div');
      cell.style.cssText =
        'display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;';
      const box = document.createElement('div');
      box.title = `${idx + 1}/${colors.length}: ${hex}${idx === midIdx ? ' (midpoint seed)' : ''}`;
      box.style.cssText = `width:100%;height:26px;border-radius:5px;background:${hex};border:${
        idx === midIdx ? '2px solid var(--text-main)' : '1px solid rgba(148,163,184,0.28)'
      };box-sizing:border-box;`;
      const cap = document.createElement('span');
      cap.style.cssText =
        'font-size:0.62rem;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--text-muted);';
      cap.textContent = idx === midIdx ? 'MID' : String(idx + 1);
      cell.append(box, cap);
      frag.appendChild(cell);
    });
    swatchStrip.replaceChildren(frag);
  };

  const buildGenConfig = (seed: string, count: number) => {
    const generated = generateColorPalette(seed, count);
    const stepKeys = ['Light', 'Soft', 'Mid (Seed)', 'Rich', 'Deep'];
    const sampleIdx = getSampleIndices(generated.length);
    return {
      title: `Generated ${generated.length}-Color Scale (Midpoint: ${seed})`,
      palette: seed,
      colors: sampleIdx.map((i) => generated[i]),
      indexBy: 'tier',
      keys: stepKeys,
      data: [
        { tier: 'Tier A', Light: 42, Soft: 64, 'Mid (Seed)': 96, Rich: 78, Deep: 58 },
        { tier: 'Tier B', Light: 55, Soft: 74, 'Mid (Seed)': 112, Rich: 88, Deep: 66 },
        { tier: 'Tier C', Light: 38, Soft: 58, 'Mid (Seed)': 84, Rich: 72, Deep: 52 }
      ]
    };
  };

  const applyGenConfig = (cfg: Record<string, any>) => {
    const nextSeed = typeof cfg.palette === 'string' ? cfg.palette : seedColor;
    const ramp = generateColorPalette(nextSeed, genCount);
    renderSwatchStrip(ramp);
    renderUsageSnippet(nextSeed, genCount, ramp);

    genChartEl.setConfig({
      autoSize: true,
      themeMode,
      groupMode: 'grouped',
      borderRadius: 5,
      margin: { top: 44, right: 20, bottom: 68, left: 48 },
      ...cfg
    });
  };

  const initialGenCfg = buildGenConfig(seedColor, genCount);
  applyGenConfig(initialGenCfg);

  const genEditor = createLiveConfigEditor({
    title: 'Live Chart Config (real chart.config)',
    initialConfig: initialGenCfg,
    hint: 'Edit palette (any hex/rgb/hsl seed), colors[], or data — or delete colors[] to use palette directly.',
    onConfigChange: (nextCfg) => {
      if (typeof nextCfg.palette === 'string') {
        const val = nextCfg.palette.trim();
        if (/^#[0-9a-fA-F]{3,6}$/.test(val) || /^(rgb|hsl)a?\(/i.test(val)) {
          seedColor = val;
          seedText.value = seedColor;
          if (/^#[0-9a-fA-F]{6}$/.test(seedColor)) seedPicker.value = seedColor;
        }
      }
      applyGenConfig(nextCfg);
    },
    onReset: () => {
      seedColor = '#2563eb';
      genCount = 20;
      seedPicker.value = seedColor;
      seedText.value = seedColor;
      countSlider.value = '20';
      countVal.textContent = '20';
      const resetCfg = buildGenConfig(seedColor, genCount);
      applyGenConfig(resetCfg);
      genEditor.syncConfig(resetCfg);
    }
  });
  genCodeHost.appendChild(genEditor.element);

  const updateGenFromControls = () => {
    countVal.textContent = String(genCount);
    const nextCfg = buildGenConfig(seedColor, genCount);
    applyGenConfig(nextCfg);
    genEditor.syncConfig(nextCfg);
  };

  seedPicker.addEventListener('input', () => {
    seedColor = seedPicker.value;
    seedText.value = seedColor;
    updateGenFromControls();
  });
  seedText.addEventListener('input', () => {
    const val = seedText.value.trim();
    if (/^#[0-9a-fA-F]{3,6}$/.test(val) || /^(rgb|hsl)a?\(/i.test(val)) {
      seedColor = val;
      if (/^#[0-9a-fA-F]{6}$/.test(val)) seedPicker.value = val;
      updateGenFromControls();
    }
  });
  countSlider.addEventListener('input', () => {
    genCount = Number(countSlider.value);
    updateGenFromControls();
  });
  genCard.querySelectorAll<HTMLButtonElement>('[data-seed-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      seedColor = btn.dataset.seedPreset!;
      seedPicker.value = seedColor;
      seedText.value = seedColor;
      updateGenFromControls();
    });
  });

  return genChartEl;
}
