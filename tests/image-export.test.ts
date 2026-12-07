import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  configureChartFeatures,
  getChartFeatures,
  isChartFeatureEnabled,
  registerModernCharts,
  type ImageExportPayload,
  type MCBaseChart
} from '../src/index';
import { registerBarChart } from '../src/entries/bar';
import { registerLineChart } from '../src/entries/line';
import { registerPieChart } from '../src/entries/pie';
import { registerHeatmapChart } from '../src/entries/heatmap';
import { registerRadarChart } from '../src/entries/radar';
import { registerSunburstChart } from '../src/entries/sunburst';
import { registerSankeyChart } from '../src/entries/sankey';
import { registerScatterChart } from '../src/entries/scatter';
import { registerTreemapChart } from '../src/entries/treemap';
import { registerGaugeChart } from '../src/entries/gauge';
import { registerWebGLRenderer } from '../src/entries/webgl';
import { getSharedWebGLContextPool } from '../src/core/webgl-context-pool';
import {
  IMAGE_EXPORT_TAINTED_CANVAS_CODE,
  downloadChartImage,
  exportChartImage,
  normalizeImageFilename,
  resolveImageMimeType,
  serializeChartSvg
} from '../src/core/image-export';
import type { ImageExportHostAdapter } from '../src/core/features';
import {
  SAMPLE_BAR_DATA,
  SAMPLE_GAUGE_DATA,
  SAMPLE_HEATMAP_DATA,
  SAMPLE_LINE_DATA,
  SAMPLE_PIE_DATA,
  SAMPLE_RADAR_DATA,
  SAMPLE_SANKEY_DATA,
  SAMPLE_SCATTER_DATA,
  SAMPLE_SUNBURST_DATA
} from '../apps/testbed/fixtures/sample-data';
import { createMockWebGL2Capture } from './helpers/renderer-harness';

interface MockCanvas2DRecorder {
  fillRectCalls: Array<{ fillStyle: string; x: number; y: number; w: number; h: number }>;
  drawImageCalls: Array<{ source: unknown; dx: number; dy: number; dw: number; dh: number }>;
  toDataURLCalls: Array<{ mimeType?: string; quality?: number }>;
  toBlobCalls: Array<{ mimeType?: string; quality?: number }>;
  createdCanvases: Array<{ width: number; height: number }>;
}

function installMockRasterPipeline(options?: {
  taintOnToDataURL?: boolean;
  taintOnDrawImage?: boolean;
  webglMock?: ReturnType<typeof createMockWebGL2Capture>;
}): MockCanvas2DRecorder {
  const recorder: MockCanvas2DRecorder = {
    fillRectCalls: [],
    drawImageCalls: [],
    toDataURLCalls: [],
    toBlobCalls: [],
    createdCanvases: []
  };

  // Mock global Image to synchronously fire onload in jsdom/happy-dom
  class MockImage {
    decoding = 'async';
    onload: (() => void) | null = null;
    onerror: ((err: unknown) => void) | null = null;
    #src = '';
    get src(): string {
      return this.#src;
    }
    set src(val: string) {
      this.#src = val;
      queueMicrotask(() => this.onload?.());
    }
  }
  vi.stubGlobal('Image', MockImage);

  // Mock URL.createObjectURL / revokeObjectURL if missing
  if (typeof URL.createObjectURL !== 'function') {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-image-url');
  } else {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-image-url');
  }
  if (typeof URL.revokeObjectURL !== 'function') {
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  } else {
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  }

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    function (this: HTMLCanvasElement, kind: string): any {
      if (kind === 'webgl2' && options?.webglMock) {
        return options.webglMock.gl;
      }
      if (kind === '2d') {
        const canvas = this;
        const ctx = {
          fillStyle: '',
          clearRect: vi.fn(),
          fillRect(x: number, y: number, w: number, h: number) {
            recorder.fillRectCalls.push({
              fillStyle: String(ctx.fillStyle),
              x,
              y,
              w,
              h
            });
          },
          drawImage(source: unknown, dx: number, dy: number, dw: number, dh: number) {
            if (options?.taintOnDrawImage) {
              const err = new Error('The canvas has been tainted by cross-origin data.');
              err.name = 'SecurityError';
              throw err;
            }
            // Only record draws on the offscreen export canvas (not the WebGL pool display canvas)
            if (!canvas.classList.contains('mc-chart-webgl')) {
              recorder.drawImageCalls.push({ source, dx, dy, dw, dh });
            }
          }
        };
        if (!canvas.classList.contains('mc-chart-webgl')) {
          recorder.createdCanvases.push(canvas);
        }
        return ctx;
      }
      return null;
    }
  );

  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(
    function (this: HTMLCanvasElement, mimeType?: string, quality?: number): string {
      if (
        options?.taintOnToDataURL &&
        !this.classList.contains('mc-chart-webgl')
      ) {
        const err = new Error('Tainted canvases may not be exported.');
        err.name = 'SecurityError';
        throw err;
      }
      recorder.toDataURLCalls.push({ mimeType, quality });
      const effectiveMime = mimeType || 'image/png';
      return `data:${effectiveMime};base64,MOCK_IMAGE_DATA`;
    }
  );

  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(
    function (
      this: HTMLCanvasElement,
      callback: BlobCallback,
      mimeType?: string,
      quality?: number
    ): void {
      recorder.toBlobCalls.push({ mimeType, quality });
      callback(new Blob(['mock-bytes'], { type: mimeType || 'image/png' }));
    }
  );

  return recorder;
}

