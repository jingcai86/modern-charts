import {
  registerImageExporter,
  type ImageExportHostAdapter
} from './features';
import type {
  ImageExportFormat,
  ImageExportOptions,
  ImageExportPayload
} from './image-export.types';

export type {
  ImageExportFilenameContext,
  ImageExportFormat,
  ImageExportHandler,
  ImageExportOptions,
  ImageExportPayload,
  ImageExportWebGLSvgMode
} from './image-export.types';

const SVG_NS = 'http://www.w3.org/2000/svg';
const XLINK_NS = 'http://www.w3.org/1999/xlink';
const XHTML_NS = 'http://www.w3.org/1999/xhtml';

export const IMAGE_EXPORT_TAINTED_CANVAS_CODE =
  'MC_IMAGE_EXPORT_TAINTED_CANVAS';

const FORMAT_MIME_TYPES: Readonly<Record<ImageExportFormat, string>> = {
  svg: 'image/svg+xml;charset=utf-8',
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp'
};

const FORMAT_EXTENSIONS: Readonly<Record<ImageExportFormat, string>> = {
  svg: 'svg',
  png: 'png',
  jpeg: 'jpg',
  webp: 'webp'
};

export function resolveImageMimeType(format: ImageExportFormat): string {
  return FORMAT_MIME_TYPES[format] ?? FORMAT_MIME_TYPES.png;
}

export function normalizeImageFilename(
  rawFilename: string | undefined,
  chartType: string,
  format: ImageExportFormat,
  title?: string
): string {
  const ext = FORMAT_EXTENSIONS[format] ?? 'png';
  const trimmed = rawFilename?.trim();
  if (trimmed) {
    const extPattern =
      format === 'jpeg' ? /\.jpe?g$/i : new RegExp(`\\.${ext}$`, 'i');
    return extPattern.test(trimmed) ? trimmed : `${trimmed}.${ext}`;
  }
  const fallback = `${chartType || 'chart'}-chart`;
  const words = (title?.trim() || fallback).toLowerCase().match(/[a-z0-9]+/g);
  return `${words ? words.join('-') : fallback}.${ext}`;
}

function createTaintedCanvasError(cause?: unknown): Error {
  const error = new Error(
    'Chart image export failed due to a tainted canvas (SecurityError). ' +
      'Ensure external images inside <foreignObject> or custom layers set crossorigin="anonymous" ' +
      'and are served with Access-Control-Allow-Origin headers, or export with format: "svg".',
    cause !== undefined ? { cause } : undefined
  ) as Error & { code: string };
  error.name = 'SecurityError';
  error.code = IMAGE_EXPORT_TAINTED_CANVAS_CODE;
  return error;
}

function isSecurityTaintError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { name?: string; message?: string; code?: string };
  if (err.code === IMAGE_EXPORT_TAINTED_CANVAS_CODE) return true;
  if (err.name === 'SecurityError') return true;
  const msg = (err.message ?? '').toLowerCase();
  return msg.includes('tainted') || msg.includes('insecure');
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function resolveLogicalSize(adapter: ImageExportHostAdapter): {
  width: number;
  height: number;
} {
  const svg = adapter.svg;
  const vb = svg?.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number);
  if (
    vb &&
    vb.length === 4 &&
    Number.isFinite(vb[2]) &&
    vb[2] > 0 &&
    Number.isFinite(vb[3]) &&
    vb[3] > 0
  ) {
    return { width: vb[2], height: vb[3] };
  }

  const attrW = Number(svg?.getAttribute('width'));
  const attrH = Number(svg?.getAttribute('height'));
  if (Number.isFinite(attrW) && attrW > 0 && Number.isFinite(attrH) && attrH > 0) {
    return { width: attrW, height: attrH };
  }

  if (adapter.dims.width > 0 && adapter.dims.height > 0) {
    return { width: adapter.dims.width, height: adapter.dims.height };
  }

  const rect = svg?.getBoundingClientRect?.();
  if (rect && rect.width > 0 && rect.height > 0) {
    return { width: Math.round(rect.width), height: Math.round(rect.height) };
  }

  return { width: 600, height: 360 };
}

