# Angular demo app

Minimal standalone-component Angular app showing how to embed
[modern-charts](../../README.md) Web Components in an Angular template.

## What it shows

A split layout: a **treemap chart** on the left and its **config as live-editable JSON** on the
right — typing re-parses the JSON (debounced 250 ms) and assigns `chart.config` through the
`@ViewChild` ref, so hierarchy, values, and styling update the treemap in place; invalid JSON
shows a parse-error status line.

- `CUSTOM_ELEMENTS_SCHEMA` so Angular accepts the unknown `<mc-*-chart>` tags
- Property API through `@ViewChild` + `ngOnInit` (`registerModernCharts()` registers the elements)
- Companion demos in `apps/examples/` use different chart types with the same live-config pattern:
  `apps/examples/plain-html` (scatter) and `apps/examples/nextjs-react` (sankey)

## Run it

```bash
cd apps/examples/angular
npm install
npm start          # ng serve → http://localhost:4200
```

Production build: `npm run build` (output in `dist/demo-angular/browser/`).

## Using a local checkout of the library

Instead of the published npm package, link the monorepo build:

```bash
# from the repo root, after `npm run build`
cd apps/examples/angular
npm install ../../../            # installs modern-charts from the local package folder
```

(`npm install ../../../` works because the repo root `package.json` declares the
`modern-charts` package; adjust the path to your checkout.)
