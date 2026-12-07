import { guideInstructionTitle } from './guide-instructions';
import type { MCBaseChart, ThemeModePreference } from '../../../src/index';
import { createCodeBlock } from './shared';

const ssrComparisonAnimation = new URL(
  './assets/ssr-hydration-flow.webp',
  import.meta.url
).href;
const ssrComparisonPoster = new URL(
  './assets/ssr-hydration-flow-poster.webp',
  import.meta.url
).href;

const nextjsServerPage = `
// app/sales/page.tsx (Server Component)
import { SalesChart } from './sales-chart';

export default async function SalesPage() {
  const data = [
    { quarter: 'Q1', sales: 42 },
    { quarter: 'Q2', sales: 55 },
    { quarter: 'Q3', sales: 74 },
    { quarter: 'Q4', sales: 91 }
  ];

  return (
    <main>
      <h1>Quarterly sales</h1>
      <table>
        <caption>Sales by quarter</caption>
        <thead>
          <tr><th scope="col">Quarter</th><th scope="col">Sales</th></tr>
        </thead>
        <tbody>
          {data.map(({ quarter, sales }) => (
            <tr key={quarter}>
              <th scope="row">{quarter}</th>
              <td>{sales}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Pre-renders the sized <mc-bar-chart> slot on the server */}
      <SalesChart data={data} />
    </main>
  );
}
`;

const regularServerHtml = `
<!-- index.html (Server response) -->
<main>
  <h1>Quarterly sales</h1>
  <table id="sales-data">
    <caption>Sales by quarter</caption>
    <thead>
      <tr><th scope="col">Quarter</th><th scope="col">Sales</th></tr>
    </thead>
    <tbody>
      <tr><th scope="row">Q1</th><td>42</td></tr>
      <tr><th scope="row">Q2</th><td>55</td></tr>
      <tr><th scope="row">Q3</th><td>74</td></tr>
      <tr><th scope="row">Q4</th><td>91</td></tr>
    </tbody>
  </table>

  <!-- Pre-sized host slot prevents CLS before JS runs -->
  <mc-bar-chart
    id="sales-chart"
    style="display:block;width:100%;height:18rem"
  ></mc-bar-chart>
</main>
<script type="module" src="/assets/sales-chart.js"></script>
`;

const nextjsClientComponent = `
// app/sales/sales-chart.tsx (Client Component)
'use client';

import { createElement, useEffect, useRef } from 'react';
import type { MCBarChart } from 'modern-charts/bar';

type SalesRow = { quarter: string; sales: number };

export function SalesChart({ data }: { data: SalesRow[] }) {
  const chart = useRef<MCBarChart>(null);

  useEffect(() => {
    let active = true;
    import('modern-charts/bar')
      .then(() => {
        if (!active || !chart.current) return;
        chart.current.config = {
          data,
          indexBy: 'quarter',
          keys: ['sales'],
          autoSize: true,
          ariaLabel: 'Quarterly sales',
          aria: { includeDataTable: false }
        };
      })
      .catch((error) => {
        if (active) console.error('Unable to load sales chart', error);
      });

    return () => { active = false; };
  }, [data]);

  return createElement('mc-bar-chart', {
    ref: chart,
    style: { display: 'block', width: '100%', height: '18rem' }
  });
}
`;

const regularBrowserModule = `
// sales-chart.js (Browser entry)
import 'modern-charts/bar';

// Read the raw numbers directly from the server-rendered table
// (or parse a <script type="application/json"> if cells are formatted).
const data = Array.from(
  document.querySelectorAll('#sales-data tbody tr'),
  (row) => ({
    quarter: row.cells[0].textContent.trim(),
    sales: Number(row.cells[1].textContent)
  })
);

const chart = document.getElementById('sales-chart');
chart.config = {
  data,
  indexBy: 'quarter',
  keys: ['sales'],
  autoSize: true,
  ariaLabel: 'Quarterly sales',
  aria: { includeDataTable: false }
};
`;

