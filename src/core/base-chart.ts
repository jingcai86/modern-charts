import type {
  MCAnimationLayer,
  MCAriaLayer,
  MCScaleLayer,
  MCThemeLayer,
  MCViewLayer
} from '../components/layers/mc-layers';
import type { MCChartStateElement } from '../components/mc-chart-state';
import type { MCMarkerLayer } from '../components/mc-marker';
import {
  normalizeTooltipPosition,
  type MCTooltipElement
} from '../components/mc-tooltip';
import { AnimationEngine } from './animation-engine';
import { AriaEngine } from './aria-engine';
import {
  buildChartCsvPayload,
  runChartCsvExport,
  runChartImageExport,
  serializeChartSvg
} from './base-chart-export';
import {
  bindStateSlotListeners,
  didI18nChange,
  emitChartEvent,
  syncAriaBusyAttribute,
  syncStateOverlayElement,
  syncViewControlButtons
} from './base-chart-state';
import {
  getInternalTooltip,
  hideTooltipForTarget,
  showItemTooltipForHost,
  showLegendTooltipForHost,
  syncInteractiveTooltips,
  syncTooltipPointerTracking
} from './base-chart-tooltip';
import { hideChartFocusRing, syncChartFocusRing } from './chart-focus-ring';
import {
  resolveChartAnimationConfig,
  resolveChartAriaConfig,
  resolveChartLegendConfig,
  resolveChartScaleConfig,
  resolveChartTooltipConfig,
  resolveChartViewConfig
} from './chart-config';
import {
  beginLayerItemCollection,
  endLayerItemCollection,
  resolveChartLayers,
  type ResolvedChartLayer
} from './chart-layers';
import {
  createFrozenChartLayout,
  getChartTitleY,
  resolveChartLayout,
  resolveChartMargin,
  resolveFrozenChartLayout,
  type FrozenChartLayout,
  type MeasuredAxisClearance,
  type MeasuredLegendBox,
  type ResolvedChartLayout
} from './chart-layout';
import { isHeatmapColorLegend } from './heatmap-legend-layout';
import type { ComputedLegendLayout } from './legend-layout';
import { attachChartShadow } from './chart-shadow';
import {
  getChartSubComponents,
  syncChartSubComponents
} from './chart-subcomponents';
import {
  resolveChartGradientConfig,
  resolveChartLabelOverrides,
  resolveChartMarkersConfig,
  resolveChartPatternDefsAndRules,
  resolveChartTheme
} from './chart-visual-config';
import { getChartD3 } from './d3-context';
import { HTMLElementBase } from './dom';
import { EventEngine } from './event-engine';
import {
  createZoomController,
  getSelectionEngine,
  isChartFeatureEnabled,
  subscribeChartFeatures,
  type SelectableItemEntry,
  type SelectionHostAdapter,
  type ZoomViewControllerLike
} from './features';
import {
  getWebGLSurfaceFactory,
  subscribeWebGLRenderer
} from './webgl-registry';
import { createChartI18n, subscribeI18n, type ChartI18n } from './i18n';
import type { WebGLSurfaceFactory } from './webgl-renderer.types';
import { LabelEngine } from './label-engine';
import { normalizeOverflowStrategy } from './label-truncate';
import { MarkerEngine } from './marker-engine';
import { PatternEngine } from './pattern-engine';
import { createDefaultScaleConfig } from './scale-manager';
import { createOrdinalColorScale } from './theme';
import type {
  ActiveChartRenderer,
  AnimationConfig,
  AriaConfig,
  AriaItemDescriptor,
  BuiltInLayerExtension,
  BuiltInLayerExtensionContext,
  ChartConfig,
  ChartDimensions,
  ChartEventHandler,
  ChartEventName,
  ChartEventsConfig,
  ChartEventPayload,
  ChartEventTargetRegistration,
  ChartFeaturesConfig,
  ChartGradientConfig,
  ChartLayerExtensions,
  ChartMargin,
  ChartRenderContext,
  ChartRendererMode,
  ChartStateChangeDetail,
  ChartStateKind,
  ChartTheme,
  CsvExportOptions,
  CsvExportPayload,
  CustomLabelRenderer,
  FillMatchContext,
  FillRule,
  ImageExportOptions,
  ImageExportPayload,
  ItemAnimationSpec,
  LabelDescriptor,
  LabelOverflowConfig,
  LabelOverflowStrategy,
  LabelStyleOverride,
  LayerInput,
  LegendItem,
  MarkerConfig,
  ResolvedLegendConfig,
  ResolvedSelectionConfig,
  ScaleConfig,
  SelectedChartItem,
  SelectionConfig,
  SelectionMode,
  SvgFillDef,
  ThresholdEvaluationResult,
  ThresholdMatchedItem,
  TooltipConfig,
  TooltipInput,
  TooltipPositionMode,
  ViewConfig,
  WebGLChartSurface,
  WebGLViewportTransform
} from './types';

const SVG_NS = 'http://www.w3.org/2000/svg';

function normalizeRendererMode(val: unknown): ChartRendererMode {
  return val === 'webgl' || val === 'auto' ? val : 'svg';
}

function normalizeWebGLThreshold(val: unknown): number {
  const num = typeof val === 'number' ? val : Number(val ?? Number.NaN);
  return Number.isFinite(num) && num >= 0 ? num : 2000;
}

function normalizeSelectionMode(val: unknown): SelectionMode {
  return val === 'multiple' || val === 'multi' ? 'multiple' : 'single';
}

export abstract class MCBaseChart<
  TData = any,
  TLayers extends Record<string, any> = Record<string, any>
