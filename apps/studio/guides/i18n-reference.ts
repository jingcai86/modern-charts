import { createChartI18n } from '../../../src/core/i18n';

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

export function createLocaleReferenceCard(): HTMLElement {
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

export function createTimezoneReferenceCard(instant: Date): HTMLElement {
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

export function createDirectionReferenceCard(): HTMLElement {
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
            <td>Flips text anchors, legend alignment, and tooltip direction while keeping chart data and scale order unchanged. Pair with <code>labels: [{ target: 'all', renderMode: 'foreignObject' }]</code> for complex BiDi scripts.</td>
            <td translate="no"><code>ar-EG</code>, <code>ar-SA</code>, <code>he-IL</code>, <code>fa-IR</code>, <code>ur-PK</code></td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
  return card;
}

export function createMessagesReferenceCard(): HTMLElement {
  const card = document.createElement('section');
  card.className = 'panel-card guide-section';
  card.innerHTML = `
    <h2 class="panel-title">Messages vs. Formatters &amp; Translatable Keys by Chart</h2>
    <p class="guide-prose">
      <strong>Formatters</strong> (<code>locale</code> and <code>timeZone</code>) format raw <em>values</em> automatically
      through the browser’s <code>Intl</code> APIs (turning <code>1234.56</code> into <code>1.234,56</code> or converting
      timestamps between timezones), but they never translate English words inside the chart UI.
      <strong>Messages</strong> (<code>i18n.messages</code>) provide partial <code>ChartMessages</code> text overrides for
      built-in labels, states, tooltips, controls, and screen-reader templates (using <code>{{name}}</code> placeholders).
      Translate your own chart <code>title</code>, series <code>keys</code>, and category labels in your application data.
    </p>
    <div class="guide-pillars-grid" style="margin-bottom:16px;">
      <div class="guide-pillar-card">
        <h3>Formatters (<code>locale</code> / <code>timeZone</code>)</h3>
        <p>Automatically format numbers, percentages, currencies, and dates via browser <code>Intl</code> without changing UI copy.</p>
      </div>
      <div class="guide-pillar-card">
        <h3>Messages (<code>i18n.messages</code>)</h3>
        <p>Translate built-in chart strings (states, tooltips, zoom/CSV buttons, legends, ARIA labels, and accessible table headers).</p>
      </div>
      <div class="guide-pillar-card">
        <h3>Your App Data</h3>
        <p>Chart <code>title</code>, series names, category names, axis titles, and units come from your own config and data.</p>
      </div>
    </div>

    <h3 style="margin:0 0 8px;font-size:0.95rem;">Shared Keys (All 16 Charts)</h3>
    <div class="guide-table-wrap" style="margin-bottom:18px;">
      <table class="guide-table">
        <thead>
          <tr>
            <th>Category</th>
            <th><code>ChartMessages</code> Keys</th>
            <th>Where Used</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>States &amp; Controls</strong></td>
            <td translate="no"><code>loading</code>, <code>empty</code>, <code>zoomIn</code>, <code>zoomOut</code>, <code>resetZoom</code>, <code>resetZoomLabel</code>, <code>toggleZoom</code>, <code>zoomOnLabel</code>, <code>zoomOffLabel</code>, <code>exportCsv</code>, <code>exportCsvLabel</code></td>
            <td>Loading/empty state overlay and viewport zoom / CSV toolbar buttons &amp; tooltips.</td>
          </tr>
          <tr>
            <td><strong>Legends, Tooltips &amp; Markers</strong></td>
            <td translate="no"><code>value</code>, <code>series</code>, <code>legend</code>, <code>legendItem</code> (<code>{{label}}</code>), <code>areaMarker</code>, <code>lineMarker</code>, <code>condition</code> (<code>{{condition}}</code>), <code>markerAnnotation</code> (<code>{{label}}</code>)</td>
            <td>Default tooltip value labels, legend ARIA labels, and marker/threshold annotations.</td>
          </tr>
          <tr>
            <td><strong>Landmarks &amp; Accessible Table</strong></td>
            <td translate="no"><code>chartTitle</code> (<code>{{chartType}}</code>), <code>chartDescription</code> (<code>{{chartType}}</code>), <code>chartDescriptionStatic</code> (<code>{{chartType}}</code>), <code>tableCaption</code>, <code>tableSeries</code>, <code>tableCategory</code>, <code>tableValue</code>, <code>tableSummary</code>, <code>ariaLabelValue</code>, <code>ariaRoleItem</code>, <code>ariaRoleSeries</code></td>
            <td>SVG <code>&lt;title&gt;</code>/<code>&lt;desc&gt;</code>, hidden <code>.mc-aria-table</code> headers, and fallback item ARIA roles/labels.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <h3 style="margin:0 0 8px;font-size:0.95rem;">Chart-Specific Translatable Keys</h3>
    <div class="guide-table-wrap">
      <table class="guide-table">
        <thead>
          <tr>
            <th>Chart</th>
            <th>Specific <code>ChartMessages</code> Keys</th>
            <th>What They Translate</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Bar</strong> (<code>&lt;mc-bar-chart&gt;</code>)</td>
            <td translate="no"><code>ariaBarCategory</code>, <code>ariaRoleBar</code>, <code>underThreshold</code>, <code>crossesThreshold</code></td>
            <td>Bar screen-reader template (<code>{{label}} in {{category}}: {{value}}</code>), role description (<code>bar</code>), and threshold badges.</td>
          </tr>
          <tr>
            <td><strong>Candlestick</strong> (<code>&lt;mc-candlestick-chart&gt;</code>)</td>
            <td translate="no"><code>ariaCandlestick</code>, <code>candlestickOpen</code>, <code>candlestickHigh</code>, <code>candlestickLow</code>, <code>candlestickClose</code>, <code>candlestickUp</code>, <code>candlestickDown</code>, <code>candlestickUpStrict</code>, <code>candlestickDownIncludingNeutral</code>, <code>candlestickNeutral</code>, <code>ariaRoleCandlestick</code>, <code>underThreshold</code>, <code>crossesThreshold</code></td>
            <td>OHLC candlestick screen-reader summary, <code>candlestick</code> role description, and threshold badges.</td>
          </tr>
          <tr>
            <td><strong>Line</strong> (<code>&lt;mc-line-chart&gt;</code>)</td>
            <td translate="no"><code>ariaPointCategory</code>, <code>ariaRolePoint</code>, <code>underThreshold</code></td>
            <td>Point screen-reader template (<code>{{label}}, {{category}}: {{value}}</code>), role description (<code>data point</code>), and threshold badge.</td>
          </tr>
          <tr>
            <td><strong>Pie</strong> (<code>&lt;mc-pie-chart&gt;</code>)</td>
            <td translate="no"><code>total</code>, <code>value</code>, <code>ariaArcPercentage</code>, <code>ariaRoleArc</code></td>
            <td>Donut center <code>Total</code> label, slice tooltip <code>Value</code>, arc percentage ARIA (<code>{{label}}: {{value}} ({{percentage}})</code>), and <code>pie slice</code> role.</td>
          </tr>
          <tr>
            <td><strong>Scatter</strong> (<code>&lt;mc-scatter-chart&gt;</code>)</td>
            <td translate="no"><code>x</code>, <code>y</code>, <code>size</code>, <code>ariaPointCategory</code>, <code>ariaRoleScatterNode</code></td>
            <td>Tooltip rows (<code>X</code>, <code>Y</code>, <code>Size</code>), point ARIA template, and <code>scatter point</code> role description.</td>
          </tr>
          <tr>
            <td><strong>Heatmap</strong> (<code>&lt;mc-heatmap-chart&gt;</code>)</td>
            <td translate="no"><code>value</code>, <code>ariaCellCategory</code>, <code>ariaRoleCell</code></td>
            <td>Cell &amp; color-legend tooltip <code>Value</code>, cell ARIA (<code>{{label}} ({{category}}): {{value}}</code>), and <code>heatmap cell</code> role.</td>
          </tr>
          <tr>
            <td><strong>Radar</strong> (<code>&lt;mc-radar-chart&gt;</code>)</td>
            <td translate="no"><code>ariaPointCategory</code>, <code>ariaRoleRadarPoint</code>, <code>ariaRoleRadarPolygon</code></td>
            <td>Radar point ARIA template, <code>radar point</code> role, and <code>radar series</code> role description.</td>
          </tr>
          <tr>
            <td><strong>Sunburst</strong> (<code>&lt;mc-sunburst-chart&gt;</code>)</td>
            <td translate="no"><code>root</code>, <code>value</code>, <code>ariaArcPercentage</code>, <code>ariaRoleSunburstArc</code></td>
            <td>Breadcrumb fallback (<code>Root</code>), arc tooltip <code>Value</code>, arc percentage ARIA, and <code>hierarchy arc</code> role.</td>
          </tr>
          <tr>
            <td><strong>Treemap</strong> (<code>&lt;mc-treemap-chart&gt;</code>)</td>
            <td translate="no"><code>root</code>, <code>value</code>, <code>ariaCellCategory</code>, <code>ariaRoleTreemapTile</code></td>
            <td>Breadcrumb fallback (<code>Root</code>), tile tooltip <code>Value</code>, cell ARIA template, and <code>treemap tile</code> role.</td>
          </tr>
          <tr>
            <td><strong>Tree</strong> (<code>&lt;mc-tree-chart&gt;</code>)</td>
            <td translate="no"><code>root</code>, <code>value</code>, <code>ariaLabelValue</code>, <code>ariaRoleTreeNode</code></td>
            <td>Root fallback (<code>Root</code>), node tooltip <code>Value</code>, node ARIA template, and <code>tree node</code> role.</td>
          </tr>
          <tr>
            <td><strong>Circle Packing</strong> (<code>&lt;mc-circle-packing-chart&gt;</code>)</td>
            <td translate="no"><code>root</code>, <code>value</code>, <code>circlePackingDepth</code>, <code>ariaArcPercentage</code>, <code>ariaRoleCirclePackingNode</code></td>
            <td>Breadcrumb fallback (<code>Root</code>), circle tooltip <code>Value</code>, hierarchy percentage ARIA, and <code>packed circle</code> role.</td>
          </tr>
          <tr>
            <td><strong>Sankey</strong> (<code>&lt;mc-sankey-chart&gt;</code>)</td>
            <td translate="no"><code>flow</code>, <code>totalFlow</code>, <code>ariaSankeyNode</code>, <code>ariaSankeyLink</code>, <code>ariaRoleSankeyNode</code>, <code>ariaRoleSankeyLink</code></td>
            <td>Link tooltip <code>Flow</code>, node tooltip <code>Total Flow</code>, node/link ARIA templates (<code>{{source}}</code> / <code>{{target}}</code>), and <code>flow node</code> / <code>flow link</code> roles.</td>
          </tr>
          <tr>
            <td><strong>Chord</strong> (<code>&lt;mc-chord-chart&gt;</code>)</td>
            <td translate="no"><code>flow</code>, <code>totalFlow</code>, <code>ariaSankeyNode</code>, <code>ariaSankeyLink</code>, <code>ariaRoleChordArc</code>, <code>ariaRoleChordRibbon</code></td>
            <td>Ribbon tooltip <code>Flow</code>, category arc tooltip <code>Total Flow</code>, category/flow ARIA templates, and <code>chord category</code> / <code>chord flow</code> roles.</td>
          </tr>
          <tr>
            <td><strong>Gauge</strong> (<code>&lt;mc-gauge-chart&gt;</code>)</td>
            <td translate="no"><code>gauge</code>, <code>gaugeMetric</code>, <code>value</code>, <code>ariaRoleGaugeArc</code></td>
            <td>Fallback metric title (<code>Gauge</code> / <code>Gauge Metric</code>), tooltip <code>Value</code>, and <code>gauge metric</code> role description.</td>
          </tr>
          <tr>
            <td><strong>Funnel</strong> (<code>&lt;mc-funnel-chart&gt;</code>)</td>
            <td translate="no"><code>value</code>, <code>ariaArcPercentage</code>, <code>ariaRoleFunnelStage</code></td>
            <td>Stage tooltip <code>Value</code>, conversion ARIA percentage template, and <code>funnel stage</code> role description.</td>
          </tr>
          <tr>
            <td><strong>Bump</strong> (<code>&lt;mc-bump-chart&gt;</code>)</td>
            <td translate="no"><code>ariaPointCategory</code>, <code>ariaRoleBumpPoint</code></td>
            <td>Rank point ARIA template (<code>{{label}}, {{category}}: {{value}}</code>) and <code>rank point</code> role description.</td>
          </tr>
          <tr>
            <td><strong>Box Plot</strong> (<code>&lt;mc-boxplot-chart&gt;</code>)</td>
            <td translate="no"><code>ariaBoxplotBox</code>, <code>ariaBoxplotOutlierCount</code>, <code>boxplotMin</code>, <code>boxplotQ1</code>, <code>boxplotMedian</code>, <code>boxplotQ3</code>, <code>boxplotMax</code>, <code>boxplotIqr</code>, <code>boxplotIqrBadge</code>, <code>boxplotOutliers</code>, <code>boxplotOutlier</code>, <code>boxplotOutlierTitle</code>, <code>boxplotOutlierLabel</code>, <code>boxplotOutlierValue</code>, <code>boxplotCategoryMedian</code>, <code>boxplotLowerWhisker</code>, <code>boxplotUpperWhisker</code>, <code>boxplotBelowLowerWhisker</code>, <code>boxplotAboveUpperWhisker</code>, <code>ariaRoleBoxplotBox</code>, <code>ariaRoleBoxplotOutlier</code>, <code>underThreshold</code>, <code>crossesThreshold</code></td>
            <td>Five-number distribution summary, <code>box plot</code> and <code>box plot outlier</code> role descriptions, and threshold badges.</td>
          </tr>
          <tr>
            <td><strong>Radial Bar</strong> (<code>&lt;mc-radial-bar-chart&gt;</code>)</td>
            <td translate="no"><code>ariaBarCategory</code>, <code>ariaRoleRadialBarArc</code></td>
            <td>Radial bar ARIA template (<code>{{label}} in {{category}}: {{value}}</code>) and <code>radial bar</code> role description.</td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
  return card;
}
