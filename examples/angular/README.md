# Angular demo app

Minimal standalone-component Angular app showing how to embed
[modern-charts](../../README.md) Web Components in an Angular template.

## What it shows

- `CUSTOM_ELEMENTS_SCHEMA` so Angular accepts the unknown `<mc-*-chart>` tags
- Declarative `config` / `data` attributes on `<mc-bar-chart>` (note: bar charts need
  `indexBy` to pick the category field)
- Property API through `@ViewChild` + `ngOnInit`: `registerModernCharts({ features: { zoom: true } })`
  boots the zoom feature, then `chart.config` is assigned with `view` (zoom, pan, controls, range slider)
- Live `chart.data` updates from a template `(click)` handler (keyed morph transition)

## Run it

```bash
cd examples/angular
npm install
npm start          # ng serve → http://localhost:4200
```

Production build: `npm run build` (output in `dist/demo-angular/browser/`).

## Using a local checkout of the library

Instead of the published npm package, link the monorepo build:

```bash
# from the repo root, after `npm run build`
cd examples/angular
npm install ../../            # installs modern-charts from the local package folder
```

(`npm install ../../` works because the repo root `package.json` declares the
`modern-charts` package; adjust the path to your checkout.)
