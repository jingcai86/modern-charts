/// <reference types="vite/client" />
import { createStudioCopyTranslator, type StudioCopyCatalog } from './interface-copy';
import type { StudioLanguage } from './language';

const emptyCatalog: StudioCopyCatalog = {};
const catalogs = import.meta.glob<StudioCopyCatalog>('./interface-messages/*.json', { import: 'default' });
let activeCatalog: StudioCopyCatalog = emptyCatalog;

export function studioInterfaceText(source: string): string {
  return Object.hasOwn(activeCatalog, source) ? activeCatalog[source] : source;
}

export function createStudioInterfaceLocalizer(page: Document, version: string) {
  const applyCopy = createStudioCopyTranslator(page.body);
  const defaultLang = page.documentElement.lang;
  const defaultDir = page.documentElement.dir;
  let previousCatalog = emptyCatalog;
  let request = 0;

  return async (language: StudioLanguage): Promise<void> => {
    const id = ++request;
    const load = catalogs[`./interface-messages/${language}.json`];
    const catalog = load ? await load().catch(() => emptyCatalog) : emptyCatalog;
    if (request !== id) return;
    activeCatalog = catalog;
    if (catalog !== previousCatalog) {
      previousCatalog = catalog;
      applyCopy(catalog);
    }
    page.documentElement.lang = catalog === emptyCatalog ? defaultLang : language;
    page.documentElement.dir = language === 'ar-EG' && catalog !== emptyCatalog ? 'rtl' : defaultDir;
    page.title = `modern-charts v${version} — ${studioInterfaceText('Composable Web Component Charts')}`;
  };
}