beforeAll(async () => {
  await registerModernCharts();
});

afterEach(async () => {
  document.body.replaceChildren();
  getSharedWebGLContextPool().reset();
  await configureChartFeatures({
    features: { imageExport: false, zoom: false, webgl: false }
  });
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Opt-in lazy-loaded imageExport feature gating (default false across all charts)', () => {
  it('defaults imageExport to false across registerModernCharts() and all 10 per-chart registrars, and skips export when disabled', async () => {
    await configureChartFeatures({ features: { imageExport: false } });
    expect(isChartFeatureEnabled('imageExport')).toBe(false);
    expect(getChartFeatures().imageExport).toBe(false);

    await registerModernCharts();
    const registrars = [
      registerBarChart,
      registerLineChart,
      registerPieChart,
      registerHeatmapChart,
      registerRadarChart,
      registerSunburstChart,
      registerSankeyChart,
      registerScatterChart,
      registerTreemapChart,
      registerGaugeChart
    ];
    for (const registerFn of registrars) {
      await registerFn();
      expect(isChartFeatureEnabled('imageExport')).toBe(false);
    }

    const bar = document.createElement('mc-bar-chart') as MCBaseChart<any>;
    bar.config = {
      width: 480,
      height: 280,
      animate: false,
      indexBy: 'quarter',
      keys: ['Cloud'],
      data: SAMPLE_BAR_DATA
    };
    document.body.appendChild(bar);

    const exportEvents: Event[] = [];
    bar.addEventListener('mc-image-export', (e) => exportEvents.push(e));

    expect(bar.isFeatureEnabled('imageExport')).toBe(false);
    expect(bar.toSvgString()).toBe('');

    const disabledSvg = await bar.exportSvg();
    expect(disabledSvg.svg).toBe('');
    expect(disabledSvg.blob).toBeNull();
    expect(disabledSvg.dataUrl).toBe('');
    expect(disabledSvg.filename).toBe('');
    expect(exportEvents).toHaveLength(0);

    const disabledPng = await bar.exportPng();
    expect(disabledPng.blob).toBeNull();
    expect(disabledPng.dataUrl).toBe('');
    expect(exportEvents).toHaveLength(0);

    // Enable via per-chart bootstrapper
    await registerBarChart({ features: { imageExport: true } });
    expect(isChartFeatureEnabled('imageExport')).toBe(true);
    expect(bar.isFeatureEnabled('imageExport')).toBe(true);
    expect(bar.toSvgString()).toContain('<svg');

    // Disabling at runtime turns off image export cleanly
    await registerBarChart({ features: { imageExport: false } });
    expect(bar.isFeatureEnabled('imageExport')).toBe(false);
    expect(bar.toSvgString()).toBe('');
  });
});

