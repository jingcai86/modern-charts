import { getGlobalPalette } from '../state/theme';
import {
  createChartI18n,
  type MCBaseChart,
  type ThemeModePreference
} from '../../../src/index';
import { appendGuideTabs, type GuideTabSpec } from './guide-tabs';
import { createCodeBlock, createLiveConfigEditor } from './shared';

interface ExampleOptions {
  id: string;
  title: string;
  description: string;
  tag: string;
  config: Record<string, any>;
  presets: Array<{ label: string; config: Record<string, any> }>;
  inspect: (chart: MCBaseChart<any>) => string;
  localizedReadout?: boolean;
}

function valuesEqual(actual: unknown, expected: unknown): boolean {
  if (actual === expected) return true;
  if (
    actual &&
    expected &&
    typeof actual === 'object' &&
    typeof expected === 'object'
  ) {
    return JSON.stringify(actual) === JSON.stringify(expected);
  }
  return false;
}

function createExampleCard(options: ExampleOptions): {
  card: HTMLElement;
  chart: MCBaseChart<any>;
  sync: () => void;
} {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.id = `i18n-${options.id}`;
  section.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title"></h2>
        <p class="guide-prose" style="margin:4px 0 0;"></p>
      </div>
      <div class="guide-controls-row" role="group" style="flex-wrap:wrap;gap:8px;"></div>
    </div>
    <div class="guide-example-grid">
      <div class="guide-chart-stage"></div>
      <div class="i18n-editor"></div>
    </div>
    <div class="inspector-box" style="margin-top:12px;">
      <div class="inspector-title">Live formatter and accessibility output</div>
      <div class="inspector-readout" role="status" aria-live="polite" aria-atomic="true" translate="no" style="white-space:pre-line;"></div>
    </div>
  `;
  section.querySelector('h2')!.textContent = options.title;
  section.querySelector('p')!.textContent = options.description;
  const controls = section.querySelector('.guide-controls-row')!;
  controls.setAttribute('aria-label', `${options.title} presets`);

  const chart = document.createElement(options.tag) as MCBaseChart<any>;
  chart.style.cssText = 'display:block;width:100%;height:100%;';
  section.querySelector('.guide-chart-stage')!.appendChild(chart);
  const readout = section.querySelector<HTMLElement>('.inspector-readout')!;
  const defaultConfig = () => ({ palette: getGlobalPalette(), ...structuredClone(options.config) });
  let currentConfig: Record<string, any> = defaultConfig();

  const updateReadout = () => {
    const text = options.inspect(chart);
    if (readout.textContent !== text) readout.textContent = text;
    if (options.localizedReadout) {
      const i18n = chart.resolveI18n();
      readout.lang = i18n.locale;
      readout.dir = i18n.direction;
    }
  };
  const chartContainer = chart.shadowRoot?.querySelector('[part="container"]');
  if (chartContainer) {
    // Global language changes refresh the chart in place. Keep its separate inspector in sync.
    new MutationObserver(updateReadout).observe(chartContainer, {
      attributeFilter: ['lang', 'dir']
    });
  }

  const apply = (nextConfig: Record<string, any>) => {
    // Validate before updating the chart so incomplete locale/timezone edits keep the last preview.
    createChartI18n(nextConfig.i18n);
    chart.config = { loading: false, layers: chart.defaultLayers, markers: [], labelMode: 'svg', ...nextConfig };
    currentConfig = nextConfig;
    updateReadout();
    options.presets.forEach((preset, index) => {
      const active = Object.entries(preset.config).every(([key, expected]) =>
        key === 'i18n'
          ? Object.entries(expected as Record<string, unknown>).every(([setting, value]) =>
              valuesEqual(nextConfig.i18n?.[setting], value)
            )
          : valuesEqual(nextConfig[key], expected)
      );
      const button = controls.children[index] as HTMLButtonElement;
      button.setAttribute('aria-pressed', String(active));
      button.classList.toggle('btn-primary', active);
    });
  };

  const editor = createLiveConfigEditor({
    title: `${options.title} Config`,
    initialConfig: currentConfig,
    hint: 'Edit chart.config to update the preview. Invalid locale or timezone input keeps the last valid chart; Reset restores this example.',
    onConfigChange: apply,
    onReset: () => {
      const defaults = defaultConfig();
      apply(defaults);
      editor.syncConfig(defaults);
    }
  });
  section.querySelector('.i18n-editor')!.appendChild(editor.element);
  for (const preset of options.presets) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = preset.label;
    button.addEventListener('click', () => {
      const config = {
        ...currentConfig,
        ...structuredClone(preset.config),
        i18n: {
          ...currentConfig.i18n,
          ...(preset.config.i18n ? structuredClone(preset.config.i18n) : {})
        }
      };
      apply(config);
      editor.syncConfig(config);
    });
    controls.appendChild(button);
  }
  apply(currentConfig);
  return { card: section, chart, sync: updateReadout };
}

const COMMON_LOCALES: ReadonlyArray<{ locale: string; label: string; currency: string }> = [
  { locale: 'en-US', label: 'English (United States)', currency: 'USD' },
  { locale: 'en-GB', label: 'English (United Kingdom)', currency: 'GBP' },
  { locale: 'de-DE', label: 'German (Germany)', currency: 'EUR' },
  { locale: 'fr-FR', label: 'French (France)', currency: 'EUR' },
  { locale: 'es-ES', label: 'Spanish (Spain)', currency: 'EUR' },
  { locale: 'it-IT', label: 'Italian (Italy)', currency: 'EUR' },
  { locale: 'pt-BR', label: 'Portuguese (Brazil)', currency: 'BRL' },
  { locale: 'ja-JP', label: 'Japanese (Japan)', currency: 'JPY' },
  { locale: 'ko-KR', label: 'Korean (South Korea)', currency: 'KRW' },
  { locale: 'zh-CN', label: 'Chinese (China)', currency: 'CNY' },
  { locale: 'en-IN', label: 'English (India)', currency: 'INR' },
  { locale: 'ar-EG', label: 'Arabic (Egypt)', currency: 'EGP' }
];

const COMMON_TIMEZONES: ReadonlyArray<{ timeZone: string; region: string }> = [
  { timeZone: 'UTC', region: 'Coordinated Universal Time' },
  { timeZone: 'America/Los_Angeles', region: 'US Pacific (PST / PDT)' },
  { timeZone: 'America/Denver', region: 'US Mountain (MST / MDT)' },
  { timeZone: 'America/Chicago', region: 'US Central (CST / CDT)' },
  { timeZone: 'America/New_York', region: 'US Eastern (EST / EDT)' },
  { timeZone: 'America/Sao_Paulo', region: 'Brazil (BRT)' },
  { timeZone: 'Europe/London', region: 'United Kingdom (GMT / BST)' },
  { timeZone: 'Europe/Berlin', region: 'Central Europe (CET / CEST)' },
  { timeZone: 'Africa/Cairo', region: 'Egypt (EET)' },
  { timeZone: 'Asia/Kolkata', region: 'India (IST)' },
  { timeZone: 'Asia/Shanghai', region: 'China (CST)' },
  { timeZone: 'Asia/Tokyo', region: 'Japan (JST)' },
  { timeZone: 'Australia/Sydney', region: 'Australia Eastern (AEDT / AEST)' }
];

function createLocaleReferenceCard(): HTMLElement {
  const card = document.createElement('section');
  card.className = 'panel-card guide-section';
  const rowsHtml = COMMON_LOCALES.map(({ locale, label, currency }) => {
    const i18n = createChartI18n({ locale, timeZone: 'UTC' });
    const num = i18n.formatNumber(123456.78);
    const pct = i18n.formatPercent(0.125, { maximumFractionDigits: 1 });
    const cur = i18n.formatNumber(1234.56, { style: 'currency', currency });
    return `
      <tr>
        <td><code>${locale}</code></td>
        <td>${label}</td>
        <td translate="no">${num}</td>
        <td translate="no">${pct}</td>
        <td translate="no">${cur} <code>(${currency})</code></td>
      </tr>`;
  }).join('');

  card.innerHTML = `
    <h2 class="panel-title">Available Locales</h2>
    <p class="guide-prose">
      <code>i18n.locale</code> accepts any valid
      <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl#locales_argument" target="_blank" rel="noopener noreferrer">BCP 47 locale tag</a>
      (<a href="https://www.iana.org/assignments/language-subtag-registry/language-subtag-registry" target="_blank" rel="noopener noreferrer">IANA Registry</a>).
      <code>formatNumber()</code> and <code>formatPercent()</code> support all
      <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/NumberFormat" target="_blank" rel="noopener noreferrer">Intl.NumberFormat options</a>
      and <a href="https://en.wikipedia.org/wiki/ISO_4217#List_of_ISO_4217_currency_codes" target="_blank" rel="noopener noreferrer">ISO 4217 currency codes</a>.
      Below are common examples formatted live by your browser:
    </p>
    <div class="guide-table-wrap">
      <table class="guide-table">
        <thead>
          <tr>
            <th>Locale</th>
            <th>Language / Region</th>
            <th>Number (<code>123456.78</code>)</th>
            <th>Percent (<code>0.125</code>)</th>
            <th>Currency (<code>1234.56</code>)</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
  return card;
}

