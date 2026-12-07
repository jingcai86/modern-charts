import { patternDots, patternLines, patternSquares, radialGradientDef } from '../../../src/core/pattern-engine';
import type { MCBaseChart, ThemeModePreference } from '../../../src/index';
import { createLiveConfigEditor, createLiveHtmlEditor } from './shared';

export function appendPatternGallery(container: HTMLElement, themeMode: ThemeModePreference): MCBaseChart<any>[] {
  return [
    ...appendPieAndLinePatterns(container, themeMode),
    appendDeclarativePatternExample(container, themeMode)
  ];
}

function appendPieAndLinePatterns(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  const ex2 = document.createElement('section');
  ex2.className = 'panel-card guide-section';
  ex2.style.minWidth = '0';
  ex2.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">Example 2: Pie Slices, Area Fills &amp; Custom SVG Patterns</h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          Both charts reuse IDs like <code>dots</code> independently — <code>PatternEngine</code> scopes every
          <code>&lt;defs&gt;</code> ID per chart instance. Switch between Pie &amp; Line below to live-edit either chart's patterns.
        </p>
      </div>
      <div class="guide-controls-row">
        <button type="button" data-pat2-tab="pie" class="btn-primary">Edit Pie Config</button>
        <button type="button" data-pat2-tab="line">Edit Line Area Config</button>
      </div>
    </div>
    <div class="pat-dual-grid">
      <div class="guide-chart-stage" id="pat-chart-pie" style="min-width:0;"></div>
      <div class="guide-chart-stage" id="pat-chart-line" style="min-width:0;"></div>
    </div>
    <div id="pat-code-2" style="margin-top:14px;"></div>
  `;
  container.appendChild(ex2);

  const pie2 = document.createElement('mc-pie-chart') as MCBaseChart<any>;
  const line2 = document.createElement('mc-line-chart') as MCBaseChart<any>;
  ex2.querySelector('#pat-chart-pie')!.appendChild(pie2);
  ex2.querySelector('#pat-chart-line')!.appendChild(line2);

  const defaultPie2Cfg = {
    title: 'Pie: Gradient, Dots, Squares & Wave',
    palette: 'shadcn',
    innerRadius: 0.5,
    data: [
      { id: 'Compute', value: 420 },
      { id: 'Storage', value: 310 },
      { id: 'AI Ops', value: 245 },
      { id: 'Network', value: 165 }
    ],
    defs: [
      radialGradientDef('glow', ['#818cf8', '#4338ca']),
      patternDots('dots', { background: 'inherit', size: 4, padding: 4, stagger: true }),
      patternSquares('squares', { background: 'inherit', size: 4, padding: 4 }),
      {
        id: 'wave',
        type: 'custom' as const,
        width: 12,
        height: 8,
        svg: '<rect width="12" height="8" fill="inherit"/><path d="M0,4 Q3,0 6,4 T12,4" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="1.6"/>'
      }
    ],
    fill: [
      { match: 'Compute', id: 'glow' },
      { match: 'Storage', id: 'dots' },
      { match: 'AI Ops', id: 'squares' },
      { match: 'Network', id: 'wave' }
    ]
  };

  const defaultLine2Cfg = {
    title: 'Line Area: Striped & Dotted Area Fills',
    palette: 'shadcn',
    enableArea: true,
    areaOpacity: 0.42,
    data: [
      {
        id: 'Organic',
        data: [
          { x: 'Jan', y: 42 },
          { x: 'Feb', y: 58 },
          { x: 'Mar', y: 66 },
          { x: 'Apr', y: 74 },
          { x: 'May', y: 92 }
        ]
      },
      {
        id: 'Paid',
        data: [
          { x: 'Jan', y: 24 },
          { x: 'Feb', y: 31 },
          { x: 'Mar', y: 29 },
          { x: 'Apr', y: 45 },
          { x: 'May', y: 54 }
        ]
      }
    ],
    defs: [
      patternLines('area-stripes', {
        background: 'transparent',
        color: 'inherit',
        rotation: -45,
        spacing: 7,
        lineWidth: 2,
        opacity: 0.55
      }),
      patternDots('dots', {
        background: 'transparent',
        color: 'inherit',
        size: 3.5,
        padding: 4.5,
        opacity: 0.65
      })
    ],
    fill: [
      { match: 'Organic', id: 'area-stripes' },
      { match: 'Paid', id: 'dots' }
    ]
  };

  let currentPie2Cfg: Record<string, any> = defaultPie2Cfg;
  let currentLine2Cfg: Record<string, any> = defaultLine2Cfg;
  let activePat2Tab: 'pie' | 'line' = 'pie';

  const applyPie2 = (cfg: Record<string, any>) => {
    currentPie2Cfg = cfg;
    pie2.setConfig({ autoSize: true, themeMode, ...cfg });
  };
  const applyLine2 = (cfg: Record<string, any>) => {
    currentLine2Cfg = cfg;
    line2.setConfig({ autoSize: true, themeMode, ...cfg });
  };

  applyPie2(defaultPie2Cfg);
  applyLine2(defaultLine2Cfg);

  const editor2 = createLiveConfigEditor<Record<string, any>>({
    title: 'Pie Patterns & Custom SVG Defs (Live)',
    initialConfig: defaultPie2Cfg,
    hint: 'Edit radialGradient colors, pattern sizes, custom wave SVG, or switch tab to edit the Line Area chart.',
    onConfigChange: (nextCfg) => {
      if (activePat2Tab === 'pie') applyPie2(nextCfg);
      else applyLine2(nextCfg);
    },
    onReset: () => {
      if (activePat2Tab === 'pie') {
        applyPie2(defaultPie2Cfg);
        editor2.syncConfig(defaultPie2Cfg, {
          title: 'Pie Patterns & Custom SVG Defs (Live)'
        });
      } else {
        applyLine2(defaultLine2Cfg);
        editor2.syncConfig(defaultLine2Cfg, {
          title: 'Line Area Pattern Fills (Live)'
        });
      }
    }
  });
  ex2.querySelector('#pat-code-2')!.appendChild(editor2.element);

  ex2.querySelectorAll<HTMLButtonElement>('[data-pat2-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activePat2Tab = btn.dataset.pat2Tab as 'pie' | 'line';
      ex2
        .querySelectorAll<HTMLButtonElement>('[data-pat2-tab]')
        .forEach((b) =>
          b.classList.toggle('btn-primary', b.dataset.pat2Tab === activePat2Tab)
        );
      if (activePat2Tab === 'pie') {
        editor2.syncConfig(currentPie2Cfg, {
          title: 'Pie Patterns & Custom SVG Defs (Live)'
        });
      } else {
        editor2.syncConfig(currentLine2Cfg, {
          title: 'Line Area Pattern Fills (Live)'
        });
      }
    });
  });

  return [pie2, line2];
}

function appendDeclarativePatternExample(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any> {
  const ex3 = document.createElement('section');
  ex3.className = 'panel-card guide-section';
  ex3.style.minWidth = '0';
  ex3.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">Example 3: Declarative <code>&lt;mc-def&gt;</code> Web Component</h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          Edit the <code>&lt;mc-def&gt;</code> attributes below (change <code>colors</code>, <code>angle</code>, or switch
          <code>type</code> to <code>"lines"</code> / <code>"dots"</code> / <code>"crosshatch"</code>) to update the gauge live.
        </p>
      </div>
    </div>
    <div class="guide-example-grid pat-example-grid">
      <div class="guide-chart-stage" id="pat-chart-3" style="min-width:0;"></div>
      <div id="pat-code-3" style="min-width:0;"></div>
    </div>
  `;
  container.appendChild(ex3);

  const gauge3 = document.createElement('mc-gauge-chart') as MCBaseChart<any>;
  ex3.querySelector('#pat-chart-3')!.appendChild(gauge3);

  const initialGaugeMarkup = `<mc-gauge-chart>
  <mc-def
    def-id="gauge-grad"
    type="linearGradient"
    match="*"
    colors="#38bdf8,#6366f1,#a855f7"
    angle="90"
  ></mc-def>
</mc-gauge-chart>`;

  const editor3 = createLiveHtmlEditor({
    title: 'Declarative <mc-def> Markup (Live)',
    chartTag: 'mc-gauge-chart',
    initialMarkup: initialGaugeMarkup,
    hint: 'Try changing colors="#10b981,#f59e0b,#ef4444", angle="45", or type="lines" spacing="7" rotation="-45".',
    onMarkupApply: ({ children }) => {
      gauge3.replaceChildren(...children);
      gauge3.setConfig({
        data: { value: 84, min: 0, max: 100, unit: '%', label: 'Throughput' },
        autoSize: true,
        themeMode,
        palette: 'shadcn',
        title: 'Gauge with Declarative <mc-def>'
      });
    }
  });
  editor3.applyCurrent();
  ex3.querySelector('#pat-code-3')!.appendChild(editor3.element);

  return gauge3;
}
