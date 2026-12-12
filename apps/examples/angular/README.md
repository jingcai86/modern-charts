# Angular demo app

Minimal standalone-component Angular app showing how to embed
[modern-charts](../../README.md) Web Components in an Angular template.

## What it shows

A single **treemap chart** configured through one declarative `config` attribute — no component
logic at all.

- `CUSTOM_ELEMENTS_SCHEMA` so Angular accepts the unknown `<mc-*-chart>` tags
- A side-effect `import 'modern-charts'` registers the custom elements; the template's host
  upgrades from its `config` attribute on first render
- Companion demos in `apps/examples/` show different chart types with equally minimal configs:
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
