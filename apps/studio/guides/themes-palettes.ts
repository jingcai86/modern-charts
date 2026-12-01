import { getGlobalPalette, STUDIO_PALETTES, type StudioPaletteName } from '../state/theme';
import type { ChartPaletteName, ChartTheme, MCBaseChart, ThemeModePreference } from '../../../src/index';
import { createLiveConfigEditor, escapeHtml } from './shared';

const PALETTE_LABELS: Record<StudioPaletteName, { label: string; subtitle: string }> = {
  shadcn: { label: 'shadcn / ui', subtitle: 'Tailwind / Radix (20 colors)' },
  material: { label: 'Angular Material', subtitle: 'Material Design (20 colors)' },
  bootstrap: { label: 'Bootstrap', subtitle: 'Bootstrap 5 (20 colors)' },
  antd: { label: 'Ant Design', subtitle: 'Ant Design 5 (20 colors)' },
  neutral: { label: 'Neutral (generated)', subtitle: 'Mid gray (#737373, 20 colors)' }
};

export function appendPaletteComparison(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  const introCard = document.createElement('section');
  introCard.className = 'panel-card guide-section';
  introCard.innerHTML = `
    <h2 class="panel-title">Example 1: Built-In and Generated Palettes</h2>
    <p class="guide-prose">
      <code>modern-charts</code> ships four built-in palettes with 20 colors each.
      Studio generates its Neutral palette from mid gray <code>#737373</code>.
      In your app, pass <code>palette: '#737373'</code> to generate a grayscale ramp.
    </p>
    <div class="guide-palette-grid" id="guide-palette-picker"></div>
    <div class="guide-controls-row" style="margin-top:4px;">
      <span style="font-size:0.82rem;color:var(--text-muted);font-weight:600;">Theme:</span>
      <button type="button" id="btn-theme-mode-system" class="${themeMode === 'system' ? 'btn-primary' : ''}">System</button>
      <button type="button" id="btn-theme-mode-dark" class="${themeMode === 'dark' ? 'btn-primary' : ''}">Dark</button>
      <button type="button" id="btn-theme-mode-light" class="${themeMode === 'light' ? 'btn-primary' : ''}">Light</button>
    </div>
    <div class="guide-dual-chart-grid">
      <div class="guide-chart-stage" id="guide-theme-bar"></div>
      <div class="guide-chart-stage" id="guide-theme-pie"></div>
    </div>
    <div id="guide-theme-code-1"></div>
  `;
  container.appendChild(introCard);

  let selectedPalette: ChartPaletteName = getGlobalPalette();
  let selectedMode: ThemeModePreference = themeMode;

  const palettePicker = introCard.querySelector('#guide-palette-picker') as HTMLElement;
  const codeSlot1 = introCard.querySelector('#guide-theme-code-1') as HTMLElement;

  const barEl = document.createElement('mc-bar-chart') as MCBaseChart<any>;
  const pieEl = document.createElement('mc-pie-chart') as MCBaseChart<any>;
  introCard.querySelector('#guide-theme-bar')!.appendChild(barEl);
  introCard.querySelector('#guide-theme-pie')!.appendChild(pieEl);

  const barData = [
    { q: 'Q1', Compute: 120, Storage: 84, Network: 54 },
    { q: 'Q2', Compute: 148, Storage: 96, Network: 68 },
    { q: 'Q3', Compute: 165, Storage: 112, Network: 79 },
    { q: 'Q4', Compute: 192, Storage: 130, Network: 92 }
  ];
  const pieData = [
    { id: 'Compute', value: 44 },
    { id: 'Storage', value: 28 },
    { id: 'Network', value: 18 },
    { id: 'Edge', value: 10 }
  ];

  const applyPaletteConfig = (cfg: {
    themeMode?: ThemeModePreference;
    palette?: ChartPaletteName;
    colors?: string[];
    theme?: Partial<ChartTheme>;
  }) => {
    const mode = cfg.themeMode ?? selectedMode;
    const palette = cfg.palette ?? selectedPalette;
    const hasColors = Array.isArray(cfg.colors) && cfg.colors.length > 0;
    const labelSuffix = hasColors ? 'custom colors' : `"${palette}"`;

    barEl.setConfig({
      data: barData,
      autoSize: true,
      themeMode: mode,
      palette,
      colors: hasColors ? cfg.colors : undefined,
      theme: cfg.theme,
      title: `Palette: ${labelSuffix} (${mode})`,
      indexBy: 'q',
      keys: ['Compute', 'Storage', 'Network'],
      groupMode: 'grouped',
      borderRadius: 5,
      margin: { top: 44, right: 20, bottom: 64, left: 48 }
    });

    pieEl.setConfig({
      data: pieData,
      autoSize: true,
      themeMode: mode,
      palette,
      colors: hasColors ? cfg.colors : undefined,
      theme: cfg.theme,
      title: `Donut — ${labelSuffix}`,
      innerRadius: 0.56,
      padAngle: 0.03,
      cornerRadius: 6,
      centerLabel: '100%'
    });
  };

  const syncModeButtons = (mode: ThemeModePreference) => {
    (['system', 'dark', 'light'] as ThemeModePreference[]).forEach((other) => {
      introCard
        .querySelector(`#btn-theme-mode-${other}`)
        ?.classList.toggle('btn-primary', other === mode);
    });
  };

  const syncPaletteButtons = (palette: string) => {
    palettePicker
      .querySelectorAll<HTMLButtonElement>('.guide-palette-card')
      .forEach((el) =>
        el.classList.toggle('active', el.dataset.paletteName === palette)
      );
  };

  const buildPaletteEditorConfig = () => ({
    themeMode: selectedMode,
    palette: selectedPalette,
    colors: [] as string[]
  });

  const editor1 = createLiveConfigEditor({
    title: 'Palette Config (Live)',
    initialConfig: buildPaletteEditorConfig(),
    hint: 'Choose a palette or edit palette with a seed color such as "#1677ff". Use colors[] to supply your own shades.',
    onConfigChange: (nextCfg) => {
      if (nextCfg.themeMode) {
        selectedMode = nextCfg.themeMode;
        syncModeButtons(selectedMode);
      }
      if (typeof nextCfg.palette === 'string') {
        selectedPalette = nextCfg.palette;
        syncPaletteButtons(selectedPalette);
      }
      applyPaletteConfig(nextCfg);
    },
    onReset: () => {
      selectedPalette = getGlobalPalette();
      selectedMode = themeMode;
      syncPaletteButtons(selectedPalette);
      syncModeButtons(selectedMode);
      const resetCfg = buildPaletteEditorConfig();
      applyPaletteConfig(resetCfg);
      editor1.syncConfig(resetCfg);
    }
  });
  codeSlot1.appendChild(editor1.element);

  (Object.keys(STUDIO_PALETTES) as StudioPaletteName[]).forEach((name) => {
    const meta = PALETTE_LABELS[name];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.paletteName = name;
    btn.className = `guide-palette-card ${name === selectedPalette ? 'active' : ''}`;
    const swatches = STUDIO_PALETTES[name]
      .map(
        (c) =>
          `<span class="guide-swatch-dot" style="background:${c}" title="${c}"></span>`
      )
      .join('');
    btn.innerHTML = `
      <span class="guide-palette-name">${escapeHtml(meta.label)}</span>
      <span style="font-size:0.7rem;color:var(--text-muted);">${escapeHtml(meta.subtitle)}</span>
      <span class="guide-swatch-row" style="flex-wrap:wrap;">${swatches}</span>
    `;
    btn.addEventListener('click', () => {
      selectedPalette = name;
      syncPaletteButtons(name);
      const nextCfg = buildPaletteEditorConfig();
      applyPaletteConfig(nextCfg);
      editor1.syncConfig(nextCfg);
    });
    palettePicker.appendChild(btn);
  });

  (['system', 'dark', 'light'] as ThemeModePreference[]).forEach((m) => {
    const b = introCard.querySelector(`#btn-theme-mode-${m}`) as HTMLButtonElement;
    b.addEventListener('click', () => {
      selectedMode = m;
      syncModeButtons(m);
      const nextCfg = buildPaletteEditorConfig();
      applyPaletteConfig(nextCfg);
      editor1.syncConfig(nextCfg);
    });
  });

  applyPaletteConfig(buildPaletteEditorConfig());

  return [barEl, pieEl];
}
