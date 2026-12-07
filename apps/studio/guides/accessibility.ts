import { getGlobalPalette } from '../state/theme';
import type { MCBaseChart, ThemeModePreference } from '../../../src/index';
import { createScreenReaderTabCards } from './accessibility-screen-reader';
import { appendGuideTabs, type GuideTabSpec } from './guide-tabs';
import { createLiveConfigEditor } from './shared';

const a11yOverviewAnimation = new URL(
  './assets/accessibility-overview.webp',
  import.meta.url
).href;
const a11yOverviewPoster = new URL(
  './assets/accessibility-overview-poster.webp',
  import.meta.url
).href;

const SAMPLE_DATA = [
  { quarter: 'Q1', Cloud: 142, Edge: 88 },
  { quarter: 'Q2', Cloud: 176, Edge: 112 },
  { quarter: 'Q3', Cloud: 198, Edge: 126 },
  { quarter: 'Q4', Cloud: 244, Edge: 158 }
];

const barAriaLabelFn = (item: any) =>
  `${item.seriesId} revenue in ${item.category}: $${item.value}M (${item.index + 1} of ${item.total})`;

function createOverviewCard(): HTMLElement {
  const intro = document.createElement('section');
  intro.className = 'panel-card guide-section';
  intro.innerHTML = `
    <div class="auto-size-split-grid auto-size-split-grid--media-wide" style="margin-bottom: 16px;">
      <div class="auto-size-copy-stack">
        <h2 class="panel-title">Accessibility, W3C ARIA &amp; Static Charts (<code>&lt;mc-aria-layer&gt;</code> &amp; <code>isInteractive</code>)</h2>
        <p class="guide-prose">
          Every chart in <code>modern-charts</code> ships with accessible SVG landmarks, customizable screen-reader
          labels, full keyboard navigation (<code>Tab</code>, Arrow keys, <code>Home</code>/<code>End</code>, <code>Enter</code>/<code>Space</code>),
          automatic <code>prefers-reduced-motion</code> support, and a visually hidden semantic HTML <code>&lt;table&gt;</code>
          fallback — plus a dedicated <code>isInteractive</code> master switch for fully static charts.
        </p>
      </div>
      <figure class="auto-size-figure auto-size-card">
        <a href="${a11yOverviewAnimation}" target="_blank" rel="noopener">
          <picture>
            <source srcset="${a11yOverviewPoster}" type="image/webp" media="(prefers-reduced-motion: reduce)" />
            <img
              src="${a11yOverviewAnimation}"
              width="800"
              height="445"
              loading="lazy"
              alt="Animated accessibility overview of a grouped bar chart showing Tab, ArrowRight, and End roving keyboard focus across quarterly Cloud and Edge bars with item-anchored tooltips, polite aria-live status announcements, and switching to static isInteractive: false mode while keeping the hidden semantic table fallback."
            />
          </picture>
        </a>
        <figcaption class="guide-prose">
          <strong>All three accessibility pillars working together.</strong> Roving keyboard focus (<code>Tab</code>,
          <code>Arrow</code>, <code>End</code>), item-anchored tooltips, polite <code>aria-live</code> announcements, and
          <code>isInteractive: false</code> static mode with hidden table fallback.
          Users with <code>prefers-reduced-motion: reduce</code> see a static frame.
        </figcaption>
      </figure>
    </div>
    <div class="guide-pillars-grid">
      <div class="guide-pillar-card">
        <h3>1. Roles &amp; Screen-Reader Labels</h3>
        <p>The SVG root uses <code>role="img"</code> wired via <code>&lt;title&gt;</code>, <code>&lt;desc&gt;</code>, and <code>aria-label</code>. Interactive items receive <code>role="graphics-symbol"</code> and customizable accessors (<code>barAriaLabel</code>, <code>arcAriaLabel</code>, <code>pointAriaLabel</code>).</p>
      </div>
      <div class="guide-pillar-card">
        <h3>2. Keyboard Navigation &amp; Announcements</h3>
        <p>When <code>isInteractive: true</code> and <code>isFocusable: true</code> (default), every data item receives <code>tabindex="0"</code>, roving <code>Arrow</code>/<code>Home</code>/<code>End</code> navigation, item-anchored focus tooltips, and polite <code>aria-live="polite"</code> announcements.</p>
      </div>
      <div class="guide-pillar-card">
        <h3>3. Reduced Motion &amp; Data-Table Fallback</h3>
        <p>Entry and layer animations respect <code>prefers-reduced-motion: reduce</code> automatically. <code>aria.includeDataTable: true</code> (default) exposes a visually hidden semantic <code>&lt;table&gt;</code> of all chart items for assistive tech.</p>
      </div>
    </div>
  `;
  return intro;
}

