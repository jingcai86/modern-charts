import { linearGradientDef, patternCrosshatch, patternDots, patternLines, patternSquares } from '../../../src/core/pattern-engine';
import type { MCBaseChart, ThemeModePreference } from '../../../src/index';
import { appendPatternGallery } from './patterns-gallery';
import { createLiveConfigEditor } from './shared';

export function renderPatternsGuide(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {

  const style = document.createElement('style');
  style.textContent = `
    .pat-example-grid {
      grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    }
    .pat-dual-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: 16px;
      min-width: 0;
    }
    @media (max-width: 1024px) {
      .pat-example-grid,
      .pat-dual-grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .pat-grayscale-sim {
      filter: grayscale(1);
    }
  `;
  container.appendChild(style);

  // Intro & Built-in Reference
  const intro = document.createElement('section');
  intro.className = 'panel-card guide-section';
  intro.style.minWidth = '0';
  intro.innerHTML = `
    <h2 class="panel-title">SVG Patterns &amp; Gradients (<code>defs</code>, <code>fill</code> &amp; <code>&lt;mc-def&gt;</code>)</h2>
    <p class="guide-prose">
      Define reusable SVG patterns and gradients in <code>chart.config.defs</code> (or declaratively via
      <code>&lt;mc-def&gt;</code>) and apply them across <strong>all 16 chart types</strong> and matching legend swatches
      with rule-based <code>fill</code> matchers. Every <code>&lt;defs&gt;</code> ID is automatically scoped per chart
      instance so multiple charts on the same page never collide, and <code>'inherit'</code> adopts each item's palette color.
    </p>
    <div class="guide-table-wrap" style="max-width:100%;overflow-x:auto;">
      <table class="guide-table">
        <thead>
          <tr>
            <th>Def Type / Helper</th>
            <th>Key Options</th>
            <th>Use Case</th>
          </tr>
        </thead>
        <tbody>
          <tr><td><code>'dots'</code> / <code>patternDots()</code></td><td><code>background</code>, <code>color</code>, <code>size</code>, <code>padding</code>, <code>stagger</code></td><td>Color-blind accessible series distinction &amp; soft texture.</td></tr>
          <tr><td><code>'lines'</code> / <code>patternLines()</code></td><td><code>rotation</code> (<code>0</code>/<code>90</code>/<code>-45</code>), <code>spacing</code>, <code>lineWidth</code></td><td>Horizontal, vertical, or diagonal stripes &amp; threshold warning hatching.</td></tr>
          <tr><td><code>'squares'</code> / <code>patternSquares()</code></td><td><code>size</code>, <code>padding</code>, <code>stagger</code></td><td>Checkerboard &amp; geometric fills for bars, tiles, and slices.</td></tr>
          <tr><td><code>'crosshatch'</code> / <code>patternCrosshatch()</code></td><td><code>rotation</code>, <code>spacing</code>, <code>lineWidth</code></td><td>High-contrast grayscale &amp; print-friendly series fills.</td></tr>
          <tr><td><code>'linearGradient'</code> / <code>linearGradientDef()</code></td><td><code>colors</code> (strings or stops), <code>angle</code>, <code>x1/y1/x2/y2</code></td><td>Smooth multi-stop or <code>'inherit'</code> fading gradients.</td></tr>
          <tr><td><code>'radialGradient'</code> / <code>radialGradientDef()</code></td><td><code>colors</code>, <code>cx/cy/r/fx/fy</code></td><td>Luminous pie slices, scatter bubbles, and gauge arcs.</td></tr>
          <tr><td><code>'custom'</code></td><td><code>svg</code> markup or <code>render(scopedId, baseColor)</code></td><td>Arbitrary custom SVG <code>&lt;pattern&gt;</code> or gradient elements.</td></tr>
        </tbody>
      </table>
    </div>
  `;
  container.appendChild(intro);

  // Example 1: Interactive Bar Playground + Grayscale Accessibility Simulator
  const ex1 = document.createElement('section');
  ex1.className = 'panel-card guide-section';
  ex1.style.minWidth = '0';
  ex1.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">Example 1: Accessible Series Patterns, Gradients &amp; Threshold Splits</h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          Toggle presets or edit <code>defs</code> (<code>rotation</code>, <code>spacing</code>, <code>colors</code>, <code>angle</code>),
          <code>fill</code> rules, and <code>markers</code> live in the config editor — notice legend swatches update automatically.
        </p>
      </div>
      <div class="guide-controls-row">
        <button type="button" data-pat-preset="accessible" class="btn-primary">Accessible Patterns</button>
        <button type="button" data-pat-preset="gradients">Gradients</button>
        <button type="button" data-pat-preset="threshold">Threshold Split</button>
        <button type="button" data-pat-preset="predicate">Peak Predicate</button>
        <label style="font-size:0.82rem;color:var(--text-muted);font-weight:600;display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
          <input type="checkbox" id="pat-grayscale-toggle" />
          Simulate Grayscale
        </label>
      </div>
    </div>
    <div class="guide-example-grid pat-example-grid">
      <div class="guide-chart-stage" id="pat-chart-1" style="min-width:0;"></div>
      <div id="pat-code-1" style="min-width:0;"></div>
    </div>
  `;
  container.appendChild(ex1);

  const stage1 = ex1.querySelector('#pat-chart-1') as HTMLElement;
  const code1 = ex1.querySelector('#pat-code-1') as HTMLElement;
  const bar1 = document.createElement('mc-bar-chart') as MCBaseChart<any>;
  stage1.appendChild(bar1);

  const barData = [
    { quarter: 'Q1', Cloud: 145, Edge: 96, AI: 78 },
    { quarter: 'Q2', Cloud: 182, Edge: 118, AI: 112 },
    { quarter: 'Q3', Cloud: 215, Edge: 134, AI: 164 },
    { quarter: 'Q4', Cloud: 248, Edge: 156, AI: 218 }
  ];

  type PresetKey = 'accessible' | 'gradients' | 'threshold' | 'predicate';
  let activePreset: PresetKey = 'accessible';

  const buildEx1Preset = (preset: PresetKey): { title: string; cfg: Record<string, any> } => {
    if (preset === 'accessible') {
      return {
        title: 'Accessible Patterns with Inherited Colors (Live)',
        cfg: {
          title: 'Accessible Pattern Fills',
          palette: 'shadcn',
          indexBy: 'quarter',
          keys: ['Cloud', 'Edge', 'AI'],
          markers: [],
          defs: [
            patternLines('stripes', { background: 'inherit', rotation: -45, spacing: 7, lineWidth: 2 }),
            patternDots('dots', { background: 'inherit', size: 3.5, padding: 4.5, stagger: true }),
            patternCrosshatch('hatch', { background: 'inherit', spacing: 8, lineWidth: 1.5 })
          ],
          fill: [
            { match: 'Cloud', id: 'stripes' },
            { match: 'Edge', id: 'dots' },
            { match: 'AI', id: 'hatch' }
          ],
          data: barData
        }
      };
    }

    if (preset === 'gradients') {
      return {
        title: 'Linear Gradients Config (Live)',
        cfg: {
          title: 'Linear Gradients (Multi-Stop & Inherit)',
          palette: 'bootstrap',
          indexBy: 'quarter',
          keys: ['Cloud', 'Edge', 'AI'],
          markers: [],
          defs: [
            linearGradientDef('cloud-grad', ['#6366f1', '#38bdf8']),
            linearGradientDef('edge-grad', ['#10b981', '#06b6d4'], { angle: 30 }),
            linearGradientDef('inherit-fade', [
              { offset: 0, color: 'inherit', opacity: 1 },
              { offset: 100, color: 'inherit', opacity: 0.32 }
            ])
          ],
          fill: [
            { match: 'Cloud', id: 'cloud-grad' },
            { match: 'Edge', id: 'edge-grad' },
            { match: '*', id: 'inherit-fade' }
          ],
          data: barData
        }
      };
    }

    if (preset === 'threshold') {
      return {
        title: 'Patterns + Partial Thresholds Config (Live)',
        cfg: {
          title: 'Threshold Split with Striped Cap',
          palette: 'shadcn',
          indexBy: 'quarter',
          keys: ['Cloud', 'Edge'],
          defs: [
            linearGradientDef('base-soft', [
              { offset: 0, color: 'inherit', opacity: 0.95 },
              { offset: 100, color: 'inherit', opacity: 0.55 }
            ]),
            patternLines('alert-stripes', {
              background: '#ef4444',
              color: 'rgba(255,255,255,0.55)',
              rotation: -45,
              spacing: 6,
              lineWidth: 2
            })
          ],
          fill: [{ match: '*', id: 'base-soft' }],
          markers: [
            {
              id: 'sla-cap',
              axis: 'y',
              value: 175,
              label: 'Target Cap (175)',
              condition: 'above',
              matchStyle: {
                fill: 'alert-stripes',
                stroke: '#dc2626'
              }
            }
          ],
          data: barData
        }
      };
    }

    return {
      title: 'Rule-Based Datum Predicate Config (Live)',
      cfg: {
        title: 'Datum Predicate (Bars >= 200)',
        palette: 'material',
        indexBy: 'quarter',
        keys: ['Cloud', 'Edge', 'AI'],
        markers: [],
        defs: [
          linearGradientDef('peak-gold', ['#fbbf24', '#f97316']),
          patternSquares('subtle-grid', {
            background: 'inherit',
            color: 'rgba(255,255,255,0.28)',
            size: 3,
            padding: 4
          })
        ],
        fill: [
          { match: (d: any) => Number(d.value) >= 200, id: 'peak-gold' },
          { match: '*', id: 'subtle-grid' }
        ],
        data: barData
      }
    };
  };

  const applyBar1Config = (cfg: Record<string, any>) => {
    bar1.setConfig({
      autoSize: true,
      themeMode,
      borderRadius: 6,
      ...cfg
    });
  };

  const initialPat1 = buildEx1Preset('accessible');
  applyBar1Config(initialPat1.cfg);

  const editor1 = createLiveConfigEditor({
    title: initialPat1.title,
    initialConfig: initialPat1.cfg,
    hint: 'Edit defs (rotation, spacing, size, colors, angle), fill matchers, markers, or data live.',
    onConfigChange: applyBar1Config,
    onReset: () => {
      const next = buildEx1Preset(activePreset);
      applyBar1Config(next.cfg);
      editor1.syncConfig(next.cfg, { title: next.title });
    }
  });
  code1.appendChild(editor1.element);

  ex1.querySelectorAll<HTMLButtonElement>('[data-pat-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activePreset = btn.dataset.patPreset as PresetKey;
      ex1
        .querySelectorAll<HTMLButtonElement>('[data-pat-preset]')
        .forEach((b) =>
          b.classList.toggle('btn-primary', b.dataset.patPreset === activePreset)
        );
      const next = buildEx1Preset(activePreset);
      applyBar1Config(next.cfg);
      editor1.syncConfig(next.cfg, { title: next.title });
    });
  });

  (ex1.querySelector('#pat-grayscale-toggle') as HTMLInputElement).addEventListener(
    'change',
    (e) => {
      stage1.classList.toggle(
        'pat-grayscale-sim',
        (e.target as HTMLInputElement).checked
      );
    }
  );

  return [bar1, ...appendPatternGallery(container, themeMode)];
}
