import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import {
  getStudioLanguage,
  initializeStudioLanguage,
  setStudioLanguage,
  STUDIO_LANGUAGE_STORAGE_KEY
} from '../apps/studio/state/language';
import { formatConfigAssignment } from '../apps/studio/utils/code-sync';
import type { MCBaseChart } from '../src/core/base-chart';
import { configureI18n, createChartI18n, DEFAULT_CHART_MESSAGES, getI18nConfig } from '../src/core/i18n';
import { replaceTemplatePlaceholders } from '../src/core/template';

const locales = ['en-US', 'de-DE', 'es-ES', 'fr-FR', 'it-IT', 'pt-BR', 'ja-JP', 'ko-KR', 'zh-CN', 'ar-EG'];
let languageSelect: HTMLSelectElement;
let deliverPreviewIntersections: IntersectionObserverCallback;
let initialMarkupLanguage: string;

function chooseLanguage(locale: string): void {
  languageSelect.value = locale;
  languageSelect.dispatchEvent(new Event('change', { bubbles: true }));
}

async function route(hash: string): Promise<void> {
  if (window.location.hash === hash) return;
  await new Promise<void>((resolve) => {
    window.addEventListener('hashchange', () => resolve(), { once: true });
    window.location.hash = hash;
  });
}

async function waitForChart(selector: string) {
  return vi.waitFor(() => {
    const chart = document.querySelector<MCBaseChart>(selector);
    expect(chart?.shadowRoot, selector).toBeTruthy();
    return chart!;
  }, { timeout: 10_000 });
}

function sendStorageEvent(key: string | null, newValue: string | null): void {
  window.dispatchEvent(new StorageEvent('storage', { key, newValue, storageArea: localStorage }));
}

function placeholders(message: string): string[] {
  const names: string[] = [];
  replaceTemplatePlaceholders(message, (name) => {
    names.push(name);
    return '';
  });
  return names.sort();
}

