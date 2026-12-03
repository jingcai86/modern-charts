import type { WebGLSelectionItem } from './webgl-selection.types';
import type {
  ActiveChartRenderer,
  AriaItemDescriptor,
  ChartBootstrapOptions,
  ChartConfig,
  ChartDimensions,
  ChartEventTargetRegistration,
  ChartFeaturesConfig,
  ChartMargin,
  ChartTheme,
  CsvExportOptions,
  CsvExportPayload,
  ImageExportOptions,
  ImageExportPayload,
  ResolvedSelectionConfig,
  SelectedChartItem,
  SelectionMode,
  ViewConfig
} from './types';
import type { ChartI18n } from './i18n';
import { isWebGLSurfaceRegistered } from './webgl-registry';
import { loadChartStateView } from '../components/chart-state-loader';
import { loadTooltipView } from '../components/tooltip-loader';

export interface ZoomViewControllerLike {
  readonly hasInteraction: boolean;
  readonly zoomable: boolean;
  getTransform(): { k: number; x: number; y: number };
  scaleBy(factor: number): void;
  reset(): void;
  setZoomable(zoomable: boolean): void;
  destroy(): void;
  bindControls(): void;
  setBrushPreviewHandler?(
    handler:
      | ((rect: { x0: number; y0: number; x1: number; y1: number } | null) => void)
      | null
  ): void;
  configure(
    svg: SVGSVGElement,
    viewportGroup: SVGGElement,
    viewConfig: ViewConfig,
    dims: ChartDimensions
  ): void;
}

export type ZoomControllerFactory = (
  host: HTMLElement,
  onZoomChange: (zoomed: boolean) => void,
  onToggleZoom?: () => void
) => ZoomViewControllerLike;

export interface CsvExporterImplementation {
  serialize: <
    TData = any,
    TRow extends Record<string, unknown> = Record<string, unknown>
  >(
    chartType: string,
    data: TData,
    options?: CsvExportOptions<TData, TRow>,
    config?: ChartConfig<TData>,
    i18n?: ChartI18n
  ) => CsvExportPayload<TData, TRow>;
  download: (csv: string, filename: string, mimeType?: string) => boolean;
}

export interface ImageExportHostAdapter<TData = any> {
  readonly host: HTMLElement;
  readonly shadowRoot: ShadowRoot | null;
  readonly container: HTMLElement | null;
  readonly svg: SVGSVGElement | null;
  readonly webglCanvas: HTMLCanvasElement | null;
  readonly activeRenderer: ActiveChartRenderer;
  readonly chartType: string;
  readonly title?: string;
  readonly data: TData;
  readonly dims: ChartDimensions;
  readonly theme: ChartTheme;
  readonly i18n?: ChartI18n;
  readonly redrawWebGL?: () => void;
}

export interface ImageExporterImplementation {
  serializeSvg: <TData = any>(
    adapter: ImageExportHostAdapter<TData>,
    options?: ImageExportOptions<TData>
  ) => string;
  exportChart: <TData = any>(
    adapter: ImageExportHostAdapter<TData>,
    options?: ImageExportOptions<TData>
  ) => Promise<ImageExportPayload<TData>>;
  download: (payload: ImageExportPayload<any>) => boolean;
}

export interface SelectableItemEntry {
  id: string;
  element?: SVGElement;
  webglItem?: WebGLSelectionItem;
  ariaItem?: AriaItemDescriptor;
  eventReg?: ChartEventTargetRegistration;
}

export interface SelectionHostAdapter {
  readonly host: HTMLElement;
  readonly chartType: string;
  readonly shadowRoot: ShadowRoot | null;
  readonly records: Map<string, SelectableItemEntry>;
  readonly margin: ChartMargin;
  selectedIds: string[];
  resolveConfig: () => ResolvedSelectionConfig;
  onSyncIds: (ids: string[]) => void;
}

export interface SelectionEngineImplementation {
  getSelectedItems: (adapter: SelectionHostAdapter) => SelectedChartItem[];
  finalizeRender: (adapter: SelectionHostAdapter) => boolean;
  mutate: (
    adapter: SelectionHostAdapter,
    kind: 'select' | 'deselect' | 'toggle' | 'set' | 'clear',
    ids?: string | string[],
    options?: {
      mode?: SelectionMode;
      silent?: boolean;
      source?: 'pointer' | 'keyboard' | 'api';
    }
  ) => SelectedChartItem[];
  handleClick: (
    adapter: SelectionHostAdapter,
    ev: {
      target: string;
      category: string;
      targetId?: string;
      element: Element;
      nativeEvent: Event;
      chartX: number;
      chartY: number;
      data?: Record<string, any>;
    },
    isKeyboard: boolean
  ) => void;
}

const activeFeatures: Required<ChartFeaturesConfig> = {
  zoom: false,
  csvExport: false,
  imageExport: false,
  selection: false,
  chartState: true,
  tooltip: true,
  webgl: false
};

let zoomControllerFactory: ZoomControllerFactory | null = null;
let csvExporterImpl: CsvExporterImplementation | null = null;
let imageExporterImpl: ImageExporterImplementation | null = null;
let selectionEngineImpl: SelectionEngineImplementation | null = null;
let chartStateLoad: Promise<void> | undefined;
let tooltipLoad: Promise<void> | undefined;
const featureListeners = new Set<() => void>();

function notifyFeatureListeners(): void {
  for (const listener of [...featureListeners]) {
    listener();
  }
}

export function registerZoomControllerFactory(
  factory: ZoomControllerFactory
): void {
  zoomControllerFactory = factory;
}

