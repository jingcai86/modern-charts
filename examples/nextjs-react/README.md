# Next.js (React) demo app

Minimal Next.js App Router app showing how to embed
[modern-charts](../../README.md) Web Components in React.

## What it shows

- **SSR-safe loading**: `modern-charts` is dynamically imported inside `useEffect`, so the
  server render never executes DOM code; the chart upgrades after hydration
- A split layout: a **sankey chart** on the left and its **config as live-editable JSON** on the
  right — typing re-parses the JSON (debounced 250 ms) and assigns `chart.config` through the
  ref, so nodes, links, and styling update the sankey in place; invalid JSON shows a
  parse-error status line
- `types/custom-elements.d.ts`: TypeScript JSX declarations for the custom elements
- Companion demos in `examples/` use different chart types with the same live-config pattern:
  `examples/plain-html` (scatter) and `examples/angular` (treemap)

## Run it

```bash
cd examples/nextjs-react
npm install
npm run dev        # → http://localhost:3000
```

Production: `npm run build && npm start`.

## Notes

- Custom elements render as opaque tags during SSR (no markup difference); the browser
  upgrades them client-side after hydration.
- For a local library checkout instead of the published npm package, run
  `npm install ../../` from this folder (works because the repo root `package.json`
  declares the `modern-charts` package).