describe('Phase 1: Core SVG image export across all 10 charts, themes, RTL, foreignObject, and events', () => {
  it('exports standalone SVG with inlined styles & background across all 10 chart types', async () => {
    await registerModernCharts({ features: { imageExport: true } });

    const cases: Array<{ tag: string; config: Record<string, any>; expectedToken: string }> = [
      {
        tag: 'mc-bar-chart',
        config: {
          title: 'Quarterly Revenue',
          indexBy: 'quarter',
          keys: ['Cloud', 'Edge'],
          data: SAMPLE_BAR_DATA
        },
        expectedToken: 'mc-bar-rect'
      },
      {
        tag: 'mc-line-chart',
        config: { title: 'Latency Trend', data: SAMPLE_LINE_DATA },
        expectedToken: 'mc-line'
      },
      {
        tag: 'mc-pie-chart',
        config: { title: 'Market Share', data: SAMPLE_PIE_DATA },
        expectedToken: 'mc-pie'
      },
      {
        tag: 'mc-heatmap-chart',
        config: { title: 'Traffic Matrix', data: SAMPLE_HEATMAP_DATA },
        expectedToken: 'mc-heatmap'
      },
      {
        tag: 'mc-radar-chart',
        config: {
          title: 'Skill Matrix',
          indexBy: 'metric',
          keys: ['Model A', 'Model B'],
          data: SAMPLE_RADAR_DATA
        },
        expectedToken: 'mc-radar'
      },
      {
        tag: 'mc-sunburst-chart',
        config: { title: 'Org Breakdown', data: SAMPLE_SUNBURST_DATA },
        expectedToken: 'path'
      },
      {
        tag: 'mc-sankey-chart',
        config: { title: 'Funnel Flow', data: SAMPLE_SANKEY_DATA },
        expectedToken: 'mc-sankey'
      },
      {
        tag: 'mc-scatter-chart',
        config: { title: 'Clusters', data: SAMPLE_SCATTER_DATA },
        expectedToken: 'mc-scatter'
      },
      {
        tag: 'mc-treemap-chart',
        config: { title: 'Disk Usage', data: SAMPLE_SUNBURST_DATA },
        expectedToken: 'rect'
      },
      {
        tag: 'mc-gauge-chart',
        config: { title: 'CPU Load', data: SAMPLE_GAUGE_DATA },
        expectedToken: 'path'
      }
    ];

    for (const c of cases) {
      const chart = document.createElement(c.tag) as MCBaseChart<any>;
      chart.config = {
        width: 520,
        height: 320,
        animate: false,
        themeMode: 'dark',
        ...c.config
      };
      document.body.appendChild(chart);

      const payload = await chart.exportSvg({ download: false });
      expect(payload.format).toBe('svg');
      expect(payload.mimeType).toBe('image/svg+xml;charset=utf-8');
      expect(payload.renderer).toBe('svg');
      expect(payload.width).toBe(520);
      expect(payload.height).toBe(320);
      expect(payload.scale).toBe(1);
      expect(payload.filename).toMatch(/\.svg$/);
      expect(payload.svg).toContain('xmlns="http://www.w3.org/2000/svg"');
      expect(payload.svg).toContain('viewBox="0 0 520 320"');
      expect(payload.svg).toContain('<style');
      expect(payload.svg).toContain('mc-export-bg');
      expect(payload.svg).toContain(c.expectedToken);
      expect(payload.dataUrl.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true);
      expect(payload.blob).toBeInstanceOf(Blob);
      chart.remove();
    }
  });

  it('supports transparent & custom backgrounds, RTL/i18n attributes, foreignObject XHTML namespaces, and filename normalization', async () => {
    await registerBarChart({ features: { imageExport: true } });

    const bar = document.createElement('mc-bar-chart') as MCBaseChart<any>;
    bar.config = {
      width: 500,
      height: 300,
      animate: false,
      themeMode: 'light',
      title: 'Sales Q1 / 2026',
      indexBy: 'quarter',
      keys: ['Cloud'],
      data: SAMPLE_BAR_DATA,
      i18n: { locale: 'ar-EG', direction: 'rtl' },
      layers: [
        'grid',
        'axes',
        'bars',
        {
          name: 'badge-overlay',
          render: (ctx) => {
            const fo = document.createElementNS('http://www.w3.org/2000/svg', 'foreignObject');
            fo.setAttribute('x', '10');
            fo.setAttribute('y', '10');
            fo.setAttribute('width', '120');
            fo.setAttribute('height', '32');
            const badge = document.createElement('div');
            badge.textContent = 'Top Quarter';
            fo.appendChild(badge);
            return fo;
          }
        }
      ]
    };
    document.body.appendChild(bar);

    const transparent = await bar.exportSvg({
      background: 'transparent',
      includeStyles: false,
      download: false
    });
    expect(transparent.svg).not.toContain('mc-export-bg');
    expect(transparent.svg).not.toContain('<style');
    expect(transparent.svg).toContain('dir="rtl"');
    expect(transparent.svg).toContain('lang="ar-EG"');
    expect(transparent.svg).toContain('xmlns="http://www.w3.org/1999/xhtml"');
    expect(transparent.filename).toBe('sales-q1-2026.svg');

    const tinted = await bar.exportSvg({
      background: '#fef3c7',
      filename: ({ chartType, format }) => `custom-${chartType}.${format}`,
      download: false
    });
    expect(tinted.svg).toContain('fill="#fef3c7"');
    expect(tinted.filename).toBe('custom-bar.svg');

    expect(normalizeImageFilename('report', 'bar', 'jpeg')).toBe('report.jpg');
    expect(normalizeImageFilename('report.jpeg', 'bar', 'jpeg')).toBe('report.jpeg');
    expect(normalizeImageFilename('snapshot', 'line', 'webp')).toBe('snapshot.webp');
  });

  it('dispatches cancelable mc-image-export event and supports custom handler / onExport interception', async () => {
    await registerBarChart({ features: { imageExport: true } });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const bar = document.createElement('mc-bar-chart') as MCBaseChart<any>;
    bar.config = {
      width: 480,
      height: 280,
      animate: false,
      indexBy: 'quarter',
      keys: ['Cloud'],
      data: SAMPLE_BAR_DATA
    };
    document.body.appendChild(bar);

    // 1. Cancelable event prevents default browser download
    bar.addEventListener(
      'mc-image-export',
      (event) => {
        event.preventDefault();
      },
      { once: true }
    );
    const canceled = await bar.exportSvg();
    expect(canceled.svg).toContain('<svg');
    expect(clickSpy).not.toHaveBeenCalled();

    // 2. Custom handler intercepts download unless it returns true with download: true
    const captured: ImageExportPayload[] = [];
    await bar.exportSvg({
      handler: (payload) => {
        captured.push(payload);
      }
    });
    expect(captured).toHaveLength(1);
    expect(clickSpy).not.toHaveBeenCalled();

    // 3. Returning true from handler + download: true proceeds with browser download
    await bar.exportSvg({
      download: true,
      onExport: () => true
    });
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });
});