function createKeyboardShortcutsCard(): HTMLElement {
  const card = document.createElement('section');
  card.className = 'panel-card guide-section';
  card.innerHTML = `
    <h2 class="panel-title">Keyboard Shortcuts &amp; Motion Reference</h2>
    <div class="guide-table-wrap">
      <table class="guide-table">
        <thead>
          <tr>
            <th>Key / Option</th>
            <th>Behavior</th>
          </tr>
        </thead>
        <tbody>
          <tr><td><code>Tab</code> / <code>Shift + Tab</code></td><td>Moves focus through chart items, legends, and labels with full-text tooltips when <code>isInteractive</code> and <code>isFocusable</code> are enabled.</td></tr>
          <tr><td><code>ArrowRight</code> / <code>ArrowDown</code> / <code>ArrowLeft</code> / <code>ArrowUp</code></td><td>Navigates sequentially between rendered chart data items, showing an item-anchored tooltip and polite live announcement.</td></tr>
          <tr><td><code>Home</code> / <code>End</code></td><td>Jumps directly to the first or last focusable item in the chart.</td></tr>
          <tr><td><code>Enter</code> / <code>Space</code></td><td>Activates the focused item, emitting <code>mc-item-activate</code> and synthesizing a click.</td></tr>
          <tr><td><code>Escape</code></td><td>Dismisses the active keyboard-focused tooltip cleanly.</td></tr>
          <tr><td><code>prefers-reduced-motion: reduce</code></td><td>Automatically disables entry animations and CSS layer reveal transitions (can also be set explicitly via <code>animate: false</code>).</td></tr>
        </tbody>
      </table>
    </div>
  `;
  return card;
}

