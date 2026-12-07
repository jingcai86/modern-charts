import { guideInstructionTitle } from './guide-instructions';
import type { MCBaseChart, ThemeModePreference } from '../../../src/index';
import { createLiveConfigEditor } from './shared';

const screenReaderAnimation = new URL('./assets/accessibility-screen-reader.webp', import.meta.url).href;
const screenReaderPoster = new URL('./assets/accessibility-screen-reader-poster.webp', import.meta.url).href;

const SAMPLE_REVENUE_DATA = [
  { quarter: 'Q1', Cloud: 142, Edge: 88 },
  { quarter: 'Q2', Cloud: 176, Edge: 112 },
  { quarter: 'Q3', Cloud: 198, Edge: 126 },
  { quarter: 'Q4', Cloud: 244, Edge: 158 }
];

const barAriaLabelFn = (item: any) =>
  `${item.seriesId} revenue in ${item.category}: $${item.value}M (${item.index + 1} of ${item.total})`;

function createWalkthroughCard(): HTMLElement {
  const card = document.createElement('section');
  card.className = 'panel-card guide-section';
  card.innerHTML = `
    <h2 class="panel-title">Screen Reader Walkthrough</h2>
    <div class="auto-size-split-grid">
      <div class="auto-size-copy-stack">
        <p class="guide-prose">
          Assistive technologies interact with every <code>modern-charts</code> component in two complementary ways:
          focusing individual SVG items with polite live announcements, and browsing the automatically generated
          visually hidden semantic HTML <code>&lt;table&gt;</code>.
        </p>
        <ol class="guide-prose auto-size-steps guide-instruction-steps" role="list">
          <li>${guideInstructionTitle(['Step', 1], `<strong>Tab into the chart.</strong> The first datum receives focus (<code>tabindex="0"</code>),
            anchors its <code>&lt;mc-tooltip&gt;</code>, and updates the polite <code>role="status"</code> live region.`)}</li>
          <li>${guideInstructionTitle(['Step', 2], `<strong>Arrow through items.</strong> <code>ArrowRight</code>, <code>ArrowLeft</code>, <code>Home</code>,
            and <code>End</code> move sequentially across bars while announcing custom <code>aria-label</code> and
            <code>aria-roledescription</code> metadata.`)}</li>
          <li>${guideInstructionTitle(['Step', 3], `<strong>Activate with Enter or Space.</strong> Triggers <code>mc-item-activate</code> and synthesizes a click
            for drill-downs or cross-filtering.`)}</li>
        </ol>
        <p class="guide-prose"><strong>Browse as a table.</strong> Screen-reader table navigation (such as VoiceOver Rotor → Tables or NVDA
          <code>T</code>) discovers the hidden <code>.mc-aria-table</code> fallback directly inside the chart.</p>
        <p class="guide-prose">
          Open the animation in a new tab to inspect at full resolution. Users with
          <code>prefers-reduced-motion: reduce</code> automatically see a static preview frame.
        </p>
      </div>
      <figure class="auto-size-figure auto-size-card">
        <a href="${screenReaderAnimation}" target="_blank" rel="noopener">
          <picture>
            <source srcset="${screenReaderPoster}" type="image/webp" media="(prefers-reduced-motion: reduce)" />
            <img
              src="${screenReaderAnimation}"
              width="720"
              height="460"
              loading="lazy"
              alt="Animated screen reader walkthrough of a grouped bar chart showing Tab and ArrowRight focus moving across Q1 Cloud, Q1 Edge, Q2 Cloud, and Q4 Edge bars with item-anchored tooltips, spoken captions in a Screen Reader panel, Enter activation, and VoiceOver Rotor browsing the generated semantic HTML data table fallback."
            />
          </picture>
        </a>
        <figcaption class="guide-prose">
          <strong>Live focus announcements and table fallback.</strong> Watch keyboard focus, item-anchored tooltips,
          <code>aria-live="polite"</code> captions, and VoiceOver Rotor table inspection working together.
        </figcaption>
      </figure>
    </div>
  `;
  return card;
}