> extends HTMLElementBase {
  static get baseObservedAttributes(): string[] {
    return [
      'config',
      'data',
      'width',
      'height',
      'auto-size',
      'margin',
      'theme-mode',
      'palette',
      'gradient',
      'chart-title',
      'layers',
      'label-overflow',
      'animate',
      'motion-config',
      'aria-label',
      'is-interactive',
      'is-focusable',
      'selectable',
      'selection-mode',
      'tooltip-position',
      'loading',
      'loading-text',
      'empty-text',
      'renderer',
      'webgl-threshold'
    ];
  }

  #internals: ElementInternals | null = null;
  #resizeObserver: ResizeObserver | null = null;
  #lastRenderedWidth = 0;
  #lastRenderedHeight = 0;
  #mutationObserver: MutationObserver | null = null;
  #viewController: ZoomViewControllerLike | null = null;
  #webglSurface: WebGLChartSurface | null = null;
  #webglSurfaceFactory?: WebGLSurfaceFactory;
  #activeRenderer: ActiveChartRenderer = 'svg';
  #isTogglingZoom = false;
  #selectableRecords = new Map<string, SelectableItemEntry>();
  #selectedIds: string[] = [];
  #isKeyboardActivating = false;
  #streamTimer: ReturnType<typeof setTimeout> | null = null;
  #currentChartState: ChartStateKind | null = null;
  #suppressAttributeRender = false;
  #isStreamingLayers = false;
  #unsubscribeI18n?: () => void;
  #unsubscribeFeatures?: () => void;
  #lastI18n?: ChartI18n;
  #imperativeLayerExtensions = new Map<
    string,
    Set<BuiltInLayerExtension<TData, any>>
  >();

  protected labelEngine = new LabelEngine();
  protected animationEngine = new AnimationEngine();
  protected ariaEngine = new AriaEngine();
  protected markerEngine = new MarkerEngine();
  protected patternEngine = new PatternEngine();

  protected _config: ChartConfig<TData, TLayers> = {};
  protected _data: TData | null = null;
  protected _customLayers: LayerInput<TData>[] | null = null;
  protected _customTheme: Partial<ChartTheme> | null = null;
  protected _customScaleConfig: Partial<ScaleConfig> | null = null;
  protected _customViewConfig: Partial<ViewConfig> | null = null;
  protected _customAnimationConfig: Partial<AnimationConfig> | null = null;
  protected _customAriaConfig: Partial<AriaConfig> | null = null;
  protected _customMarkers: MarkerConfig[] | null = null;
  protected _labelRenderer?: CustomLabelRenderer;
  protected _chartState: Record<string, any> = {};
  protected _renderedLayerSet = new Set<string>();
  #retainedItemGroups?: Map<string, SVGGElement>;
  protected _decoratedAriaItems: { item: AriaItemDescriptor; label: string }[] = [];
  protected _recordMatchedThresholdItem?: (
    item: Omit<
      ThresholdMatchedItem,
      | 'effectiveColor'
      | 'isUnderThreshold'
      | 'isAboveThreshold'
      | 'matchedMarkerIds'
      | 'style'
    >,
    evalResult: ThresholdEvaluationResult
  ) => ThresholdMatchedItem;
  protected _isConnected = false;
  protected eventEngine = new EventEngine();
  protected _lastMargin: ChartMargin = { top: 0, right: 0, bottom: 0, left: 0 };
  #measuredLegendSize: MeasuredLegendBox | null = null;
  #measuredAxisClearance: MeasuredAxisClearance | null = null;
  #frozenLayout: FrozenChartLayout | null = null;

  constructor() {
    super();
    if (typeof this.attachInternals === 'function') {
      try {
        this.#internals = this.attachInternals();
        this.#internals.role = 'figure';
      } catch {
        this.#internals = null;
      }
    } else {
      this.setAttribute('role', 'figure');
    }

    attachChartShadow(this);
    this.shadowRoot?.addEventListener('focusin', (e: Event) => {
      syncChartFocusRing(this.shadowRoot, e.target as Element | null);
    });
    this.shadowRoot?.addEventListener('focusout', () => {
      hideChartFocusRing(this.shadowRoot);
    });
    this.addEventListener('mc-click', (e: Event) => {
      this.#handleUnifiedClickForSelection((e as CustomEvent).detail);
    });
    this.addEventListener('mc-zoom', (e: Event) => {
      if (this.#activeRenderer === 'webgl') {
        this.#webglSurface?.setTransform((e as CustomEvent<WebGLViewportTransform>).detail);
      }
      syncChartFocusRing(this.shadowRoot);
    });
    this.eventEngine.on('legend:mouseenter', (ev) => {
      if (this.#activeRenderer !== 'webgl') return;
      const groupId = ev.data?.id ?? ev.data?.label;
      if (typeof groupId === 'string' && groupId.length > 0) {
        this.#webglSurface?.setHighlightState?.({ focusedGroupId: groupId });
      }
    });
    this.eventEngine.on('legend:mouseleave', () => {
      if (this.#activeRenderer === 'webgl') {
        this.#webglSurface?.setHighlightState?.(null);
      }
    });
  }

  abstract get chartType(): string;
  abstract get defaultLayers(): string[];
  protected abstract getLayerRenderers(): Record<
    string,
    (ctx: ChartRenderContext<TData>) => void
  >;

  protected get supportsWebGL(): boolean {
    return false;
  }

  protected getWebGLItemCount(_ctx: ChartRenderContext<TData>): number {
    return 0;
  }

  protected loadWebGLRenderer(_full?: boolean): Promise<void> | undefined {
    return undefined;
  }

  get renderer(): ChartRendererMode {
    return normalizeRendererMode(this._config.renderer ?? this.getAttribute('renderer'));
  }
  set renderer(val: ChartRendererMode) {
    this._config.renderer = normalizeRendererMode(val);
    this.#renderIfConnected();
  }

  get webglThreshold(): number {
    return normalizeWebGLThreshold(
      this._config.webglThreshold ?? this.getAttribute('webgl-threshold')
    );
  }
  set webglThreshold(val: number) {
    this._config.webglThreshold = normalizeWebGLThreshold(val);
    this.#renderIfConnected();
  }

  get activeRenderer(): ActiveChartRenderer {
    return this.#activeRenderer;
  }

  protected getDefaultMargin(): ChartMargin {
    return { top: 20, right: 24, bottom: 20, left: 24 };
  }

  protected getDefaultScaleConfig(): ScaleConfig {
    return createDefaultScaleConfig('point', 'linear');
  }

  /**
   * Per-chart sensible default tooltip positioning mode.
   * Subclasses representing discrete items (bar, scatter, radar, gauge)
   * override this to `'item'`, while area/radial/matrix/flow charts use `'follow'`.
   */
  protected getDefaultTooltipPosition(): TooltipPositionMode {
    return 'follow';
  }

  get tooltipPosition(): TooltipPositionMode {
    return this.resolveTooltipConfig().position ?? this.getDefaultTooltipPosition();
  }
  set tooltipPosition(val: TooltipPositionMode) {
    const normalized = normalizeTooltipPosition(val);
    if (normalized) {
      this.setAttribute('tooltip-position', normalized);
    } else {
      this.removeAttribute('tooltip-position');
    }
  }

  get loading(): boolean {
    if (this.hasAttribute('loading')) {
      return this.getAttribute('loading') !== 'false';
    }
    return Boolean(this._config.loading);
  }
  set loading(val: boolean) {
    const next = Boolean(val);
    this._config.loading = next;
    if (next) {
      if (!this.hasAttribute('loading') || this.getAttribute('loading') === 'false') {
        this.setAttribute('loading', '');
      } else {
        this.#renderIfConnected();
      }
    } else if (this.hasAttribute('loading')) {
      this.removeAttribute('loading');
    } else {
      this.#renderIfConnected();
    }
  }

  get loadingText(): string {
    return (
      this._config.loadingText ??
      this.getAttribute('loading-text') ??
      this.resolveI18n().messages.loading
    );
  }
  set loadingText(val: string | undefined) {
    this._config.loadingText = val;
    this.#renderIfConnected();
  }

  get emptyText(): string {
    return (
      this._config.emptyText ??
      this.getAttribute('empty-text') ??
      this.resolveI18n().messages.empty
    );
  }
  set emptyText(val: string | undefined) {
    this._config.emptyText = val;
    this.#renderIfConnected();
  }

  get chartState(): ChartStateKind {
    if (this.#currentChartState) return this.#currentChartState;
    if (this.loading) return 'loading';
    return this.hasPlottableData(this._data) ? 'ready' : 'empty';
  }

  public getStateElement(): MCChartStateElement | null {
    return this.#qs<MCChartStateElement>('.mc-chart-state');
  }

  /**
   * Returns `true` when `data` contains at least one plottable value.
   * Individual chart subclasses override this for chart-specific schemas.
   */
  protected hasPlottableData(data: TData | null): boolean {
    if (data === null || data === undefined) return false;
    if (Array.isArray(data)) return data.length > 0;
    if (typeof data === 'object') return Object.keys(data as object).length > 0;
    return true;
  }

  get isInteractive(): boolean {
    return this.resolveIsInteractive();
  }
  set isInteractive(val: boolean) {
    this._config.isInteractive = Boolean(val);
    this.#renderIfConnected();
  }

  get isFocusable(): boolean {
    return this.resolveAriaConfig().isFocusable;
  }
  set isFocusable(val: boolean) {
    this._config.isFocusable = Boolean(val);
    this.#renderIfConnected();
  }

  #renderIfReady(): void {
    if (!this.hasAttribute('data-defer-initial-render')) {
      this.render();
    }
  }

  #renderIfConnected(): void {
    if (this._isConnected) {
      this.#renderIfReady();
    }
  }

  connectedCallback(): void {
    this._isConnected = true;
    this.#unsubscribeI18n?.();
    this.#unsubscribeI18n = subscribeI18n(() => this.render());
    this.#unsubscribeFeatures?.();
    const unsubFeatures = subscribeChartFeatures(() => this.#renderIfConnected());
    const unsubWebGL = subscribeWebGLRenderer(chartType => {
      if (chartType === undefined || chartType === this.chartType) this.#renderIfConnected();
    });
    this.#unsubscribeFeatures = () => {
      unsubFeatures();
      unsubWebGL();
    };
    bindStateSlotListeners(this.getStateElement());
    this.#setupChildObservers();
    this.#syncAutoSizeObserver();

    if (this.hasAttribute('config') && Object.keys(this._config).length === 0) {
      this.#parseConfigAttribute(this.getAttribute('config'));
    }
    if (this.hasAttribute('data') && !this._data) {
      this.#parseDataAttribute(this.getAttribute('data'));
    }

    this.#renderIfReady();
  }

  connectedMoveCallback(): void {
    this.#renderIfReady();
  }

  disconnectedCallback(): void {
    this._isConnected = false;
    this.#unsubscribeI18n?.();
    this.#unsubscribeI18n = undefined;
    this.#unsubscribeFeatures?.();
    this.#unsubscribeFeatures = undefined;
    this.cancelTransitions(true);
    this.#retainedItemGroups = undefined;
    this.eventEngine.detach();
    hideChartFocusRing(this.shadowRoot);
    syncTooltipPointerTracking(this, false);
    this.#teardownAutoSizeObserver();
    this.#viewController?.destroy();
    this.#webglSurface?.destroy();
    this.#webglSurface = null;
    this.#webglSurfaceFactory = undefined;
    this.#activeRenderer = 'svg';
    if (this.#mutationObserver) {
      this.#mutationObserver.disconnect();
      this.#mutationObserver = null;
    }
    if (this.#streamTimer) {
      clearTimeout(this.#streamTimer);
      this.#streamTimer = null;
    }
  }

  attributeChangedCallback(
    name: string,
    oldVal: string | null,
    newVal: string | null
  ): void {
    if (oldVal === newVal) return;
    const setOptionalBool = (key: 'autoSize' | 'isInteractive' | 'isFocusable' | 'selectable') => {
      if (newVal === null) delete this._config[key];
      else this._config[key] = newVal !== 'false';
    };

    switch (name) {
      case 'config':
        this.#parseConfigAttribute(newVal);
        break;
      case 'data':
        this.#parseDataAttribute(newVal);
        break;
      case 'auto-size':
        if (!this.#suppressAttributeRender) setOptionalBool('autoSize');
        this.#syncAutoSizeObserver();
        break;
      case 'loading':
        this._config.loading = newVal !== null && newVal !== 'false';
        break;
      case 'loading-text':
        this._config.loadingText = newVal ?? undefined;
        break;
      case 'empty-text':
        this._config.emptyText = newVal ?? undefined;
        break;
      case 'is-interactive':
        setOptionalBool('isInteractive');
        break;
      case 'is-focusable':
        setOptionalBool('isFocusable');
        break;
      case 'selectable':
        setOptionalBool('selectable');
        break;
      case 'selection-mode':
        if (newVal === null) delete this._config.selectionMode;
        else this._config.selectionMode = normalizeSelectionMode(newVal);
        break;
      case 'renderer':
        if (newVal === null) delete this._config.renderer;
        else this._config.renderer = normalizeRendererMode(newVal);
        break;
      case 'webgl-threshold':
        if (newVal === null) delete this._config.webglThreshold;
        else if (Number.isFinite(+newVal) && +newVal >= 0) this._config.webglThreshold = +newVal;
        break;
    }
    if (!this.#suppressAttributeRender) {
      this.#renderIfConnected();
    }
  }

  /** Resolves global defaults and this chart's locale, timezone, direction, and messages. */
  public resolveI18n(): ChartI18n {
    return createChartI18n(this._config.i18n);
  }

  get config(): ChartConfig<TData, TLayers> {
    return this._config;
  }
  set config(val: ChartConfig<TData, TLayers>) {
    this.setConfig(val);
  }

  get layerExtensions(): ChartLayerExtensions<TData, TLayers> | undefined {
    return this._config.layerExtensions;
  }
  set layerExtensions(val: ChartLayerExtensions<TData, TLayers> | undefined) {
    this._config.layerExtensions = val;
    this.#renderIfConnected();
  }

  get events(): ChartEventsConfig | undefined {
    return this._config.events;
  }
  set events(val: ChartEventsConfig | undefined) {
    this._config.events = val;
  }

  /**
   * Subscribes to any unified chart event (`'click'`, `'item:click'`,
   * `'barItem:click'`, `'axis:click'`, `'legend:mouseenter'`, `'canvas:click'`, `'*'`, etc.).
   * Returns an unsubscribe function.
   */
  public on<TEventData = any>(
    eventName: ChartEventName | (string & {}),
    handler: ChartEventHandler<TEventData>
  ): () => void {
    return this.eventEngine.on(eventName, handler);
  }

  /**
   * Unsubscribes a previously registered unified chart event handler.
   */
  public off<TEventData = any>(
    eventName: ChartEventName | (string & {}),
    handler: ChartEventHandler<TEventData>
  ): void {
    this.eventEngine.off(eventName, handler);
  }

  public setConfig(nextConfig: ChartConfig<TData, TLayers>): void {
    const prevConfigLayers = this._config.layers;
    const prevConfigLoading = this._config.loading;
    this._config = nextConfig ? { ...nextConfig } : {};
    if (this._config.data !== undefined) {
      this._data = this._config.data;
    }
    if (this._config.layers !== undefined) {
      this._customLayers = this._config.layers;
    } else if (
      prevConfigLayers !== undefined &&
      this._customLayers === prevConfigLayers
    ) {
      this._customLayers = null;
    }
    if (this._config.markers !== undefined) {
      this._customMarkers = this._config.markers;
    }
    if (this._config.labelRenderer !== undefined) {
      this._labelRenderer = this._config.labelRenderer;
    }
    if (
      this._config.selection &&
      typeof this._config.selection === 'object' &&
      Array.isArray(this._config.selection.selectedIds)
    ) {
      this.#selectedIds = [...this._config.selection.selectedIds];
    }
    const prevSuppress = this.#suppressAttributeRender;
    this.#suppressAttributeRender = true;
    try {
      if (this._config.autoSize !== undefined) {
        this.toggleAttribute('auto-size', Boolean(this._config.autoSize));
        this.#syncAutoSizeObserver();
      }
      if (this._config.loading !== undefined) {
        this.toggleAttribute('loading', Boolean(this._config.loading));
      } else if (prevConfigLoading) {
        this.removeAttribute('loading');
      }
      this.#syncInternalSubComponentsFromConfig();
    } finally {
      this.#suppressAttributeRender = prevSuppress;
    }
    this.#renderIfConnected();
  }

  /**
   * Returns the underlying Web Component sub-components managed by this chart:
   * `{ themeLayer, scaleLayer, viewLayer, animationLayer, ariaLayer, markerLayer }`.
   */
  public getSubComponents(): {
    themeLayer: MCThemeLayer | null;
    scaleLayer: MCScaleLayer | null;
    viewLayer: MCViewLayer | null;
    animationLayer: MCAnimationLayer | null;
    ariaLayer: MCAriaLayer | null;
    markerLayer: MCMarkerLayer | null;
  } {
    return getChartSubComponents(this);
  }

  #syncInternalSubComponentsFromConfig(): void {
    syncChartSubComponents(
      this.getSubComponents(),
      this._config,
      () => this.getDefaultScaleConfig()
    );
  }

  #syncSubConfigAndRender(): void {
    this.#syncInternalSubComponentsFromConfig();
    this.#renderIfConnected();
  }

  #qs<T extends Element = Element>(selector: string): T | null {
    return this.shadowRoot?.querySelector<T>(selector) ?? null;
  }

  protected getOption<K extends keyof ChartConfig<TData, TLayers>>(
    propKey: K,
    attrName?: string,
    defaultValue?: ChartConfig<TData, TLayers>[K]
  ): ChartConfig<TData, TLayers>[K] {
    if (this._config && this._config[propKey] !== undefined) {
      return this._config[propKey];
    }
    if (attrName && this.hasAttribute(attrName)) {
      const raw = this.getAttribute(attrName)!;
      if (typeof defaultValue === 'boolean') {
        return (raw !== 'false') as any;
      }
      if (typeof defaultValue === 'number') {
        const n = Number(raw);
        return (Number.isNaN(n) ? defaultValue : n) as any;
      }
      return raw as any;
    }
    return defaultValue as any;
  }

  // Public Properties & Reflection

  get data(): TData | null {
    return this._data;
  }
  set data(val: TData | null) {
    this._data = val;
    this._config.data = val ?? undefined;
    this.#renderIfConnected();
  }

  get markers(): MarkerConfig[] {
    return this.resolveMarkersConfig();
  }
  set markers(val: MarkerConfig[]) {
    this._customMarkers = val ? [...val] : [];
    this._config.markers = this._customMarkers;
    this.#syncSubConfigAndRender();
  }

  get autoSize(): boolean {
    if (this._config.autoSize !== undefined) return this._config.autoSize;
    if (!this.hasAttribute('auto-size')) return false;
    return this.getAttribute('auto-size') !== 'false';
  }
  set autoSize(val: boolean) {
    this._config.autoSize = val;
    this.toggleAttribute('auto-size', Boolean(val));
    this.#syncAutoSizeObserver();
    this.#renderIfConnected();
  }

  get chartTitle(): string {
    return this._config.title ?? this.getAttribute('chart-title') ?? '';
  }
  set chartTitle(val: string) {
    this._config.title = val;
    if (val) this.setAttribute('chart-title', val);
    else this.removeAttribute('chart-title');
  }

  get layers(): LayerInput<TData>[] {
    if (this._customLayers) return this._customLayers;
    if (this._config.layers) return this._config.layers;
    const attr = this.getAttribute('layers');
    if (attr) {
      return attr
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return this.defaultLayers;
  }
  set layers(val: LayerInput<TData>[]) {
    this._customLayers = val;
    this._config.layers = val;
    this.#renderIfConnected();
  }

  get labelRenderer(): CustomLabelRenderer | undefined {
    return this._labelRenderer ?? this._config.labelRenderer;
  }
  set labelRenderer(fn: CustomLabelRenderer | undefined) {
    this._labelRenderer = fn;
    this._config.labelRenderer = fn;
    this.labelEngine.setCustomRenderer(fn);
    this.#renderIfConnected();
  }

  get labelOverflow(): LabelOverflowStrategy | LabelOverflowConfig | undefined {
    return (
      this._config.labelOverflow ??
      normalizeOverflowStrategy(this.getAttribute('label-overflow'))
    );
  }
  set labelOverflow(
    val: LabelOverflowStrategy | LabelOverflowConfig | undefined
  ) {
    this._config.labelOverflow = val;
    this.#renderIfConnected();
  }

  get theme(): Partial<ChartTheme> | null {
    return this._customTheme ?? this._config.theme ?? null;
  }
  set theme(val: Partial<ChartTheme> | null) {
    this._customTheme = val;
    this._config.theme = val ?? undefined;
    this.#syncSubConfigAndRender();
  }

  get scaleConfig(): Partial<ScaleConfig> | null {
    return this._customScaleConfig ?? this._config.scales ?? null;
  }
  set scaleConfig(val: Partial<ScaleConfig> | null) {
    this._customScaleConfig = val;
    this._config.scales = val ?? undefined;
    this.#syncSubConfigAndRender();
  }

  get viewConfig(): Partial<ViewConfig> | null {
    return this._customViewConfig ?? this._config.view ?? null;
  }
  set viewConfig(val: Partial<ViewConfig> | null) {
    this._customViewConfig = val;
    this._config.view = val ?? undefined;
    this.#syncSubConfigAndRender();
  }

  public isFeatureEnabled(feature: keyof ChartFeaturesConfig): boolean {
    return isChartFeatureEnabled(feature);
  }

  public toCsv(options: CsvExportOptions<TData> = {}): string {
    return buildChartCsvPayload(this, this._config, this._data, options).csv;
  }

  public exportCsv(
    options: CsvExportOptions<TData> = {}
  ): CsvExportPayload<TData> {
    return runChartCsvExport(this, this._config, this._data, options);
  }

  public toSvgString(options: ImageExportOptions<TData> = {}): string {
    return serializeChartSvg(
      this,
      this._config,
      this._data,
      this.#activeRenderer,
      () => {
        // Snap any in-flight WebGL quad transition so exports capture the final frame.
        this.#webglSurface?.settleQuadAnimation?.();
        this.#webglSurface?.redraw?.();
      },
      options
    );
  }

  public exportImage(
    options: ImageExportOptions<TData> = {}
  ): Promise<ImageExportPayload<TData>> {
    return runChartImageExport(
      this,
      this._config,
      this._data,
      this.#activeRenderer,
      () => {
        // Snap any in-flight WebGL quad transition so exports capture the final frame.
        this.#webglSurface?.settleQuadAnimation?.();
        this.#webglSurface?.redraw?.();
      },
      options
    );
  }

  public exportSvg(
    options: Omit<ImageExportOptions<TData>, 'format'> = {}
  ): Promise<ImageExportPayload<TData>> {
    return this.exportImage({ ...options, format: 'svg' });
  }

  public exportPng(
    options: Omit<ImageExportOptions<TData>, 'format'> = {}
  ): Promise<ImageExportPayload<TData>> {
    return this.exportImage({ ...options, format: 'png' });
  }

  get zoomable(): boolean {
    return isChartFeatureEnabled('zoom') && this.resolveViewConfig().zoomable;
  }
  set zoomable(val: boolean) {
    this.toggleZoom(Boolean(val));
  }

  #ensureViewController(): ZoomViewControllerLike | null {
    return (this.#viewController ??= createZoomController(
      this,
      (zoomed) => this.#setCustomState('zoomed', zoomed),
      () => {
        this.toggleZoom();
      }
    ));
  }

  #setActiveRenderer(
    mode: ActiveChartRenderer,
    svg: SVGSVGElement,
    containerEl: HTMLDivElement | null
  ): void {
    this.#activeRenderer = mode;
    svg.setAttribute('data-renderer', mode);
    containerEl?.setAttribute('data-renderer', mode);
  }

  public toggleZoom(force?: boolean): boolean {
    if (!isChartFeatureEnabled('zoom')) return false;
    const current = this.resolveViewConfig();
    const zoomable = force !== undefined ? Boolean(force) : !current.zoomable;
    const base = this._config.view ?? {};
    this._config.view = {
      ...base,
      enabled: true,
      zoomable,
      pannable: base.pannable ?? current.pannable,
      showControls: base.showControls ?? true
    };
    if (this._customViewConfig) {
      this._customViewConfig = { ...this._customViewConfig, enabled: true, zoomable };
    }

    const prev = this.#isTogglingZoom;
    this.#isTogglingZoom = true;
    try {
      this.querySelector('mc-view-layer')?.setAttribute('zoomable', String(zoomable));
      this.#syncInternalSubComponentsFromConfig();
    } finally {
      this.#isTogglingZoom = prev;
    }

    const resolved = this.resolveViewConfig();
    this.#setCustomState('zoomable', resolved.zoomable);

    if (this._isConnected && this.shadowRoot) {
      const svg = this.#qs<SVGSVGElement>('.mc-chart-svg');
      const vp = this.#qs<SVGGElement>('.mc-chart-viewport');
      const ctrl = this.#qs<HTMLDivElement>('.mc-view-controls');
      const vc = this.#ensureViewController();
      vc?.bindControls();
      if (vc?.hasInteraction) {
        vc.setZoomable(resolved.zoomable);
      } else if (svg && vp) {
        vc?.configure(svg, vp, resolved, this.resolveDimensions());
      }
      if (ctrl && !this.loading && this.hasPlottableData(this._data)) {
        ctrl.hidden = !(this.resolveIsInteractive() && resolved.showControls);
      }
      syncViewControlButtons(this.shadowRoot, resolved, this.resolveI18n(), this.resolveTheme());
    }

    emitChartEvent(this, 'mc-zoom-toggle', {
      zoomable: resolved.zoomable,
      chartType: this.chartType
    });
    return resolved.zoomable;
  }

  public setZoomEnabled(enabled: boolean): boolean {
    return this.toggleZoom(Boolean(enabled));
  }

  public zoomIn(factor = 1.25): void {
    if (!isChartFeatureEnabled('zoom')) return;
    this.#viewController?.scaleBy(factor);
  }

  public zoomOut(factor = 0.8): void {
    if (!isChartFeatureEnabled('zoom')) return;
    this.#viewController?.scaleBy(factor);
  }

  public resetZoom(): void {
    if (!isChartFeatureEnabled('zoom')) return;
    this.#viewController?.reset();
  }

  public resolveSelectionConfig(): ResolvedSelectionConfig {
    const raw = this._config.selection;
    const base: SelectionConfig =
      typeof raw === 'boolean' ? { enabled: raw } : { ...(raw ?? {}) };
    const attrSelectable = this.hasAttribute('selectable')
      ? this.getAttribute('selectable') !== 'false'
      : undefined;
    const attrMode = this.getAttribute('selection-mode');
    const mode = normalizeSelectionMode(
      base.mode ?? this._config.selectionMode ?? attrMode
    );
    const enabled =
      this.resolveIsInteractive() &&
      Boolean(
        base.enabled ?? this._config.selectable ?? attrSelectable ?? false
      );
    return {
      enabled,
      mode,
      ...(base.selectedIds !== undefined
        ? { selectedIds: [...base.selectedIds] }
        : {}),
      onChange: base.onChange ?? this._config.onSelectionChange
    };
  }

  get selectable(): boolean {
    return (
      isChartFeatureEnabled('selection') &&
      this.resolveSelectionConfig().enabled
    );
  }
  set selectable(val: boolean) {
    const next = Boolean(val);
    this._config.selectable = next;
    if (typeof this._config.selection === 'object' && this._config.selection) {
      this._config.selection = { ...this._config.selection, enabled: next };
    } else if (this._config.selection !== undefined) {
      this._config.selection = next;
    }
    if (!next) {
      this.#selectedIds = [];
    }
    this.#renderIfConnected();
  }

  get selectionMode(): SelectionMode {
    return this.resolveSelectionConfig().mode;
  }
  set selectionMode(val: SelectionMode) {
    const next = normalizeSelectionMode(val);
    this._config.selectionMode = next;
    if (typeof this._config.selection === 'object' && this._config.selection) {
      this._config.selection = { ...this._config.selection, mode: next };
    }
    if (next === 'single' && this.#selectedIds.length > 1) {
      this.#selectedIds = [this.#selectedIds[this.#selectedIds.length - 1]];
    }
    this.#renderIfConnected();
  }

  get selectedIds(): readonly string[] {
    if (!this.selectable) return Object.freeze([]);
    return Object.freeze([...this.#selectedIds]);
  }

  get selectedItems(): readonly SelectedChartItem[] {
    const engine = getSelectionEngine();
    if (!engine || !this.selectable) return Object.freeze([]);
    return Object.freeze(engine.getSelectedItems(this.#selectionAdapter()));
  }

  public isItemSelected(id: string): boolean {
    return this.selectable && this.#selectedIds.includes(id);
  }

  public selectItem(
    idOrIds: string | string[],
    options: { mode?: SelectionMode; silent?: boolean } = {}
  ): SelectedChartItem[] {
    return this.#mutateSelection('select', idOrIds, options);
  }

  public deselectItem(
    idOrIds: string | string[],
    options: { silent?: boolean } = {}
  ): SelectedChartItem[] {
    return this.#mutateSelection('deselect', idOrIds, options);
  }

  public toggleItemSelection(
    id: string,
    options: { mode?: SelectionMode; silent?: boolean } = {}
  ): SelectedChartItem[] {
    return this.#mutateSelection('toggle', id, options);
  }

  public setSelectedIds(
    ids: string[],
    options: { silent?: boolean } = {}
  ): SelectedChartItem[] {
    return this.#mutateSelection('set', ids, options);
  }

  public clearSelection(
    options: {
      silent?: boolean;
      source?: 'pointer' | 'keyboard' | 'api';
    } = {}
  ): SelectedChartItem[] {
    const engine = getSelectionEngine();
    if (!engine) {
      this.#selectedIds = [];
      return [];
    }
    return engine.mutate(this.#selectionAdapter(), 'clear', undefined, options);
  }

  #mutateSelection(
    action: 'select' | 'deselect' | 'toggle' | 'set',
    target: string | string[],
    options: { mode?: SelectionMode; silent?: boolean }
  ): SelectedChartItem[] {
    return getSelectionEngine()?.mutate(this.#selectionAdapter(), action, target, options) ?? [];
  }

  #selectionAdapter(): SelectionHostAdapter {
    const self = this;
    return {
      host: this,
      chartType: this.chartType,
      shadowRoot: this.shadowRoot,
      records: this.#selectableRecords,
      margin: this._lastMargin,
      get selectedIds() {
        return self.#selectedIds;
      },
      set selectedIds(ids: string[]) {
        self.#selectedIds = ids;
      },
      resolveConfig: () => this.resolveSelectionConfig(),
      onSyncIds: (nextIds: string[]) => {
        this.#setCustomState('has-selection', nextIds.length > 0);
        if (
          typeof this._config.selection === 'object' &&
          this._config.selection?.selectedIds !== undefined
        ) {
          this._config.selection = {
            ...this._config.selection,
            selectedIds: [...nextIds]
          };
        }
      }
    };
  }

  #handleUnifiedClickForSelection(ev: ChartEventPayload): void {
    const engine = getSelectionEngine();
    if (!engine) return;
    engine.handleClick(
      this.#selectionAdapter(),
      this.#resolveWebGLSelectionClick(ev),
      this.#isKeyboardActivating
    );
  }

  #resolveWebGLSelectionClick(ev: ChartEventPayload): ChartEventPayload {
    if (this.#activeRenderer !== 'webgl' || ev.category !== 'canvas') return ev;
    const target = ev.nativeEvent.target;
    if (!(target instanceof Element) || !target.closest('.mc-label--interactive')) return ev;

    // Full-text label tooltips capture pointer events above the GPU hit surface.
    // Use the same picker for selection while leaving the label's events intact.
    const hit = this.#qs('.mc-webgl-selection-hit');
    const resolved = this.eventEngine.resolveTarget(hit ?? null, ev.nativeEvent);
    if (resolved?.reg.category !== 'item') return ev;
    return {
      ...ev,
      category: resolved.reg.category,
      target: resolved.reg.target,
      targetId: resolved.reg.id,
      data: resolved.reg.data,
      element: resolved.element
    };
  }

  get animationConfig(): Partial<AnimationConfig> | null {
    return this._customAnimationConfig ?? this._config.animation ?? null;
  }
  set animationConfig(val: Partial<AnimationConfig> | null) {
    this._customAnimationConfig = val;
    this._config.animation = val ?? undefined;
    this.#syncSubConfigAndRender();
  }

  get ariaConfig(): Partial<AriaConfig> | null {
    return this._customAriaConfig ?? this._config.aria ?? null;
  }
  set ariaConfig(val: Partial<AriaConfig> | null) {
    this._customAriaConfig = val;
    this._config.aria = val ?? undefined;
    this.#syncSubConfigAndRender();
  }

  public replayAnimation(): void {
    this._renderedLayerSet.clear();
    this.#renderIfReady();
  }

  public resize(width?: number, height?: number): void {
    if (width === undefined && height === undefined) {
      this.#frozenLayout = null;
    }
    if (width !== undefined) {
      this._config.width = width;
      this.setAttribute('width', String(width));
    }
    if (height !== undefined) {
      this._config.height = height;
      this.setAttribute('height', String(height));
    }
    this.#renderIfReady();
  }

  public appendLayer(layer: LayerInput<TData>): void {
    const current = [...this.getResolvedLayerSequence().map((l) => l.input)];
    current.push(layer);
    this._customLayers = current;
    this._config.layers = current;
    this.#renderIfReady();
  }

  public removeLayer(layerName: string): void {
    const childLayer = Array.from(this.children).find(
      (el) =>
        (el.tagName.toLowerCase() === 'mc-chart-layer' ||
          el.tagName.toLowerCase() === 'mc-custom-layer') &&
        el.getAttribute('name') === layerName
    );
    if (childLayer) {
      childLayer.remove();
    }
    const base = this._customLayers ?? [...this.defaultLayers];
    this._customLayers = base.filter((item) => {
      if (typeof item === 'string') return item !== layerName;
      if (typeof item === 'object' && item !== null && 'name' in item)
        return item.name !== layerName;
      return true;
    });
    this._config.layers = this._customLayers;
    this._renderedLayerSet.delete(layerName);
    this.#renderIfReady();
  }

  /**
   * Registers an extension callback that runs immediately after a named built-in layer
   * renders, preserving built-in layer order, keyed transitions, interactions, tooltips,
   * and selection. Returns a disposer function that removes the extension.
   */
  public extendLayer<K extends keyof TLayers & string>(
    layerName: K,
    extension: BuiltInLayerExtension<TData, TLayers[K]>
  ): () => void;
  public extendLayer(
    layerName: string,
    extension: BuiltInLayerExtension<TData, any>
  ): () => void;
  public extendLayer(
    layerName: string,
    extension: BuiltInLayerExtension<TData, any>
  ): () => void {
    let bucket = this.#imperativeLayerExtensions.get(layerName);
    if (!bucket) {
      bucket = new Set();
      this.#imperativeLayerExtensions.set(layerName, bucket);
    }
    bucket.add(extension);
    this.#renderIfConnected();
    return () => {
      const current = this.#imperativeLayerExtensions.get(layerName);
      if (!current?.delete(extension)) return;
      if (current.size === 0) {
        this.#imperativeLayerExtensions.delete(layerName);
      }
      this.#renderIfConnected();
    };
  }

  /**
   * Removes imperatively registered built-in layer extensions for a specific layer,
   * or for all layers when `layerName` is omitted.
   */
  public clearLayerExtensions(layerName?: string): void {
    if (layerName === undefined) {
      if (this.#imperativeLayerExtensions.size === 0) return;
      this.#imperativeLayerExtensions.clear();
      this.#renderIfConnected();
      return;
    }
    if (!this.#imperativeLayerExtensions.delete(layerName)) return;
    this.#renderIfConnected();
  }

  #resolveBuiltInLayerExtensions(
    layerDef: ResolvedChartLayer<TData>
  ): BuiltInLayerExtension<TData, any>[] {
    const extensions: BuiltInLayerExtension<TData, any>[] = [];
    const configured = this._config.layerExtensions?.[
      layerDef.name as keyof TLayers
    ];
    if (typeof configured === 'function') {
      extensions.push(configured);
    } else if (Array.isArray(configured)) {
      for (const fn of configured) {
        if (typeof fn === 'function') extensions.push(fn);
      }
    }
    if (typeof layerDef.element?.extension === 'function') {
      extensions.push(layerDef.element.extension);
    }
    const imperative = this.#imperativeLayerExtensions.get(layerDef.name);
    if (imperative) {
      for (const fn of imperative) {
        extensions.push(fn);
      }
    }
    return extensions;
  }

  public async streamLayers(
    layersToStream?: LayerInput<TData>[],
    intervalMs?: number
  ): Promise<void> {
    if (this.#streamTimer) {
      clearTimeout(this.#streamTimer);
      this.#streamTimer = null;
    }

    const anim = this.resolveAnimationConfig();
    const stepDelay = intervalMs ?? anim.streamDelay ?? 180;
    const targetLayers =
      layersToStream ??
      (this._customLayers ? [...this._customLayers] : [...this.defaultLayers]);

    this.#isStreamingLayers = true;
    this.#setCustomState('streaming', true);
    this.#syncAriaBusy();

    this._renderedLayerSet.clear();
    this._customLayers = [];
    this.render();

    for (let i = 0; i < targetLayers.length; i++) {
      await new Promise<void>((resolve) => {
        this.#streamTimer = setTimeout(() => {
          this._customLayers = targetLayers.slice(0, i + 1);
          this.render();
          resolve();
        }, stepDelay);
      });
    }

    this.#isStreamingLayers = false;
    this.#setCustomState('streaming', false);
    this.#syncAriaBusy();
  }

  public getActiveLayers(): string[] {
    return this.getResolvedLayerSequence().map((l) => l.name);
  }

  #resolveCurrentLayout(
    commitFrozen: boolean,
    useMeasured = true
  ): ResolvedChartLayout {
    if (!this.autoSize && this.#frozenLayout) {
      const { layout, updatedFrozen } = resolveFrozenChartLayout(
        this,
        this._config,
        this.#frozenLayout
      );
      if (commitFrozen) this.#frozenLayout = updatedFrozen;
      return layout;
    }
    return resolveChartLayout(
      this,
      this._config,
      this.labelEngine,
      useMeasured ? this.#measuredLegendSize : null,
      useMeasured ? this.#measuredAxisClearance : null
    );
  }

  public resolveDimensions(): ChartDimensions {
    return this.#resolveCurrentLayout(false).dimensions;
  }

  public resolveMargin(): ChartMargin {
    // autoSize owns the whole layout: computed clearances (axes, title band,
    // legend, markers) size the chart to fill its container, so user-specified
    // margins are ignored while autoSize is on. Margins apply when autoSize is
    // off (fixed or snapshot sizing).
    if (this.autoSize) return { ...this.getDefaultMargin() };
    return resolveChartMargin(
      this.getDefaultMargin(),
      this._config.margin,
      this.getAttribute('margin')
    );
  }

  public resolveTheme(): ChartTheme {
    return resolveChartTheme(this, this._config, this._customTheme);
  }

  public resolveScaleConfig(): ScaleConfig {
    return resolveChartScaleConfig(
      this,
      this._config,
      this.getDefaultScaleConfig(),
      this._customScaleConfig
    );
  }

  public resolveIsInteractive(): boolean {
    if (this._config.isInteractive !== undefined) {
      return this._config.isInteractive !== false;
    }
    if (this.hasAttribute('is-interactive')) {
      return this.getAttribute('is-interactive') !== 'false';
    }
    return true;
  }

  public resolveViewConfig(): ViewConfig {
    return resolveChartViewConfig(this, this._config, this._customViewConfig);
  }

  public resolveAnimationConfig(): AnimationConfig {
    return resolveChartAnimationConfig(this, this._config, this._customAnimationConfig);
  }

  public resolveAriaConfig(): AriaConfig {
    return resolveChartAriaConfig(this, this._config, this._customAriaConfig);
  }

  public resolveGradientConfig(): ChartGradientConfig | null {
    return resolveChartGradientConfig(this, this._config);
  }

  public resolvePatternDefsAndRules(theme?: ChartTheme): {
    defs: SvgFillDef[];
    fill: FillRule[];
  } {
    return resolveChartPatternDefsAndRules(this, this._config, theme);
  }

  public resolveMarkersConfig(): MarkerConfig[] {
    return resolveChartMarkersConfig(this, this._config, this._customMarkers);
  }

  /**
   * Initializes `ctx.markers`, `ctx.thresholds`, and `ctx.evaluateThresholds`
   * once `ctx.xScale` and `ctx.yScale` are constructed.
   */
  protected setupMarkersAndThresholds(ctx: ChartRenderContext<TData>): void {
    const rawMarkers = this.resolveMarkersConfig();
    const resolvedMarkers = this.markerEngine.resolveMarkers(
      rawMarkers,
      ctx.xScale,
      ctx.yScale,
      ctx.innerWidth,
      ctx.innerHeight,
      ctx.data
    );
    const thresholdCtrl =
      this.markerEngine.createThresholdContext(resolvedMarkers);

    ctx.markers = resolvedMarkers;
    ctx.thresholds = {
      markers: thresholdCtrl.markers,
      matchedItems: thresholdCtrl.matchedItems,
      underThresholdItems: thresholdCtrl.underThresholdItems,
      aboveThresholdItems: thresholdCtrl.aboveThresholdItems,
      evaluate: thresholdCtrl.evaluate
    };
    ctx.evaluateThresholds = thresholdCtrl.evaluate;
    this._recordMatchedThresholdItem = thresholdCtrl.recordMatchedItem;

    if (Array.isArray(ctx.state?.cells)) {
      for (const cell of ctx.state.cells) {
        if (!cell || cell.isEmpty || !Number.isFinite(cell.value)) continue;
        const evalRes = thresholdCtrl.evaluate(
          cell.value,
          cell,
          'y',
          cell.color
        );
        if (evalRes.matched) {
          if (evalRes.effectiveColor) {
            cell.color = evalRes.effectiveColor;
          }
          thresholdCtrl.recordMatchedItem(
            {
              id: `${cell.rowId}-${cell.colId}`,
              seriesId: cell.rowId,
              category: cell.colId,
              value: cell.value,
              px: cell.x,
              py: cell.y,
              width: cell.width,
              height: cell.height,
              originalColor: cell.color,
              datum: cell
            },
            evalRes
          );
        }
      }
    }
  }

  public resolveLabelOverrides(): LabelStyleOverride[] {
    return resolveChartLabelOverrides(this, this._config);
  }

  protected get supportsMarkers(): boolean {
    return this.defaultLayers.includes('markers');
  }

  protected getResolvedLayerSequence(): ResolvedChartLayer<TData>[] {
    return resolveChartLayers(
      this,
      {
        ...(this.supportsMarkers
          ? { markers: (ctx: ChartRenderContext<TData>) => this.markerEngine.renderMarkersLayer(ctx) }
          : {}),
        ...this.getLayerRenderers()
      },
      Boolean(this._customLayers || this._config.layers)
    );
  }

  protected cancelTransitions(_clearSnapshot = false): void {}

  protected get retainedItemLayer(): string | undefined {
    return undefined;
  }

  protected get retainedItemLayers(): readonly string[] {
    const layer = this.retainedItemLayer;
    return layer ? [layer] : [];
  }

  protected prepareContext(_ctx: ChartRenderContext<TData>): void {}

  protected afterRender(_ctx: ChartRenderContext<TData>): void {}

  public render(): void {
    // Internal layers can request a render during connection, before a deferred chart is visible.
    if (!this.shadowRoot || this.hasAttribute('data-defer-initial-render')) return;

    const svg = this.#qs<SVGSVGElement>('.mc-chart-svg');
    const rootGroup = this.#qs<SVGGElement>('.mc-chart-root');
    const viewportGroup = this.#qs<SVGGElement>('.mc-chart-viewport');
    const controlsEl = this.#qs<HTMLDivElement>('.mc-view-controls');
    const containerEl = this.#qs<HTMLDivElement>('.mc-chart-container');
    const defs = this.#qs('.mc-chart-defs');
    const ariaTableContainer = this.#qs<HTMLDivElement>('.mc-aria-table-container');
    if (!svg || !rootGroup || !viewportGroup) return;

    let layout = this.#resolveCurrentLayout(true, false);
    let dims = layout.dimensions;
    this._chartState.__legendInnerClearance = layout.legendInnerClearance;
    this.#lastRenderedWidth = dims.width;
    this.#lastRenderedHeight = dims.height;
    this._lastMargin = dims.margin;

    const isInteractive = this.resolveIsInteractive();
    const i18n = this.resolveI18n();
    const theme = this.resolveTheme();
    const scaleConfig = this.resolveScaleConfig();
    const viewConfig = this.resolveViewConfig();
    const animationConfig = this.resolveAnimationConfig();
    const ariaConfig = this.resolveAriaConfig();
    const legendConfig = this.resolveLegendConfig();
    const zoomFeatureEnabled = isChartFeatureEnabled('zoom');

    const effectiveTitle = this.#prepareRenderHost(
      svg,
      rootGroup,
      containerEl,
      dims,
      isInteractive,
      i18n,
      theme,
      viewConfig,
      ariaConfig,
      zoomFeatureEnabled
    );

    if (this.#handleNonReadyState(svg, rootGroup, containerEl, controlsEl, defs, ariaTableContainer, theme)) {
      return;
    }

    this.cancelTransitions(false);
    const previousItemGroups = this.#retainedItemGroups;
    this.#retainedItemGroups = undefined;
    rootGroup.replaceChildren();
    this._decoratedAriaItems = [];
    this.#selectableRecords.clear();
    defs?.replaceChildren();

    if (controlsEl) {
      controlsEl.hidden = !(zoomFeatureEnabled && isInteractive && viewConfig.showControls);
    }

    const isRecoveringFromState =
      this.#currentChartState === 'loading' || this.#currentChartState === 'empty';
    this.#syncStateOverlay('ready', theme);

    const { defs: fillDefs, fill: fillRules } = this.resolvePatternDefsAndRules(theme);
    this.patternEngine.prepare(defs, fillDefs, fillRules);

    const selectionConfig = this.resolveSelectionConfig();
    const ctx = this.#createRenderContext(
      dims,
      theme,
      i18n,
      scaleConfig,
      viewConfig,
      animationConfig,
      ariaConfig,
      legendConfig,
      isInteractive,
      isChartFeatureEnabled('selection') && selectionConfig.enabled,
      svg,
      rootGroup
    );

    const prepareModelAndMarkers = () => {
      this.prepareContext(ctx);
      if (this.supportsMarkers && ctx.markers.length === 0 && this.resolveMarkersConfig().length > 0) {
        this.setupMarkersAndThresholds(ctx);
      }
    };
    prepareModelAndMarkers();

    const layers = this.getResolvedLayerSequence();
    layout = this.#refineAutoSizeLayout(layout, layers, legendConfig, theme, rootGroup, ctx, prepareModelAndMarkers);
    dims = layout.dimensions;

    // Snapshot the final plottable layout so turning autoSize off freezes outer size, margins, and plot position.
    if (this.autoSize || !this.#frozenLayout) {
      this.#frozenLayout = createFrozenChartLayout(this, this._config, layout);
    }

    this.#syncWebGLSurfaceForRender(layers, dims, theme, svg, containerEl, ctx);
    this.#renderChartTitle(rootGroup, dims, theme, i18n);
    if (containerEl) {
      const revealDuration = animationConfig.enabled ? Math.max(0, animationConfig.duration) : 0;
      containerEl.style.setProperty('--_mc-layer-reveal-duration', `${revealDuration}ms`);
      containerEl.style.setProperty(
        '--_mc-layer-reveal-easing',
        this.animationEngine.getCssEasing(animationConfig.easing)
      );
    }
    this.#renderLayerSequence(layers, rootGroup, ctx, animationConfig, previousItemGroups, isRecoveringFromState);

    this.afterRender(ctx);
    this.#finalizeSelectionAfterRender(svg, containerEl, selectionConfig);

    if (ariaTableContainer) {
      ariaTableContainer.innerHTML =
        isInteractive && ariaConfig.enabled && ariaConfig.includeDataTable
          ? this.ariaEngine.buildAccessibleDataTableHtml(effectiveTitle, this._decoratedAriaItems, i18n)
          : '';
    }

    this.#finalizeZoomControls(svg, viewportGroup, viewConfig, dims, zoomFeatureEnabled);
    syncChartFocusRing(this.shadowRoot);
    this.#setCustomState('rendered', true);
    this.#commitChartState('ready');
  }

  #prepareRenderHost(
    svg: SVGSVGElement,
    rootGroup: SVGGElement,
    containerEl: HTMLDivElement | null,
    dims: ChartDimensions,
    isInteractive: boolean,
    i18n: ChartI18n,
    theme: ChartTheme,
    viewConfig: ViewConfig,
    ariaConfig: AriaConfig,
    zoomFeatureEnabled: boolean
  ): string {
    this.eventEngine.resetHoverState();
    if (isInteractive) {
      this.eventEngine.attach({
        host: this,
        svg,
        getChartType: () => this.chartType,
        getConfig: () => this._config,
        getMargin: () => this._lastMargin
      });
    } else {
      this.eventEngine.detach();
    }

    if (didI18nChange(this.#lastI18n, i18n)) {
      this.hideTooltip();
      this.hideLegendTooltip();
    }
    this.#lastI18n = i18n;

    if (containerEl) {
      containerEl.classList.toggle('mc-chart-container--static', !isInteractive);
      containerEl.lang = i18n.locale;
      containerEl.dir = i18n.direction;
    }
    this.#setCustomState('static', !isInteractive);
    syncInteractiveTooltips(this, isInteractive);
    syncTooltipPointerTracking(this, isInteractive);

    this.labelEngine.setDirection(i18n.direction);
    const labelOverrides = this.resolveLabelOverrides();
    this._chartState.__labelOverrides = labelOverrides;
    this.labelEngine.setOverrides(labelOverrides);
    this.labelEngine.setCustomRenderer(this.labelRenderer);
    this.labelEngine.setTooltipHandlers(
      isInteractive
        ? {
            showTooltip: (content, clientX, clientY, overrideConfig) =>
              this.showTooltip(content, clientX, clientY, theme, overrideConfig),
            hideTooltip: () => this.hideTooltip(),
            isFocusable: ariaConfig.isFocusable
          }
        : undefined
    );

    svg.setAttribute('width', String(dims.width));
    svg.setAttribute('height', String(dims.height));
    svg.setAttribute('viewBox', `0 0 ${dims.width} ${dims.height}`);
    svg.style.background = theme.background;
    svg.setAttribute('lang', i18n.locale);
    svg.setAttribute('direction', i18n.direction);

    syncViewControlButtons(this.shadowRoot, viewConfig, i18n, theme);
    this.#setCustomState('zoomable', zoomFeatureEnabled && viewConfig.zoomable);

    const effectiveTitle =
      ariaConfig.label || this.chartTitle || i18n.message('chartTitle', { chartType: this.chartType });
    const titleEl = this.#qs('#mc-svg-title');
    const descEl = this.#qs('#mc-svg-desc');
    if (titleEl) titleEl.textContent = effectiveTitle;
    if (descEl) {
      descEl.textContent =
        ariaConfig.description ||
        (isInteractive
          ? i18n.message('chartDescription', { chartType: this.chartType })
          : i18n.message('chartDescriptionStatic', { chartType: this.chartType }));
    }
    if (ariaConfig.label) svg.setAttribute('aria-label', ariaConfig.label);
    else svg.removeAttribute('aria-label');

    rootGroup.setAttribute('transform', `translate(${dims.margin.left}, ${dims.margin.top})`);
    return effectiveTitle;
  }

  #handleNonReadyState(
    svg: SVGSVGElement,
    rootGroup: SVGGElement,
    containerEl: HTMLDivElement | null,
    controlsEl: HTMLDivElement | null,
    defs: Element | null,
    ariaTableContainer: HTMLDivElement | null,
    theme: ChartTheme
  ): boolean {
    const isLoading = this.loading;
    const hasData = this.hasPlottableData(this._data);
    if (!isLoading && this._data !== null && hasData) return false;

    this.#measuredLegendSize = null;
    this.#measuredAxisClearance = null;
    this.cancelTransitions(this._data === null || !hasData);
    this.hideTooltip();
    this.hideLegendTooltip();
    if (controlsEl) controlsEl.hidden = true;
    if (!isLoading || this._data === null || !hasData) {
      rootGroup.replaceChildren();
      this.#retainedItemGroups = undefined;
      defs?.replaceChildren();
      this._decoratedAriaItems = [];
      ariaTableContainer?.replaceChildren();
      this.#webglSurface?.deactivate(theme, svg, containerEl);
      this.#setActiveRenderer('svg', svg, containerEl);
      this.#setCustomState('rendered', false);
    }
    this.#applyChartState(isLoading ? 'loading' : 'empty', theme);
    return true;
  }

  #createRenderContext(
    dims: ChartDimensions,
    theme: ChartTheme,
    i18n: ChartI18n,
    scaleConfig: ScaleConfig,
    viewConfig: ViewConfig,
    animationConfig: AnimationConfig,
    ariaConfig: AriaConfig,
    legendConfig: ResolvedLegendConfig,
    isInteractive: boolean,
    isSelectionEnabled: boolean,
    svg: SVGSVGElement,
    rootGroup: SVGGElement
  ): ChartRenderContext<TData> {
    const initialThresholdCtrl = this.markerEngine.createThresholdContext([]);

    const ctx: ChartRenderContext<TData> = {
      chartType: this.chartType,
      config: this._config,
      data: this._data as TData,
      width: dims.width,
      height: dims.height,
      innerWidth: dims.innerWidth,
      innerHeight: dims.innerHeight,
      margin: dims.margin,
      theme,
      i18n,
      scaleConfig,
      viewConfig,
      animationConfig,
      ariaConfig,
      isInteractive,
      isSelectionEnabled,
      renderer: 'svg',
      getViewportTransform: () => this.#viewController?.getTransform() ?? { k: 1, x: 0, y: 0 },
      legendConfig,
      markers: [],
      thresholds: initialThresholdCtrl,
      colorScale: createOrdinalColorScale(theme),
      svg,
      rootGroup,
      layerGroup: rootGroup,
      d3: getChartD3(),
      renderLabel: (parent: SVGElement, descriptor: LabelDescriptor) =>
        this.labelEngine.renderLabel(parent, descriptor, theme),
      measureText: (text: string, options?: Partial<LabelDescriptor>) => {
        if (options?.type) {
          const { descriptor } = this.labelEngine.resolveDescriptor(
            { x: 0, y: 0, ...options, text, type: options.type },
            theme
          );
          return this.labelEngine.measure(descriptor.text, descriptor, theme);
        }
        return this.labelEngine.measure(text, options, theme);
      },
      decorateAriaItem: (element, item, options) => {
        if (!isInteractive) return element;
        const decorated = this.ariaEngine.decorateItem(
          element,
          item,
          ariaConfig,
          this._config,
          {
            onItemFocus: (focusedItem, label, description, el) =>
              this.#handleAriaItemFocus(focusedItem, label, description, el),
            onItemActivate: (activatedItem, label, el) =>
              this.#handleAriaItemActivate(activatedItem, label, el),
            onItemEscape: () => {
              if (this.selectable && this.#selectedIds.length > 0) {
                this.clearSelection({ source: 'keyboard' });
              }
            },
            navigateRelative: (currentEl, delta) => {
              if (options?.navigateRelative) options.navigateRelative(delta);
              else this.#navigateAriaItems(currentEl, delta);
            }
          },
          i18n
        );
        decorated.setAttribute('data-aria-id', item.id);
        if (options?.virtual) return decorated;
        this._decoratedAriaItems.push({
          item,
          label: decorated.getAttribute('aria-label') || item.id
        });
        const existingRecord = this.#selectableRecords.get(item.id);
        this.#selectableRecords.set(item.id, {
          id: item.id,
          element: decorated,
          ariaItem: item,
          ...(existingRecord?.eventReg ? { eventReg: existingRecord.eventReg } : {})
        });
        return decorated;
      },
      registerVirtualAriaItem: (item) => {
        if (!isInteractive || !ariaConfig.enabled || !ariaConfig.includeDataTable) return;
        this._decoratedAriaItems.push({
          item,
          label: this.ariaEngine.resolveItemLabel(item, ariaConfig, this._config, i18n)
        });
      },
      animateItem: (element: SVGElement, spec: ItemAnimationSpec) =>
        this.animationEngine.animateItem(element, spec, animationConfig),
      registerEventTarget: <TEventData = any>(
        element: Element,
        registration: ChartEventTargetRegistration<TEventData>
      ) => {
        if (!isInteractive) return element;
        const registered = this.eventEngine.registerTarget(element, registration);
        if (
          registration.category === 'item' &&
          registration.id !== undefined &&
          registration.target !== 'sunburstCenter' &&
          registration.target !== 'lineSlice' &&
          registration.target !== 'gaugeNeedle' &&
          registration.target !== 'treeLink'
        ) {
          const id = element.getAttribute('data-aria-id') ?? registration.id;
          const existingRecord = this.#selectableRecords.get(id);
          if (existingRecord) {
            existingRecord.eventReg = registration;
          } else if (element instanceof SVGElement) {
            this.#selectableRecords.set(id, { id, element, eventReg: registration });
          }
        }
        return registered;
      },
      registerEventTargetResolver: (
        element: Element,
        resolver: (nativeEvent: Event) => ChartEventTargetRegistration | null
      ) => {
        if (!isInteractive) return element;
        if (isSelectionEnabled && ctx.renderer === 'webgl') {
          element.classList.add('mc-webgl-selection-hit');
        }
        return this.eventEngine.registerTargetResolver(element, resolver);
      },
      registerWebGLSelectionItem: isSelectionEnabled
        ? (id, item) => this.#selectableRecords.set(id, { id, webglItem: item })
        : undefined,
      evaluateThresholds: initialThresholdCtrl.evaluate,
      showTooltip: (content, clientX, clientY, overrideConfig) =>
        this.showTooltip(content, clientX, clientY, theme, overrideConfig),
      hideTooltip: () => this.hideTooltip(),
      showLegendTooltip: (content, clientX, clientY) =>
        this.showLegendTooltip(content, clientX, clientY, theme),
      hideLegendTooltip: () => this.hideLegendTooltip(),
      resolveFill: (matchCtx: FillMatchContext) => this.patternEngine.resolveFill(matchCtx),
      resolveDefUrl: (raw: string | undefined, baseColor: string) =>
        this.patternEngine.resolveDefUrl(raw, baseColor),
      state: this._chartState
    };
    return ctx;
  }

  #refineAutoSizeLayout(
    layout: ResolvedChartLayout,
    layers: ResolvedChartLayer<TData>[],
    legendConfig: ResolvedLegendConfig,
    theme: ChartTheme,
    rootGroup: SVGGElement,
    ctx: ChartRenderContext<TData>,
    prepareModelAndMarkers: () => void
  ): ResolvedChartLayout {
    this.#measuredLegendSize = null;
    this.#measuredAxisClearance = null;
    if (!this.autoSize) return layout;

    const builtInLegendsLayer =
      legendConfig.enabled && !(this.chartType === 'heatmap' && isHeatmapColorLegend(legendConfig))
        ? layers.find((layerDef) => layerDef.builtIn && layerDef.name === 'legends')
        : undefined;
    const builtInAxesLayer =
      this.chartType !== 'radar'
        ? layers.find((layerDef) => layerDef.builtIn && layerDef.name === 'axes')
        : undefined;
    if (!builtInLegendsLayer && !builtInAxesLayer) return layout;

    let current = layout;
    for (let pass = 0; pass < 2; pass++) {
      const dims = current.dimensions;
      if (builtInLegendsLayer) {
        ctx.state.__measureLegendOnly = true;
        ctx.state.__measuredLegendLayout = null;
        try {
          builtInLegendsLayer.render(ctx);
        } finally {
          ctx.state.__measureLegendOnly = false;
        }
        const measured = ctx.state.__measuredLegendLayout as ComputedLegendLayout | null;
        this.#measuredLegendSize =
          measured && measured.items.length > 0
            ? {
                position: legendConfig.position,
                wrap: legendConfig.wrap,
                width: dims.width,
                height: dims.height,
                boxWidth: measured.boxWidth,
                boxHeight: measured.boxHeight
              }
            : null;
      }

      if (builtInAxesLayer) {
        ctx.state.__measureAxesOnly = true;
        ctx.state.__measuredAxisClearance = null;
        try {
          builtInAxesLayer.render(ctx);
        } finally {
          ctx.state.__measureAxesOnly = false;
        }
        const axis = ctx.state.__measuredAxisClearance as ChartMargin | null;
        this.#measuredAxisClearance =
          axis && (axis.top > 0 || axis.right > 0 || axis.bottom > 0 || axis.left > 0)
            ? { width: dims.width, height: dims.height, ...axis }
            : null;
      }

      const refined = resolveChartLayout(
        this,
        this._config,
        this.labelEngine,
        this.#measuredLegendSize,
        this.#measuredAxisClearance
      );
      const rm = refined.dimensions.margin;
      if (
        rm.top === dims.margin.top &&
        rm.right === dims.margin.right &&
        rm.bottom === dims.margin.bottom &&
        rm.left === dims.margin.left
      ) {
        return current;
      }

      const innerWidthChanged = refined.dimensions.innerWidth !== dims.innerWidth;
      this._lastMargin = refined.dimensions.margin;
      this._chartState.__legendInnerClearance = refined.legendInnerClearance;
      rootGroup.setAttribute(
        'transform',
        `translate(${refined.dimensions.margin.left}, ${refined.dimensions.margin.top})`
      );
      ctx.margin = refined.dimensions.margin;
      ctx.innerWidth = refined.dimensions.innerWidth;
      ctx.innerHeight = refined.dimensions.innerHeight;
      const resetThresholds = this.markerEngine.createThresholdContext([]);
      ctx.markers = [];
      ctx.thresholds = resetThresholds;
      ctx.evaluateThresholds = resetThresholds.evaluate;
      ctx.xScale = undefined;
      ctx.yScale = undefined;
      ctx.colorScale = createOrdinalColorScale(theme);
      prepareModelAndMarkers();
      current = refined;

      if (!innerWidthChanged) return current;
    }

    return current;
  }

  #syncWebGLSurfaceForRender(
    layers: ResolvedChartLayer<TData>[],
    dims: ChartDimensions,
    theme: ChartTheme,
    svg: SVGSVGElement,
    containerEl: HTMLDivElement | null,
    ctx: ChartRenderContext<TData>
  ): void {
    let activeRenderer: ActiveChartRenderer = 'svg';
    ctx.state.__webglPending = false;
    const rMode = this.renderer;
    if (
      this.supportsWebGL &&
      containerEl &&
      (rMode === 'webgl' || (rMode === 'auto' && this.getWebGLItemCount(ctx) >= this.webglThreshold))
    ) {
      const needsFullRenderer =
        this.localName !== `mc-${this.chartType}-chart` ||
        layers.some((layer) => !layer.builtIn || this.#resolveBuiltInLayerExtensions(layer).length > 0);
      const factory = getWebGLSurfaceFactory(needsFullRenderer ? undefined : this.chartType);
      if (!factory) {
        if (this.loadWebGLRenderer(needsFullRenderer)) {
          ctx.state.__webglPending = true;
        }
      } else {
        const surface = this.#webglSurface;
        if (
          surface &&
          ((!surface.isAvailable && !surface.isContextLost) ||
            (needsFullRenderer && this.#webglSurfaceFactory !== factory))
        ) {
          surface.destroy();
          this.#webglSurface = null;
        }
        if (!this.#webglSurface) {
          this.#webglSurface = factory(containerEl, svg, () => this.#renderIfConnected());
          this.#webglSurfaceFactory = factory;
        }
        if (this.#webglSurface?.isAvailable) {
          activeRenderer = 'webgl';
          this.#webglSurface.activate(dims, theme, svg, containerEl, ctx.getViewportTransform!());
          ctx.webgl = this.#webglSurface;
        }
      }
    }
    if (activeRenderer === 'svg') {
      this.#webglSurface?.deactivate(theme, svg, containerEl);
    }
    ctx.renderer = activeRenderer;
    this.#setActiveRenderer(activeRenderer, svg, containerEl);
  }

  #renderChartTitle(
    rootGroup: SVGGElement,
    dims: ChartDimensions,
    theme: ChartTheme,
    i18n: ChartI18n
  ): void {
    if (!this.chartTitle) return;
    const titleG = document.createElementNS(SVG_NS, 'g');
    titleG.setAttribute('class', 'mc-layer mc-layer--title');
    const renderedTitle = this.labelEngine.renderLabel(
      titleG,
      {
        id: 'chart-title',
        text: this.chartTitle,
        x: i18n.direction === 'rtl' ? dims.innerWidth : 0,
        y: getChartTitleY(dims.margin.top, theme),
        type: 'title',
        anchor: 'start',
        baseline: 'middle',
        maxWidth: Math.max(80, dims.innerWidth),
        fontSize: theme.fontSize + 3,
        fontWeight: 700,
        color: theme.textColor
      },
      theme
    );
    if (renderedTitle) {
      this.eventEngine.registerTarget(renderedTitle, {
        target: 'title',
        category: 'title',
        id: 'chart-title',
        data: { id: 'chart-title', text: this.chartTitle }
      });
    }
    rootGroup.appendChild(titleG);
  }

  #renderLayerSequence(
    layers: ResolvedChartLayer<TData>[],
    rootGroup: SVGGElement,
    ctx: ChartRenderContext<TData>,
    animationConfig: AnimationConfig,
    previousItemGroups: Map<string, SVGGElement> | undefined,
    isRecoveringFromState: boolean
  ): void {
    const retainedLayers = this.retainedItemLayers;
    layers.forEach((layerDef, index) => {
      const isNewLayer = !this._renderedLayerSet.has(layerDef.name);
      const retain =
        layerDef.builtIn &&
        retainedLayers.includes(layerDef.name) &&
        !this.#retainedItemGroups?.has(layerDef.name);
      const retainedGroup =
        retain && !isNewLayer && !isRecoveringFromState
          ? previousItemGroups?.get(layerDef.name)
          : undefined;
      const layerG = retainedGroup ?? document.createElementNS(SVG_NS, 'g');
      if (retain) (this.#retainedItemGroups ??= new Map()).set(layerDef.name, layerG);
      layerG.setAttribute(
        'class',
        `mc-layer mc-layer--${layerDef.name}${
          (isNewLayer || isRecoveringFromState) && animationConfig.enabled
            ? ' mc-layer--entering'
            : ''
        }`
      );
      layerG.setAttribute('data-layer-name', layerDef.name);
      layerG.setAttribute('part', `layer layer-${layerDef.name}`);

      rootGroup.appendChild(layerG);
      ctx.layerGroup = layerG;
      const extensions = layerDef.builtIn ? this.#resolveBuiltInLayerExtensions(layerDef) : [];
      if (extensions.length > 0) {
        beginLayerItemCollection(ctx);
        let items;
        try {
          layerDef.render(ctx);
        } finally {
          items = endLayerItemCollection(ctx);
        }
        const extensionCtx: BuiltInLayerExtensionContext<TData, any> = {
          ...ctx,
          layerName: layerDef.name,
          items
        };
        for (const extend of extensions) {
          extend(extensionCtx);
        }
      } else {
        layerDef.render(ctx);
      }

      this._renderedLayerSet.add(layerDef.name);
      if (isNewLayer) {
        emitChartEvent(this, 'mc-layer-rendered', {
          layerName: layerDef.name,
          index,
          total: layers.length,
          chartType: this.chartType
        });
      }
    });
  }

  #finalizeZoomControls(
    svg: SVGSVGElement,
    viewportGroup: SVGGElement,
    viewConfig: ViewConfig,
    dims: ChartDimensions,
    zoomFeatureEnabled: boolean
  ): void {
    if (zoomFeatureEnabled) {
      const vc = this.#ensureViewController();
      vc?.setBrushPreviewHandler?.((rect) => {
        if (this.#activeRenderer === 'webgl') {
          this.#webglSurface?.setBrushRect?.(rect);
        }
      });
      vc?.bindControls();
      vc?.configure(svg, viewportGroup, viewConfig, dims);
      if (this.#activeRenderer === 'webgl' && this.#webglSurface?.isAvailable) {
        this.#webglSurface.setTransform(vc?.getTransform() ?? { k: 1, x: 0, y: 0 });
      }
      return;
    }

    this.#viewController?.destroy();
    viewportGroup.removeAttribute('transform');
    svg.querySelector('.mc-view-brush')?.remove();
    this.#setCustomState('zoomed', false);
    if (this.#activeRenderer === 'webgl' && this.#webglSurface?.isAvailable) {
      this.#webglSurface.setTransform({ k: 1, x: 0, y: 0 });
    }
  }

  #handleAriaItemFocus(
    item: AriaItemDescriptor,
    label: string,
    description?: string,
    _element?: SVGElement
  ): void {
    if (!this.resolveIsInteractive()) return;
    const ariaConfig = this.resolveAriaConfig();
    if (ariaConfig.announceOnFocus) {
      const liveEl = this.#qs<HTMLDivElement>('.mc-aria-live');
      if (liveEl) {
        liveEl.textContent = description ? `${label}. ${description}` : label;
      }
    }
    emitChartEvent(this, 'mc-aria-focus', {
      item,
      label,
      description,
      chartType: this.chartType
    });
  }

  #finalizeSelectionAfterRender(
    svg: SVGSVGElement,
    containerEl: HTMLDivElement | null,
    selectionConfig: ResolvedSelectionConfig
  ): void {
    const engine = getSelectionEngine();
    const isEnabled = Boolean(engine) && selectionConfig.enabled;
    const hasSelection = engine
      ? engine.finalizeRender(this.#selectionAdapter())
      : false;
    if (!engine) {
      svg.removeAttribute('data-has-selection');
      svg.removeAttribute('data-selection-mode');
      containerEl?.removeAttribute('data-has-selection');
    }
    this.#setCustomState('selectable', isEnabled);
    this.#setCustomState('has-selection', hasSelection);
  }

  #handleAriaItemActivate(
    item: AriaItemDescriptor,
    label: string,
    element: SVGElement
  ): void {
    this.#isKeyboardActivating = true;
    try {
      element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    } finally {
      this.#isKeyboardActivating = false;
    }
    emitChartEvent(this, 'mc-item-activate', {
      item,
      label,
      chartType: this.chartType
    });
  }

  #navigateAriaItems(
    currentEl: SVGElement,
    delta: number | 'first' | 'last'
  ): void {
    const allItems = Array.from(
      this.shadowRoot?.querySelectorAll<SVGElement>('.mc-aria-item[tabindex="0"]') ?? []
    );
    if (allItems.length === 0) return;

    if (delta === 'first') {
      allItems[0].focus();
      return;
    }
    if (delta === 'last') {
      allItems[allItems.length - 1].focus();
      return;
    }

    const currIdx = allItems.indexOf(currentEl);
    if (currIdx !== -1) {
      allItems[(currIdx + delta + allItems.length) % allItems.length]?.focus();
    }
  }

  /**
   * Resolves unified legend configuration by merging `chart.config.legend`
   * with any declarative `<mc-legend>` child placed inside the chart.
   */
  public resolveLegendConfig(): ResolvedLegendConfig {
    return resolveChartLegendConfig(this, this._config);
  }

  /**
   * Resolves active unified tooltip configuration by merging `chart.config.tooltip`
   * with any declarative `<mc-tooltip>` child placed inside the chart.
   */
  public resolveTooltipConfig(): TooltipConfig {
    return resolveChartTooltipConfig(this, this._config, () =>
      this.getDefaultTooltipPosition()
    );
  }

  /**
   * Returns the dedicated singleton legend `<mc-tooltip>` instance owned by this
   * chart (separate from the chart data item tooltip), or `null` when static
   * (`isInteractive = false`) or when `features.tooltip` is `false`.
   */


  public getLegendTooltipElement(): MCTooltipElement | null {
    return getInternalTooltip(this, '.mc-legend-tooltip');
  }

  /**
   * Returns the single internal `<mc-tooltip>` Web Component instance owned by
   * this chart (one per chart for performance), or `null` when static
   * (`isInteractive = false`) or when `features.tooltip` is `false`.
   */
  public getTooltipElement(): MCTooltipElement | null {
    return getInternalTooltip(this, '.mc-tooltip');
  }

  public showLegendTooltip(
    content: TooltipInput<LegendItem>,
    clientX: number,
    clientY: number,
    theme?: ChartTheme
  ): void {
    showLegendTooltipForHost(this, this._data, content, clientX, clientY, theme);
  }

  public showTooltip(
    content: TooltipInput,
    clientX: number,
    clientY: number,
    theme?: ChartTheme,
    overrideConfig?: TooltipConfig<any>
  ): void {
    showItemTooltipForHost(
      this,
      this._data,
      content,
      clientX,
      clientY,
      theme,
      overrideConfig
    );
  }

  public hideLegendTooltip(): void {
    hideTooltipForTarget(this, 'legend');
  }

  public hideTooltip(): void {
    hideTooltipForTarget(this, 'item');
  }

  #isInsideTooltipSlot(node: Node | null): boolean {
    const el = node instanceof Element ? node : node?.parentElement ?? null;
    const slotted = el?.closest?.('[slot="tooltip"]');
    return Boolean(slotted && slotted.parentElement === this);
  }

  #setupChildObservers(): void {
    if (!this.#mutationObserver) {
      this.#mutationObserver = new MutationObserver((records) => {
        if (
          records.length > 0 &&
          records.every((record) => this.#isInsideTooltipSlot(record.target))
        ) {
          return;
        }
        if (this._isConnected) {
          this.render();
        }
      });
      this.#mutationObserver.observe(this, { childList: true, subtree: true });
    }

    this.addEventListener('mc-layer-change', (e) => {
      e.stopPropagation();
      if (this._isConnected && !this.#isTogglingZoom && !this.#suppressAttributeRender) {
        this.render();
      }
    });
  }

  #syncAutoSizeObserver(): void {
    this.#setCustomState('auto-size', this.autoSize);
    if (!this.autoSize || typeof ResizeObserver === 'undefined') {
      this.#teardownAutoSizeObserver();
      return;
    }
    if (this.#resizeObserver) return;

    this.#resizeObserver = new ResizeObserver(() => {
      if (!this._isConnected || this.hasAttribute('data-defer-initial-render')) {
        return;
      }
      const dims = this.resolveDimensions();
      if (
        dims.width > 0 &&
        dims.height > 0 &&
        dims.width === this.#lastRenderedWidth &&
        dims.height === this.#lastRenderedHeight
      ) {
        return;
      }
      this.render();
    });

    this.#resizeObserver.observe(this);
    if (this.parentElement) {
      this.#resizeObserver.observe(this.parentElement);
    }
  }

  #teardownAutoSizeObserver(): void {
    if (this.#resizeObserver) {
      this.#resizeObserver.disconnect();
      this.#resizeObserver = null;
    }
  }

  #parseDataAttribute(raw: string | null): void {
    if (!raw) {
      this._data = null;
      return;
    }
    try {
      this._data = JSON.parse(raw);
    } catch {
      // Ignore malformed partial JSON while streaming
    }
  }

  #parseConfigAttribute(raw: string | null): void {
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        this.setConfig(parsed);
      }
    } catch {
      // Ignore malformed partial JSON while streaming
    }
  }

  #syncAriaBusy(): void {
    syncAriaBusyAttribute(this, this.#internals, this.loading || this.#isStreamingLayers);
  }

  #syncStateOverlay(nextState: ChartStateKind, theme: ChartTheme): void {
    this.#setCustomState('loading', nextState === 'loading');
    this.#setCustomState('empty', nextState === 'empty');
    this.#syncAriaBusy();
    syncStateOverlayElement(
      this.getStateElement(),
      nextState,
      theme,
      this.loadingText,
      this.emptyText
    );
  }

  #commitChartState(nextState: ChartStateKind): void {
    if (this.#currentChartState === nextState) return;
    const previousState = this.#currentChartState;
    this.#currentChartState = nextState;
    emitChartEvent<ChartStateChangeDetail>(this, 'mc-state-change', {
      state: nextState,
      previousState,
      chartType: this.chartType
    });
  }

  #applyChartState(nextState: ChartStateKind, theme: ChartTheme): void {
    this.#syncStateOverlay(nextState, theme);
    this.#commitChartState(nextState);
  }

  #setCustomState(stateName: string, active: boolean): void {
    if (this.#internals && this.#internals.states) {
      try {
        if (active) this.#internals.states.add(stateName);
        else this.#internals.states.delete(stateName);
      } catch {
        // Ignore if CustomStateSet isn't supported
      }
    }
  }
}