export function createZoomController(
  host: HTMLElement,
  onZoomChange: (zoomed: boolean) => void,
  onToggleZoom?: () => void
): ZoomViewControllerLike | null {
  if (!activeFeatures.zoom || !zoomControllerFactory) return null;
  return zoomControllerFactory(host, onZoomChange, onToggleZoom);
}

export function registerCsvExporter(impl: CsvExporterImplementation): void {
  csvExporterImpl = impl;
}

export function getCsvExporter(): CsvExporterImplementation | null {
  if (!activeFeatures.csvExport || !csvExporterImpl) return null;
  return csvExporterImpl;
}

export function registerImageExporter(impl: ImageExporterImplementation): void {
  imageExporterImpl = impl;
}

export function getImageExporter(): ImageExporterImplementation | null {
  if (!activeFeatures.imageExport || !imageExporterImpl) return null;
  return imageExporterImpl;
}

export function registerSelectionEngine(
  impl: SelectionEngineImplementation
): void {
  selectionEngineImpl = impl;
}

export function getSelectionEngine(): SelectionEngineImplementation | null {
  if (!activeFeatures.selection || !selectionEngineImpl) return null;
  return selectionEngineImpl;
}

export function isChartFeatureEnabled(
  feature: keyof ChartFeaturesConfig
): boolean {
  return feature === 'webgl'
    ? Boolean(activeFeatures.webgl || isWebGLSurfaceRegistered())
    : Boolean(activeFeatures[feature]);
}

export function getChartFeatures(): Readonly<Required<ChartFeaturesConfig>> {
  return Object.freeze({
    ...activeFeatures,
    webgl: Boolean(activeFeatures.webgl || isWebGLSurfaceRegistered())
  });
}

export function subscribeChartFeatures(listener: () => void): () => void {
  featureListeners.add(listener);
  return () => {
    featureListeners.delete(listener);
  };
}

function extractFeatureFlags(
  options?: ChartBootstrapOptions | ChartFeaturesConfig
): ChartFeaturesConfig {
  if (!options || typeof options !== 'object') return {};
  const asBootstrap = options as ChartBootstrapOptions;
  const nested = asBootstrap.features ?? {};
  const zoom = nested.zoom ?? (options as ChartFeaturesConfig).zoom;
  const csvExport =
    nested.csvExport ?? (options as ChartFeaturesConfig).csvExport;
  const imageExport =
    nested.imageExport ?? (options as ChartFeaturesConfig).imageExport;
  const selection =
    nested.selection ?? (options as ChartFeaturesConfig).selection;
  const chartState = nested.chartState ?? asBootstrap.chartState;
  const tooltip = nested.tooltip ?? asBootstrap.tooltip;
  const webgl = nested.webgl ?? (options as ChartFeaturesConfig).webgl;
  return {
    ...(zoom !== undefined ? { zoom: Boolean(zoom) } : {}),
    ...(csvExport !== undefined ? { csvExport: Boolean(csvExport) } : {}),
    ...(imageExport !== undefined ? { imageExport: Boolean(imageExport) } : {}),
    ...(selection !== undefined ? { selection: Boolean(selection) } : {}),
    ...(chartState !== undefined ? { chartState: Boolean(chartState) } : {}),
    ...(tooltip !== undefined ? { tooltip: Boolean(tooltip) } : {}),
    ...(webgl !== undefined ? { webgl: Boolean(webgl) } : {})
  };
}

export function configureChartFeatures(
  options?: ChartBootstrapOptions | ChartFeaturesConfig
): Promise<void> {
  const flags = extractFeatureFlags(options);

  let changed = false;
  for (const key of [
    'zoom',
    'csvExport',
    'imageExport',
    'selection',
    'chartState',
    'tooltip',
    'webgl'
  ] as const) {
    if (flags[key] !== undefined && activeFeatures[key] !== flags[key]) {
      activeFeatures[key] = flags[key]!;
      changed = true;
    }
  }

  const pendingLoads: Promise<unknown>[] = [];
  if (activeFeatures.zoom && !zoomControllerFactory) {
    pendingLoads.push(
      import('./chart-view-controller').then(notifyFeatureListeners)
    );
  }
  if (activeFeatures.csvExport && !csvExporterImpl) {
    pendingLoads.push(import('./csv-export').then(notifyFeatureListeners));
  }
  if (activeFeatures.imageExport && !imageExporterImpl) {
    pendingLoads.push(import('./image-export').then(notifyFeatureListeners));
  }
  if (activeFeatures.selection && !selectionEngineImpl) {
    pendingLoads.push(
      import('./selection-engine').then(notifyFeatureListeners)
    );
  }
  if (activeFeatures.chartState && typeof document !== 'undefined') {
    chartStateLoad ??= loadChartStateView()
      ?.then(() => {
        if (activeFeatures.chartState) notifyFeatureListeners();
      })
      .finally(() => {
        chartStateLoad = undefined;
      });
    if (chartStateLoad) pendingLoads.push(chartStateLoad);
  }
  if (activeFeatures.tooltip && typeof document !== 'undefined') {
    tooltipLoad ??= loadTooltipView()
      ?.then(() => {
        if (activeFeatures.tooltip) notifyFeatureListeners();
      })
      .finally(() => {
        tooltipLoad = undefined;
      });
    if (tooltipLoad) pendingLoads.push(tooltipLoad);
  }

  if (changed) notifyFeatureListeners();

  return pendingLoads.length > 0
    ? Promise.all(pendingLoads).then(() => undefined)
    : Promise.resolve();
}