function createOptionMatrixCard(): HTMLElement {
  const card = document.createElement('section');
  card.className = 'panel-card guide-section';
  card.innerHTML = `
    <h2 class="panel-title">Option Matrix (<code>isInteractive</code> × <code>isFocusable</code>)</h2>
    <div class="guide-table-wrap">
      <table class="guide-table">
        <thead>
          <tr>
            <th>Configuration</th>
            <th><code>&lt;mc-tooltip&gt;</code> &amp; Hover</th>
            <th>Keyboard Focus &amp; <code>tabindex</code></th>
            <th>Chart SVG ARIA</th>
            <th>Best Use Case</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>isInteractive: true, isFocusable: true</code> <em>(default)</em></td>
            <td>Enabled</td>
            <td>Enabled (Tab + Arrow/Home/End)</td>
            <td><code>role="img"</code> + focusable items + data table</td>
            <td>Standard interactive web dashboards</td>
          </tr>
          <tr>
            <td><code>isInteractive: true, isFocusable: false</code></td>
            <td>Enabled</td>
            <td>Disabled (0 <code>tabindex</code>)</td>
            <td><code>role="img"</code> + semantic item labels</td>
            <td>Mouse-only interactive widgets inside dense tab orders</td>
          </tr>
          <tr>
            <td><code>isInteractive: false</code> <em>(overrides <code>isFocusable</code>)</em></td>
            <td>Not mounted, 0 listeners</td>
            <td>Disabled (0 <code>tabindex</code>)</td>
            <td><code>role="img"</code> + <code>aria-label</code> only (item roles removed)</td>
            <td>Thumbnails, print/PDF exports, email/report snapshots</td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
  return card;
}

function createKeyboardNavigationCard(
  themeMode: ThemeModePreference,
  mounted: MCBaseChart<any>[]
): HTMLElement {
  const card = document.createElement('section');
  card.className = 'panel-card guide-section';
  card.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">Keyboard Navigation &amp; Reduced Motion</h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          Click inside the chart and press <strong>Tab</strong>, <strong>Arrow</strong> keys, <strong>Home</strong>/<strong>End</strong>,
          <strong>Enter</strong>/<strong>Space</strong>, or <strong>Escape</strong> — or toggle <code>isFocusable</code> and
          reduced motion directly in the controls or live config editor.
        </p>
      </div>
      <div class="guide-controls-row" style="flex-wrap:wrap;gap:12px;">
        <label style="font-size:0.82rem;color:var(--text-muted);font-weight:600;display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
          <input type="checkbox" id="a11y-focusable-chk" checked />
          <code>isFocusable</code>
        </label>
        <label style="font-size:0.82rem;color:var(--text-muted);font-weight:600;display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
          <input type="checkbox" id="a11y-reduced-chk" />
          Simulate Reduced Motion (<code>animate: false</code>)
        </label>
      </div>
    </div>

    <div class="guide-example-grid">
      <div class="guide-chart-stage" id="guide-a11y-chart-1"></div>
      <div id="guide-a11y-code-1"></div>
    </div>

    <div class="inspector-box" style="margin-top:12px;">
      <div class="inspector-title">Keyboard Focus &amp; Activation Events:</div>
      <div class="inspector-readout" id="a11y-keyboard-preview">
        Press Tab onto the bars above, then use ArrowRight / ArrowLeft, Home / End, Enter, or Escape...
      </div>
    </div>
  `;

  const bar = document.createElement('mc-bar-chart') as MCBaseChart<any>;
  card.querySelector('#guide-a11y-chart-1')!.appendChild(bar);
  mounted.push(bar);

  const chkFocusable = card.querySelector('#a11y-focusable-chk') as HTMLInputElement;
  const chkReduced = card.querySelector('#a11y-reduced-chk') as HTMLInputElement;
  const kbPreview = card.querySelector('#a11y-keyboard-preview') as HTMLElement;
  const codeHost = card.querySelector('#guide-a11y-code-1') as HTMLElement;

  bar.addEventListener('mc-aria-focus', (e: Event) => {
    const d = (e as CustomEvent).detail ?? {};
    kbPreview.setAttribute('translate', 'no');
    kbPreview.textContent = `Focused: "${d.label}" (tabindex="0", role="graphics-symbol")`;
  });

  bar.addEventListener('mc-item-activate', (e: Event) => {
    const d = (e as CustomEvent).detail ?? {};
    kbPreview.setAttribute('translate', 'no');
    kbPreview.textContent = `Activated via keyboard (Enter / Space): "${d.label}"`;
  });

  const buildConfig = () => ({
    title: 'Quarterly Revenue (Keyboard Navigation Ready)',
    ariaLabel: 'Quarterly Cloud and Edge revenue comparison',
    isFocusable: chkFocusable.checked,
    animate: !chkReduced.checked,
    barAriaLabel: barAriaLabelFn,
    data: SAMPLE_DATA
  });

  const applyConfig = (cfg: Record<string, any>) => {
    bar.setConfig({
      autoSize: true,
      themeMode,
      palette: 'bootstrap',
      indexBy: 'quarter',
      keys: ['Cloud', 'Edge'],
      borderRadius: 6,
      margin: { top: 44, right: 24, bottom: 72, left: 52 },
      layers: ['grid', 'axes', 'bars', 'labels', 'legends'],
      ...cfg
    });
  };

  const initialCfg = buildConfig();
  applyConfig(initialCfg);

  const editor = createLiveConfigEditor({
    title: 'Keyboard Navigation & Motion Config (Live)',
    initialConfig: initialCfg,
    hint: 'Edit isFocusable, animate, ariaLabel, or data to test keyboard navigation and reduced motion live.',
    onConfigChange: (nextCfg) => {
      if (typeof nextCfg.isFocusable === 'boolean') {
        chkFocusable.checked = nextCfg.isFocusable;
      }
      if (typeof nextCfg.animate === 'boolean') {
        chkReduced.checked = !nextCfg.animate;
      }
      applyConfig(nextCfg);
    },
    onReset: () => {
      chkFocusable.checked = true;
      chkReduced.checked = false;
      const resetCfg = buildConfig();
      applyConfig(resetCfg);
      editor.syncConfig(resetCfg);
    }
  });
  codeHost.appendChild(editor.element);

  const updateFromControls = () => {
    const nextCfg = buildConfig();
    applyConfig(nextCfg);
    editor.syncConfig(nextCfg);
  };

  chkFocusable.addEventListener('change', updateFromControls);
  chkReduced.addEventListener('change', updateFromControls);

  return card;
}