function resolveBackgroundColor(
  adapter: ImageExportHostAdapter,
  format: ImageExportFormat,
  option: ImageExportOptions['background']
): string | null {
  let bg: string | null;
  if (option === null || option === 'transparent') {
    bg = null;
  } else if (option === undefined || option === 'theme') {
    const themeBg = adapter.theme.background?.trim();
    bg =
      themeBg && themeBg !== 'transparent' && themeBg !== 'none'
        ? themeBg
        : null;
  } else {
    const trimmed = option.trim();
    bg = trimmed && trimmed !== 'transparent' ? trimmed : null;
  }

  // JPEG has no alpha channel; avoid black opaque output when background is transparent.
  if (format === 'jpeg' && !bg) {
    const themeBg = adapter.theme.background?.trim();
    return themeBg && themeBg !== 'transparent' ? themeBg : '#ffffff';
  }
  return bg;
}

function resolveCanvasDestBox(
  adapter: ImageExportHostAdapter,
  logicalW: number,
  logicalH: number
): { x: number; y: number; width: number; height: number } {
  const svgRect = adapter.svg?.getBoundingClientRect?.();
  const canvasRect = adapter.webglCanvas?.getBoundingClientRect?.();
  if (
    svgRect &&
    canvasRect &&
    svgRect.width > 0 &&
    svgRect.height > 0 &&
    canvasRect.width > 0 &&
    canvasRect.height > 0
  ) {
    const scale = Math.min(
      svgRect.width / logicalW,
      svgRect.height / logicalH
    );
    const contentW = logicalW * scale;
    const contentH = logicalH * scale;
    const contentLeft = svgRect.left + (svgRect.width - contentW) / 2;
    const contentTop = svgRect.top + (svgRect.height - contentH) / 2;
    const x = (canvasRect.left - contentLeft) / scale;
    const y = (canvasRect.top - contentTop) / scale;
    const width = canvasRect.width / scale;
    const height = canvasRect.height / scale;
    if (
      Number.isFinite(x) &&
      Number.isFinite(y) &&
      Number.isFinite(width) &&
      width > 0 &&
      Number.isFinite(height) &&
      height > 0
    ) {
      return { x, y, width, height };
    }
  }
  return { x: 0, y: 0, width: logicalW, height: logicalH };
}

function buildInlinedStyleText(adapter: ImageExportHostAdapter): string {
  const computed =
    typeof getComputedStyle === 'function'
      ? getComputedStyle(adapter.container ?? adapter.host)
      : null;

  const fontFamily =
    computed?.getPropertyValue('--_mc-font')?.trim() ||
    computed?.fontFamily?.trim() ||
    adapter.theme.fontFamily ||
    'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

  const textColor =
    computed?.getPropertyValue('--_mc-text')?.trim() ||
    adapter.theme.textColor ||
    '#1e293b';

  const focusColor =
    computed?.getPropertyValue('--_mc-focus-ring')?.trim() || '#38bdf8';

  const baseRules = [
    `svg { font-family: ${fontFamily}; color: ${textColor}; --_mc-font: ${fontFamily}; --_mc-text: ${textColor}; --_mc-focus-ring: ${focusColor}; }`,
    '.mc-chart-svg[data-has-selection="true"] [data-selectable="true"]:not([data-selected="true"]) { opacity: 0.36; }',
    '.mc-chart-svg[data-has-selection="true"] [data-selectable="true"][data-selected="true"] { opacity: 1; }',
    '.visually-hidden { display: none; }'
  ];

  const shadowStyles: string[] = [];
  const styleNodes = adapter.shadowRoot?.querySelectorAll('style') ?? [];
  for (const node of styleNodes) {
    const raw = node.textContent?.trim();
    if (!raw) continue;
    // Strip @starting-style blocks and custom :state(...) pseudo-classes that standalone XML SVG engines ignore.
    const sanitized = raw
      .replace(/@starting-style\s*\{[\s\S]*?\}\s*\}/g, '')
      .replace(/:host\([^)]*\)/g, 'svg')
      .replace(/:host\b/g, 'svg')
      .replace(/--_mc-font/g, '--mc-export-font')
      .trim();
    if (sanitized) {
      shadowStyles.push(
        sanitized.replace(/var\(--mc-export-font[^)]*\)/g, fontFamily)
      );
    }
  }

  return [...baseRules, ...shadowStyles].join('\n');
}

