import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

test('renders one size-limit row per package with independent size deltas', () => {
  const input = {
    base: [
      { name: 'Library [brotli]', size: 8_000 },
      { name: 'Library [gzip]', size: 10_000 },
      { name: 'Library [raw]', size: 25_000 },
      { name: 'Removed [gzip]', size: 3_500 }
    ],
    current: [
      { name: 'Library [gzip]', size: 9_000, passed: true },
      { name: 'Library [raw]', size: 25_500 },
      { name: 'Added [brotli]', size: 3_000, passed: true },
      { name: 'Library [brotli]', size: 8_800, passed: false, sizeLimit: 8_500 }
    ]
  };
  const script = fileURLToPath(new URL('./render-size-limit-report.mjs', import.meta.url));
  const report = execFileSync(process.execPath, [script], { encoding: 'utf8', input: JSON.stringify(input) });

  assert.deepEqual(report.trim().split('\n'), [
    '## size-limit report 📦',
    '',
    'Each row measures a minified JavaScript bundle with its dependencies. The npm tarball includes additional files and is measured separately.',
    '',
    '| Package entry | Uncompressed | Brotli | gzip |',
    '| :--- | ---: | ---: | ---: |',
    '| Library | 25.50 kB (+2% 🔺) | ❌ **8.80 kB** (+10% 🔺, limit 8.50 kB) | 9.00 kB (-10% 🔽) |',
    '| Added | — | 3.00 kB (new) | — |',
    '| Removed | — | — | Removed |'
  ]);
});
