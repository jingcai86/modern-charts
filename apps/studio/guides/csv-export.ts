import type { MCBaseChart, ThemeModePreference } from '../../../src/index';
import { createFeatureGuideBootstrap } from './bootstrap-code';
import { appendCsvExportExamples } from './csv-export-examples';

export function renderCsvExportGuide(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  const mounted: MCBaseChart<any>[] = [];
  const bootstrap = createFeatureGuideBootstrap({ zoom: false, csvExport: true });

  // Intro & API Reference Table
  const intro = document.createElement('section');
  intro.className = 'panel-card guide-section';
  intro.innerHTML = `
    <h2 class="panel-title">Customizable CSV Data Export Across All 16 Chart Types</h2>
    <p class="guide-prose">
      Every chart component includes built-in RFC 4180 CSV serialization tailored to its data model
      (<code>chart.toCsv()</code>, <code>chart.exportCsv()</code>, and standalone <code>serializeChartCsv()</code>).
      To keep standalone chart downloads small, the CSV export feature defaults to <code>false</code> at bootstrap
      and is enabled via <code>registerModernCharts({ features: { csvExport: true } })</code> or per-chart
      <code>registerBarChart({ features: { csvExport: true } })</code> (see the
      <a href="#/guide/bootstrapping">🚀 Feature Bootstrapping &amp; Lazy Loading guide</a>).
      Both examples start with CSV export enabled. Edit the registration call in either example to change the feature for this page.
      Looking for visual SVG/PNG/WebGL2 snapshots instead? See <a href="#/guide/image-export">🖼️ Chart Image Export</a>.
    </p>
    <div class="guide-table-wrap" style="max-width:100%;overflow-x:auto;">
      <table class="guide-table">
        <thead>
          <tr>
            <th>Surface</th>
            <th>API / Option</th>
            <th>Behavior</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>CSV Export Methods</strong></td>
            <td><code>chart.exportCsv(options?)</code>, <code>chart.toCsv(options?)</code>, <code>serializeChartCsv()</code></td>
            <td>Serializes chart data to RFC 4180 CSV, emits cancelable composed <code>mc-export</code>, and downloads or delegates to a custom handler.</td>
          </tr>
          <tr>
            <td><strong>Columns &amp; Headers</strong></td>
            <td><code>csvExport.columns</code>, <code>csvExport.headers</code></td>
            <td>Select or reorder column keys/descriptors (<code>['quarter', 'Cloud']</code>) and rename headers via array or <code>{ key: 'Header' }</code> map.</td>
          </tr>
          <tr>
            <td><strong>Formatting &amp; Filename</strong></td>
            <td><code>csvExport.formatValue</code>, <code>csvExport.filename</code></td>
            <td>Format cell values with <code>(value, ctx, row) =&gt; ...</code> and customize the <code>.csv</code> filename string or callback.</td>
          </tr>
          <tr>
            <td><strong>Custom Serializer</strong></td>
            <td><code>csvExport.serializer</code> (or <code>serialize</code>)</td>
            <td>Supply a custom data serializer returning a full CSV string, an array of row objects, or a 2D cell array.</td>
          </tr>
          <tr>
            <td><strong>Custom Export Handler</strong></td>
            <td><code>csvExport.handler</code> (or <code>exportHandler</code> / <code>onExport</code>)</td>
            <td>Intercept the <code>CsvExportPayload</code> (<code>{ csv, filename, rows, columns, headers }</code>) for custom downloads, clipboard copy, or API uploads.</td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
  container.appendChild(intro);

  appendCsvExportExamples(container, themeMode, mounted, bootstrap);
  return mounted;
}
