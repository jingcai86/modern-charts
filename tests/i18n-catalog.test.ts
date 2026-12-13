import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';

const repoRoot = resolve(fileURLToPath(import.meta.url), '..', '..');
const read = (path: string) => readFileSync(resolve(repoRoot, path), 'utf8');

const LOCALES = ['ja-JP', 'ko-KR', 'zh-CN', 'es-ES', 'fr-FR', 'de-DE', 'it-IT', 'pt-BR', 'ar-EG'];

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
