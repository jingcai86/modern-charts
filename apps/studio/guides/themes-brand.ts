import type { ChartTheme, MCBaseChart } from '../../../src/index';
import { createLiveConfigEditor } from './shared';

export function appendBrandThemeExample(
  container: HTMLElement
): MCBaseChart<any> {
  const customThemes: Record<
    string,
    {
      label: string;
      theme: Partial<ChartTheme>;
      colors: string[];
      themeMode: 'light' | 'dark';
    }
  > = {
    editorial: {
      label: 'Editorial Print (Warm Paper)',
      themeMode: 'light',
      colors: ['#b91c1c', '#1d4ed8', '#15803d'],
      theme: {
        background: '#faf6ef',
        textColor: '#1c1917',
        mutedTextColor: '#57534e',
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: 13,
        axisColor: '#78716c',
        gridColor: 'rgba(120, 113, 108, 0.22)',
        gridStrokeDasharray: '2 4',
        tooltipBackground: '#1c1917',
        tooltipTextColor: '#faf6ef',
        tooltipBorderColor: '#44403c'
      }
    },
    terminal: {
      label: 'Retro Terminal (Phosphor Amber)',
      themeMode: 'dark',
      colors: ['#f59e0b', '#22c55e', '#38bdf8'],
      theme: {
        background: '#090d0a',
        textColor: '#fde68a',
        mutedTextColor: '#a3e635',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        fontSize: 12,
        axisColor: '#3f6212',
        gridColor: 'rgba(163, 230, 53, 0.16)',
        gridStrokeDasharray: '1 5',
        tooltipBackground: '#111811',
        tooltipTextColor: '#fde68a',
        tooltipBorderColor: '#84cc16'
      }
    },
    enterprise: {
      label: 'High-Contrast Enterprise',
      themeMode: 'light',
      colors: ['#0f172a', '#0284c7', '#d97706'],
      theme: {
        background: '#ffffff',
        textColor: '#020617',
        mutedTextColor: '#334155',
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: 12,
        axisColor: '#0f172a',
        gridColor: 'rgba(15, 23, 42, 0.12)',
        gridStrokeDasharray: 'none',
        tooltipBackground: '#0f172a',
        tooltipTextColor: '#ffffff',
        tooltipBorderColor: '#0284c7'
      }
    }
  };

  const ex3 = document.createElement('section');
  ex3.className = 'panel-card guide-section';
  ex3.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">Example 4: Crafting Your Own Custom Brand Theme</h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          Pass a partial <code>theme</code> object and custom <code>colors</code> array to override typography, surfaces, grid dash patterns, axes, and tooltips — edit any token below to preview live.
        </p>
      </div>
      <div class="guide-controls-row" id="guide-custom-theme-btns"></div>
    </div>
    <div class="guide-example-grid">
      <div class="guide-chart-stage" id="guide-custom-theme-chart"></div>
      <div id="guide-custom-theme-code"></div>
    </div>
  `;
  container.appendChild(ex3);

  const customLineEl = document.createElement('mc-line-chart') as MCBaseChart<any>;
  ex3.querySelector('#guide-custom-theme-chart')!.appendChild(customLineEl);

  const customThemeBtns = ex3.querySelector('#guide-custom-theme-btns') as HTMLElement;
  const customThemeCode = ex3.querySelector('#guide-custom-theme-code') as HTMLElement;
  let activeCustomKey = 'editorial';

  const brandLineData = [
    {
      id: 'Revenue',
      data: [
        { x: 'Jan', y: 112 },
        { x: 'Feb', y: 129 },
        { x: 'Mar', y: 141 },
        { x: 'Apr', y: 136 },
        { x: 'May', y: 162 },
        { x: 'Jun', y: 184 }
      ]
    },
    {
      id: 'Forecast',
      data: [
        { x: 'Jan', y: 105 },
        { x: 'Feb', y: 120 },
        { x: 'Mar', y: 132 },
        { x: 'Apr', y: 148 },
        { x: 'May', y: 158 },
        { x: 'Jun', y: 175 }
      ]
    }
  ];

  const buildCustomThemeConfig = (key: string) => {
    const preset = customThemes[key];
    return {
      title: preset.label,
      themeMode: preset.themeMode,
      colors: [...preset.colors],
      theme: { ...preset.theme },
      enableArea: true,
      areaOpacity: 0.14,
      curve: 'monotoneX'
    };
  };

  const applyCustomLineConfig = (cfg: Record<string, any>) => {
    customLineEl.setConfig({
      data: brandLineData,
      autoSize: true,
      yScale: { type: 'linear', min: 80, max: 205 },
      margin: { top: 44, right: 24, bottom: 64, left: 52 },
      ...cfg
    });
  };

  const initialBrandCfg = buildCustomThemeConfig(activeCustomKey);
  applyCustomLineConfig(initialBrandCfg);

  const editor3 = createLiveConfigEditor({
    title: `Custom Theme — ${customThemes[activeCustomKey].label}`,
    initialConfig: initialBrandCfg,
    hint: 'Edit background, textColor, colors[], fontFamily, or gridStrokeDasharray to restyle live.',
    onConfigChange: (nextCfg) => {
      applyCustomLineConfig(nextCfg);
    },
    onReset: () => {
      const resetCfg = buildCustomThemeConfig(activeCustomKey);
      applyCustomLineConfig(resetCfg);
      editor3.syncConfig(resetCfg, {
        title: `Custom Theme — ${customThemes[activeCustomKey].label}`
      });
    }
  });
  customThemeCode.appendChild(editor3.element);

  Object.entries(customThemes).forEach(([key, preset]) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = preset.label;
    btn.className = key === activeCustomKey ? 'btn-primary' : '';
    btn.addEventListener('click', () => {
      activeCustomKey = key;
      customThemeBtns
        .querySelectorAll('button')
        .forEach((b) => b.classList.remove('btn-primary'));
      btn.classList.add('btn-primary');
      const nextCfg = buildCustomThemeConfig(key);
      applyCustomLineConfig(nextCfg);
      editor3.syncConfig(nextCfg, { title: `Custom Theme — ${preset.label}` });
    });
    customThemeBtns.appendChild(btn);
  });

  return customLineEl;
}
