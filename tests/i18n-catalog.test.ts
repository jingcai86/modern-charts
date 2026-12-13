import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';

const repoRoot = resolve(fileURLToPath(import.meta.url), '..', '..');
const read = (path: string) => readFileSync(resolve(repoRoot, path), 'utf8');

const LOCALES = ['ja-JP', 'ko-KR', 'zh-CN', 'es-ES', 'fr-FR', 'de-DE', 'it-IT', 'pt-BR', 'ar-EG'];

// Scope note (post-#346 audit finding): a *general* orphan-key detector is not
// feasible for these catalogs. Keys are the source strings the copy translator
// resolves at runtime — interface-copy.ts normalizes DOM text and rewrites
// inline child elements into `{{N}}` tokens, so keys like `Step {{0}}` never
// appear literally in any .ts/.html/.md source and naive grep-based orphan
// scans produce hundreds of false positives. What *is* cheaply guardable is
// known drift: when a source string changes (#328 removed the zoom slider) the
// old key lingers and the new one stays untranslated in every locale. The two
// tests below pin exactly that case. When another source string changes, add
// it to CURRENT_ZOOM_KEYS (rename the constant if it grows beyond zoom strings)
// and remove the stale key from all nine catalogs.

// Current source strings (apps/studio/guides/view-zoom.ts + bootstrapping.ts) — the
// #328 slider removal left these untranslated while stale "range slider" keys lingered.
const CURRENT_ZOOM_KEYS = [
  'Enables or disables zoom gestures (wheel, brush) and disables {{0}}, {{1}}, and {{2}} buttons without resetting the current pan/zoom transform.',
  'Lazy-loads Zoom In, Zoom Out, and Reset controls, wheel zoom, brush, and chart.toggleZoom().'
];

describe('Studio i18n catalogs track the zoom-gesture source strings', () => {
  it('carries no stale "range slider" keys', () => {
    for (const locale of LOCALES) {
      const catalog = JSON.parse(read(`apps/studio/state/interface-messages/${locale}.json`)) as Record<string, string>;
      const stale = Object.keys(catalog).filter((key) => key.includes('range slider'));
      expect(stale, `${locale} stale keys: ${stale.join(' | ')}`).toEqual([]);
    }
  });

  it('translates the current zoom-gesture strings', () => {
    for (const locale of LOCALES) {
      const catalog = JSON.parse(read(`apps/studio/state/interface-messages/${locale}.json`)) as Record<string, string>;
      for (const key of CURRENT_ZOOM_KEYS) {
        expect(catalog[key], `${locale} missing "${key}"`).toBeTruthy();
      }
    }
  });
});
