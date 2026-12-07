import { emitChartEvent } from './base-chart-state';
import {
  getCsvExporter,
  getImageExporter,
  type ImageExportHostAdapter
} from './features';
import type { ChartI18n } from './i18n';
import type {
  ActiveChartRenderer,
  ChartConfig,
  ChartDimensions,
  ChartTheme,
  CsvExportOptions,
  CsvExportPayload,
  ImageExportFormat,
  ImageExportOptions,
  ImageExportPayload
} from './types';

export interface ExportHostLike extends HTMLElement {
  readonly chartType: string;
  resolveDimensions(): ChartDimensions;
  resolveTheme(): ChartTheme;
  resolveI18n(): ChartI18n;
}

function mergeCsvOptions<TData>(
  config: ChartConfig<TData, any>,
  options: CsvExportOptions<TData>
): CsvExportOptions<TData> {
  return { ...(config.export ?? {}), ...(config.csvExport ?? {}), ...options };
}

function shouldRunDownload(
  downloadOpt: boolean | undefined,
  notCanceled: boolean,
  hasHandler: boolean,
  handlerResult?: boolean | void
): boolean {
  if (!notCanceled) return false;
  return hasHandler ? handlerResult === true && downloadOpt === true : downloadOpt !== false;
}

export function buildChartCsvPayload<TData>(
  host: ExportHostLike,
  config: ChartConfig<TData, any>,
  data: TData | null,
  options: CsvExportOptions<TData>
): CsvExportPayload<TData> {
  const exporter = getCsvExporter();
  if (!exporter) {
    return {
      csv: '',
      filename: '',
      chartType: host.chartType,
      rows: [],
      columns: [],
      headers: [],
      data: data as TData,
      mimeType: 'text/csv;charset=utf-8;'
    };
  }
  return exporter.serialize<TData>(
    host.chartType,
    data as TData,
    mergeCsvOptions(config, options),
    config,
    host.resolveI18n()
  );
}

export function runChartCsvExport<TData>(
  host: ExportHostLike,
  config: ChartConfig<TData, any>,
  data: TData | null,
  options: CsvExportOptions<TData> = {}
): CsvExportPayload<TData> {
  const exporter = getCsvExporter();
  if (!exporter) {
    return buildChartCsvPayload(host, config, data, options);
  }
  const merged = mergeCsvOptions(config, options);
  const payload = buildChartCsvPayload(host, config, data, merged);
  const notCanceled = emitChartEvent(host, 'mc-export', payload, true);
  const handler = merged.handler ?? merged.exportHandler ?? merged.onExport;
  const hasHandler = typeof handler === 'function';
  if (shouldRunDownload(merged.download, notCanceled, hasHandler, hasHandler ? handler(payload) : undefined)) {
    exporter.download(payload.csv, payload.filename, payload.mimeType);
  }
  return payload;
}

function createImageExportAdapter<TData>(
  host: ExportHostLike,
  config: ChartConfig<TData, any>,
  data: TData | null,
  activeRenderer: ActiveChartRenderer,
  redrawWebGL: () => void
): ImageExportHostAdapter<TData> {
  return {
    host,
    shadowRoot: host.shadowRoot,
    container: host.shadowRoot?.querySelector<HTMLElement>('.mc-chart-container') ?? null,
    svg: host.shadowRoot?.querySelector<SVGSVGElement>('.mc-chart-svg') ?? null,
    webglCanvas: host.shadowRoot?.querySelector<HTMLCanvasElement>('.mc-chart-webgl') ?? null,
    activeRenderer,
    chartType: host.chartType,
    title: config.title,
    data: data as TData,
    dims: host.resolveDimensions(),
    theme: host.resolveTheme(),
    i18n: host.resolveI18n(),
    redrawWebGL
  };
}

export function serializeChartSvg<TData>(
  host: ExportHostLike,
  config: ChartConfig<TData, any>,
  data: TData | null,
  activeRenderer: ActiveChartRenderer,
  redrawWebGL: () => void,
  options: ImageExportOptions<TData> = {}
): string {
  const exporter = getImageExporter();
  if (!exporter) return '';
  return exporter.serializeSvg<TData>(
    createImageExportAdapter(host, config, data, activeRenderer, redrawWebGL),
    { ...(config.imageExport ?? {}), ...options, format: 'svg' }
  );
}

export async function runChartImageExport<TData>(
  host: ExportHostLike,
  config: ChartConfig<TData, any>,
  data: TData | null,
  activeRenderer: ActiveChartRenderer,
  redrawWebGL: () => void,
  options: ImageExportOptions<TData> = {}
): Promise<ImageExportPayload<TData>> {
  const exporter = getImageExporter();
  const merged: ImageExportOptions<TData> = { ...(config.imageExport ?? {}), ...options };
  const format: ImageExportFormat = merged.format ?? 'png';
  if (!exporter) {
    const dims = host.resolveDimensions();
    return {
      format,
      mimeType: format === 'svg' ? 'image/svg+xml;charset=utf-8' : `image/${format}`,
      filename: '',
      chartType: host.chartType,
      renderer: activeRenderer,
      width: dims.width,
      height: dims.height,
      scale: format === 'svg' ? 1 : (merged.scale ?? merged.dpr ?? 2),
      svg: '',
      blob: null,
      dataUrl: '',
      data: data as TData
    };
  }

  const payload = await exporter.exportChart<TData>(
    createImageExportAdapter(host, config, data, activeRenderer, redrawWebGL),
    merged
  );
  const notCanceled = emitChartEvent(host, 'mc-image-export', payload, true);
  const handler = merged.handler ?? merged.exportHandler ?? merged.onExport;
  const hasHandler = typeof handler === 'function';
  if (shouldRunDownload(merged.download, notCanceled, hasHandler, hasHandler ? await handler(payload) : undefined)) {
    exporter.download(payload);
  }
  return payload;
}
