<div align="center">

<img src="https://raw.githubusercontent.com/jingcai86/modern-charts/main/assets/banner.svg" alt="modern-charts banner" width="100%" />

# modern-charts

Modular, Composable Web Component Charting Library powered by **D3** & **Pretext** · **Agentic AI Ready**

<p align="center">
  <a href="https://www.npmjs.com/package/modern-charts"><img src="https://img.shields.io/npm/v/modern-charts?color=cb3837&label=npm" alt="npm version" /></a>
  <a href="https://github.com/jingcai86/modern-charts/actions/workflows/ci.yml"><img src="https://github.com/jingcai86/modern-charts/actions/workflows/ci.yml/badge.svg" alt="CI Pipeline" /></a>
  <a href="https://github.com/jingcai86/modern-charts/actions/workflows/lighthouse.yml"><img src="https://github.com/jingcai86/modern-charts/actions/workflows/lighthouse.yml/badge.svg" alt="Lighthouse CI Audit" /></a>
  <a href="https://github.com/jingcai86/modern-charts/actions/workflows/codeql.yml"><img src="https://github.com/jingcai86/modern-charts/actions/workflows/codeql.yml/badge.svg" alt="CodeQL Analysis" /></a>
  <a href="https://github.com/jingcai86/modern-charts/blob/main/.size-limit.json"><img src="https://img.shields.io/endpoint?url=https%3A%2F%2Fjingcai86.github.io%2Fmodern-charts%2Fbadges%2Fbundle.json" alt="Bundle size, CI-measured (brotli / gzip)" /></a>
  <a href="https://github.com/jingcai86/modern-charts/actions/workflows/ci.yml"><img src="https://img.shields.io/endpoint?url=https%3A%2F%2Fjingcai86.github.io%2Fmodern-charts%2Fbadges%2Ftests.json" alt="Tests, CI-measured (passing / files)" /></a>
  <a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License: MIT" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-7.0-blue.svg" alt="TypeScript" /></a>
</p>

