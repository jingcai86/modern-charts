import type { LegendPosition, MCBaseChart, ThemeModePreference, TooltipPositionMode } from '../../../src/index';
import { getLegendPositionOption, LEGEND_POSITION_OPTIONS } from '../catalog/legend-position-options';
import { createLiveConfigEditor } from './shared';

export function appendBatchedConfigExample(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any> {
  const ex3 = document.createElement('section');
  ex3.className = 'panel-card guide-section';
  ex3.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">Example 3: Batched Runtime Config Changes (<code>setConfig</code>) &amp; Resize</h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          Change palette, orientation, stacking, legend placement, and tooltip mode via the dropdowns or directly in the live config editor below.
        </p>
      </div>
    </div>
    <div class="guide-controls-row" style="flex-wrap:wrap;gap:12px;margin:0 0 12px;">
      <label style="font-size:0.82rem;color:var(--text-muted);font-weight:600;">
        Palette:
        <select id="dyn-palette">
          <option value="shadcn">shadcn</option>
          <option value="material">material</option>
          <option value="bootstrap">bootstrap</option>
          <option value="antd">antd</option>
          <option value="neutral">Neutral (generated)</option>
        </select>
      </label>
      <label style="font-size:0.82rem;color:var(--text-muted);font-weight:600;">
        Mode:
        <select id="dyn-group-mode">
          <option value="grouped">grouped</option>
          <option value="stacked">stacked</option>
        </select>
      </label>
      <label style="font-size:0.82rem;color:var(--text-muted);font-weight:600;">
        Layout:
        <select id="dyn-layout">
          <option value="vertical">vertical</option>
          <option value="horizontal">horizontal</option>
        </select>
      </label>
      <label style="font-size:0.82rem;color:var(--text-muted);font-weight:600;">
        Legend:
        <select id="dyn-legend-pos">
          ${LEGEND_POSITION_OPTIONS.map(({ value, label }) =>
            `<option value="${value}" ${value === 'bottom-center' ? 'selected' : ''}>${label}</option>`
          ).join('')}
        </select>
      </label>
      <label style="font-size:0.82rem;color:var(--text-muted);font-weight:600;">
        Tooltip:
        <select id="dyn-tooltip-pos">
          <option value="item">item</option>
          <option value="follow">follow</option>
        </select>
      </label>
    </div>
    <div class="guide-example-grid">
      <div class="guide-chart-stage" id="guide-dyn-cfg-chart"></div>
      <div id="guide-dyn-cfg-code"></div>
    </div>
  `;
  container.appendChild(ex3);

  const cfgBar = document.createElement('mc-bar-chart') as MCBaseChart<any>;
  ex3.querySelector('#guide-dyn-cfg-chart')!.appendChild(cfgBar);

  const selPalette = ex3.querySelector('#dyn-palette') as HTMLSelectElement;
  const selGroup = ex3.querySelector('#dyn-group-mode') as HTMLSelectElement;
  const selLayout = ex3.querySelector('#dyn-layout') as HTMLSelectElement;
  const selLegend = ex3.querySelector('#dyn-legend-pos') as HTMLSelectElement;
  const selTip = ex3.querySelector('#dyn-tooltip-pos') as HTMLSelectElement;
  const cfgCodeHost = ex3.querySelector('#guide-dyn-cfg-code') as HTMLElement;

  const batchedData = [
    { quarter: 'Q1', Cloud: 120, Edge: 85, AI: 64 },
    { quarter: 'Q2', Cloud: 158, Edge: 102, AI: 94 },
    { quarter: 'Q3', Cloud: 184, Edge: 118, AI: 128 },
    { quarter: 'Q4', Cloud: 226, Edge: 142, AI: 164 }
  ];

  const buildCfgBarConfig = () => {
    const palette = selPalette.value as any;
    const groupMode = selGroup.value as 'grouped' | 'stacked';
    const layout = selLayout.value as 'vertical' | 'horizontal';
    const legendPos = selLegend.value as LegendPosition;
    const tooltipPos = selTip.value as TooltipPositionMode;

    return {
      title: `Batched Update (${groupMode} · ${layout} · legend:${legendPos})`,
      palette,
      groupMode,
      layout,
      indexBy: 'quarter',
      keys: ['Cloud', 'Edge', 'AI'],
      borderRadius: 5,
      legend: { enabled: true, position: legendPos },
      tooltip: { position: tooltipPos },
      data: batchedData
    };
  };

  const applyCfgBar = (cfg: Record<string, any>) => {
    cfgBar.setConfig({
      autoSize: true,
      themeMode,
      margin: { top: 44, right: 24, bottom: 72, left: 56 },
      ...cfg
    });
  };

  const initialCfg3 = buildCfgBarConfig();
  applyCfgBar(initialCfg3);

  const editor3 = createLiveConfigEditor({
    title: 'Batched Runtime Config Updates (Live)',
    initialConfig: initialCfg3,
    hint: 'Edit palette, groupMode, layout, legend.position, tooltip.position, or data in a single batched setConfig().',
    onConfigChange: (nextCfg) => {
      if (['shadcn', 'material', 'bootstrap', 'antd', 'neutral'].includes(nextCfg.palette)) {
        selPalette.value = nextCfg.palette;
      }
      if (nextCfg.groupMode === 'grouped' || nextCfg.groupMode === 'stacked') {
        selGroup.value = nextCfg.groupMode;
      }
      if (nextCfg.layout === 'vertical' || nextCfg.layout === 'horizontal') {
        selLayout.value = nextCfg.layout;
      }
      if (nextCfg.legend?.position !== undefined) {
        selLegend.value = getLegendPositionOption(nextCfg.legend.position);
      }
      if (nextCfg.tooltip?.position === 'item' || nextCfg.tooltip?.position === 'follow') {
        selTip.value = nextCfg.tooltip.position;
      }
      applyCfgBar(nextCfg);
    },
    onReset: () => {
      selPalette.value = 'shadcn';
      selGroup.value = 'grouped';
      selLayout.value = 'vertical';
      selLegend.value = 'bottom-center';
      selTip.value = 'item';
      const resetCfg = buildCfgBarConfig();
      applyCfgBar(resetCfg);
      editor3.syncConfig(resetCfg);
    }
  });
  cfgCodeHost.appendChild(editor3.element);

  [selPalette, selGroup, selLayout, selLegend, selTip].forEach((el) =>
    el.addEventListener('change', () => {
      const nextCfg = buildCfgBarConfig();
      applyCfgBar(nextCfg);
      editor3.syncConfig(nextCfg);
    })
  );

  return cfgBar;
}
