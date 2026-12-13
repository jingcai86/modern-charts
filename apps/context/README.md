# `modern-charts` AI Context

This directory contains structured, token-efficient, machine-readable documentation designed specifically for **LLMs and AI coding agents** so they can accurately discover, choose, configure, and generate valid `modern-charts` Web Components without hallucinating unsupported props, layer names, or data shapes.

## Recommended Reading Order for AI Agents

1. **Quick Triage & Chart Selection**: Read [`llms.txt`](./llms.txt) first (~120 lines). It maps user intent and data shapes to the exact `<mc-*-chart>` tag and subpath import.
2. **Chart-Specific Spec**: Read only the relevant file in [`charts/`](./charts/) (e.g. [`charts/bar.md`](./charts/bar.md), [`charts/line.md`](./charts/line.md), [`charts/sankey.md`](./charts/sankey.md)) to get the exact data schema, supported layers, HTML attributes, and minimal working example.
3. **Shared Architecture & Advanced Features**: Read [`architecture.md`](./architecture.md) when configuring themes, scales, markers/thresholds, custom `<mc-label>` formatting, custom SVG layers, accessibility (`<mc-aria-layer>`), or AI progressive layer streaming (`streamLayers()`).
4. **Structured Tool / Schema Injection**: Load [`charts.schema.json`](./charts.schema.json) directly into LLM function-calling tools or validators (`import schema from 'modern-charts/context/schema'`).
5. **Single-File Full Dump**: Use [`llms-full.txt`](./llms-full.txt) when injecting the complete library reference into a single system prompt.
6. **Demo Apps & Hosting Layout**: Read [`architecture.md`](./architecture.md#12-demo-apps--hosting) (§12) for the `apps/examples/*` demo apps and the `/`, `/html/`, `/angular/`, `/next/` hosting routes served by `hosting/nginx.conf` (Docker and GitHub Pages).

## Available Endpoints

- **Repository**: `apps/context/`
- **npm package**: `node_modules/modern-charts/dist/context/` (and explicit package subpaths: `modern-charts/context/schema`, `modern-charts/context/charts.schema.json`, `modern-charts/context/llms.txt`, `modern-charts/context/llms-full.txt`, `modern-charts/context/architecture.md`, `modern-charts/context/charts/<chart>.md`)
- **Live Demo / GitHub Pages**:
  - `https://jingcai86.github.io/modern-charts/llms.txt`
  - `https://jingcai86.github.io/modern-charts/llms-full.txt`
  - `https://jingcai86.github.io/modern-charts/charts.schema.json`
  - `https://jingcai86.github.io/modern-charts/charts/<chart>.md`
- **Demo routes** (same origin as the docs site; Docker hosting mirrors them on port 8080):
  - `https://jingcai86.github.io/modern-charts/html/` — plain HTML demo
  - `https://jingcai86.github.io/modern-charts/angular/` — Angular demo
  - `https://jingcai86.github.io/modern-charts/next/` — Next.js static export demo
  - Slash-less `/html`, `/angular`, `/next` 301-redirect to the trailing-slash forms