describe('Phase 1: Raster export (PNG / JPEG / WebP) & CORS tainted canvas error handling', () => {
  it('rasterizes PNG/JPEG/WebP at configurable scale/dpr and quality, filling JPEG background even when transparent is passed', async () => {
    await registerBarChart({ features: { imageExport: true } });
    const recorder = installMockRasterPipeline();

    const bar = document.createElement('mc-bar-chart') as MCBaseChart<any>;
    bar.config = {
      width: 500,
      height: 300,
      animate: false,
      themeMode: 'dark',
      indexBy: 'quarter',
      keys: ['Cloud'],
      data: SAMPLE_BAR_DATA
    };
    document.body.appendChild(bar);

    const png = await bar.exportPng({ scale: 3, download: false });
    expect(png.format).toBe('png');
    expect(png.mimeType).toBe('image/png');
    expect(png.width).toBe(500);
    expect(png.height).toBe(300);
    expect(png.scale).toBe(3);
    expect(png.dataUrl).toBe('data:image/png;base64,MOCK_IMAGE_DATA');
    expect(png.blob).toBeInstanceOf(Blob);
    expect(recorder.createdCanvases[0].width).toBe(1500);
    expect(recorder.createdCanvases[0].height).toBe(900);
    expect(recorder.fillRectCalls).toHaveLength(1);
    expect(recorder.drawImageCalls).toHaveLength(1);

    const jpg = await bar.exportImage({
      format: 'jpeg',
      dpr: 1.5,
      quality: 0.85,
      background: 'transparent',
      download: false
    });
    expect(jpg.format).toBe('jpeg');
    expect(jpg.mimeType).toBe('image/jpeg');
    expect(jpg.filename).toMatch(/\.jpg$/);
    expect(jpg.scale).toBe(1.5);
    expect(recorder.toDataURLCalls.at(-1)).toEqual({
      mimeType: 'image/jpeg',
      quality: 0.85
    });
    // JPEG must receive a non-transparent fallback fillRect
    expect(recorder.fillRectCalls).toHaveLength(2);

    const webp = await bar.exportImage({
      format: 'webp',
      quality: 0.8,
      download: false
    });
    expect(webp.format).toBe('webp');
    expect(webp.mimeType).toBe('image/webp');
    expect(webp.filename).toMatch(/\.webp$/);
  });

  it('catches SecurityError canvas tainting and throws an actionable error mentioning crossorigin="anonymous" and SVG fallback', async () => {
    await registerBarChart({ features: { imageExport: true } });
    installMockRasterPipeline({ taintOnToDataURL: true });

    const bar = document.createElement('mc-bar-chart') as MCBaseChart<any>;
    bar.config = {
      width: 480,
      height: 280,
      animate: false,
      indexBy: 'quarter',
      keys: ['Cloud'],
      data: SAMPLE_BAR_DATA
    };
    document.body.appendChild(bar);

    await expect(bar.exportPng({ download: false })).rejects.toMatchObject({
      name: 'SecurityError',
      code: IMAGE_EXPORT_TAINTED_CANVAS_CODE,
      message: expect.stringContaining('crossorigin="anonymous"')
    });
  });
});

