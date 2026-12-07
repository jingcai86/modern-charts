import { getGlobalPalette } from '../state/theme';
import { defineCustomElement } from '../../../src/core/dom';
import type { MCBaseChart, ThemeModePreference, TooltipPayload, TooltipTarget } from '../../../src/index';
import type { createFeatureGuideBootstrap } from './bootstrap-code';

export class DashboardTooltipElement extends HTMLElement {
  #lastPayload: TooltipPayload | null = null;
  #activeTarget: TooltipTarget | null = null;

  connectedCallback(): void {
    this.style.cssText =
      'position:absolute;top:10px;right:12px;z-index:22;pointer-events:none;max-width:260px;padding:8px 12px;border-radius:10px;background:rgba(15,23,42,0.94);color:#f8fafc;border:1px solid #38bdf8;font-size:12px;line-height:1.4;box-shadow:0 10px 24px rgba(0,0,0,0.26);';
    if (!this.#lastPayload) {
      this.hidden = true;
    }
  }

  get lastPayload(): TooltipPayload | null {
    return this.#lastPayload;
  }

  get activeTarget(): TooltipTarget | null {
    return this.#activeTarget;
  }

  public show(payload: TooltipPayload): boolean {
    const target: TooltipTarget = payload.target ?? 'item';
    this.#lastPayload = payload;
    this.#activeTarget = target;
    this.dataset.target = target;
    this.dataset.source = payload.source ?? 'pointer';

    const badge = document.createElement('div');
    badge.className = 'dashboard-tooltip-kind';
    badge.style.cssText =
      'font-size:10px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;margin-bottom:2px;color:' +
      (target === 'legend' ? '#a78bfa' : '#38bdf8');
    badge.textContent = target === 'legend' ? 'Legend Tooltip' : 'Item Tooltip';

    const detail = document.createElement('div');
    detail.className = 'dashboard-tooltip-detail';
    const title = payload.title ?? payload.category ?? '';
    const label = payload.label ?? payload.seriesId ?? '';
    const value =
      payload.formattedValue ??
      (payload.value !== undefined ? String(payload.value) : '');
    detail.textContent =
      target === 'legend'
        ? [title || label, value].filter(Boolean).join(' · ')
        : [title, label && value ? `${label}: ${value}` : label || value]
            .filter(Boolean)
            .join(' — ');

    this.replaceChildren(badge, detail);
    this.hidden = false;
    return true;
  }

  public hide(target?: TooltipTarget): void {
    if (!target || !this.#activeTarget || this.#activeTarget === target) {
      this.hidden = true;
      this.#activeTarget = null;
    }
  }
}

defineCustomElement('dashboard-tooltip', DashboardTooltipElement);