[Live Studio](https://jingcai86.github.io/modern-charts/) · [Interactive Guides](https://jingcai86.github.io/modern-charts/#/guide/layers) · [Documentation Wiki](https://github.com/jingcai86/modern-charts/wiki) · [AI Context (`llms.txt`)](https://github.com/jingcai86/modern-charts/blob/main/apps/context/llms.txt) · [npm](https://www.npmjs.com/package/modern-charts)

<br />

<a href="https://jingcai86.github.io/modern-charts/#/chart/bar">
  <img src="https://raw.githubusercontent.com/jingcai86/modern-charts/main/assets/readme-demo.gif" alt="Interactive Modern Charts bar chart demo showing animated entrance, item-anchored tooltips, keyed data transitions, threshold markers with extendLayer peak callouts, and light/dark theme switching" width="92%" />
</a>

<sub><em>Click to explore in Live Studio — animated entry, unified <code>&lt;mc-tooltip&gt;</code>, keyed data transitions, threshold markers &amp; <code>extendLayer()</code>, and light/dark themes.</em></sub>

</div>

---

## Highlights

- **18 Framework-Agnostic Web Components** — Standard Custom Elements (`<mc-*-chart>`) that run natively in Vanilla HTML, React, Vue, Svelte, Angular, and Solid, with tree-shakeable per-chart subpath imports (`modern-charts/bar`, etc.) and SSR-safe entry points.
- **D3 Math + Zero-Reflow Pretext Typography** — [`d3`](https://d3js.org/) computes scales, paths, hierarchies, Sankey flows, and zoom math while [`@chenglou/pretext`](https://www.npmjs.com/package/@chenglou/pretext) measures, wraps, and truncates text in pure JavaScript without triggering DOM reflows.
- **Composable Layers & Built-In Layer Extensions** — Reorder, replace, or extend any built-in layer (`chart.extendLayer()`, `config.layerExtensions`), stream layers progressively (`streamLayers()`), or compose declarative `<mc-chart-layer>` elements.
- **Keyed Data Transitions Across All 18 Charts** — Reassigning `chart.data` or `chart.config` smoothly morphs bars, candlesticks, box plots & outliers, funnel stages, lines, bump curves, radial bars, arcs, cells, tiles, packed circles, tree nodes and links, radar polygons, scatter nodes, Sankey ribbons, Chord ribbons, and gauge pointers—automatically respecting `prefers-reduced-motion`.
- **On-Demand Feature Bootstrapping** — Opt-in async chunks for viewport zoom (`features.zoom`), RFC 4180 CSV export (`features.csvExport`), and item selection (`features.selection`); opt-out defaults for built-in tooltips (`features.tooltip` + `slot="tooltip"`) and loading/empty overlays (`features.chartState`).
- **Customizable View, Legend & Tooltip Surfaces** — viewport zoom controls across 8 perimeter positions with per-side padding, legend entries across 12 perimeter positions, and tooltips with `item`/`follow` modes, `offsetX`/`offsetY`, custom formatters and renderers.
- **Accessibility & Internationalization First** — W3C ARIA roles, `Tab` / Arrow / `Home` / `End` keyboard navigation, polite live announcements, hidden semantic `<table>` fallback, `isInteractive` static mode, plus shared `Intl` formatting (`locale`, `timeZone`, `direction: 'rtl'`, and `messages`).

---

## Quick Start

Install from npm:

```bash
npm install modern-charts
```

Import a chart entry point and assign `chart.config` inside a sized container. The root import (`import 'modern-charts'`) registers every chart in the installed package.

```html
<mc-bar-chart id="spending" style="display: block; width: 100%; height: 380px;"></mc-bar-chart>

<script type="module">
  import 'modern-charts/bar';

  const chart = document.getElementById('spending');
  chart.config = {
    data: [
      { quarter: 'Q1', Cloud: 142, Edge: 94 },
      { quarter: 'Q2', Cloud: 168, Edge: 118 },
      { quarter: 'Q3', Cloud: 184, Edge: 126 },
      { quarter: 'Q4', Cloud: 216, Edge: 148 }
    ],
    indexBy: 'quarter',
    keys: ['Cloud', 'Edge'],
    title: 'Quarterly spending',
    palette: 'shadcn',
    themeMode: 'system',
    markers: [
      { id: 'target', type: 'line', axis: 'y', value: 180, label: 'Target · 180', condition: 'above' }
    ]
  };
</script>
```

Reassign `chart.data = nextData` or call `chart.setConfig(...)` to animate updates in place.

<details>
<summary><strong>More patterns: Built-in layer extensions, feature bootstrapping, i18n, and SSR</strong></summary>

#### Extend a built-in layer (`chart.extendLayer`)

Add custom SVG annotations with typed access to computed items and rendered marks without replacing the layer:

```js
const dispose = chart.extendLayer('bars', ({ items, layerGroup, renderLabel }) => {
  let peak = items[0];
  for (const entry of items) {
    if (entry.item.value >= 180) {
      entry.mark.setAttribute('stroke', '#f59e0b');
      entry.mark.setAttribute('stroke-width', '2');
    }
    if (entry.item.value > peak.item.value) peak = entry;
  }
  if (peak) {
    renderLabel(layerGroup, {
      text: `Peak · $${peak.item.value}k`,
      x: peak.item.x + peak.item.width / 2,
      y: peak.item.y - 14,
      anchor: 'middle'
    });
  }
});
// Later: dispose(); or chart.clearLayerExtensions('bars');
```

#### Bootstrap optional features on demand (`features`)

Zoom, CSV export, and item selection default to `false` (zero download cost until enabled). Built-in state overlays and tooltips default to `true` and can be opted out when using custom slots (`slot="loading"`, `slot="empty"`, `slot="tooltip"`):

```js
import { registerBarChart } from 'modern-charts/bar';

registerBarChart({
  features: {
    zoom: true,
    csvExport: true,
    selection: true,
    chartState: true,
    tooltip: true
  }
});
```

#### Global or per-chart internationalization (`configureI18n`)

```js
import { configureI18n } from 'modern-charts/core';

configureI18n({
  locale: 'de-DE',
  timeZone: 'UTC',
  direction: 'ltr',
  messages: { loading: 'Wird geladen…', empty: 'Keine Daten' }
});
```

#### Server-Side Rendering (SSR)

Emit a sized `<mc-bar-chart>` host (optionally with an accessible fallback table) from the server, then dynamically `await import('modern-charts/bar')` and assign `chart.config` after client mount. See the [SSR guide](https://jingcai86.github.io/modern-charts/#/guide/ssr).

</details>

---

## Chart Components

Prefer per-chart subpath imports for smaller bundles. The table covers the charts on `main`. Open a Beta chart reference for its example and [build from source](#build--develop-locally) to try it before its npm release.

| Chart | Custom Element | Subpath Import | Status | Playground or reference |
| :--- | :--- | :--- | :--- | :--- |
| **Bar Chart** | `<mc-bar-chart>` | `modern-charts/bar` | Stable | [Try Bar →](https://jingcai86.github.io/modern-charts/#/chart/bar) |
| **Line & Area Chart** | `<mc-line-chart>` | `modern-charts/line` | Stable | [Try Line →](https://jingcai86.github.io/modern-charts/#/chart/line) |
| **Pie & Donut Chart** | `<mc-pie-chart>` | `modern-charts/pie` | Stable | [Try Pie →](https://jingcai86.github.io/modern-charts/#/chart/pie) |
| **Matrix Heatmap** | `<mc-heatmap-chart>` | `modern-charts/heatmap` | Stable | [Try Heatmap →](https://jingcai86.github.io/modern-charts/#/chart/heatmap) |
| **Radar Chart** | `<mc-radar-chart>` | `modern-charts/radar` | Stable | [Try Radar →](https://jingcai86.github.io/modern-charts/#/chart/radar) |
| **Sunburst Chart** | `<mc-sunburst-chart>` | `modern-charts/sunburst` | Stable | [Try Sunburst →](https://jingcai86.github.io/modern-charts/#/chart/sunburst) |
| **Sankey Diagram** | `<mc-sankey-chart>` | `modern-charts/sankey` | Stable | [Try Sankey →](https://jingcai86.github.io/modern-charts/#/chart/sankey) |
| **Scatter & Bubble** | `<mc-scatter-chart>` | `modern-charts/scatter` | Stable | [Try Scatter →](https://jingcai86.github.io/modern-charts/#/chart/scatter) |
| **Treemap** | `<mc-treemap-chart>` | `modern-charts/treemap` | Stable | [Try Treemap →](https://jingcai86.github.io/modern-charts/#/chart/treemap) |
| **Radial Gauge** | `<mc-gauge-chart>` | `modern-charts/gauge` | Stable | [Try Gauge →](https://jingcai86.github.io/modern-charts/#/chart/gauge) |
| **Candlestick OHLC** | `<mc-candlestick-chart>` | `modern-charts/candlestick` | Beta | [Candlestick reference](https://github.com/jingcai86/modern-charts/blob/main/apps/context/charts/candlestick.md) |
| **Tree Hierarchy** | `<mc-tree-chart>` | `modern-charts/tree` | Beta | [Tree reference](https://github.com/jingcai86/modern-charts/blob/main/apps/context/charts/tree.md) |
| **Funnel Chart** | `<mc-funnel-chart>` | `modern-charts/funnel` | Beta | [Funnel reference](https://github.com/jingcai86/modern-charts/blob/main/apps/context/charts/funnel.md) |
| **Chord Diagram** | `<mc-chord-chart>` | `modern-charts/chord` | Beta | [Chord reference](https://github.com/jingcai86/modern-charts/blob/main/apps/context/charts/chord.md) |
| **Circle Packing** | `<mc-circle-packing-chart>` | `modern-charts/circle-packing` | Beta | [Circle Packing reference](https://github.com/jingcai86/modern-charts/blob/main/apps/context/charts/circle-packing.md) |
| **Bump Chart** | `<mc-bump-chart>` | `modern-charts/bump` | Beta | [Bump reference](https://github.com/jingcai86/modern-charts/blob/main/apps/context/charts/bump.md) |
| **Box Plot Chart** | `<mc-boxplot-chart>` | `modern-charts/boxplot` | Beta | [Box Plot reference](https://github.com/jingcai86/modern-charts/blob/main/apps/context/charts/boxplot.md) |
| **Radial Bar Chart** | `<mc-radial-bar-chart>` | `modern-charts/radial-bar` | Beta | [Radial Bar reference](https://github.com/jingcai86/modern-charts/blob/main/apps/context/charts/radial-bar.md) |

---

## Interactive Studio Guides

Every feature ships with live-editable examples in [Modern Charts Studio](https://jingcai86.github.io/modern-charts/) and deep-dive pages in the [Documentation Wiki](https://github.com/jingcai86/modern-charts/wiki):

| Topic | Live Interactive Guides |
| :--- | :--- |
| **Integrations & Extensions** | [🧩 Layers & Built-In Extensions](https://jingcai86.github.io/modern-charts/#/guide/layers) · [📐 Working with D3](https://jingcai86.github.io/modern-charts/#/guide/d3) · [🖥️ Server-Side Rendering](https://jingcai86.github.io/modern-charts/#/guide/ssr) |
| **Colors, Patterns & Gradients** | [🎨 Themes & Palettes](https://jingcai86.github.io/modern-charts/#/guide/themes) · [✨ Patterns & Gradients](https://jingcai86.github.io/modern-charts/#/guide/patterns) |
| **Labels & Layout** | [↔ Responsive Sizing (`autoSize`)](https://jingcai86.github.io/modern-charts/#/guide/auto-size) · [🏷️ Labels](https://jingcai86.github.io/modern-charts/#/guide/labels) |
| **Data & Interaction** | [🔄 Dynamic Updates & Streaming](https://jingcai86.github.io/modern-charts/#/guide/dynamic-updates) · [⏳ Loading & Empty States](https://jingcai86.github.io/modern-charts/#/guide/chart-state) · [💬 Unified Tooltips](https://jingcai86.github.io/modern-charts/#/guide/tooltips) · [⚡ Events & Interactions](https://jingcai86.github.io/modern-charts/#/guide/events) |
| **Optional Features** | [🚀 Feature Bootstrapping](https://jingcai86.github.io/modern-charts/#/guide/bootstrapping) · [🔍 Zoom & Viewport Lock](https://jingcai86.github.io/modern-charts/#/guide/view-zoom) · [📥 CSV Data Export](https://jingcai86.github.io/modern-charts/#/guide/csv-export) · [🎯 Item Selection](https://jingcai86.github.io/modern-charts/#/guide/selection) · [Canvas WebGL2](https://jingcai86.github.io/modern-charts/#/guide/webgl) |
| **Accessibility & Localization** | [♿ Accessibility, Keyboard & Screen Reader](https://jingcai86.github.io/modern-charts/#/guide/accessibility) · [🌐 Internationalization (Locale, Timezone, RTL, Messages)](https://jingcai86.github.io/modern-charts/#/guide/i18n) |

---

## Module format (ESM-only)

`modern-charts` ships **ES modules only**: `"type": "module"` and `import`-condition exports on
every entry point. There is **no CommonJS entry point** — `require('modern-charts')` fails by
design; use static or dynamic `import()`, or let a bundler resolve the `import` condition.

The package surface is fully explicit (no wildcard exports): every chart subpath
(`modern-charts/bar` …), `modern-charts/core`, `modern-charts/webgl`,
`modern-charts/package.json`, and the AI-context assets (`modern-charts/context/schema`,
`…/context/charts.schema.json`, `…/context/llms.txt`, `…/context/llms-full.txt`,
`…/context/architecture.md`, `…/context/charts/<chart>.md`). A policy test in
`tests/subpath-exports.test.ts` fails if a wildcard or a `require` condition is ever re-introduced.

## AI-Ready Context

Machine-readable documentation and schemas ship inside [`apps/context/`](https://github.com/jingcai86/modern-charts/tree/main/apps/context) (also exported via explicit `modern-charts/context/...` subpaths):

- [`llms.txt`](https://github.com/jingcai86/modern-charts/blob/main/apps/context/llms.txt) — Concise rules and 18-chart selection matrix for coding agents.
- [`llms-full.txt`](https://github.com/jingcai86/modern-charts/blob/main/apps/context/llms-full.txt) — Single-file full specification for one-shot context injection.
- [`charts.schema.json`](https://github.com/jingcai86/modern-charts/blob/main/apps/context/charts.schema.json) — Structured JSON catalog of tags, default layers, data shapes, and sample configs.
- [`architecture.md`](https://github.com/jingcai86/modern-charts/blob/main/apps/context/architecture.md) & [`charts/*.md`](https://github.com/jingcai86/modern-charts/tree/main/apps/context/charts) — Shared architecture and per-chart specifications.

---

## Demo Apps

Standalone demo apps under [`apps/examples/`](apps/examples) — each shows one chart type with a
minimal declarative config:

| Demo | Chart | Run it |
| --- | --- | --- |
| [HTML](apps/examples/html) | Scatter | `cd apps/examples/html` then `npx serve .` (zero build) |
| [Angular](apps/examples/angular) | Treemap | `cd apps/examples/angular && npm install && npm start` |
| [Next.js (React)](apps/examples/nextjs-react) | Sankey (SSR) | `cd apps/examples/nextjs-react && npm install && npm run dev` |

Each demo consumes the published `modern-charts` package; their READMEs explain how to link a
local checkout instead.

The demos are deployed alongside the Studio at
[jingcai86.github.io/modern-charts](https://jingcai86.github.io/modern-charts/) under `/html`,
`/angular`, and `/next`. Locally, the default `docker compose up --build` (or `npm run demo:serve`)
serves the **full site** from one origin on port 8080 — Studio at `/`, demos at `/html`,
`/angular`, `/next` (nginx conf in `hosting/nginx.conf`); the optional `npm run studio:serve`
(brings up the profile-gated `modern-charts-studio` service alone) runs **Studio only** on port
8081. `npm run demo:build`
rebuilds the deployable demo bundles (`demo:dev:html`, `demo:dev:angular`, `demo:dev:next` start
individual dev servers).

## Build & Develop Locally

Requires **Node.js 22.12+** and npm.

> **Two Node floors, on purpose.** The `engines` field in `package.json` (`node: ">=18.0.0"`) is
> the *consumer* floor: `modern-charts` is a browser-first Web Components library, and consumers
> bundling it on Node 18+ are supported. The 22.12+ requirement above is the *contributor* floor —
> what this repo's own toolchain needs (vitest 5, vite 8, `modern-web-guidance`). Please don't
> "resolve the contradiction" by raising `engines` to 22; that would wrongly reject valid
> consumers. Individual demo workspaces pin their own toolchains and may require newer Node still
> (see each demo's `package.json`).

```bash
git clone https://github.com/jingcai86/modern-charts.git
cd modern-charts
npm ci
npm run dev
```

Open the Studio at [http://localhost:5173](http://localhost:5173).

```bash
npm run build         # Library and TypeScript declarations → dist/
npm run build:apps    # Studio and documentation assets → dist-examples/
npm run preview:apps  # Preview the built Studio
```

Or run the demo apps with npm (no docker; each demo installs its own
dependencies on first run):

```bash
npm run demo:install      # Install dependencies for every demo app
npm run demo:dev:html     # HTML demo (scatter) at http://localhost:4300
npm run demo:dev:angular  # Angular demo (treemap) at http://localhost:4200
npm run demo:dev:next     # Next.js demo (sankey) at http://localhost:3000/next
npm run demo:build        # Build deployable demo bundles (angular + next)
```

(The HTML demo needs no install of its own — it runs off the root toolchain.
`demo:dev:*` and `demo:build:*` install on demand if dependencies are missing.)

Or run with Docker:

```bash
docker compose up --build                                 # Full site on http://localhost:8080:
                                                          # Studio at /, demos at /html, /angular, /next
docker compose up --build modern-charts-studio           # Studio only on http://localhost:8081
```

For hot-reload development use `npm run dev` (Studio dev server at http://localhost:5173).

---

## Contribute

[Report a bug](https://github.com/jingcai86/modern-charts/issues/new?template=bug_report.yml), [propose a feature](https://github.com/jingcai86/modern-charts/issues/new?template=feature_request.yml), or open a pull request against `main`. Include a reproduction for fixes and tests for library changes.

Before submitting a pull request, run:

```bash
npm test
npx tsc --noEmit
npm run lint:web
npm run sync:context
npm run build
npm run size
npm run build:apps
```

Review and include any generated context changes when updating chart defaults. CI also runs coverage, CodeQL, bundle-size checks, SonarCloud, and Lighthouse audits.

- Library source: [`src/`](https://github.com/jingcai86/modern-charts/tree/main/src)
- Interactive Studio: [`apps/studio/`](https://github.com/jingcai86/modern-charts/tree/main/apps/studio)
- Machine-readable AI context: [`apps/context/`](https://github.com/jingcai86/modern-charts/tree/main/apps/context)
- Test suite: [`tests/`](https://github.com/jingcai86/modern-charts/tree/main/tests)

---

## AI Assistance

This project was developed with the help of AI models from different vendors, including:

- GPT 6.1
- Gemini Argon
- Neon
- Qwen 4

Licensed under [MIT](https://github.com/jingcai86/modern-charts/blob/main/LICENSE).