function createScreenReaderSandboxCard(
  themeMode: ThemeModePreference,
  mounted: MCBaseChart<any>[]
): { card: HTMLElement; sync: () => void } {
  const card = document.createElement('section');
  card.className = 'panel-card guide-section';
  card.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">Live Screen-Reader Announcements &amp; Data-Table Fallback</h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          Focus the chart and press <strong>Tab</strong> + <strong>Arrow</strong> keys to mirror
          <code>role="status" aria-live="polite"</code> announcements below. Toggle <code>aria.includeDataTable</code>
          or edit <code>ariaLabel</code> and <code>aria.description</code> in the live config editor.
        </p>
      </div>
      <div class="guide-controls-row" style="flex-wrap:wrap;gap:12px;">
        <label style="font-size:0.82rem;color:var(--text-muted);font-weight:600;display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
          <input type="checkbox" id="a11y-table-chk" checked />
          <code>aria.includeDataTable</code>
        </label>
        <label style="font-size:0.82rem;color:var(--text-muted);font-weight:600;display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
          <input type="checkbox" id="a11y-announce-chk" checked />
          <code>aria.announceOnFocus</code>
        </label>
        <label style="font-size:0.82rem;color:var(--text-muted);font-weight:600;display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
          <input type="checkbox" id="a11y-speak-chk" />
          Speak Announcements (Demo Audio)
        </label>
      </div>
    </div>

    <div class="guide-example-grid">
      <div class="guide-chart-stage" id="guide-a11y-sr-chart"></div>
      <div id="guide-a11y-sr-code"></div>
    </div>

    <div class="inspector-box" style="margin-top:12px;">
      <div class="inspector-title">Screen-Reader Live Region (<code>role="status" aria-live="polite"</code>):</div>
      <div class="inspector-readout" id="a11y-live-preview">
        Press Tab onto the bars above to see live screen-reader announcements...
      </div>
    </div>

    <details style="margin-top:10px;border:1px solid var(--border-subtle);border-radius:10px;padding:10px 14px;background:var(--bg-code);">
      <summary style="cursor:pointer;font-size:0.82rem;font-weight:600;color:var(--pill-cyan-fg);">
        Inspect Generated Accessible HTML Data Table Fallback (<code>.mc-aria-table-container</code>)
      </summary>
      <div id="a11y-table-preview" style="margin-top:10px;overflow-x:auto;font-size:0.82rem;"></div>
    </details>
  `;

  const bar = document.createElement('mc-bar-chart') as MCBaseChart<any>;
  card.querySelector('#guide-a11y-sr-chart')!.appendChild(bar);
  mounted.push(bar);

  const chkTable = card.querySelector('#a11y-table-chk') as HTMLInputElement;
  const chkAnnounce = card.querySelector('#a11y-announce-chk') as HTMLInputElement;
  const chkSpeak = card.querySelector('#a11y-speak-chk') as HTMLInputElement;
  const livePreview = card.querySelector('#a11y-live-preview') as HTMLElement;
  const tablePreview = card.querySelector('#a11y-table-preview') as HTMLElement;
  const codeHost = card.querySelector('#guide-a11y-sr-code') as HTMLElement;

  const speakText = (phrase: string) => {
    if (!chkSpeak.checked) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(phrase));
    } catch {
      // Ignore speech synthesis restrictions in headless or muted contexts
    }
  };

  chkSpeak.addEventListener('change', () => {
    if (!chkSpeak.checked && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  });

  bar.addEventListener('mc-aria-focus', (e: Event) => {
    const d = (e as CustomEvent).detail ?? {};
    const spoken = `${d.label ?? ''}${d.description ? `. ${d.description}` : ''}`;
    livePreview.setAttribute('translate', 'no');
    livePreview.textContent = chkAnnounce.checked
      ? `Announced: "${spoken}" (tabindex="0", role="graphics-symbol")`
      : `Focused (aria.announceOnFocus: false): "${spoken}"`;
    if (chkAnnounce.checked) speakText(spoken);
  });

  bar.addEventListener('mc-item-activate', (e: Event) => {
    const d = (e as CustomEvent).detail ?? {};
    const phrase = `Activated via keyboard: ${d.label ?? ''}`;
    livePreview.setAttribute('translate', 'no');
    livePreview.textContent = `Activated via keyboard: "${d.label}"`;
    speakText(phrase);
  });

  const buildConfig = () => ({
    title: 'Quarterly Revenue (Screen-Reader Ready)',
    ariaLabel: 'Quarterly Cloud and Edge revenue comparison',
    barAriaLabel: barAriaLabelFn,
    aria: {
      description: 'Grouped bar chart comparing Cloud and Edge revenue from Q1 to Q4.',
      includeDataTable: chkTable.checked,
      announceOnFocus: chkAnnounce.checked
    },
    data: SAMPLE_REVENUE_DATA
  });

  const syncDataTablePreview = () => {
    const generatedTable = bar.shadowRoot?.querySelector('.mc-aria-table-container table');
    if (generatedTable) {
      const sampleTable = generatedTable.cloneNode(true) as HTMLTableElement;
      sampleTable.setAttribute('translate', 'no');
      tablePreview.replaceChildren(sampleTable);
    } else {
      const p = document.createElement('p');
      p.style.cssText = 'color:var(--text-muted);margin:0;';
      p.textContent = 'Data table fallback disabled (aria.includeDataTable: false).';
      tablePreview.replaceChildren(p);
    }
  };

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
    syncDataTablePreview();
  };

  const initialCfg = buildConfig();
  applyConfig(initialCfg);

  const editor = createLiveConfigEditor({
    title: 'Screen Reader & Data-Table Config (Live)',
    initialConfig: initialCfg,
    hint: 'Edit ariaLabel, aria.description, aria.includeDataTable, aria.announceOnFocus, or data — the generated table updates live.',
    onConfigChange: (nextCfg) => {
      if (typeof nextCfg.aria?.includeDataTable === 'boolean') {
        chkTable.checked = nextCfg.aria.includeDataTable;
      }
      if (typeof nextCfg.aria?.announceOnFocus === 'boolean') {
        chkAnnounce.checked = nextCfg.aria.announceOnFocus;
      }
      applyConfig(nextCfg);
    },
    onReset: () => {
      chkTable.checked = true;
      chkAnnounce.checked = true;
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

  const tableContainer = bar.shadowRoot?.querySelector('.mc-aria-table-container');
  if (tableContainer) {
    new MutationObserver(syncDataTablePreview).observe(tableContainer, {
      childList: true
    });
  }
  card.querySelector('details')?.addEventListener('toggle', syncDataTablePreview);

  chkTable.addEventListener('change', updateFromControls);
  chkAnnounce.addEventListener('change', updateFromControls);

  return { card, sync: syncDataTablePreview };
}

function createClientDemoPlaybookCard(): HTMLElement {
  const card = document.createElement('section');
  card.className = 'panel-card guide-section';
  card.innerHTML = `
    <h2 class="panel-title">Testing with Real Screen Readers &amp; Demoing to Clients</h2>
    <p class="guide-prose">
      Use the sandbox above (with <strong>Speak Announcements</strong> enabled) for quick browser-only walkthroughs,
      or verify with real assistive technology and accessibility trees for formal QA and client sign-off.
    </p>
    <div class="guide-pillars-grid">
      <div class="guide-pillar-card">
        <h3>macOS VoiceOver (Built-In)</h3>
        <p>
          Press <code>Cmd + F5</code> to toggle VoiceOver and keep the <strong>Caption Panel</strong> visible so clients
          on screen shares can read every announcement live. Press <code>Tab</code> + <code>Arrow</code> keys across bars,
          then open the Rotor (<code>Control + Option + U</code> → <strong>Tables</strong>) to browse
          <code>.mc-aria-table</code> cell-by-cell.
        </p>
      </div>
      <div class="guide-pillar-card">
        <h3>Windows NVDA (Free)</h3>
        <p>
          Enable <strong>NVDA Menu → Tools → Speech Viewer</strong> to display a live transcript during client reviews.
          Use <code>Tab</code> + <code>Arrow</code> keys for interactive focus announcements, and press <code>T</code>
          followed by <code>Ctrl + Alt + Arrows</code> in Browse Mode to navigate the hidden data table.
        </p>
      </div>
      <div class="guide-pillar-card">
        <h3>DevTools &amp; Automated Audits</h3>
        <p>
          Open Chrome DevTools → <strong>Elements → Accessibility</strong> (or toggle the Full-page Accessibility Tree)
          and inspect inside <code>#shadow-root</code> to verify <code>role="img"</code>, computed item names,
          <code>aria-valuenow</code>, <code>.mc-aria-live</code>, and <code>table.mc-aria-table</code>. Run
          Lighthouse or axe DevTools for WCAG audit reports.
        </p>
      </div>
    </div>
  `;
  return card;
}

export function createScreenReaderTabCards(
  themeMode: ThemeModePreference,
  mounted: MCBaseChart<any>[]
): { cards: HTMLElement[]; sync: () => void } {
  const sandbox = createScreenReaderSandboxCard(themeMode, mounted);
  return {
    cards: [
      createWalkthroughCard(),
      sandbox.card,
      createClientDemoPlaybookCard()
    ],
    sync: sandbox.sync
  };
}