export function renderSsrGuide(
  container: HTMLElement,
  _themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  const overview = document.createElement('section');
  overview.className = 'panel-card guide-section';
  overview.innerHTML = `
    <h2 class="panel-title">SSR vs. Client-Only (No SSR)</h2>
    <p class="guide-prose">
      <code>modern-charts</code> can be safely imported on the server, while the browser draws
      the interactive SVG or WebGL chart once the custom element registers. Serving a semantic
      HTML <code>&lt;table&gt;</code> alongside a fixed-height <code>&lt;mc-bar-chart&gt;</code>
      host gives readers, crawlers, and slow networks the real numbers at <strong>0 ms</strong>
      and locks layout stability (<strong>CLS 0.000</strong>) before chart JavaScript loads.
    </p>
    <figure class="auto-size-figure auto-size-card ssr-comparison-figure">
      <a href="${ssrComparisonAnimation}" target="_blank" rel="noopener">
        <picture>
          <source srcset="${ssrComparisonPoster}" type="image/webp" media="(prefers-reduced-motion: reduce)" />
          <img
            src="${ssrComparisonAnimation}"
            width="960"
            height="540"
            loading="lazy"
            alt="Side-by-side timeline comparing Without SSR (Client-Only) on the left and With SSR (Modern Charts) on the right. At 0 ms when HTML arrives, Client-Only shows a blank div root and no data while SSR immediately shows the Quarterly Sales HTML table and a reserved 18rem mc-bar-chart slot with CLS 0.000. At 350 ms while JavaScript loads, Client-Only shows a spinner while SSR users can already read the table. At 800 ms when the chart hydrates, Client-Only injects the chart late and shifts the page footer down by 132 pixels (CLS 0.24), whereas SSR upgrades the reserved slot in-place with zero layout shift (CLS 0.000) and live hover tooltips."
          />
        </picture>
      </a>
      <div class="ssr-figure-footer">
        <figcaption class="guide-prose">
          <strong>Left: Without SSR (Client-Only)</strong> stays blank until JS executes, then pushes
          content down (<strong>CLS 0.24</strong>).
          <strong>Right: With SSR (Modern Charts)</strong> paints the semantic <code>&lt;table&gt;</code>
          at 0 ms and upgrades the reserved <code>&lt;mc-bar-chart&gt;</code> slot in-place with
          <strong>CLS 0.000</strong>.
        </figcaption>
        <button type="button" class="ssr-motion-toggle" id="ssr-animation-toggle">
          Pause animation
        </button>
      </div>
    </figure>
    <div class="guide-table-wrap">
      <table class="guide-table">
        <thead>
          <tr>
            <th scope="col">Behavior</th>
            <th scope="col">Without SSR (Client-Only)</th>
            <th scope="col">With SSR (Modern Charts)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">First paint (0 ms HTML)</th>
            <td>Blank <code>&lt;div id="root"&gt;&lt;/div&gt;</code> — no heading, no numbers</td>
            <td>Heading, readable HTML <code>&lt;table&gt;</code>, and reserved chart slot paint immediately</td>
          </tr>
          <tr>
            <th scope="row">Layout stability (CLS)</th>
            <td>Content below the chart jumps down when JS mounts (high CLS)</td>
            <td>Fixed-height host (<code>height: 18rem</code>) upgrades in-place with <strong>CLS 0.000</strong></td>
          </tr>
          <tr>
            <th scope="row">Crawlers &amp; No-JS clients</th>
            <td>See an empty container without executing JavaScript</td>
            <td>Index and read the full dataset from standard HTML table markup</td>
          </tr>
          <tr>
            <th scope="row">JavaScript download</th>
            <td>Blocks first meaningful data paint until bundle downloads and runs</td>
            <td>Lazy-loads <code>modern-charts/&lt;chart&gt;</code> in the background while readers view data</td>
          </tr>
        </tbody>
      </table>
    </div>
  `;

  const img = overview.querySelector<HTMLImageElement>('.ssr-comparison-figure img');
  const source = overview.querySelector<HTMLSourceElement>('.ssr-comparison-figure picture source');
  const toggleBtn = overview.querySelector<HTMLButtonElement>('#ssr-animation-toggle');
  if (img && toggleBtn) {
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let paused = prefersReduced;
    const syncMotionState = (userInitiated: boolean) => {
      const nextSrc = paused ? ssrComparisonPoster : ssrComparisonAnimation;
      img.src = nextSrc;
      if (source && (paused || userInitiated)) {
        source.srcset = nextSrc;
      }
      toggleBtn.textContent = paused ? 'Play animation' : 'Pause animation';
    };
    syncMotionState(false);
    toggleBtn.addEventListener('click', () => {
      paused = !paused;
      syncMotionState(true);
    });
  }

  const comparison = document.createElement('section');
  comparison.className = 'panel-card guide-section';
  comparison.innerHTML = `
    <h2 class="panel-title">Side-by-side code: Regular HTML vs. Next.js</h2>
    <p class="guide-prose">
      Install <code>modern-charts</code> with <code>npm install modern-charts</code> before using either approach.
      Both approaches serve the data table and chart host first. Then a browser module loads the chart and assigns <code>chart.config</code>.
    </p>
  `;

  const compareGrid = document.createElement('div');
  compareGrid.className = 'ssr-code-compare-grid';

  const nextjsCol = document.createElement('div');
  nextjsCol.className = 'ssr-code-column';
  nextjsCol.dataset.ssrVariant = 'nextjs';
  nextjsCol.innerHTML = `
    <div class="ssr-column-header">
      <span class="ssr-variant-badge ssr-variant-badge--nextjs">${guideInstructionTitle(['Way', 2], "Next.js (App Router)")}</span>
      <span class="ssr-column-caption">Server Component + <code>'use client'</code> island</span>
    </div>
    <h3 class="ssr-step-heading">${guideInstructionTitle(['Step', 1], "Server Component renders HTML table &amp; passes data")}</h3>
  `;
  nextjsCol.append(createCodeBlock(nextjsServerPage, 'app/sales/page.tsx · Server Component'));

  const nextStep2Heading = document.createElement('h3');
  nextStep2Heading.className = 'ssr-step-heading';
  nextStep2Heading.innerHTML = guideInstructionTitle(['Step', 2], "Client Component lazy-loads chart &amp; assigns config");
  nextjsCol.append(
    nextStep2Heading,
    createCodeBlock(nextjsClientComponent, "app/sales/sales-chart.tsx · 'use client'")
  );

  const regularCol = document.createElement('div');
  regularCol.className = 'ssr-code-column';
  regularCol.dataset.ssrVariant = 'regular';
  regularCol.innerHTML = `
    <div class="ssr-column-header">
      <span class="ssr-variant-badge ssr-variant-badge--regular">${guideInstructionTitle(['Way', 1], "Regular HTML + JS")}</span>
      <span class="ssr-column-caption">Any backend (Express, Rails, Django, Go, PHP, static)</span>
    </div>
    <h3 class="ssr-step-heading">${guideInstructionTitle(['Step', 1], "Server response serves table &amp; reserved chart slot")}</h3>
  `;
  regularCol.append(createCodeBlock(regularServerHtml, 'index.html · Server HTML response'));

  const regularStep2Heading = document.createElement('h3');
  regularStep2Heading.className = 'ssr-step-heading';
  regularStep2Heading.innerHTML = guideInstructionTitle(['Step', 2], "Browser module imports chart &amp; reads table rows");
  regularCol.append(
    regularStep2Heading,
    createCodeBlock(regularBrowserModule, 'sales-chart.js · Browser module')
  );

  compareGrid.append(regularCol, nextjsCol);

  const rules = document.createElement('div');
  rules.className = 'guide-pillars-grid';
  rules.innerHTML = `
    <div class="guide-pillar-card">
      <h3>Reserve the chart height</h3>
      <p>
        Set an explicit block height on <code>&lt;mc-bar-chart&gt;</code> (for example
        <code>height: 18rem</code>) in the initial HTML so hydrating the chart never shifts
        surrounding content.
      </p>
    </div>
    <div class="guide-pillar-card">
      <h3>Skip duplicate fallback tables</h3>
      <p>
        Pass <code>aria: { includeDataTable: false }</code> when your server-rendered HTML already
        contains a visible accessible <code>&lt;table&gt;</code> for the same dataset.
      </p>
    </div>
    <div class="guide-pillar-card">
      <h3>Keep callbacks on the client</h3>
      <p>
        Pass only JSON-serializable rows from server code (or read raw numbers from the DOM);
        define tooltip formatters, custom layers, and event handlers inside the client module.
      </p>
    </div>
  `;

  comparison.append(compareGrid, rules);
  container.append(overview, comparison);
  return [];
}