describe('Phase 2: WebGL2 canvas composite export across all 7 WebGL-capable charts', () => {
  it('composites WebGL2 GPU canvas underneath crisp SVG chrome in PNG export and embeds raster layer in SVG export across all 7 WebGL charts', async () => {
    registerWebGLRenderer();
    await registerModernCharts({ features: { imageExport: true, zoom: true } });
    const webglMock = createMockWebGL2Capture();
    const recorder = installMockRasterPipeline({ webglMock });

    const webglCharts: Array<{ tag: string; config: Record<string, any> }> = [
      {
        tag: 'mc-scatter-chart',
        config: { data: SAMPLE_SCATTER_DATA }
      },
      {
        tag: 'mc-heatmap-chart',
        config: { data: SAMPLE_HEATMAP_DATA }
      },
      {
        tag: 'mc-treemap-chart',
        config: { data: SAMPLE_SUNBURST_DATA }
      },
      {
        tag: 'mc-bar-chart',
        config: { indexBy: 'quarter', keys: ['Cloud', 'Edge'], data: SAMPLE_BAR_DATA }
      },
      {
        tag: 'mc-line-chart',
        config: { data: SAMPLE_LINE_DATA }
      },
      {
        tag: 'mc-sunburst-chart',
        config: { data: SAMPLE_SUNBURST_DATA }
      },
      {
        tag: 'mc-sankey-chart',
        config: { data: SAMPLE_SANKEY_DATA }
      }
    ];

    for (const spec of webglCharts) {
      recorder.drawImageCalls.length = 0;

      const chart = document.createElement(spec.tag) as MCBaseChart<any>;
      chart.config = {
        width: 560,
        height: 340,
        animate: false,
        renderer: 'webgl',
        view: { enabled: true, zoomable: true, pannable: true },
        ...spec.config
      };
      document.body.appendChild(chart);

      expect(chart.activeRenderer).toBe('webgl');
      const webglCanvas = chart.shadowRoot?.querySelector<HTMLCanvasElement>('.mc-chart-webgl');
      expect(webglCanvas).toBeTruthy();
      expect(webglCanvas!.hidden).toBe(false);

      // PNG export must composite WebGL2 canvas FIRST, then SVG chrome Image SECOND
      const png = await chart.exportPng({ scale: 2, download: false });
      expect(png.renderer).toBe('webgl');
      expect(recorder.drawImageCalls).toHaveLength(2);
      expect(recorder.drawImageCalls[0].source).toBe(webglCanvas);
      expect(recorder.drawImageCalls[0].dw).toBe(1120);
      expect(recorder.drawImageCalls[0].dh).toBe(680);
      expect(recorder.drawImageCalls[1].source).not.toBe(webglCanvas);
      expect(recorder.drawImageCalls[1].dw).toBe(1120);
      expect(recorder.drawImageCalls[1].dh).toBe(680);

      // SVG export in WebGL2 mode embeds the WebGL canvas snapshot by default
      const svgEmbed = await chart.exportSvg({ download: false });
      expect(svgEmbed.renderer).toBe('webgl');
      expect(svgEmbed.svg).toContain('mc-export-webgl-layer');
      expect(svgEmbed.svg).toContain('data:image/png;base64,MOCK_IMAGE_DATA');

      // SVG export with webglSvgMode: 'svg-only' omits the raster embed
      const svgOnly = await chart.exportSvg({
        webglSvgMode: 'svg-only',
        download: false
      });
      expect(svgOnly.svg).not.toContain('mc-export-webgl-layer');

      chart.remove();
    }
  });
});

