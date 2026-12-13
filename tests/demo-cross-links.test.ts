import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';

const repoRoot = resolve(fileURLToPath(import.meta.url), '..', '..');
const read = (path: string) => readFileSync(resolve(repoRoot, path), 'utf8');

const DEMO_LOCALES = ['ja-JP', 'ko-KR', 'zh-CN', 'es-ES', 'fr-FR', 'de-DE', 'it-IT', 'pt-BR', 'ar-EG'];
const DEMO_CATALOG_KEYS = ['Demos', 'HTML demo ↗', 'Angular demo ↗', 'Next.js demo ↗'];

describe('Studio ↔ demo cross-links', () => {
  it('Studio nav links to all three demos with relative, mount-safe hrefs', () => {
    const html = read('apps/studio/index.html');
    expect(html).toContain('id="studio-pages-demos"');
    for (const href of ['./html/', './angular/', './next/']) {
      expect(html).toContain(`href="${href}"`);
    }
    // Opened in new tabs so Studio state survives; noopener for safety.
    const demoLinks = html.split('id="studio-pages-demos"')[1] ?? '';
    expect(demoLinks).toContain('target="_blank"');
    expect(demoLinks).toContain('rel="noopener noreferrer"');
  });

  it('Studio header utilities expose the demos dropdown on every page (incl. home)', () => {
    const html = read('apps/studio/index.html');
    expect(html).toContain('id="header-demos-trigger"');
    const utilities = html.split('class="header-utilities"')[1] ?? '';
    const headerMenu = utilities.split('id="header-demos-menu"')[1] ?? '';
    for (const href of ['./html/', './angular/', './next/']) {
      expect(headerMenu).toContain(`href="${href}"`);
    }
    expect(headerMenu).toContain('target="_blank"');
  });

  it('every demo links back to the Studio root with a relative href', () => {
    for (const path of [
      'apps/examples/html/index.html',
      'apps/examples/angular/src/app/app.component.ts',
      'apps/examples/nextjs-react/app/page.tsx'
    ]) {
      const source = read(path);
      expect(source, path).toContain('studio-back-link');
      expect(source, path).toContain('href="../"');
      expect(source, path).toContain('← Back to Studio');
    }
  });

  it('every demo links to its own GitHub source file', () => {
    const expected: Record<string, string> = {
      'apps/examples/html/index.html': 'apps/examples/html/index.html#L47-L79',
      'apps/examples/angular/src/app/app.component.ts': 'apps/examples/angular/src/app/app.component.ts#L23',
      'apps/examples/nextjs-react/app/page.tsx': 'apps/examples/nextjs-react/app/page.tsx#L4-L21'
    };
    for (const [path, anchor] of Object.entries(expected)) {
      const source = read(path);
      expect(source, path).toContain(`https://github.com/jingcai86/modern-charts/blob/main/${anchor}`);
      expect(source, path).toContain('studio-source-link');
    }
  });

  it('all locale catalogs carry the new nav strings', () => {
    for (const locale of DEMO_LOCALES) {
      const catalog = JSON.parse(read(`apps/studio/state/interface-messages/${locale}.json`)) as Record<string, string>;
      for (const key of DEMO_CATALOG_KEYS) {
        expect(catalog[key], `${locale} missing "${key}"`).toBeTruthy();
      }
    }
  });
});