beforeAll(async () => {
  const fs = 'node:fs';
  const { readFileSync } = await import(/* @vite-ignore */ fs);
  const html = readFileSync('apps/studio/index.html', 'utf8');
  const template = document.createElement('template');
  template.innerHTML = html.slice(html.indexOf('<body>') + 6, html.lastIndexOf('</body>'));
  template.content.querySelectorAll('script').forEach((script) => script.remove());
  document.body.replaceChildren(template.content.cloneNode(true));
  languageSelect = document.querySelector<HTMLSelectElement>('#global-language-select')!;
  initialMarkupLanguage = languageSelect.value;
  localStorage.clear();
  await route('#/');
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.stubGlobal('IntersectionObserver', class StudioPreviewObserver {
    constructor(callback: IntersectionObserverCallback) {
      deliverPreviewIntersections = callback;
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  await import('../apps/studio/main');
}, 45_000);

afterEach(async () => {
  chooseLanguage('en-US');
  await route('#/');
});

afterAll(() => {
  document.body.replaceChildren();
  localStorage.clear();
  configureI18n({});
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('provides a default English language control alongside Color and Theme', () => {
  const globalControls = document.querySelector('.site-header .global-controls');
  expect(languageSelect.closest('.global-controls')).toBe(globalControls);
  expect(globalControls?.querySelector('#global-palette-select')).not.toBeNull();
  expect(globalControls?.querySelector('#global-appearance-select')).not.toBeNull();
  expect(globalControls?.querySelector('label[for="global-language-select"]')?.textContent).toContain('Language');
  expect(Array.from(languageSelect.options, (option) => option.value)).toEqual(locales);
  expect(Array.from(languageSelect.options, (option) => option.text)).toEqual([
    'English', 'German', 'Spanish', 'French', 'Italian', 'Portuguese (Brazil)',
    'Japanese', 'Korean', 'Chinese (Simplified)', 'Arabic'
  ]);
  expect(initialMarkupLanguage).toBe('en-US');
  expect(languageSelect.value).toBe('en-US');
  expect(getStudioLanguage()).toBe('en-US');
  expect(createChartI18n()).toMatchObject({ locale: 'en-US', direction: 'ltr', messages: DEFAULT_CHART_MESSAGES });
});

it('provides translated chart messages and Intl formatting for all ten languages', () => {
  const numberOptions = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  const percentOptions = { style: 'percent', maximumFractionDigits: 1 } as const;
  const dateOptions = { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' } as const;
  const date = new Date('2026-01-05T00:00:00Z');
  const translatedKeys = ['loading', 'empty', 'value', 'zoomOut', 'legend', 'tableCaption'] as const;
  const messageKeys = Object.keys(DEFAULT_CHART_MESSAGES) as Array<keyof typeof DEFAULT_CHART_MESSAGES>;

  for (const locale of locales) {
    expect(setStudioLanguage(locale)).toBe(locale);
    expect(getStudioLanguage()).toBe(locale);
    const i18n = createChartI18n();
    expect(i18n.locale).toBe(locale);
    expect(i18n.direction).toBe(locale === 'ar-EG' ? 'rtl' : 'ltr');
    if (locale !== 'en-US') {
      expect(Object.keys(getI18nConfig().messages ?? {}).sort(), locale).toEqual([...messageKeys].sort());
    }
    for (const key of messageKeys) {
      const message = i18n.messages[key];
      expect(message.trim(), `${locale} ${key}`).toBeTruthy();
      expect(placeholders(message), `${locale} ${key}`).toEqual(placeholders(DEFAULT_CHART_MESSAGES[key]));
    }
    for (const key of translatedKeys) {
      if (locale !== 'en-US') expect(i18n.messages[key], `${locale} ${key}`).not.toBe(DEFAULT_CHART_MESSAGES[key]);
    }
    const aria = i18n.message('ariaBarCategory', { label: 'Series 7', category: 'Q2', value: '123' });
    expect(aria).toContain('Series 7');
    expect(aria).toContain('Q2');
    expect(aria).toContain('123');
    expect(i18n.formatNumber(1234.56, numberOptions)).toBe(new Intl.NumberFormat(locale, numberOptions).format(1234.56));
    expect(i18n.formatPercent(0.125, { maximumFractionDigits: 1 })).toBe(new Intl.NumberFormat(locale, percentOptions).format(0.125));
    expect(i18n.formatDate(date, dateOptions)).toBe(new Intl.DateTimeFormat(locale, dateOptions).format(date));
  }
});

it('restores a saved language at initialization and recovers from an unsupported saved value', () => {
  setStudioLanguage('pt-BR');
  expect(localStorage.getItem(STUDIO_LANGUAGE_STORAGE_KEY)).toBe('pt-BR');
  configureI18n({});
  initializeStudioLanguage();
  expect(getStudioLanguage()).toBe('pt-BR');
  expect(createChartI18n()).toMatchObject({ locale: 'pt-BR', direction: 'ltr' });
  expect(setStudioLanguage('invalid-locale')).toBe('pt-BR');

  localStorage.setItem(STUDIO_LANGUAGE_STORAGE_KEY, 'invalid-locale');
  initializeStudioLanguage();
  expect(getStudioLanguage()).toBe('en-US');
  expect(createChartI18n()).toMatchObject({ locale: 'en-US', direction: 'ltr' });
});

it('updates mounted chart language and direction across overview, detail, and guide routes', async () => {
  const stage = document.getElementById('preview-stage-bar')!;
  deliverPreviewIntersections(
    [{ target: stage.closest('.overview-card')!, isIntersecting: true } as IntersectionObserverEntry],
    {} as IntersectionObserver
  );
  const overview = await waitForChart('#preview-stage-bar mc-bar-chart');
  const overviewData = overview.data;
  chooseLanguage('ar-EG');
  expect(document.querySelector('#preview-stage-bar mc-bar-chart')).toBe(overview);
  expect(overview.data).toBe(overviewData);
  expect(overview.shadowRoot?.querySelector('.mc-chart-container')?.getAttribute('dir')).toBe('rtl');
  expect(overview.shadowRoot?.querySelector('.mc-chart-svg')?.getAttribute('lang')).toBe('ar-EG');
  expect(localStorage.getItem(STUDIO_LANGUAGE_STORAGE_KEY)).toBe('ar-EG');
  await vi.waitFor(() => {
    expect(languageSelect.options[languageSelect.selectedIndex].text).toBe('العربية');
    expect(document.documentElement.dir).toBe('rtl');
  });

  await route('#/chart/bar');
  const detail = await waitForChart('#detail-chart-stage mc-bar-chart');
  expect(detail.resolveI18n()).toMatchObject({ locale: 'ar-EG', direction: 'rtl' });
  expect(detail.shadowRoot?.querySelector('.mc-chart-container')?.getAttribute('dir')).toBe('rtl');
  expect(detail.shadowRoot?.querySelector('.mc-chart-svg')?.getAttribute('lang')).toBe('ar-EG');
  expect(document.querySelector('.global-controls #global-language-select')).toBe(languageSelect);
  const editor = document.querySelector<HTMLTextAreaElement>('#detail-html-preview')!;
  editor.value += '\n// unfinished edit';
  const source = editor.value;
  chooseLanguage('fr-FR');
  expect(document.querySelector('#detail-chart-stage mc-bar-chart')).toBe(detail);
  expect(document.querySelector('#detail-html-preview')).toBe(editor);
  expect(editor.value).toBe(source);
  expect(detail.resolveI18n()).toMatchObject({ locale: 'fr-FR', direction: 'ltr' });
  expect(Array.from(detail.shadowRoot!.querySelectorAll('.mc-aria-table thead th'), (header) => header.textContent)).toEqual([
    createChartI18n().messages.tableSeries, createChartI18n().messages.tableCategory,
    createChartI18n().messages.tableValue, createChartI18n().messages.tableSummary
  ]);

  await route('#/guide/themes');
  const guide = await waitForChart('#guide-theme-bar mc-bar-chart');
  expect(guide.resolveI18n()).toMatchObject({ locale: 'fr-FR', direction: 'ltr' });
  expect(languageSelect.value).toBe('fr-FR');
  expect(document.querySelector('.global-controls #global-language-select')).toBe(languageSelect);
  await vi.waitFor(() => {
    expect(languageSelect.options[languageSelect.selectedIndex].text).toBe('Français');
    expect(document.querySelector('label[for="global-palette-select"]')?.textContent).toBe('Couleur :');
    expect(document.querySelector('label[for="global-appearance-select"]')?.textContent).toBe('Thème :');
    expect(document.querySelector('#nav-resources-label')?.textContent).toBe('Ressources');
    expect(document.querySelector('.guide-section .panel-title')?.textContent).toBe('La couleur et le thème sont indépendants');
  });
  const appearance = document.querySelector<HTMLSelectElement>('#global-appearance-select')!;
  const palette = document.querySelector<HTMLSelectElement>('#global-palette-select')!;
  expect(Array.from(appearance.options, (option) => option.text)).toEqual(['Système', 'Sombre', 'Clair']);
  expect(appearance.value).toBe('system');
  expect(palette.querySelector('option[value="neutral"]')?.textContent).toBe('Neutre (généré)');
  expect(palette.querySelector('option[value="antd"]')?.textContent).toBe('Ant Design');
  expect(document.querySelector('[data-nav-route="guide:themes"]')?.textContent).toBe('🎨 Thèmes');
  expect(document.querySelector('#nav-pages-current-label')?.textContent).toBe('🎨 Thèmes');
  expect(document.querySelector('#grad-direction-select option[value="vertical"]')?.textContent).toBe('Vertical (0° / 180°)');
}, 15_000);

it('synchronizes language across tabs without replacing a chart or its custom i18n', async () => {
  await route('#/chart/bar');
  const detail = await waitForChart('#detail-chart-stage mc-bar-chart');
  const editor = document.querySelector<HTMLTextAreaElement>('#detail-html-preview')!;
  const overrides = {
    locale: 'de-DE', timeZone: 'Europe/Berlin', direction: 'ltr' as const,
    messages: { value: 'Custom amount', loading: 'Custom loading' }
  };
  editor.value = formatConfigAssignment({ ...detail.config, i18n: overrides });
  editor.dispatchEvent(new Event('input', { bubbles: true }));
  expect(detail.config.i18n).toEqual(overrides);
  const source = editor.value;

  chooseLanguage('ar-EG');
  expect(detail.resolveI18n()).toMatchObject(overrides);
  expect(detail.resolveI18n().messages.empty).toBe(createChartI18n().messages.empty);

  localStorage.setItem(STUDIO_LANGUAGE_STORAGE_KEY, 'ja-JP');
  sendStorageEvent('unrelated-setting', 'ja-JP');
  expect(languageSelect.value).toBe('ar-EG');
  window.dispatchEvent(new StorageEvent('storage', { key: STUDIO_LANGUAGE_STORAGE_KEY, storageArea: sessionStorage }));
  expect(languageSelect.value).toBe('ar-EG');
  sendStorageEvent(STUDIO_LANGUAGE_STORAGE_KEY, 'ja-JP');
  expect(languageSelect.value).toBe('ja-JP');
  expect(getStudioLanguage()).toBe('ja-JP');
  expect(document.querySelector('#detail-chart-stage mc-bar-chart')).toBe(detail);
  expect(document.querySelector('#detail-html-preview')).toBe(editor);
  expect(editor.value).toBe(source);
  expect(detail.resolveI18n()).toMatchObject(overrides);
  expect(detail.resolveI18n().messages.empty).toBe(createChartI18n().messages.empty);

  localStorage.clear();
  sendStorageEvent(null, null);
  expect(languageSelect.value).toBe('en-US');
  expect(getStudioLanguage()).toBe('en-US');
}, 15_000);

it('preserves explicit overrides and editor state on the internationalization guide', async () => {
  await route('#/guide/i18n');
  const rtlExample = await waitForChart('#i18n-rtl mc-pie-chart');
  const editor = document.querySelector<HTMLTextAreaElement>('#i18n-rtl textarea')!;
  const before = editor.value;
  const i18nBefore = rtlExample.resolveI18n();
  chooseLanguage('ko-KR');
  expect(document.querySelector('#i18n-rtl mc-pie-chart')).toBe(rtlExample);
  expect(document.querySelector('#i18n-rtl textarea')).toBe(editor);
  expect(editor.value).toBe(before);
  expect(rtlExample.resolveI18n()).toMatchObject({
    locale: 'ar-EG', direction: 'rtl', timeZone: 'UTC', messages: { loading: i18nBefore.messages.loading }
  });
  expect(createChartI18n().locale).toBe('ko-KR');
}, 15_000);
