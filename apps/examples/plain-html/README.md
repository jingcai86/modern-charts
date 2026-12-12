# Plain HTML demo (zero build step)

A single static page showing how to use [modern-charts](../../README.md) from vanilla HTML:
standard custom elements plus a **live config editor** — the chart&rsquo;s config is exposed as
editable JSON on one side of the page and the chart re-renders as you type (`chart.config = …`).

## Run it

Any static file server works (ES modules require `http://`, not `file://`):

```bash
cd apps/examples/plain-html
npx serve .          # or: python3 -m http.server 8080
```

Then open the printed URL. No install, no bundler.

## How it loads the library

The page imports the **published** package straight from a CDN:

```html
<script type="module">
  import 'https://esm.sh/modern-charts@0.6.0';
</script>
```

The root entry registers all 18 chart types as a side effect of the import, so every
`<mc-*-chart>` tag in the markup upgrades automatically. Opt-in features (zoom controls,
range slider, CSV export, …) are bootstrapped separately — the demo calls
`registerModernCharts({ features: { zoom: true } })` before assigning chart configs.

### Alternatives

- **jsDelivr ESM build:** `import 'https://cdn.jsdelivr.net/npm/modern-charts@0.6.0/+esm';`
- **Per-chart subpaths** (smaller payload when you only need one chart):
  `import 'https://esm.sh/modern-charts@0.6.0/bar';` etc. — then call the matching
  `register*Chart()` bootstrap if you want opt-in features (zoom, CSV export, …).
- **Local / offline:** `npm install modern-charts` in your own project and import
  `'modern-charts'` through any bundler; or serve this folder next to a built `dist/`
  and point the import at the local files.

## What the demo shows

A split layout: the **scatter chart** on the left, its **config as live-editable JSON** on the
right. Every keystroke (debounced 250 ms) re-parses the JSON and assigns `chart.config`, so
titles, series, point sizes, and data all update the chart in place; invalid JSON shows a
parse-error status line instead of breaking the chart.

Companion demos in `apps/examples/` use different chart types with the same live-config pattern:
`apps/examples/angular` (treemap) and `apps/examples/nextjs-react` (sankey).
