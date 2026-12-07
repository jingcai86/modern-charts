import { defineConfig } from 'vite';
import { cpSync } from 'node:fs';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [
    {
      name: 'copy-ai-context-to-dist',
      closeBundle() {
        cpSync(
          resolve(import.meta.dirname, 'apps/context'),
          resolve(import.meta.dirname, 'dist/context'),
          { recursive: true }
        );
      }
    }
  ],
  build: {
    lib: {
      entry: {
        index: resolve(import.meta.dirname, 'src/index.ts'),
        core: resolve(import.meta.dirname, 'src/entries/core.ts'),
        bar: resolve(import.meta.dirname, 'src/entries/bar.ts'),
        candlestick: resolve(import.meta.dirname, 'src/entries/candlestick.ts'),
        line: resolve(import.meta.dirname, 'src/entries/line.ts'),
        pie: resolve(import.meta.dirname, 'src/entries/pie.ts'),
        heatmap: resolve(import.meta.dirname, 'src/entries/heatmap.ts'),
        radar: resolve(import.meta.dirname, 'src/entries/radar.ts'),
        sunburst: resolve(import.meta.dirname, 'src/entries/sunburst.ts'),
        sankey: resolve(import.meta.dirname, 'src/entries/sankey.ts'),
        chord: resolve(import.meta.dirname, 'src/entries/chord.ts'),
        scatter: resolve(import.meta.dirname, 'src/entries/scatter.ts'),
        treemap: resolve(import.meta.dirname, 'src/entries/treemap.ts'),
        tree: resolve(import.meta.dirname, 'src/entries/tree.ts'),
        'circle-packing': resolve(import.meta.dirname, 'src/entries/circle-packing.ts'),
        gauge: resolve(import.meta.dirname, 'src/entries/gauge.ts'),
        funnel: resolve(import.meta.dirname, 'src/entries/funnel.ts'),
        bump: resolve(import.meta.dirname, 'src/entries/bump.ts'),
        boxplot: resolve(import.meta.dirname, 'src/entries/boxplot.ts'),
        'radial-bar': resolve(import.meta.dirname, 'src/entries/radial-bar.ts'),
        webgl: resolve(import.meta.dirname, 'src/entries/webgl.ts')
      },
      formats: ['es']
    },
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      external: ['d3', '@chenglou/pretext'],
      output: {
        // Compact published ESM while retaining tree-shaking hints and license notices.
        minify: { codegen: true },
        comments: { annotation: true, legal: true },
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name]-[hash].js'
      }
    }
  }
});