export function appendCustomTooltipSlot(
  container: HTMLElement,
  themeMode: ThemeModePreference,
  bootstrap: ReturnType<typeof createFeatureGuideBootstrap>
): MCBaseChart<any> {
  const ex5 = document.createElement('section');
  ex5.className = 'panel-card guide-section';
  ex5.innerHTML = `
    <div class="guide-example-header">
      <div>
        <h3 class="guide-example-title">Example 5: Custom <code>slot="tooltip"</code> &amp; <code>features.tooltip: false</code> Opt-Out</h3>
        <p class="guide-prose">
          Uncomment <code>tooltip: false</code> in the live bootstrap editor (or toggle the checkbox) to disable and unmount the chart-owned
          <code>&lt;mc-tooltip&gt;</code> hosts while keeping <code>&lt;dashboard-tooltip slot="tooltip"&gt;</code> active for both item
          (<code>payload.target === 'item'</code>) and legend (<code>payload.target === 'legend'</code>) interactions.
        </p>
      </div>
      <div class="guide-controls-row">
        <label><input type="checkbox" id="tp-builtin-enabled" checked> Built-in <code>&lt;mc-tooltip&gt;</code> enabled</label>
        <span id="tp-slot-badge" class="comp-pill" translate="no">built-in: enabled · slot: idle</span>
      </div>
    </div>
    <div class="guide-split">
      <div class="guide-chart-box" translate="no" id="guide-tooltip-chart-5"></div>
      <div id="guide-tooltip-code-5"></div>
    </div>
  `;
  container.appendChild(ex5);

  const bar5 = document.createElement('mc-bar-chart') as MCBaseChart<any>;
  bar5.style.width = '100%';
  bar5.style.height = '340px';
  const customSlotTooltip = document.createElement(
    'dashboard-tooltip'
  ) as DashboardTooltipElement;
  customSlotTooltip.slot = 'tooltip';
  bar5.appendChild(customSlotTooltip);
  ex5.querySelector('#guide-tooltip-chart-5')!.appendChild(bar5);

  const builtinToggle = ex5.querySelector<HTMLInputElement>('#tp-builtin-enabled')!;
  const slotBadge = ex5.querySelector<HTMLElement>('#tp-slot-badge')!;

  const updateSlotBadge = (status = 'slot: idle') => {
    const enabled = bar5.isFeatureEnabled('tooltip');
    const hosts = bar5.shadowRoot?.querySelectorAll('mc-tooltip').length ?? 0;
    slotBadge.textContent = `built-in: ${enabled ? 'enabled' : 'disabled'} (${hosts} hosts) · ${status}`;
  };

  bar5.addEventListener('mc-tooltip-show', (e: Event) => {
    const p = (e as CustomEvent<TooltipPayload>).detail;
    updateSlotBadge(
      `target: ${p.target ?? 'item'} · ${p.category ?? p.title ?? ''}: ${
        p.formattedValue ?? p.value ?? ''
      }`
    );
  });
  bar5.addEventListener('mc-legend-tooltip-show', (e: Event) => {
    const p = (e as CustomEvent<TooltipPayload>).detail;
    updateSlotBadge(
      `target: ${p.target ?? 'legend'} · ${p.title ?? p.label ?? ''}`
    );
  });
  bar5.addEventListener('mc-tooltip-hide', () => updateSlotBadge('slot: idle'));
  bar5.addEventListener('mc-legend-tooltip-hide', () =>
    updateSlotBadge('slot: idle')
  );

  const initialBar5Cfg = {
    title: 'Hover Bars (target="item") or Legend (target="legend")',
    indexBy: 'quarter',
    keys: ['Cloud', 'Edge'],
    data: [
      { quarter: 'Q1', Cloud: 142, Edge: 88 },
      { quarter: 'Q2', Cloud: 168, Edge: 104 },
      { quarter: 'Q3', Cloud: 194, Edge: 118 },
      { quarter: 'Q4', Cloud: 228, Edge: 148 }
    ]
  };

  const applyBar5 = (cfg: Record<string, any>) => {
    bar5.setConfig({
      themeMode,
      palette: getGlobalPalette(),
      ...cfg
    });
    updateSlotBadge();
  };
  applyBar5(initialBar5Cfg);

  const editor5 = bootstrap.createEditor({
    title: 'Bootstrap tooltip opt-out & slot="tooltip"',
    initialConfig: initialBar5Cfg,
    chartId: () => 'bar',
    showTooltipOptOut: true,
    usage: `const customTooltip = document.createElement('dashboard-tooltip');
customTooltip.slot = 'tooltip';
chart.appendChild(customTooltip);`,
    hint: 'Uncomment tooltip: false to skip mounting the built-in <mc-tooltip> hosts and use only <dashboard-tooltip slot="tooltip">.',
    onConfigChange: applyBar5,
    onReset: () => {
      applyBar5(initialBar5Cfg);
      editor5.syncConfig(initialBar5Cfg);
    }
  });
  ex5.querySelector('#guide-tooltip-code-5')!.appendChild(editor5.element);

  bootstrap.onFeaturesChanged(() => {
    builtinToggle.checked = bar5.isFeatureEnabled('tooltip');
    updateSlotBadge();
  });
  builtinToggle.addEventListener('change', () => {
    void bootstrap
      .updateFeatures({ tooltip: builtinToggle.checked })
      .then(() => updateSlotBadge());
  });

  return bar5;
}
