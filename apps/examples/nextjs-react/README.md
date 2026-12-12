# Next.js (React) demo app

Minimal Next.js App Router app showing how to embed
[modern-charts](../../README.md) Web Components in React.

## What it shows

- **Server-side rendering of the chart host**: the page is a server component — the
  `<mc-sankey-chart>` tag **with its declarative `config` attribute** is emitted into the
  initial HTML (the route prerenders statically, so it is in the shipped HTML itself).
  View source on the served page to see the host markup
- **Client hydration**: a client component dynamically imports `modern-charts` inside
  `useEffect` (so the server render never executes DOM code); once registered, the
  server-rendered host upgrades itself from its `config` attribute
- **Live config panel**: the right-hand JSON editor re-parses on keystrokes (debounced
  250 ms) and assigns `chart.config`, overriding the server-provided config; invalid JSON
  shows a parse-error status line
- `types/custom-elements.d.ts`: TypeScript JSX declarations for the custom elements
- Companion demos in `apps/examples/` use different chart types with the same live-config pattern:
  `apps/examples/plain-html` (scatter) and `apps/examples/angular` (treemap)

## Run it

```bash
cd apps/examples/nextjs-react
npm install
npm run dev        # → http://localhost:3000
```

Production: `npm run build && npm start`.

## Notes

- Custom elements render as opaque tags during SSR (no markup difference); the browser
  upgrades them client-side after hydration.
- For a local library checkout instead of the published npm package, run
  `npm install ../../../` from this folder (works because the repo root `package.json`
  declares the `modern-charts` package).
