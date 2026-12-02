import type { ActiveChartRenderer } from './webgl-renderer.types';

// ============================================================================
// Opt-in Lazy-Loaded Chart Image Export (Issue #181)
// ============================================================================

export type ImageExportFormat = 'svg' | 'png' | 'jpeg' | 'webp';

/**
 * Controls how `exportSvg()` behaves when the chart is currently rendering via WebGL2:
 * - `'embed'` (default): embeds a PNG snapshot of the WebGL2 canvas as an `<image>` layer
 *   underneath the crisp vector SVG chrome (axes, labels, legends, markers).
 * - `'svg-only'`: omits the WebGL2 raster layer and exports only the vector SVG chrome.
 */
export type ImageExportWebGLSvgMode = 'embed' | 'svg-only';

export interface ImageExportFilenameContext<TData = any> {
  chartType: string;
  title?: string;
  format: ImageExportFormat;
  data: TData;
}

export interface ImageExportPayload<TData = any> {
  format: ImageExportFormat;
  mimeType: string;
  filename: string;
  chartType: string;
  renderer: ActiveChartRenderer;
  width: number;
  height: number;
  scale: number;
  /** Serialized standalone SVG string (always populated when feature is enabled). */
  svg: string;
  /** Binary image Blob for downloads or uploads (`null` when feature is disabled or Blob unavailable). */
  blob: Blob | null;
  /** Data URL (`data:image/...`) suitable for `<img src>` previews. */
  dataUrl: string;
  data: TData;
}

export type ImageExportHandler<TData = any> = (
  payload: ImageExportPayload<TData>
) => boolean | void | Promise<boolean | void>;

export interface ImageExportOptions<TData = any> {
  /** Output image format. Defaults to `'png'` for `exportImage()`, `'svg'` for `exportSvg()`. */
  format?: ImageExportFormat;
  /** Pixel scale multiplier for raster exports (`png`, `jpeg`, `webp`). Defaults to `2`. */
  scale?: number;
  /** Alias for `scale`. */
  dpr?: number;
  /** Encoder quality (`0`–`1`) for lossy raster formats (`jpeg`, `webp`). Defaults to `0.92`. */
  quality?: number;
  /**
   * Background fill color for the exported image:
   * - `'theme'` (default): uses the chart's active resolved theme background.
   * - `'transparent'` or `null`: transparent background (ignored for `jpeg`, which falls back to theme/`#ffffff`).
   * - Any CSS color string (e.g. `'#ffffff'`, `'#0f172a'`).
   */
  background?: string | 'theme' | 'transparent' | null;
  /** Custom download filename (extension is appended automatically if omitted) or filename generator. */
  filename?: string | ((context: ImageExportFilenameContext<TData>) => string);
  /** Inline resolved Shadow DOM styles & CSS custom properties into the exported SVG. Default `true`. */
  includeStyles?: boolean;
  /** How `exportSvg()` handles active WebGL2 charts (`'embed'` | `'svg-only'`). Default `'embed'`. */
  webglSvgMode?: ImageExportWebGLSvgMode;
  /** Custom export handler invoked with `ImageExportPayload` instead of triggering a browser download. */
  handler?: ImageExportHandler<TData>;
  /** Alias for `handler`. */
  exportHandler?: ImageExportHandler<TData>;
  /** Alias for `handler`. */
  onExport?: ImageExportHandler<TData>;
  /** Whether export should trigger a browser download when no custom handler is supplied. Default `true`. */
  download?: boolean;
}