function ensureForeignObjectNamespaces(root: SVGSVGElement): void {
  const foreignObjects = root.querySelectorAll('foreignObject');
  for (const fo of foreignObjects) {
    for (const child of Array.from(fo.children)) {
      if (!child.getAttribute('xmlns')) {
        child.setAttribute('xmlns', XHTML_NS);
      }
    }
  }
}

function snapshotWebGLCanvas(adapter: ImageExportHostAdapter): string | null {
  const canvas = adapter.webglCanvas;
  if (
    adapter.activeRenderer !== 'webgl' ||
    !canvas ||
    canvas.hidden ||
    canvas.width <= 0 ||
    canvas.height <= 0
  ) {
    return null;
  }
  adapter.redrawWebGL?.();
  try {
    return canvas.toDataURL('image/png');
  } catch (error) {
    if (isSecurityTaintError(error)) {
      throw createTaintedCanvasError(error);
    }
    throw error;
  }
}

function serializeSvgInternal(
  adapter: ImageExportHostAdapter,
  options: ImageExportOptions,
  internal: {
    embedWebGL: boolean;
    background: string | null;
    width: number;
    height: number;
  }
): string {
  const sourceSvg = adapter.svg;
  if (!sourceSvg) return '';

  const clone = sourceSvg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', SVG_NS);
  clone.setAttribute('xmlns:xlink', XLINK_NS);
  clone.setAttribute('width', String(internal.width));
  clone.setAttribute('height', String(internal.height));
  clone.setAttribute('viewBox', `0 0 ${internal.width} ${internal.height}`);
  clone.style.background = 'transparent';

  const dir =
    adapter.container?.getAttribute('dir') ??
    adapter.host.getAttribute('dir') ??
    adapter.i18n?.direction;
  if (dir) clone.setAttribute('dir', dir);

  const lang =
    adapter.container?.getAttribute('lang') ??
    adapter.host.getAttribute('lang') ??
    adapter.i18n?.locale;
  if (lang) clone.setAttribute('lang', lang);

  // Strip screen-reader-only helper nodes from visual export if any exist inside SVG.
  for (const hidden of Array.from(clone.querySelectorAll('.visually-hidden'))) {
    hidden.remove();
  }

  ensureForeignObjectNamespaces(clone);

  const firstChild = clone.firstChild;

  if (options.includeStyles !== false) {
    const styleEl = document.createElementNS(SVG_NS, 'style');
    styleEl.setAttribute('type', 'text/css');
    styleEl.textContent = buildInlinedStyleText(adapter);
    clone.insertBefore(styleEl, firstChild);
  }

  if (internal.background) {
    const bgRect = document.createElementNS(SVG_NS, 'rect');
    bgRect.setAttribute('class', 'mc-export-bg');
    bgRect.setAttribute('x', '0');
    bgRect.setAttribute('y', '0');
    bgRect.setAttribute('width', String(internal.width));
    bgRect.setAttribute('height', String(internal.height));
    bgRect.setAttribute('fill', internal.background);
    clone.insertBefore(bgRect, firstChild);
  }

  if (
    internal.embedWebGL &&
    adapter.activeRenderer === 'webgl' &&
    options.webglSvgMode !== 'svg-only'
  ) {
    const canvasDataUrl = snapshotWebGLCanvas(adapter);
    if (canvasDataUrl) {
      const box = resolveCanvasDestBox(adapter, internal.width, internal.height);
      const imageEl = document.createElementNS(SVG_NS, 'image');
      imageEl.setAttribute('class', 'mc-export-webgl-layer');
      imageEl.setAttribute('x', String(box.x));
      imageEl.setAttribute('y', String(box.y));
      imageEl.setAttribute('width', String(box.width));
      imageEl.setAttribute('height', String(box.height));
      imageEl.setAttribute('preserveAspectRatio', 'none');
      imageEl.setAttribute('href', canvasDataUrl);
      imageEl.setAttributeNS(XLINK_NS, 'xlink:href', canvasDataUrl);
      clone.insertBefore(imageEl, firstChild);
    }
  }

  if (typeof XMLSerializer !== 'undefined') {
    return new XMLSerializer().serializeToString(clone);
  }
  return clone.outerHTML;
}

function encodeSvgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function loadSvgImage(svg: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    let objectUrl: string | null = null;
    const cleanup = () => {
      if (objectUrl && typeof URL?.revokeObjectURL === 'function') {
        URL.revokeObjectURL(objectUrl);
        objectUrl = null;
      }
    };
    img.onload = () => {
      cleanup();
      resolve(img);
    };
    img.onerror = () => {
      cleanup();
      reject(
        new Error(
          'Unable to rasterize chart SVG into an image. Check custom <foreignObject> content or export as SVG.'
        )
      );
    };

    if (
      typeof Blob !== 'undefined' &&
      typeof URL?.createObjectURL === 'function'
    ) {
      try {
        const blob = new Blob([svg], { type: FORMAT_MIME_TYPES.svg });
        objectUrl = URL.createObjectURL(blob);
        img.src = objectUrl;
        return;
      } catch {
        objectUrl = null;
      }
    }
    img.src = encodeSvgDataUrl(svg);
  });
}

function canvasToBlobAndDataUrl(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<{ blob: Blob | null; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    let dataUrl = '';
    try {
      dataUrl = canvas.toDataURL(mimeType, quality);
    } catch (error) {
      reject(
        isSecurityTaintError(error) ? createTaintedCanvasError(error) : error
      );
      return;
    }

    if (typeof canvas.toBlob !== 'function') {
      resolve({ blob: null, dataUrl });
      return;
    }

    try {
      canvas.toBlob(
        (blob) => {
          resolve({ blob, dataUrl });
        },
        mimeType,
        quality
      );
    } catch (error) {
      reject(
        isSecurityTaintError(error) ? createTaintedCanvasError(error) : error
      );
    }
  });
}

export function serializeChartSvg(
  adapter: ImageExportHostAdapter,
  options: ImageExportOptions = {}
): string {
  const format = options.format ?? 'svg';
  const { width, height } = resolveLogicalSize(adapter);
  const background = resolveBackgroundColor(adapter, format, options.background);
  return serializeSvgInternal(adapter, options, {
    embedWebGL: true,
    background,
    width,
    height
  });
}