describe('Image export edge cases, fallbacks, and error handling', () => {
  function makeHostAdapter(
    overrides: Partial<ImageExportHostAdapter> = {}
  ): ImageExportHostAdapter {
    const host = document.createElement('div');
    const container = document.createElement('div');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('width', '40');
    rect.setAttribute('height', '40');
    svg.appendChild(rect);
    container.appendChild(svg);
    host.appendChild(container);
    return {
      host,
      shadowRoot: null,
      container,
      svg,
      webglCanvas: null,
      activeRenderer: 'svg',
      chartType: 'bar',
      title: 'Test Chart',
      data: [],
      dims: {
        width: 0,
        height: 0,
        innerWidth: 0,
        innerHeight: 0,
        margin: { top: 0, right: 0, bottom: 0, left: 0 }
      },
      theme: {
        mode: 'light',
        background: '#ffffff',
        textColor: '#1e293b',
        fontFamily: 'Inter, sans-serif',
        gridColor: '#e2e8f0',
        axisColor: '#94a3b8',
        palette: ['#2563eb']
      } as any,
      ...overrides
    };
  }

  it('resolves logical dimensions through viewBox, width/height attrs, dims, getBoundingClientRect, and 600x360 default', () => {
    // 1. width/height attributes fallback (no viewBox)
    const a1 = makeHostAdapter();
    a1.svg!.setAttribute('width', '440');
    a1.svg!.setAttribute('height', '220');
    expect(serializeChartSvg(a1)).toContain('viewBox="0 0 440 220"');

    // 2. adapter.dims fallback
    const a2 = makeHostAdapter({
      dims: {
        width: 380,
        height: 190,
        innerWidth: 340,
        innerHeight: 150,
        margin: { top: 20, right: 20, bottom: 20, left: 20 }
      }
    });
    expect(serializeChartSvg(a2)).toContain('viewBox="0 0 380 190"');

    // 3. getBoundingClientRect fallback
    const a3 = makeHostAdapter();
    vi.spyOn(a3.svg!, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 310,
      height: 170,
      right: 310,
      bottom: 170,
      x: 0,
      y: 0,
      toJSON: () => ({})
    });
    expect(serializeChartSvg(a3)).toContain('viewBox="0 0 310 170"');

    // 4. 600x360 default fallback when nothing is sized + strips .visually-hidden
    const a4 = makeHostAdapter();
    const hidden = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    hidden.setAttribute('class', 'visually-hidden');
    hidden.setAttribute('data-sr-only', 'true');
    a4.svg!.appendChild(hidden);
    const serialized = serializeChartSvg(a4);
    expect(serialized).toContain('viewBox="0 0 600 360"');
    expect(serialized).not.toContain('data-sr-only');

    // 5. Missing SVG returns empty string
    const a5 = makeHostAdapter({ svg: null });
    expect(serializeChartSvg(a5)).toBe('');

    // 6. XMLSerializer fallback uses outerHTML
    vi.stubGlobal('XMLSerializer', undefined);
    expect(serializeChartSvg(a1)).toContain('<svg');
  });

  it('aligns WebGL2 canvas destination rect from DOM bounding boxes and handles WebGL snapshot errors', async () => {
    const webglCanvas = document.createElement('canvas');
    webglCanvas.className = 'mc-chart-webgl';
    webglCanvas.width = 400;
    webglCanvas.height = 200;

    const redrawWebGL = vi.fn();
    const adapter = makeHostAdapter({
      webglCanvas,
      activeRenderer: 'webgl',
      redrawWebGL
    });
    adapter.svg!.setAttribute('viewBox', '0 0 400 200');
    // Letterboxed SVG rect (800x400 container, centered 800x400 content, canvas offset by 20px)
    vi.spyOn(adapter.svg!, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      top: 50,
      width: 800,
      height: 400,
      right: 900,
      bottom: 450,
      x: 100,
      y: 50,
      toJSON: () => ({})
    });
    vi.spyOn(webglCanvas, 'getBoundingClientRect').mockReturnValue({
      left: 120,
      top: 60,
      width: 760,
      height: 380,
      right: 880,
      bottom: 440,
      x: 120,
      y: 60,
      toJSON: () => ({})
    });

    const recorder = installMockRasterPipeline();
    const png = await exportChartImage(adapter, { format: 'png', scale: 2 });
    expect(redrawWebGL).toHaveBeenCalledTimes(1);
    expect(png.renderer).toBe('webgl');
    // Normalized box: x=(120-100)/2=10, y=(60-50)/2=5, w=760/2=380, h=380/2=190 -> scaled *2
    expect(recorder.drawImageCalls[0]).toMatchObject({
      source: webglCanvas,
      dx: 20,
      dy: 10,
      dw: 760,
      dh: 380
    });

    // WebGL canvas toDataURL SecurityError surfaces MC_IMAGE_EXPORT_TAINTED_CANVAS
    vi.spyOn(webglCanvas, 'toDataURL').mockImplementation(() => {
      throw new Error('The canvas has been tainted by cross-origin data');
    });
    expect(() => serializeChartSvg(adapter)).toThrowError(
      /crossorigin="anonymous"/
    );

    // Non-security WebGL toDataURL error rethrows as-is
    vi.spyOn(webglCanvas, 'toDataURL').mockImplementation(() => {
      throw new RangeError('WebGL buffer failed');
    });
    expect(() => serializeChartSvg(adapter)).toThrow(RangeError);
  });

  it('handles missing 2D context, SVG image load failure, createObjectURL/toBlob fallbacks, and drawImage tainting', async () => {
    const adapter = makeHostAdapter({
      theme: {
        mode: 'light',
        background: 'transparent',
        textColor: '#1e293b',
        fontFamily: 'Inter, sans-serif',
        gridColor: '#e2e8f0',
        axisColor: '#94a3b8',
        palette: ['#2563eb']
      } as any
    });
    adapter.svg!.setAttribute('viewBox', '0 0 400 200');

    // 1. Missing 2D context throws clean error
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    await expect(exportChartImage(adapter, { format: 'png' })).rejects.toThrow(
      /Unable to acquire 2D canvas context/
    );
    vi.restoreAllMocks();

    // 2. loadSvgImage error rejects cleanly + createObjectURL throw falls back to data URL
    installMockRasterPipeline();
    vi.spyOn(URL, 'createObjectURL').mockImplementation(() => {
      throw new Error('createObjectURL unavailable');
    });
    class FailingImage {
      decoding = 'async';
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_val: string) {
        queueMicrotask(() => this.onerror?.());
      }
    }
    vi.stubGlobal('Image', FailingImage);
    await expect(exportChartImage(adapter, { format: 'png' })).rejects.toThrow(
      /Unable to rasterize chart SVG/
    );
    vi.restoreAllMocks();
    vi.unstubAllGlobals();

    // 3. drawImage SecurityError surfaces MC_IMAGE_EXPORT_TAINTED_CANVAS
    installMockRasterPipeline({ taintOnDrawImage: true });
    await expect(exportChartImage(adapter, { format: 'png' })).rejects.toMatchObject({
      code: IMAGE_EXPORT_TAINTED_CANVAS_CODE
    });
    vi.restoreAllMocks();
    vi.unstubAllGlobals();

    // 4. toBlob missing resolves with blob: null & transparent theme falls back to #ffffff for JPEG
    const rec = installMockRasterPipeline();
    Object.defineProperty(HTMLCanvasElement.prototype, 'toBlob', {
      configurable: true,
      value: undefined
    });
    const jpg = await exportChartImage(adapter, {
      format: 'jpeg',
      background: 'theme'
    });
    expect(jpg.blob).toBeNull();
    expect(jpg.dataUrl).toContain('data:image/jpeg');
    expect(rec.fillRectCalls[0]?.fillStyle).toBe('#ffffff');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();

    // 5. toBlob throwing SecurityError surfaces MC_IMAGE_EXPORT_TAINTED_CANVAS
    installMockRasterPipeline();
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(() => {
      const err = new Error('insecure operation');
      err.name = 'SecurityError';
      throw err;
    });
    await expect(exportChartImage(adapter, { format: 'png' })).rejects.toMatchObject({
      code: IMAGE_EXPORT_TAINTED_CANVAS_CODE
    });
  });

  it('covers downloadChartImage fallbacks, MIME type resolution, and filename edge cases', () => {
    expect(resolveImageMimeType('svg')).toBe('image/svg+xml;charset=utf-8');
    expect(resolveImageMimeType('webp')).toBe('image/webp');
    expect(normalizeImageFilename(undefined, '', 'png', '---')).toBe('chart-chart.png');
    expect(normalizeImageFilename('  ', 'bar', 'svg')).toBe('bar-chart.svg');

    // Empty payload returns false
    expect(
      downloadChartImage({
        format: 'png',
        mimeType: 'image/png',
        filename: '',
        chartType: 'bar',
        renderer: 'svg',
        width: 100,
        height: 100,
        scale: 1,
        svg: '',
        blob: null,
        dataUrl: '',
        data: []
      })
    ).toBe(false);

    // Data URL fallback when blob is null
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
    expect(
      downloadChartImage({
        format: 'png',
        mimeType: 'image/png',
        filename: '',
        chartType: 'bar',
        renderer: 'svg',
        width: 100,
        height: 100,
        scale: 1,
        svg: '',
        blob: null,
        dataUrl: 'data:image/png;base64,AAA',
        data: []
      })
    ).toBe(true);
    expect(clickSpy).toHaveBeenCalledTimes(1);

    // Blob download revokes object URL
    vi.useFakeTimers();
    const createSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:test-download');
    const revokeSpy = vi
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => {});
    expect(
      downloadChartImage({
        format: 'svg',
        mimeType: 'image/svg+xml;charset=utf-8',
        filename: 'chart.svg',
        chartType: 'bar',
        renderer: 'svg',
        width: 100,
        height: 100,
        scale: 1,
        svg: '<svg/>',
        blob: new Blob(['<svg/>'], { type: 'image/svg+xml' }),
        dataUrl: '',
        data: []
      })
    ).toBe(true);
    vi.advanceTimersByTime(150);
    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(revokeSpy).toHaveBeenCalledWith('blob:test-download');
    vi.useRealTimers();
  });
});
