export interface ChartFeaturesConfig {
  /**
   * Enables viewport zoom, pan, brush, range slider, and customizable on-chart zoom controls.
   * Defaults to `false` so standalone chart bundles do not download the zoom controller unless enabled.
   */
  zoom?: boolean;
  /**
   * Enables customizable CSV data serialization and export (`chart.toCsv()`, `chart.exportCsv()`).
   * Defaults to `false` so standalone chart bundles do not download the CSV serializer unless enabled.
   */
  csvExport?: boolean;
  /**
   * Enables chart image export (`chart.exportSvg()`, `chart.exportPng()`, `chart.exportImage()`, `chart.toSvgString()`),
   * including Shadow DOM CSS inlining and hybrid WebGL2 + SVG compositing.
   * Defaults to `false` and is lazy-loaded only when enabled.
   */
  imageExport?: boolean;
  /**
   * Enables interactive item selection (single-select and multi-select) across all chart types.
   * Defaults to `false` so standalone chart bundles do not download the selection engine unless enabled.
   */
  selection?: boolean;
  /** Enables the loading and empty-state overlay. Defaults to `true`. */
  chartState?: boolean;
  /**
   * Enables the built-in chart and legend `<mc-tooltip>` overlay.
   * Defaults to `true`. Set to `false` to skip downloading and mounting the built-in tooltip while keeping tooltip events and `slot="tooltip"` active.
   */
  tooltip?: boolean;
  /**
   * Preloads the optional WebGL2 instanced renderer for high-density charts (such as scatter and heatmap).
   * Defaults to `false` so standalone chart bundles do not download WebGL shaders unless enabled or requested via `renderer: 'webgl' | 'auto'`.
   */
  webgl?: boolean;
}

export interface ChartBootstrapOptions {
  /**
   * Optional features to load at bootstrap. `chartState` and `tooltip` default to `true`.
   * Zoom, CSV export, item selection, and WebGL rendering default to `false`.
   */
  features?: ChartFeaturesConfig;
  /** Shorthand for `features.zoom` (default `false`). */
  zoom?: boolean;
  /** Shorthand for `features.csvExport` (default `false`). */
  csvExport?: boolean;
  /** Shorthand for `features.imageExport` (default `false`). */
  imageExport?: boolean;
  /** Shorthand for `features.selection` (default `false`). */
  selection?: boolean;
  /** Shorthand for `features.chartState` (default `true`). */
  chartState?: boolean;
  /** Shorthand for `features.tooltip` (default `true`). */
  tooltip?: boolean;
  /** Shorthand for `features.webgl` (default `false`). */
  webgl?: boolean;
}
