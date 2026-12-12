# Next.js (React) demo app

Minimal Next.js App Router app showing how to embed
[modern-charts](../../README.md) Web Components in React.

## What it shows

- **SSR-safe loading**: `modern-charts` is dynamically imported inside `useEffect`, so the
  server render never executes DOM code; charts upgrade after hydration
- `registerModernCharts({ features: { zoom: true } })` boots the zoom feature before configs
  are assigned through refs
- Bar chart: `chart.config` / `chart.data` property API + button-driven live updates
- Line chart: `view` config (zoom, pan, floating controls, range slider)
- `types/custom-elements.d.ts`: TypeScript JSX declarations for the custom elements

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