function createTimezoneReferenceCard(instant: Date): HTMLElement {
  const card = document.createElement('section');
  card.className = 'panel-card guide-section';
  const rowsHtml = COMMON_TIMEZONES.map(({ timeZone, region }) => {
    const i18n = createChartI18n({ locale: 'en-US', timeZone });
    const formatted = i18n.formatDate(instant, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    return `
      <tr>
        <td><code>${timeZone}</code></td>
        <td>${region}</td>
        <td translate="no">${formatted}</td>
      </tr>`;
  }).join('');

  card.innerHTML = `
    <h2 class="panel-title">Available Time Zones</h2>
    <p class="guide-prose">
      <code>i18n.timeZone</code> accepts any
      <a href="https://www.iana.org/time-zones" target="_blank" rel="noopener noreferrer">IANA Time Zone</a>
      (<a href="https://en.wikipedia.org/wiki/List_of_tz_database_time_zones" target="_blank" rel="noopener noreferrer">full searchable list</a>)
      and formats dates with
      <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/DateTimeFormat" target="_blank" rel="noopener noreferrer">Intl.DateTimeFormat options</a>.
      Omit <code>timeZone</code> to use the runtime’s local timezone, or call <code>Intl.supportedValuesOf('timeZone')</code> in DevTools for every identifier supported by your browser.
    </p>
    <div class="guide-table-wrap">
      <table class="guide-table">
        <thead>
          <tr>
            <th>Time Zone (IANA)</th>
            <th>Region</th>
            <th>Formatted (<code>2026-01-05T00:00:00Z</code>)</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
  return card;
}

function createDirectionReferenceCard(): HTMLElement {
  const card = document.createElement('section');
  card.className = 'panel-card guide-section';
  card.innerHTML = `
    <h2 class="panel-title">Available Directions</h2>
    <p class="guide-prose">
      <code>i18n.direction</code> accepts strictly <code>ltr</code> or <code>rtl</code> (passing <code>auto</code> or any other value throws a <code>RangeError</code>).
      See the <a href="https://www.w3.org/International/questions/qa-html-dir" target="_blank" rel="noopener noreferrer">W3C Right-to-Left &amp; BiDi Guide</a>,
      <a href="https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/dir" target="_blank" rel="noopener noreferrer">MDN HTML <code>dir</code></a>, and
      <a href="https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/direction" target="_blank" rel="noopener noreferrer">MDN SVG <code>direction</code></a>.
    </p>
    <div class="guide-table-wrap">
      <table class="guide-table">
        <thead>
          <tr>
            <th>Value</th>
            <th>Default</th>
            <th>Behavior</th>
            <th>Example Locales</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>ltr</code></td>
            <td>Yes</td>
            <td>Left-to-right text anchors, legends, and tooltips.</td>
            <td translate="no"><code>en-US</code>, <code>de-DE</code>, <code>fr-FR</code>, <code>es-ES</code>, <code>ja-JP</code>, <code>zh-CN</code></td>
          </tr>
          <tr>
            <td><code>rtl</code></td>
            <td>No</td>
            <td>Flips text anchors, legend alignment, and tooltip direction while keeping chart data and scale order unchanged. Pair with <code>labelMode: 'foreignObject'</code> for complex BiDi scripts.</td>
            <td translate="no"><code>ar-EG</code>, <code>ar-SA</code>, <code>he-IL</code>, <code>fa-IR</code>, <code>ur-PK</code></td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
  return card;
}

function createOverviewCards(): HTMLElement[] {
  const intro = document.createElement('section');
  intro.className = 'panel-card guide-section';
  intro.innerHTML = `
    <h2 class="panel-title">One shared i18n context for every chart</h2>
    <p class="guide-prose">
      Use <code>config.i18n</code> to format chart numbers, percentages, and dates; translate built-in messages;
      and set text direction. These examples update only their own charts, so experimenting here keeps your application defaults intact.
    </p>
    <p class="guide-prose">
      Use <strong>Language</strong> in the Studio header to preview chart messages and formatting across pages.
      Arabic enables right-to-left chart text. Each chart can override individual settings with <code>config.i18n</code>.
    </p>
    <div class="guide-table-wrap">
      <table class="guide-table">
        <thead><tr><th>Setting</th><th>Default</th><th>Behavior</th></tr></thead>
        <tbody>
          <tr><td><code>locale</code></td><td><code>en-US</code></td><td>BCP 47 tag such as <code>de-DE</code>, <code>fr-FR</code>, or <code>ar-EG</code>. Uses the browser's <code>Intl</code> formatters.</td></tr>
          <tr><td><code>timeZone</code></td><td>Runtime local timezone</td><td>Use an explicit timezone such as <code>UTC</code> for reproducible date labels across computers.</td></tr>
          <tr><td><code>direction</code></td><td><code>ltr</code></td><td>Choose <code>rtl</code> explicitly. Text anchors and legends adapt; data and scale order stay the same.</td></tr>
          <tr><td><code>messages</code></td><td>English</td><td>Partial <code>ChartMessages</code> overrides for tooltips, states, zoom buttons, legends, ARIA labels, and accessible table headers.</td></tr>
        </tbody>
      </table>
    </div>
  `;

  const reference = document.createElement('section');
  reference.className = 'panel-card guide-section';
  reference.innerHTML = `
    <h2 class="panel-title">Application defaults and custom formatters</h2>
    <p class="guide-prose">
      Import the shared service from <code>modern-charts</code> or <code>modern-charts/core</code>.
      <code>configureI18n()</code> replaces global overrides and refreshes connected charts; <code>configureI18n({})</code> restores defaults.
      Per-chart settings override global settings. Missing message keys fall back to global messages, then English.
      Explicit text overrides and custom label, tooltip, and ARIA callbacks keep precedence.
    </p>
  `;
  reference.appendChild(createCodeBlock(`
import { configureI18n, createChartI18n } from 'modern-charts/core';
import 'modern-charts/bar';

configureI18n({
  locale: 'de-DE',
  timeZone: 'UTC',
  messages: {
    loading: 'Wird geladen…',
    empty: 'Keine Daten',
    value: 'Wert',
    tableValue: 'Wert',
    ariaBarCategory: '{{label}} in {{category}}: {{value}}'
  }
});

// This chart inherits global messages and timezone.
const chart = document.createElement('mc-bar-chart');
document.body.appendChild(chart);
chart.config = {
  width: 600, height: 360,
  indexBy: 'quarter', keys: ['Revenue'],
  data: [{ quarter: 'Q1', Revenue: 1234.56 }],
  i18n: { locale: 'ar-EG', direction: 'rtl' }
};

// Use the same formatters outside a chart.
const i18n = createChartI18n({ locale: 'de-DE', timeZone: 'UTC' });
i18n.formatNumber(1234.56);               // '1.234,56'
i18n.formatPercent(0.25);                 // 25 percent; the input is a ratio
i18n.formatDate(new Date('2026-01-05T00:00:00Z'));

// Custom layers receive ctx.i18n with these same formatter methods.
// Use ctx.i18n.formatNumber(value, { style: 'currency', currency: 'EUR' })
// when rendering a currency label; keep raw numeric data for scales and events.
`, 'Global defaults and shared Intl helpers'));
  const note = document.createElement('p');
  note.className = 'guide-prose';
  note.textContent = 'Messages use {{name}} placeholders. ChartMessages lists every supported key. Translate titles, categories, series names, and units in your application. Set the direction for right-to-left text and pass a currency code when formatting money.';
  reference.appendChild(note);

  return [intro, reference];
}

export function renderI18nGuide(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  const numbers = createExampleCard({
    id: 'numbers',
    title: 'Locale: Numbers, percentages, and currency',
    description: 'Switch locale or edit i18n.locale. Hover a bar to inspect its localized tooltip; the numeric data stays unchanged. Custom currency and percent formatting appears below.',
    tag: 'mc-bar-chart',
    config: {
      autoSize: true, themeMode, animate: false,
      title: 'Quarterly revenue and costs',
      margin: { top: 44, right: 24, bottom: 76, left: 60 },
      indexBy: 'quarter', keys: ['Revenue', 'Costs'],
      data: [
        { quarter: 'Q1', Revenue: 1234.56, Costs: 840.3 },
        { quarter: 'Q2', Revenue: 1580.5, Costs: 920.8 }
      ],
      i18n: { locale: 'de-DE', timeZone: 'UTC' }
    },
    presets: ['en-US', 'de-DE', 'fr-FR'].map((locale) => ({ label: locale, config: { i18n: { locale } } })),
    inspect: (chart) => {
      const i18n = chart.resolveI18n();
      return `Number: ${i18n.formatNumber(1234.56)}\nPercent (ratio 0.125): ${i18n.formatPercent(0.125, { maximumFractionDigits: 1 })}\nCurrency: ${i18n.formatNumber(1234.56, { style: 'currency', currency: 'EUR' })}`;
    }
  });

  const instant = new Date('2026-01-05T00:00:00Z');
  const dates = createExampleCard({
    id: 'dates',
    title: 'Timezone: One instant, different timezones',
    description: 'The first timestamp is 2026-01-05T00:00:00Z. It falls on January 4 in Los Angeles and January 5 in UTC and Tokyo. Axis ticks and point tooltips use the selected timezone; the ISO input stays unchanged.',
    tag: 'mc-line-chart',
    config: {
      autoSize: true, themeMode, animate: false,
      title: 'Daily readings',
      margin: { top: 44, right: 28, bottom: 76, left: 56 },
      xScale: { type: 'time' },
      data: [{ id: 'Readings', data: [
        { x: instant.toISOString(), y: 12.5 },
        { x: '2026-01-06T00:00:00Z', y: 18.75 },
        { x: '2026-01-07T00:00:00Z', y: 15.25 }
      ] }],
      i18n: { locale: 'en-US', timeZone: 'UTC' }
    },
    presets: ['UTC', 'America/Los_Angeles', 'Asia/Tokyo'].map((timeZone) => ({ label: timeZone, config: { i18n: { timeZone } } })),
    inspect: (chart) => {
      const i18n = chart.resolveI18n();
      return `${i18n.timeZone}: ${i18n.formatDate(instant, { year: 'numeric', month: 'long', day: 'numeric' })}\nInput: ${instant.toISOString()}`;
    }
  });

  const direction = createExampleCard({
    id: 'direction',
    localizedReadout: true,
    title: 'Direction: RTL layout and SVG vs. HTML labels',
    description: 'Switch between right-to-left (rtl) and left-to-right (ltr), or compare SVG and HTML (foreignObject) labels. Text anchors, legends, and tooltips adapt while data order stays unchanged.',
    tag: 'mc-pie-chart',
    config: {
      autoSize: true, themeMode, animate: false,
      title: 'المبيعات والتكاليف', innerRadius: 0.5,
      margin: { top: 44, right: 28, bottom: 64, left: 28 },
      loading: false, labelMode: 'svg',
      data: [{ id: 'المبيعات', value: 1234.5 }, { id: 'التكاليف', value: 840.3 }],
      i18n: {
        locale: 'ar-EG', timeZone: 'UTC', direction: 'rtl'
      }
    },
    presets: [
      { label: 'RTL · SVG', config: { i18n: { direction: 'rtl' }, labelMode: 'svg' } },
      { label: 'RTL · HTML', config: { i18n: { direction: 'rtl' }, labelMode: 'foreignObject' } },
      { label: 'LTR · SVG', config: { i18n: { direction: 'ltr' }, labelMode: 'svg' } }
    ],
    inspect: (chart) => {
      const i18n = chart.resolveI18n();
      const firstAria = chart.shadowRoot?.querySelector('.mc-pie-arc')?.getAttribute('aria-label') ?? '';
      return `dir="${i18n.direction}" · lang="${i18n.locale}" · labelMode="${chart.config.labelMode ?? 'svg'}"\nFirst slice ARIA: ${firstAria}`;
    }
  });

  const messageSampleData = [
    { quarter: 'Q1', Revenue: 1234.5, Costs: 840.3 },
    { quarter: 'Q2', Revenue: 1580.5, Costs: 920.8 }
  ];
  const arabicSampleData = [
    { quarter: 'ر1', المبيعات: 1234.5, التكاليف: 840.3 },
    { quarter: 'ر2', المبيعات: 1580.5, التكاليف: 920.8 }
  ];
  const germanMessages = {
    value: 'Wert',
    total: 'Gesamt',
    loading: 'Wird geladen…',
    empty: 'Keine Daten verfügbar',
    legend: 'Legende',
    tableSeries: 'Reihe',
    tableCategory: 'Kategorie',
    tableValue: 'Wert',
    tableSummary: 'Zusammenfassung',
    ariaBarCategory: '{{label}} in {{category}}: {{value}}'
  };
  const arabicMessages = {
    total: 'الإجمالي',
    value: 'القيمة',
    loading: 'جار التحميل…',
    empty: 'لا توجد بيانات',
    legend: 'مفتاح الرسم',
    legendItem: 'المفتاح: {{label}}',
    tableSeries: 'الفئة',
    tableCategory: 'التصنيف',
    tableValue: 'القيمة',
    tableSummary: 'الملخص',
    ariaBarCategory: '{{label}} في {{category}}: {{value}}',
    chartDescription: 'رسم بياني تفاعلي',
    zoomIn: 'تكبير',
    zoomOut: 'تصغير',
    resetZoom: 'إعادة ضبط التكبير',
    resetZoomLabel: 'إعادة ضبط'
  };

  const messages = createExampleCard({
    id: 'messages',
    localizedReadout: true,
    title: 'Messages: Translated tooltips, states, and ARIA labels',
    description: 'Override any subset of ChartMessages via i18n.messages. Switch languages or preview translated loading and empty states, then inspect the translated ARIA bar label and table headers below.',
    tag: 'mc-bar-chart',
    config: {
      autoSize: true, themeMode, animate: false,
      title: 'Quartalsumsatz und Kosten',
      margin: { top: 44, right: 24, bottom: 76, left: 60 },
      indexBy: 'quarter', keys: ['Revenue', 'Costs'],
      loading: false,
      data: messageSampleData,
      i18n: {
        locale: 'de-DE',
        timeZone: 'UTC',
        direction: 'ltr',
        messages: germanMessages
      }
    },
    presets: [
      {
        label: 'German (de-DE)',
        config: {
          title: 'Quartalsumsatz und Kosten',
          keys: ['Revenue', 'Costs'],
          loading: false,
          data: messageSampleData,
          i18n: { locale: 'de-DE', direction: 'ltr', messages: germanMessages }
        }
      },
      {
        label: 'Arabic (ar-EG)',
        config: {
          title: 'المبيعات والتكاليف',
          keys: ['المبيعات', 'التكاليف'],
          loading: false,
          data: arabicSampleData,
          i18n: { locale: 'ar-EG', direction: 'rtl', messages: arabicMessages }
        }
      },
      {
        label: 'Loading State',
        config: { loading: true }
      },
      {
        label: 'Empty State',
        config: { loading: false, data: [] }
      }
    ],
    inspect: (chart) => {
      const i18n = chart.resolveI18n();
      if (chart.chartState === 'loading') {
        return `Chart state: loading → "${chart.loadingText}"`;
      }
      if (chart.chartState === 'empty') {
        return `Chart state: empty → "${chart.emptyText}"`;
      }
      const firstBar = chart.shadowRoot?.querySelector('.mc-aria-item')?.getAttribute('aria-label') ?? '';
      return `First bar ARIA: ${firstBar}\nTable headers: ${i18n.message('tableSeries')} | ${i18n.message('tableCategory')} | ${i18n.message('tableValue')} | ${i18n.message('tableSummary')}`;
    }
  });

  const tabSpecs: readonly GuideTabSpec[] = [
    {
      id: 'overview',
      group: 'reference',
      label: 'Overview',
      cards: createOverviewCards()
    },
    {
      id: 'locale',
      group: 'use-cases',
      label: 'Locale',
      cards: [numbers.card, createLocaleReferenceCard()]
    },
    {
      id: 'timezone',
      group: 'use-cases',
      label: 'Timezone',
      cards: [dates.card, createTimezoneReferenceCard(instant)]
    },
    {
      id: 'direction',
      group: 'use-cases',
      label: 'Direction (RTL)',
      cards: [direction.card, createDirectionReferenceCard()]
    },
    {
      id: 'messages',
      group: 'use-cases',
      label: 'Messages',
      cards: [messages.card]
    }
  ];

  appendGuideTabs(container, {
    name: 'Internationalization',
    id: 'i18n',
    tabs: tabSpecs,
    legacyIds: {}
  });
  numbers.sync();
  dates.sync();
  direction.sync();
  messages.sync();
  return [numbers.chart, dates.chart, direction.chart, messages.chart];
}
