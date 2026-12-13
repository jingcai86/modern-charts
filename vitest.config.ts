import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';

const rootDir = import.meta.dirname;

// Tests that assert a virgin customElements registry, module-level vi.mock()
// overrides, or vi.resetModules() must keep per-file isolation.
const ISOLATED_TESTS = [
  'tests/chart-state.test.ts',
  'tests/core-rendering-helpers.test.ts',
  'tests/ssr-browser-upgrade.test.ts',
  'tests/subpath-exports.test.ts',
  'tests/tooltip-label-lifecycle.test.ts',
  'tests/webgl-scoped-loading.test.ts'
];

const sharedTestConfig = {
  environment: 'happy-dom',
  globals: true,
  setupFiles: ['./tests/setup.ts']
};

export default defineConfig({
  resolve: {
    alias: {
      'modern-charts': resolve(rootDir, 'src/index.ts')
    }
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'shared',
          ...sharedTestConfig,
          isolate: false,
          include: ['tests/**/*.test.ts'],
          exclude: ISOLATED_TESTS
        }
      },
      {
        extends: true,
        test: {
          name: 'isolated',
          ...sharedTestConfig,
          isolate: true,
          include: ISOLATED_TESTS
        }
      }
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'json'],
      include: ['src/**/*.ts']
    }
  }
});