export async function exportChartImage<TData = any>(
  adapter: ImageExportHostAdapter<TData>,
  options: ImageExportOptions<TData> = {}
): Promise<ImageExportPayload<TData>> {
  const format: ImageExportFormat = options.format ?? 'png';
  const mimeType = resolveImageMimeType(format);
  const { width, height } = resolveLogicalSize(adapter);
  const requestedScale = options.scale ?? options.dpr;
  const scale =
    format === 'svg'
      ? 1
      : clamp(
          requestedScale !== undefined && Number.isFinite(requestedScale)
            ? requestedScale
            : 2,
          0.5,
          4
        );
  const quality = clamp(
    options.quality !== undefined && Number.isFinite(options.quality)
      ? options.quality
      : 0.92,
    0,
    1
  );
  const background = resolveBackgroundColor(adapter, format, options.background);

  const rawFilename =
    typeof options.filename === 'function'
      ? options.filename({
          chartType: adapter.chartType,
          title: adapter.title,
          format,
          data: adapter.data
        })
      : options.filename;
  const filename = normalizeImageFilename(
    rawFilename,
    adapter.chartType,
    format,
    adapter.title
  );

  if (format === 'svg') {
    const svg = serializeSvgInternal(adapter, options, {
      embedWebGL: true,
      background,
      width,
      height
    });
    const blob =
      typeof Blob !== 'undefined'
        ? new Blob([svg], { type: mimeType })
        : null;
    const dataUrl = svg ? encodeSvgDataUrl(svg) : '';
    return {
      format,
      mimeType,
      filename,
      chartType: adapter.chartType,
      renderer: adapter.activeRenderer,
      width,
      height,
      scale: 1,
      svg,
      blob,
      dataUrl,
      data: adapter.data
    };
  }

  // Raster export ('png' | 'jpeg' | 'webp'):
  // 1. Background fill
  // 2. WebGL2 canvas layer (when activeRenderer === 'webgl')
  // 3. Vector SVG chrome composited cleanly on top
  const svgChrome = serializeSvgInternal(adapter, options, {
    embedWebGL: false,
    background: null,
    width,
    height
  });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to acquire 2D canvas context for chart image export.');
  }

  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  const webglCanvas = adapter.webglCanvas;
  if (
    adapter.activeRenderer === 'webgl' &&
    webglCanvas &&
    !webglCanvas.hidden &&
    webglCanvas.width > 0 &&
    webglCanvas.height > 0
  ) {
    adapter.redrawWebGL?.();
    const box = resolveCanvasDestBox(adapter, width, height);
    try {
      ctx.drawImage(
        webglCanvas,
        box.x * scale,
        box.y * scale,
        box.width * scale,
        box.height * scale
      );
    } catch (error) {
      if (isSecurityTaintError(error)) {
        throw createTaintedCanvasError(error);
      }
      throw error;
    }
  }

  if (svgChrome) {
    const svgImg = await loadSvgImage(svgChrome);
    try {
      ctx.drawImage(svgImg, 0, 0, canvas.width, canvas.height);
    } catch (error) {
      if (isSecurityTaintError(error)) {
        throw createTaintedCanvasError(error);
      }
      throw error;
    }
  }

  const { blob, dataUrl } = await canvasToBlobAndDataUrl(
    canvas,
    mimeType,
    quality
  );

  return {
    format,
    mimeType,
    filename,
    chartType: adapter.chartType,
    renderer: adapter.activeRenderer,
    width,
    height,
    scale,
    svg: svgChrome,
    blob,
    dataUrl,
    data: adapter.data
  };
}

export function downloadChartImage(payload: ImageExportPayload<any>): boolean {
  if (typeof document === 'undefined') return false;
  if (!payload.blob && !payload.dataUrl) return false;

  const link = document.createElement('a');
  let objectUrl: string | null = null;
  if (payload.blob && typeof URL?.createObjectURL === 'function') {
    objectUrl = URL.createObjectURL(payload.blob);
    link.href = objectUrl;
  } else {
    link.href = payload.dataUrl;
  }
  link.download = payload.filename || `chart.${FORMAT_EXTENSIONS[payload.format] ?? 'png'}`;
  link.style.display = 'none';
  document.body?.appendChild(link);
  link.click();
  link.remove();

  if (objectUrl && typeof URL?.revokeObjectURL === 'function') {
    const urlToRevoke = objectUrl;
    setTimeout(() => URL.revokeObjectURL(urlToRevoke), 100);
  }
  return true;
}

registerImageExporter({
  serializeSvg: serializeChartSvg,
  exportChart: exportChartImage,
  download: downloadChartImage
});