function createStaticFocusCard(
  themeMode: ThemeModePreference,
  mounted: MCBaseChart<any>[]
): { card: HTMLElement; sync: () => void } {
  const staticSection = document.createElement('section');
  staticSection.className = 'panel-card guide-section';
  staticSection.id = 'static-charts';
  staticSection.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">Static Charts (<code>isInteractive</code> vs. <code>isFocusable</code>)</h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          Use <code>isInteractive: false</code> for thumbnails, print/PDF exports, or dense dashboards.
          Toggle presets or edit <code>isInteractive</code>, <code>isFocusable</code>, and <code>ariaLabel</code> directly in the live config editor below.
        </p>
      </div>
      <div class="guide-controls-row" style="flex-wrap:wrap;gap:8px;">
        <button type="button" data-mode-preset="full" class="btn-primary">Full Interactive + Focusable</button>
        <button type="button" data-mode-preset="mouse-only">Mouse-Only (isFocusable: false)</button>
        <button type="button" data-mode-preset="static">Fully Static (isInteractive: false)</button>
      </div>
    </div>

    <div class="guide-controls-row" style="flex-wrap:wrap;gap:16px;margin:0 0 12px;">
      <label style="font-size:0.84rem;color:var(--text-muted);font-weight:600;display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
        <input type="checkbox" id="chk-is-interactive" checked />
        <code>isInteractive</code>
      </label>
      <label style="font-size:0.84rem;color:var(--text-muted);font-weight:600;display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
        <input type="checkbox" id="chk-is-focusable" checked />
        <code>isFocusable</code>
      </label>
      <span id="static-dom-badge" translate="no" style="font-size:0.78rem;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;padding:4px 10px;border-radius:6px;background:var(--bg-code);border:1px solid var(--border-subtle);color:var(--pill-cyan-fg);"></span>
    </div>

    <div class="guide-example-grid">
      <div class="guide-chart-stage" id="guide-static-chart"></div>
      <div id="guide-static-code"></div>
    </div>
  `;

  const staticChart = document.createElement('mc-bar-chart') as MCBaseChart<any>;
  staticSection.querySelector('#guide-static-chart')!.appendChild(staticChart);
  mounted.push(staticChart);

  const chkInteractive = staticSection.querySelector('#chk-is-interactive') as HTMLInputElement;
  const chkStaticFocusable = staticSection.querySelector('#chk-is-focusable') as HTMLInputElement;
  const domBadge = staticSection.querySelector('#static-dom-badge') as HTMLElement;
  const staticCodeHost = staticSection.querySelector('#guide-static-code') as HTMLElement;
  const presetBtns = Array.from(
    staticSection.querySelectorAll<HTMLButtonElement>('[data-mode-preset]')
  );

  let interactiveVal = true;
  let focusableVal = true;

  const syncStaticControls = () => {
    chkInteractive.checked = interactiveVal;
    chkStaticFocusable.checked = focusableVal;
    chkStaticFocusable.disabled = !interactiveVal;

    const activePreset = !interactiveVal
      ? 'static'
      : focusableVal
      ? 'full'
      : 'mouse-only';
    presetBtns.forEach((b) =>
      b.classList.toggle('btn-primary', b.dataset.modePreset === activePreset)
    );
  };

  const syncStaticDomBadge = () => {
    const sr = staticChart.shadowRoot;
    const tooltipCount = sr?.querySelectorAll('mc-tooltip').length ?? 0;
    const tabindexCount = sr?.querySelectorAll('[tabindex]').length ?? 0;
    const svgRole = sr?.querySelector('.mc-chart-svg')?.getAttribute('role') ?? 'img';
    const itemRoles = sr?.querySelectorAll('.mc-aria-item[role]').length ?? 0;

    domBadge.textContent = `Shadow DOM → <mc-tooltip>: ${tooltipCount} | [tabindex]: ${tabindexCount} | item ARIA roles: ${itemRoles} | svg role="${svgRole}"`;
  };

  const buildStaticConfig = () => ({
    title: !interactiveVal
      ? 'Static Chart (isInteractive: false)'
      : focusableVal
      ? 'Interactive + Keyboard Focusable Chart'
      : 'Mouse-Only Interactive Chart (isFocusable: false)',
    ariaLabel: 'Quarterly Cloud and Edge revenue chart',
    isInteractive: interactiveVal,
    isFocusable: focusableVal,
    data: SAMPLE_DATA
  });

  const applyStaticConfig = (cfg: Record<string, any>) => {
    staticChart.setConfig({
      autoSize: true,
      themeMode,
      palette: getGlobalPalette(),
      indexBy: 'quarter',
      keys: ['Cloud', 'Edge'],
      borderRadius: 6,
      margin: { top: 44, right: 24, bottom: 72, left: 52 },
      layers: ['grid', 'axes', 'bars', 'labels', 'legends'],
      ...cfg
    });
    syncStaticDomBadge();
  };

  const initialStaticCfg = buildStaticConfig();
  syncStaticControls();
  applyStaticConfig(initialStaticCfg);

  const editor2 = createLiveConfigEditor({
    title: 'isInteractive vs. isFocusable Config (Live)',
    initialConfig: initialStaticCfg,
    hint: 'Toggle isInteractive or isFocusable in chart.config — watch the Shadow DOM inspection badge update immediately.',
    onConfigChange: (nextCfg) => {
      if (typeof nextCfg.isInteractive === 'boolean') {
        interactiveVal = nextCfg.isInteractive;
      }
      if (typeof nextCfg.isFocusable === 'boolean') {
        focusableVal = nextCfg.isFocusable;
      }
      syncStaticControls();
      applyStaticConfig(nextCfg);
    },
    onReset: () => {
      interactiveVal = true;
      focusableVal = true;
      syncStaticControls();
      const resetCfg = buildStaticConfig();
      applyStaticConfig(resetCfg);
      editor2.syncConfig(resetCfg);
    }
  });
  staticCodeHost.appendChild(editor2.element);

  const updateStaticFromControls = () => {
    syncStaticControls();
    const nextCfg = buildStaticConfig();
    applyStaticConfig(nextCfg);
    editor2.syncConfig(nextCfg);
  };

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = btn.dataset.modePreset;
      if (preset === 'full') {
        interactiveVal = true;
        focusableVal = true;
      } else if (preset === 'mouse-only') {
        interactiveVal = true;
        focusableVal = false;
      } else {
        interactiveVal = false;
      }
      updateStaticFromControls();
    });
  });

  chkInteractive.addEventListener('change', () => {
    interactiveVal = chkInteractive.checked;
    updateStaticFromControls();
  });

  chkStaticFocusable.addEventListener('change', () => {
    focusableVal = chkStaticFocusable.checked;
    updateStaticFromControls();
  });

  return { card: staticSection, sync: syncStaticDomBadge };
}

export function renderAccessibilityGuide(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  const mounted: MCBaseChart<any>[] = [];
  const screenReaderTab = createScreenReaderTabCards(themeMode, mounted);
  const staticFocusTab = createStaticFocusCard(themeMode, mounted);

  const tabSpecs: readonly GuideTabSpec[] = [
    {
      id: 'overview',
      group: 'reference',
      label: 'Overview',
      cards: [
        createOverviewCard(),
        createOptionMatrixCard(),
        createKeyboardShortcutsCard()
      ]
    },
    {
      id: 'keyboard',
      group: 'use-cases',
      label: 'Keyboard Navigation',
      cards: [
        createKeyboardNavigationCard(themeMode, mounted),
        createKeyboardShortcutsCard()
      ]
    },
    {
      id: 'screen-reader',
      group: 'use-cases',
      label: 'Screen Reader',
      cards: screenReaderTab.cards
    },
    {
      id: 'static-focus',
      group: 'use-cases',
      label: 'Static & Focus Modes',
      cards: [
        staticFocusTab.card,
        createOptionMatrixCard()
      ]
    }
  ];

  appendGuideTabs(container, {
    name: 'Accessibility',
    tabs: tabSpecs,
    legacyIds: {}
  });
  screenReaderTab.sync();
  staticFocusTab.sync();
  return mounted;
}
