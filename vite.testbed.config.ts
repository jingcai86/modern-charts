import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  base: './',
  root: resolve(import.meta.dirname, 'apps/testbed'),
  resolve: {
    alias: {
      'modern-charts': resolve(import.meta.dirname, 'src/index.ts')
    }
  },
  build: {
    outDir: resolve(import.meta.dirname, 'dist-testbed'),
    emptyOutDir: true
  },
  server: {
    port: 5174
  }
});
