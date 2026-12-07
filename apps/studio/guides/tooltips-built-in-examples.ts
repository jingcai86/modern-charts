import { getGlobalPalette } from '../state/theme';
import type { MCBaseChart, MCTooltipElement, ThemeModePreference, TooltipPayload } from '../../../src/index';
import { guideCallback } from './callback-source';
import {
  createLiveConfigEditor,
  createLiveCssEditor,
  createLiveHtmlEditor
} from './shared';

export function appendBuiltInTooltipExamples(container: HTMLElement, themeMode: ThemeModePreference): MCBaseChart<any>[] {
  return [
    appendCssTooltipExample(container, themeMode),
    appendCustomRendererExample(container, themeMode),
    appendDeclarativeTooltipExample(container, themeMode),
    appendTooltipPositionExample(container, themeMode)
  ];
}

function appendCssTooltipExample(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any> {
  const ex1 = document.createElement('section');
  ex1.className = 'panel-card guide-section';
  ex1.innerHTML = `
    <div class="guide-example-head">
      <div>
        <h3 class="guide-example-title">Example 1: Pure CSS Styling via <code>::part()</code></h3>
        <p class="guide-prose">
          Edit the CSS rules on the right (colors, borders, border-radius, typography), then hover any bar on the left —
          changes apply live via standard CSS <code>::part(...)</code> selectors.
        </p>
      </div>
    </div>
    <div class="guide-split">
      <div class="guide-chart-box" translate="no" id="guide-tooltip-chart-1"></div>
      <div id="guide-tooltip-code-1"></div>
    </div>
  `;
  container.appendChild(ex1);

  const bar1 = document.createElement('mc-bar-chart') as MCBaseChart<any>;
  bar1.className = 'guide-css-part-bar';
  bar1.style.width = '100%';
  bar1.style.height = '340px';
  ex1.querySelector('#guide-tooltip-chart-1')!.appendChild(bar1);
  bar1.config = {
    data: [
      { quarter: 'Q1', Cloud: 142, Edge: 88 },
      { quarter: 'Q2', Cloud: 176, Edge: 112 },
      { quarter: 'Q3', Cloud: 194, Edge: 78 },
      { quarter: 'Q4', Cloud: 228, Edge: 154 }
    ],
    indexBy: 'quarter',
    keys: ['Cloud', 'Edge'],
    groupMode: 'grouped',
    themeMode,
    palette: getGlobalPalette(),
    title: 'Hover Bars to Inspect ::part() Styled Tooltip',
    markers: [
      {
        id: 'sla-floor',
        type: 'line',
        axis: 'y',
        value: 100,
        label: 'Floor $100K',
        stroke: '#ef4444',
        condition: 'below',
        matchStyle: { color: '#ef4444' }
      }
    ]
  };

  const initialTooltipCss = `/* Style any chart's unified <mc-tooltip> directly from CSS */
mc-bar-chart::part(tooltip) {
  background: linear-gradient(135deg, rgba(15, 23, 42, 0.96), rgba(30, 41, 59, 0.96));
  border: 1px solid #38bdf8;
  border-radius: 12px;
  padding: 10px 14px;
  box-shadow: 0 14px 36px rgba(56, 189, 248, 0.25);
  color: #f8fafc;
}

mc-bar-chart::part(tooltip-header) {
  color: #38bdf8;
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  border-bottom: 1px solid rgba(56, 189, 248, 0.22);
  padding-bottom: 4px;
  margin-bottom: 6px;
}

mc-bar-chart::part(tooltip-swatch) {
  width: 10px;
  height: 10px;
  border-radius: 3px;
}

mc-bar-chart::part(tooltip-value) {
  color: #fbbf24;
  font-size: 13px;
}

mc-bar-chart::part(tooltip-badge) {
  background: rgba(239, 68, 68, 0.16);
  border: 1px solid rgba(239, 68, 68, 0.35);
  border-radius: 6px;
  padding: 2px 6px;
  margin-top: 6px;
}`;

  const cssEditor1 = createLiveCssEditor({
    title: 'Pure CSS ::part() Styling (Live)',
    scopeKey: 'guide-tooltips-ex1-css',
    hostSelector: 'mc-bar-chart',
    scopedSelector: 'mc-bar-chart.guide-css-part-bar',
    initialCss: initialTooltipCss,
    hint: 'Edit colors, border, padding, or border-radius — hover bars on the left to see live styling.'
  });
  ex1.querySelector('#guide-tooltip-code-1')!.appendChild(cssEditor1.element);

  return bar1;
}

function appendCustomRendererExample(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any> {
  const ex2 = document.createElement('section');
  ex2.className = 'panel-card guide-section';
  ex2.innerHTML = `
    <div class="guide-example-head">
      <div>
        <h3 class="guide-example-title">Example 2: Custom <code>tooltip.renderer</code> with Full Data Access</h3>
        <p class="guide-prose">
          Hover across the line chart below. The custom <code>tooltip.renderer(payload, defaultRender)</code> computes
          YoY Lift from <code>payload.items</code>. Edit <code>data</code>, <code>tooltip.offsetX</code>/<code>offsetY</code>,
          or <code>enableSlices</code> in the live editor to watch both the line and computed YoY tooltip update.
        </p>
      </div>
    </div>
    <div class="guide-split">
      <div class="guide-chart-box" translate="no" id="guide-tooltip-chart-2"></div>
      <div id="guide-tooltip-code-2"></div>
    </div>
  `;
  container.appendChild(ex2);

  const line2 = document.createElement('mc-line-chart') as MCBaseChart<any>;
  line2.style.width = '100%';
  line2.style.height = '340px';
  ex2.querySelector('#guide-tooltip-chart-2')!.appendChild(line2);

  const kpiTooltipRenderer = guideCallback((
    payload: TooltipPayload,
    defaultRender: () => Node
  ) => {
    const card = document.createElement('div');
    card.appendChild(defaultRender());

    if (payload.items && payload.items.length >= 2) {
      const actual = Number(payload.items[0].value ?? 0);
      const baseline = Number(payload.items[1].value ?? 0);
      const delta = actual - baseline;
      const pct = baseline > 0 ? ((delta / baseline) * 100).toFixed(1) : '0';

      const footer = document.createElement('div');
      footer.style.cssText =
        'margin-top:6px;padding-top:6px;border-top:1px solid rgba(148,163,184,0.25);font-size:11px;display:flex;justify-content:space-between;gap:12px;';
      const lbl = document.createElement('span');
      lbl.textContent = 'YoY Lift:';
      const val = document.createElement('strong');
      val.style.color = delta >= 0 ? '#10b981' : '#ef4444';
      val.textContent = `${delta >= 0 ? '+' : ''}${delta} (${delta >= 0 ? '+' : ''}${pct}%)`;
      footer.append(lbl, val);
      card.appendChild(footer);
    }
    return card;
  });

  const initialLine2Cfg = {
    title: 'Hover Across Months for Computed KPI Tooltip',
    palette: 'bootstrap',
    curve: 'monotoneX',
    enableArea: true,
    enableSlices: true,
    data: [
      {
        id: '2026 Actual',
        data: [
          { x: 'Jan', y: 140 },
          { x: 'Feb', y: 168 },
          { x: 'Mar', y: 192 },
          { x: 'Apr', y: 224 },
          { x: 'May', y: 248 }
        ]
      },
      {
        id: '2025 Baseline',
        data: [
          { x: 'Jan', y: 118 },
          { x: 'Feb', y: 132 },
          { x: 'Mar', y: 148 },
          { x: 'Apr', y: 170 },
          { x: 'May', y: 185 }
        ]
      }
    ],
    tooltip: {
      offsetX: 16,
      offsetY: 10,
      renderer: kpiTooltipRenderer
    }
  };

  const applyLine2 = (cfg: Record<string, any>) => {
    line2.config = {
      themeMode,
      ...cfg
    };
  };
  applyLine2(initialLine2Cfg);

  const editor2 = createLiveConfigEditor({
    title: 'Custom tooltip.renderer Config (Live)',
    initialConfig: initialLine2Cfg,
    hint: 'Edit series values or tooltip offsets — YoY Lift recalculates live on hover.',
    onConfigChange: applyLine2
  });
  ex2.querySelector('#guide-tooltip-code-2')!.appendChild(editor2.element);

  return line2;
}

function appendDeclarativeTooltipExample(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any> {
  const ex3 = document.createElement('section');
  ex3.className = 'panel-card guide-section';
  ex3.innerHTML = `
    <div class="guide-example-head">
      <div>
        <h3 class="guide-example-title">Example 3: Declarative <code>&lt;mc-tooltip&gt;</code> Child &amp; <code>&lt;template&gt;</code></h3>
        <p class="guide-prose">
          Edit the declarative <code>&lt;mc-pie-chart&gt;</code> and <code>&lt;mc-tooltip&gt;</code> markup below
          (try changing the <code>&lt;template&gt;</code> text, <code>offset-x</code>, <code>inner-radius</code>, or setting <code>enabled="false"</code>)
          and hover any slice to inspect your changes live.
        </p>
      </div>
    </div>
    <div class="guide-split">
      <div class="guide-chart-box" translate="no" id="guide-tooltip-chart-3"></div>
      <div id="guide-tooltip-code-3"></div>
    </div>
  `;
  container.appendChild(ex3);

  const pie3 = document.createElement('mc-pie-chart') as MCBaseChart<any>;
  pie3.style.width = '100%';
  pie3.style.height = '340px';
  ex3.querySelector('#guide-tooltip-chart-3')!.appendChild(pie3);

  const pie3BaseData = [
    { id: 'Compute', label: 'Compute', value: 420, owner: 'Infra Team' } as any,
    { id: 'AI', label: 'AI / GPU', value: 360, owner: 'ML Platform' } as any,
    { id: 'Storage', label: 'Storage', value: 210, owner: 'Data Core' } as any,
    { id: 'Network', label: 'Network', value: 140, owner: 'Edge Ops' } as any
  ];

  const initialPie3Markup = `<mc-pie-chart inner-radius="0.56">
  <mc-tooltip offset-x="18">
    <template>
      <div style="font-weight:700;margin-bottom:2px;">{{title}}</div>
      <div style="font-size:12px;">Allocation: <strong>\${{value}}K</strong> ({{percentage}})</div>
      <div style="font-size:11px;opacity:0.75;margin-top:2px;">Owner: {{datum.owner}}</div>
    </template>
  </mc-tooltip>
</mc-pie-chart>`;

  const applyPie3Markup = (
    chartAttrs: Record<string, string>,
    children: Node[]
  ) => {
    pie3.replaceChildren(...children);
    const parsedInner = Number(chartAttrs['inner-radius']);
    const innerRadius = Number.isFinite(parsedInner)
      ? Math.max(0, Math.min(0.9, parsedInner))
      : 0.56;
    const tipEl = pie3.querySelector('mc-tooltip') as MCTooltipElement | null;
    const tipDisabled = tipEl?.getAttribute('enabled') === 'false';

    pie3.setConfig({
      data: pie3BaseData,
      innerRadius,
      themeMode,
      palette: 'material',
      tooltip: tipDisabled ? false : undefined,
      title: 'Declarative <mc-tooltip> with {{datum.owner}}'
    });
  };

  const editor3 = createLiveHtmlEditor({
    title: 'Declarative <mc-tooltip> Markup (Live)',
    chartTag: 'mc-pie-chart',
    initialMarkup: initialPie3Markup,
    hint: 'Edit <template> tokens ({{title}}, {{value}}, {{percentage}}, {{datum.owner}}), offset-x, enabled="false", or inner-radius.',
    onMarkupApply: ({ chartAttrs, children }) => {
      applyPie3Markup(chartAttrs, children);
    }
  });
  editor3.applyCurrent();
  ex3.querySelector('#guide-tooltip-code-3')!.appendChild(editor3.element);

  return pie3;
}

function appendTooltipPositionExample(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any> {
  const ex4 = document.createElement('section');
  ex4.className = 'panel-card guide-section';
  ex4.innerHTML = `
    <div class="guide-example-header">
      <div>
        <h3 class="guide-example-title">Example 4: Configurable Positioning — Item-Anchored vs. Follow Mouse</h3>
        <p class="guide-prose">
          Toggle between <code>position: 'item'</code> and <code>position: 'follow'</code>, or edit <code>tooltip</code>
          settings and <code>data</code> directly in the live config editor below.
        </p>
      </div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
        <button type="button" class="btn-chip active" data-pos-mode="item">Anchored on Item (item)</button>
        <button type="button" class="btn-chip" data-pos-mode="follow">Follow Mouse (follow)</button>
      </div>
    </div>
    <div class="guide-split">
      <div class="guide-chart-box" translate="no" id="guide-tooltip-chart-4"></div>
      <div id="guide-tooltip-code-4"></div>
    </div>
  `;
  container.appendChild(ex4);

  const bar4 = document.createElement('mc-bar-chart') as MCBaseChart<any>;
  bar4.style.width = '100%';
  bar4.style.height = '340px';
  ex4.querySelector('#guide-tooltip-chart-4')!.appendChild(bar4);

  let posMode: 'item' | 'follow' = 'item';

  const buildBar4Config = (mode: 'item' | 'follow') => ({
    title: `Hover or Tab through bars — Tooltip Position: ${mode}`,
    palette: getGlobalPalette(),
    indexBy: 'quarter',
    keys: ['Cloud', 'Edge', 'AI'],
    data: [
      { quarter: 'Q1', Cloud: 142, Edge: 88, AI: 64 },
      { quarter: 'Q2', Cloud: 168, Edge: 104, AI: 96 },
      { quarter: 'Q3', Cloud: 190, Edge: 118, AI: 132 },
      { quarter: 'Q4', Cloud: 215, Edge: 136, AI: 168 }
    ],
    tooltip:
      mode === 'item'
        ? {
            position: mode,
            anchorGap: 10,
            offsetX: 0
          }
        : {
            position: mode,
            offsetX: 14,
            offsetY: 14
          }
  });

  const syncPosButtons = (mode: 'item' | 'follow') => {
    ex4
      .querySelectorAll('button[data-pos-mode]')
      .forEach((b) =>
        b.classList.toggle('active', b.getAttribute('data-pos-mode') === mode)
      );
  };

  const applyBar4 = (cfg: Record<string, any>) => {
    bar4.config = {
      themeMode,
      ...cfg
    };
  };

  const initialBar4Cfg = buildBar4Config(posMode);
  applyBar4(initialBar4Cfg);

  const editor4 = createLiveConfigEditor({
    title: 'Tooltip Positioning Config (Live)',
    initialConfig: initialBar4Cfg,
    hint: 'Edit tooltip.position ("item" | "follow"), anchorGap, offsetX (shifts horizontally in item mode), offsetY (overrides anchorGap in item mode), or enabled: false.',
    onConfigChange: (nextCfg) => {
      const nextPos = nextCfg.tooltip?.position;
      if (nextPos === 'item' || nextPos === 'follow') {
        posMode = nextPos;
        syncPosButtons(posMode);
      }
      applyBar4(nextCfg);
    },
    onReset: () => {
      posMode = 'item';
      syncPosButtons(posMode);
      const resetCfg = buildBar4Config(posMode);
      applyBar4(resetCfg);
      editor4.syncConfig(resetCfg);
    }
  });
  ex4.querySelector('#guide-tooltip-code-4')!.appendChild(editor4.element);

  ex4.querySelectorAll('button[data-pos-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      posMode = btn.getAttribute('data-pos-mode') as 'item' | 'follow';
      syncPosButtons(posMode);
      const nextCfg = buildBar4Config(posMode);
      applyBar4(nextCfg);
      editor4.syncConfig(nextCfg);
    });
  });

  // Live mc-tooltip-show / mc-tooltip-hide Event Log Strip inside Example 4
  const tipEventBar = document.createElement('div');
  tipEventBar.className = 'inspector-box';
  tipEventBar.style.marginTop = '12px';
  tipEventBar.innerHTML = `
    <div class="inspector-title">Live <code>mc-tooltip-show</code> / <code>mc-tooltip-hide</code> Event Monitor (hover or Tab through bars above):</div>
    <div class="inspector-readout" id="guide-tooltip-event-readout">Waiting for tooltip event...</div>
  `;
  ex4.appendChild(tipEventBar);

  const tipEventReadout = tipEventBar.querySelector(
    '#guide-tooltip-event-readout'
  ) as HTMLElement;
  bar4.addEventListener('mc-tooltip-show', (e: Event) => {
    const p = (e as CustomEvent<TooltipPayload>).detail;
    tipEventReadout.setAttribute('translate', 'no');
    tipEventReadout.textContent = `mc-tooltip-show → mode="${p.positionMode}" | source="${
      p.source ?? 'pointer'
    }" | series="${p.seriesId ?? p.label ?? ''}" | category="${
      p.category ?? ''
    }" | value=${p.formattedValue ?? p.value ?? ''}`;
  });
  bar4.addEventListener('mc-tooltip-hide', () => {
    tipEventReadout.setAttribute('translate', 'no');
    tipEventReadout.textContent = 'mc-tooltip-hide → tooltip dismissed';
  });

  return bar4;
}
