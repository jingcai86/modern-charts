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
  resolveChartAnimationConfig,
  resolveChartAriaConfig,
  resolveChartLegendConfig,
  resolveChartScaleConfig,
  resolveChartTooltipConfig,
  resolveChartViewConfig
} from './chart-config';
import { resolveElementAnchor } from './tooltip-anchor';
import { getItemTooltipContent } from './item-tooltip-content';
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
  getCsvExporter,
  getImageExporter,
  getSelectionEngine,
  isChartFeatureEnabled,
  subscribeChartFeatures,
  type ImageExportHostAdapter,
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
  ImageExportFormat,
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
  TooltipPayload,
  TooltipTarget,
  TooltipPositionMode,
  ViewConfig,
  WebGLChartSurface,
  WebGLViewportTransform
} from './types';

const SVG_NS = 'http://www.w3.org/2000/svg';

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
  #tooltipMoveHandler: ((e: MouseEvent) => void) | null = null;
  #tooltipTouchDismissHandler: ((e: PointerEvent) => void) | null = null;
  #tooltipVisible = { item: false, legend: false };
  #activeItemTooltipPayload: TooltipPayload | null = null;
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
    this.addEventListener('mc-click', (e: Event) => {
      this.#handleUnifiedClickForSelection((e as CustomEvent).detail);
    });
    this.addEventListener('mc-zoom', (e: Event) => {
      if (this.#activeRenderer === 'webgl') {
        this.#webglSurface?.setTransform((e as CustomEvent<WebGLViewportTransform>).detail);
      }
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
    const raw = this._config.renderer ?? this.getAttribute('renderer');
    return raw === 'webgl' || raw === 'auto' ? raw : 'svg';
  }
  set renderer(val: ChartRendererMode) {
    this._config.renderer = val === 'webgl' || val === 'auto' ? val : 'svg';
    this.#renderIfConnected();
  }

  get webglThreshold(): number {
    const raw = this._config.webglThreshold ?? Number(this.getAttribute('webgl-threshold') ?? Number.NaN);
    return Number.isFinite(raw) && raw >= 0 ? raw : 2000;
  }
  set webglThreshold(val: number) {
    this._config.webglThreshold = Number.isFinite(val) && val >= 0 ? val : 2000;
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
      if (
        !this.hasAttribute('loading') ||
        this.getAttribute('loading') === 'false'
      ) {
        this.setAttribute('loading', '');
      } else if (this._isConnected) {
        this.render();
      }
    } else if (this.hasAttribute('loading')) {
      this.removeAttribute('loading');
    } else if (this._isConnected) {
      this.render();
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
    if (this._isConnected) {
      this.render();
    }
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
    if (this._isConnected) {
      this.render();
    }
  }

  get chartState(): ChartStateKind {
    if (this.#currentChartState) return this.#currentChartState;
    if (this.loading) return 'loading';
    return this.hasPlottableData(this._data) ? 'ready' : 'empty';
  }

  public getStateElement(): MCChartStateElement | null {
    return (
      (this.shadowRoot?.querySelector(
        '.mc-chart-state'
      ) as MCChartStateElement | null) ?? null
    );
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
    if (this._isConnected) {
      this.render();
    }
  }

  get isFocusable(): boolean {
    return this.resolveAriaConfig().isFocusable;
  }
  set isFocusable(val: boolean) {
    this._config.isFocusable = Boolean(val);
    if (this._isConnected) {
      this.render();
    }
  }

  #renderIfConnected(): void {
    if (this._isConnected && !this.hasAttribute('data-defer-initial-render')) {
      this.render();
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
    this.#setupStateSlotListeners();
    this.#setupChildObservers();
    this.#syncAutoSizeObserver();

    if (this.hasAttribute('config') && Object.keys(this._config).length === 0) {
      this.#parseConfigAttribute(this.getAttribute('config'));
    }
    if (this.hasAttribute('data') && !this._data) {
      this.#parseDataAttribute(this.getAttribute('data'));
    }

    if (!this.hasAttribute('data-defer-initial-render')) {
      this.render();
    }
  }

  connectedMoveCallback(): void {
    if (!this.hasAttribute('data-defer-initial-render')) {
      this.render();
    }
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
    this.#syncTooltipPointerTracking(false);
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
    if (name === 'config') {
      this.#parseConfigAttribute(newVal);
    } else if (name === 'data') {
      this.#parseDataAttribute(newVal);
    } else if (name === 'auto-size') {
      if (!this.#suppressAttributeRender) {
        if (newVal === null) {
          delete this._config.autoSize;
        } else {
          this._config.autoSize = newVal !== 'false';
        }
      }
      this.#syncAutoSizeObserver();
    } else if (name === 'loading') {
      this._config.loading = newVal !== null && newVal !== 'false';
    } else if (name === 'loading-text') {
      this._config.loadingText = newVal ?? undefined;
    } else if (name === 'empty-text') {
      this._config.emptyText = newVal ?? undefined;
    } else if (name === 'is-interactive') {
      if (newVal === null) {
        delete this._config.isInteractive;
      } else {
        this._config.isInteractive = newVal !== 'false';
      }
    } else if (name === 'is-focusable') {
      if (newVal === null) {
        delete this._config.isFocusable;
      } else {
        this._config.isFocusable = newVal !== 'false';
      }
    } else if (name === 'selectable') {
      if (newVal === null) {
        delete this._config.selectable;
      } else {
        this._config.selectable = newVal !== 'false';
      }
    } else if (name === 'selection-mode') {
      if (newVal === null) {
        delete this._config.selectionMode;
      } else {
        this._config.selectionMode =
          newVal === 'multiple' || newVal === 'multi' ? 'multiple' : 'single';
      }
    } else if (name === 'renderer') {
      if (newVal === null) delete this._config.renderer;
      else this._config.renderer = newVal === 'webgl' || newVal === 'auto' ? newVal : 'svg';
    } else if (name === 'webgl-threshold') {
      if (newVal === null) delete this._config.webglThreshold;
      else if (Number.isFinite(+newVal) && +newVal >= 0) this._config.webglThreshold = +newVal;
    }
    if (this._isConnected && !this.#suppressAttributeRender) {
      this.render();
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
        if (this._config.autoSize) this.setAttribute('auto-size', '');
        else this.removeAttribute('auto-size');
        this.#syncAutoSizeObserver();
      }
      if (this._config.loading !== undefined) {
        if (this._config.loading) this.setAttribute('loading', '');
        else this.removeAttribute('loading');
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
    if (this._isConnected) {
      this.render();
    }
  }

  get markers(): MarkerConfig[] {
    return this.resolveMarkersConfig();
  }
  set markers(val: MarkerConfig[]) {
    this._customMarkers = val ? [...val] : [];
    this._config.markers = this._customMarkers;
    this.#syncInternalSubComponentsFromConfig();
    this.#renderIfConnected();
  }

  get autoSize(): boolean {
    if (this._config.autoSize !== undefined) return this._config.autoSize;
    if (!this.hasAttribute('auto-size')) return false;
    return this.getAttribute('auto-size') !== 'false';
  }
  set autoSize(val: boolean) {
    this._config.autoSize = val;
    if (val) {
      this.setAttribute('auto-size', '');
    } else {
      this.removeAttribute('auto-size');
    }
    this.#syncAutoSizeObserver();
    if (this._isConnected) {
      this.render();
    }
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
    if (this._isConnected) {
      this.render();
    }
  }

  get labelRenderer(): CustomLabelRenderer | undefined {
    return this._labelRenderer ?? this._config.labelRenderer;
  }
  set labelRenderer(fn: CustomLabelRenderer | undefined) {
    this._labelRenderer = fn;
    this._config.labelRenderer = fn;
    this.labelEngine.setCustomRenderer(fn);
    if (this._isConnected) {
      this.render();
    }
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
    if (this._isConnected) {
      this.render();
    }
  }

  get theme(): Partial<ChartTheme> | null {
    return this._customTheme ?? this._config.theme ?? null;
  }
  set theme(val: Partial<ChartTheme> | null) {
    this._customTheme = val;
    this._config.theme = val ?? undefined;
    this.#syncInternalSubComponentsFromConfig();
    this.#renderIfConnected();
  }

  get scaleConfig(): Partial<ScaleConfig> | null {
    return this._customScaleConfig ?? this._config.scales ?? null;
  }
  set scaleConfig(val: Partial<ScaleConfig> | null) {
    this._customScaleConfig = val;
    this._config.scales = val ?? undefined;
    this.#syncInternalSubComponentsFromConfig();
    this.#renderIfConnected();
  }

  get viewConfig(): Partial<ViewConfig> | null {
    return this._customViewConfig ?? this._config.view ?? null;
  }
  set viewConfig(val: Partial<ViewConfig> | null) {
    this._customViewConfig = val;
    this._config.view = val ?? undefined;
    this.#syncInternalSubComponentsFromConfig();
    this.#renderIfConnected();
  }

  public isFeatureEnabled(feature: keyof ChartFeaturesConfig): boolean {
    return isChartFeatureEnabled(feature);
  }

  public toCsv(options: CsvExportOptions<TData> = {}): string {
    return this.#buildCsvPayload(options).csv;
  }

  public exportCsv(
    options: CsvExportOptions<TData> = {}
  ): CsvExportPayload<TData> {
    const exporter = getCsvExporter();
    if (!exporter) {
      return this.#buildCsvPayload(options);
    }
    const merged: CsvExportOptions<TData> = {
      ...(this._config.export ?? {}),
      ...(this._config.csvExport ?? {}),
      ...options
    };
    const payload = this.#buildCsvPayload(merged);
    const notCanceled = this.dispatchEvent(
      new CustomEvent<CsvExportPayload<TData>>('mc-export', {
        bubbles: true,
        cancelable: true,
        composed: true,
        detail: payload
      })
    );

    const handler = merged.handler ?? merged.exportHandler ?? merged.onExport;
    if (typeof handler === 'function') {
      if (handler(payload) === true && merged.download === true && notCanceled) {
        exporter.download(payload.csv, payload.filename, payload.mimeType);
      }
    } else if (notCanceled && merged.download !== false) {
      exporter.download(payload.csv, payload.filename, payload.mimeType);
    }
    return payload;
  }

  #buildCsvPayload(options: CsvExportOptions<TData>): CsvExportPayload<TData> {
    const exporter = getCsvExporter();
    if (!exporter) {
      return {
        csv: '',
        filename: '',
        chartType: this.chartType,
        rows: [],
        columns: [],
        headers: [],
        data: this._data as TData,
        mimeType: 'text/csv;charset=utf-8;'
      };
    }
    return exporter.serialize<TData>(
      this.chartType,
      this._data as TData,
      {
        ...(this._config.export ?? {}),
        ...(this._config.csvExport ?? {}),
        ...options
      },
      this._config,
      this.resolveI18n()
    );
  }

  public toSvgString(options: ImageExportOptions<TData> = {}): string {
    const exporter = getImageExporter();
    if (!exporter) return '';
    return exporter.serializeSvg<TData>(this.#createImageExportAdapter(), {
      ...(this._config.imageExport ?? {}),
      ...options,
      format: 'svg'
    });
  }

  public async exportImage(
    options: ImageExportOptions<TData> = {}
  ): Promise<ImageExportPayload<TData>> {
    const exporter = getImageExporter();
    const merged: ImageExportOptions<TData> = {
      ...(this._config.imageExport ?? {}),
      ...options
    };
    const format: ImageExportFormat = merged.format ?? 'png';
    if (!exporter) {
      const dims = this.resolveDimensions();
      return {
        format,
        mimeType:
          format === 'svg'
            ? 'image/svg+xml;charset=utf-8'
            : `image/${format}`,
        filename: '',
        chartType: this.chartType,
        renderer: this.#activeRenderer,
        width: dims.width,
        height: dims.height,
        scale: format === 'svg' ? 1 : (merged.scale ?? merged.dpr ?? 2),
        svg: '',
        blob: null,
        dataUrl: '',
        data: this._data as TData
      };
    }

    const payload = await exporter.exportChart<TData>(
      this.#createImageExportAdapter(),
      merged
    );
    const notCanceled = this.dispatchEvent(
      new CustomEvent<ImageExportPayload<TData>>('mc-image-export', {
        bubbles: true,
        cancelable: true,
        composed: true,
        detail: payload
      })
    );

    const handler = merged.handler ?? merged.exportHandler ?? merged.onExport;
    if (typeof handler === 'function') {
      if (
        (await handler(payload)) === true &&
        merged.download === true &&
        notCanceled
      ) {
        exporter.download(payload);
      }
    } else if (notCanceled && merged.download !== false) {
      exporter.download(payload);
    }
    return payload;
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

  #createImageExportAdapter(): ImageExportHostAdapter<TData> {
    const container =
      this.shadowRoot?.querySelector<HTMLElement>('.mc-chart-container') ??
      null;
    const svg =
      this.shadowRoot?.querySelector<SVGSVGElement>('.mc-chart-svg') ?? null;
    const webglCanvas =
      this.shadowRoot?.querySelector<HTMLCanvasElement>('.mc-chart-webgl') ??
      null;
    return {
      host: this,
      shadowRoot: this.shadowRoot,
      container,
      svg,
      webglCanvas,
      activeRenderer: this.#activeRenderer,
      chartType: this.chartType,
      title: this._config.title,
      data: this._data as TData,
      dims: this.resolveDimensions(),
      theme: this.resolveTheme(),
      i18n: this.resolveI18n(),
      redrawWebGL: () => this.#webglSurface?.redraw?.()
    };
  }

  get zoomable(): boolean {
    return isChartFeatureEnabled('zoom') && this.resolveViewConfig().zoomable;
  }
  set zoomable(val: boolean) {
    this.toggleZoom(Boolean(val));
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
      const svg = this.shadowRoot.querySelector<SVGSVGElement>('.mc-chart-svg');
      const vp = this.shadowRoot.querySelector<SVGGElement>('.mc-chart-viewport');
      const ctrl = this.shadowRoot.querySelector<HTMLDivElement>('.mc-view-controls');
      this.#viewController ??= createZoomController(
        this,
        (zoomed) => this.#setCustomState('zoomed', zoomed),
        () => {
          this.toggleZoom();
        }
      );
      this.#viewController?.bindControls();
      if (this.#viewController?.hasInteraction) {
        this.#viewController.setZoomable(resolved.zoomable);
      } else if (svg && vp) {
        this.#viewController?.configure(svg, vp, resolved, this.resolveDimensions());
      }
      if (ctrl && !this.loading && this.hasPlottableData(this._data)) {
        ctrl.hidden = !(this.resolveIsInteractive() && resolved.showControls);
      }
      this.#syncViewControlButtons(resolved);
    }

    this.dispatchEvent(
      new CustomEvent('mc-zoom-toggle', {
        bubbles: true,
        composed: true,
        detail: { zoomable: resolved.zoomable, chartType: this.chartType }
      })
    );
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
    const rawMode =
      base.mode ??
      this._config.selectionMode ??
      (attrMode ? (attrMode as SelectionMode) : undefined);
    const mode: SelectionMode =
      rawMode === 'multiple' || (rawMode as string) === 'multi'
        ? 'multiple'
        : 'single';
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
    if (this._isConnected && !this.hasAttribute('data-defer-initial-render')) {
      this.render();
    }
  }

  get selectionMode(): SelectionMode {
    return this.resolveSelectionConfig().mode;
  }
  set selectionMode(val: SelectionMode) {
    const next: SelectionMode =
      val === 'multiple' || (val as string) === 'multi' ? 'multiple' : 'single';
    this._config.selectionMode = next;
    if (typeof this._config.selection === 'object' && this._config.selection) {
      this._config.selection = { ...this._config.selection, mode: next };
    }
    if (next === 'single' && this.#selectedIds.length > 1) {
      this.#selectedIds = [this.#selectedIds[this.#selectedIds.length - 1]];
    }
    if (this._isConnected && !this.hasAttribute('data-defer-initial-render')) {
      this.render();
    }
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
    return (
      getSelectionEngine()?.mutate(
        this.#selectionAdapter(),
        'select',
        idOrIds,
        options
      ) ?? []
    );
  }

  public deselectItem(
    idOrIds: string | string[],
    options: { silent?: boolean } = {}
  ): SelectedChartItem[] {
    return (
      getSelectionEngine()?.mutate(
        this.#selectionAdapter(),
        'deselect',
        idOrIds,
        options
      ) ?? []
    );
  }

  public toggleItemSelection(
    id: string,
    options: { mode?: SelectionMode; silent?: boolean } = {}
  ): SelectedChartItem[] {
    return (
      getSelectionEngine()?.mutate(
        this.#selectionAdapter(),
        'toggle',
        id,
        options
      ) ?? []
    );
  }

  public setSelectedIds(
    ids: string[],
    options: { silent?: boolean } = {}
  ): SelectedChartItem[] {
    return (
      getSelectionEngine()?.mutate(
        this.#selectionAdapter(),
        'set',
        ids,
        options
      ) ?? []
    );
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
    const hit = this.shadowRoot?.querySelector('.mc-webgl-selection-hit');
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
    this.#syncInternalSubComponentsFromConfig();
    this.#renderIfConnected();
  }

  get ariaConfig(): Partial<AriaConfig> | null {
    return this._customAriaConfig ?? this._config.aria ?? null;
  }
  set ariaConfig(val: Partial<AriaConfig> | null) {
    this._customAriaConfig = val;
    this._config.aria = val ?? undefined;
    this.#syncInternalSubComponentsFromConfig();
    this.#renderIfConnected();
  }

  public replayAnimation(): void {
    this._renderedLayerSet.clear();
    if (!this.hasAttribute('data-defer-initial-render')) {
      this.render();
    }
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
    if (!this.hasAttribute('data-defer-initial-render')) {
      this.render();
    }
  }

  public appendLayer(layer: LayerInput<TData>): void {
    const current = [...this.getResolvedLayerSequence().map((l) => l.input)];
    current.push(layer);
    this._customLayers = current;
    this._config.layers = current;
    if (!this.hasAttribute('data-defer-initial-render')) {
      this.render();
    }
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
    if (!this.hasAttribute('data-defer-initial-render')) {
      this.render();
    }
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
      useMeasured ? this.#measuredLegendSize : null
    );
  }

  public resolveDimensions(): ChartDimensions {
    return this.#resolveCurrentLayout(false).dimensions;
  }

  public resolveMargin(): ChartMargin {
    return resolveChartMargin(
      this.getDefaultMargin(),
      this._config.margin,
      this.getAttribute('margin')
    );
  }

  public resolveTheme(): ChartTheme {
    return resolveChartTheme(this, this._config, () => this._customTheme);
  }

  public resolveScaleConfig(): ScaleConfig {
    const defaults = this.getDefaultScaleConfig();
    return resolveChartScaleConfig(
      this,
      this._config,
      defaults,
      () => this._customScaleConfig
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
    return resolveChartViewConfig(this, this._config, () =>
      this._customViewConfig
    );
  }

  public resolveAnimationConfig(): AnimationConfig {
    return resolveChartAnimationConfig(this, this._config, () =>
      this._customAnimationConfig
    );
  }

  public resolveAriaConfig(): AriaConfig {
    return resolveChartAriaConfig(this, this._config, () =>
      this._customAriaConfig
    );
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

    const svg = this.shadowRoot.querySelector(
      '.mc-chart-svg'
    ) as SVGSVGElement | null;
    const rootGroup = this.shadowRoot.querySelector(
      '.mc-chart-root'
    ) as SVGGElement | null;
    const viewportGroup = this.shadowRoot.querySelector(
      '.mc-chart-viewport'
    ) as SVGGElement | null;
    const controlsEl = this.shadowRoot.querySelector(
      '.mc-view-controls'
    ) as HTMLDivElement | null;
    const titleEl = this.shadowRoot.querySelector('#mc-svg-title');
    const descEl = this.shadowRoot.querySelector('#mc-svg-desc');
    const ariaTableContainer = this.shadowRoot.querySelector(
      '.mc-aria-table-container'
    ) as HTMLDivElement | null;

    if (!svg || !rootGroup || !viewportGroup) return;

    let layout = this.#resolveCurrentLayout(true, false);
    let dims = layout.dimensions;
    this._chartState.__legendInnerClearance = layout.legendInnerClearance;
    this.#lastRenderedWidth = dims.width;
    this.#lastRenderedHeight = dims.height;
    const isInteractive = this.resolveIsInteractive();
    this._lastMargin = dims.margin;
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
    const i18n = this.resolveI18n();
    const previousI18n = this.#lastI18n;
    if (previousI18n && (
      previousI18n.locale !== i18n.locale || previousI18n.timeZone !== i18n.timeZone ||
      previousI18n.direction !== i18n.direction ||
      (Object.keys(i18n.messages) as Array<keyof typeof i18n.messages>)
        .some((key) => previousI18n.messages[key] !== i18n.messages[key])
    )) {
      this.hideTooltip();
      this.hideLegendTooltip();
    }
    this.#lastI18n = i18n;
    const theme = this.resolveTheme();
    const scaleConfig = this.resolveScaleConfig();
    const viewConfig = this.resolveViewConfig();
    const animationConfig = this.resolveAnimationConfig();
    const ariaConfig = this.resolveAriaConfig();
    const legendConfig = this.resolveLegendConfig();
    const labelOverrides = this.resolveLabelOverrides();

    const containerEl = this.shadowRoot.querySelector(
      '.mc-chart-container'
    ) as HTMLDivElement | null;
    if (containerEl) {
      containerEl.classList.toggle('mc-chart-container--static', !isInteractive);
      containerEl.lang = i18n.locale;
      containerEl.dir = i18n.direction;
    }
    this.#setCustomState('static', !isInteractive);
    this.#syncInteractiveTooltips(isInteractive);
    this.#syncTooltipPointerTracking(isInteractive);

    this.labelEngine.setDirection(i18n.direction);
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

    const zoomFeatureEnabled = isChartFeatureEnabled('zoom');
    this.#syncViewControlButtons(viewConfig, i18n);
    this.#setCustomState(
      'zoomable',
      zoomFeatureEnabled && viewConfig.zoomable
    );

    const effectiveTitle =
      ariaConfig.label ||
      this.chartTitle ||
      i18n.message('chartTitle', { chartType: this.chartType });
    if (titleEl) {
      titleEl.textContent = effectiveTitle;
    }
    if (descEl) {
      descEl.textContent =
        ariaConfig.description ||
        (isInteractive
          ? i18n.message('chartDescription', { chartType: this.chartType })
          : i18n.message('chartDescriptionStatic', { chartType: this.chartType }));
    }
    if (ariaConfig.label) {
      svg.setAttribute('aria-label', ariaConfig.label);
    } else {
      svg.removeAttribute('aria-label');
    }

    rootGroup.setAttribute(
      'transform',
      `translate(${dims.margin.left}, ${dims.margin.top})`
    );

    const defs = this.shadowRoot.querySelector('.mc-chart-defs');
    const isLoading = this.loading;
    const hasData = this.hasPlottableData(this._data);

    if (isLoading || this._data === null || !hasData) {
      this.#measuredLegendSize = null;
      this.cancelTransitions(this._data === null || !hasData);
      this.hideTooltip();
      this.hideLegendTooltip();
      if (controlsEl) controlsEl.hidden = true;
      if (!isLoading || this._data === null || !hasData) {
        rootGroup.replaceChildren();
        this.#retainedItemGroups = undefined;
        if (defs) defs.replaceChildren();
        this._decoratedAriaItems = [];
        if (ariaTableContainer) ariaTableContainer.replaceChildren();
        this.#webglSurface?.deactivate(theme, svg, containerEl);
        this.#activeRenderer = 'svg';
        svg.setAttribute('data-renderer', 'svg');
        containerEl?.setAttribute('data-renderer', 'svg');
        this.#setCustomState('rendered', false);
      }
      this.#applyChartState(isLoading ? 'loading' : 'empty', theme);
      return;
    }

    this.cancelTransitions(false);
    const retainedLayers = this.retainedItemLayers;
    const previousItemGroups = this.#retainedItemGroups;
    this.#retainedItemGroups = undefined;
    rootGroup.replaceChildren();
    this._decoratedAriaItems = [];
    this.#selectableRecords.clear();
    if (defs) defs.replaceChildren();

    if (controlsEl) {
      controlsEl.hidden = !(
        zoomFeatureEnabled &&
        isInteractive &&
        viewConfig.showControls
      );
    }

    const isRecoveringFromState =
      this.#currentChartState === 'loading' ||
      this.#currentChartState === 'empty';
    this.#syncStateOverlay('ready', theme);

    const { defs: fillDefs, fill: fillRules } =
      this.resolvePatternDefsAndRules(theme);
    this.patternEngine.prepare(defs, fillDefs, fillRules);

    const colorScale = createOrdinalColorScale(theme);
    const initialThresholdCtrl = this.markerEngine.createThresholdContext([]);
    const selectionConfig = this.resolveSelectionConfig();
    const isSelectionEnabled =
      isChartFeatureEnabled('selection') && selectionConfig.enabled;

    const ctx: ChartRenderContext<TData> = {
      chartType: this.chartType,
      config: this._config,
      data: this._data,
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
      getViewportTransform: () =>
        this.#viewController?.getTransform() ?? { k: 1, x: 0, y: 0 },
      legendConfig,
      markers: [],
      thresholds: initialThresholdCtrl,
      colorScale,
      svg,
      rootGroup,
      layerGroup: rootGroup,
      d3: getChartD3(),
      renderLabel: (parent: SVGElement, descriptor: LabelDescriptor) =>
        this.labelEngine.renderLabel(parent, descriptor, theme),
      measureText: (text: string, options?: Partial<LabelDescriptor>) => {
        if (options?.type) {
          const { descriptor } = this.labelEngine.resolveDescriptor(
            {
              x: 0,
              y: 0,
              ...options,
              text,
              type: options.type
            },
            theme
          );
          return this.labelEngine.measure(descriptor.text, descriptor, theme);
        }
        return this.labelEngine.measure(text, options, theme);
      },
      decorateAriaItem: (element, item, options) => {
        if (!isInteractive) {
          return element;
        }
        const decorated = this.ariaEngine.decorateItem(
          element,
          item,
          ariaConfig,
          this._config,
          {
            onItemFocus: (focusedItem, label, description, element) =>
              this.#handleAriaItemFocus(focusedItem, label, description, element),
            onItemBlur: () => this.#hideKeyboardTooltip(),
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
            this.#selectableRecords.set(id, {
              id,
              element,
              eventReg: registration
            });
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
      showTooltip: (
        content: TooltipInput,
        clientX: number,
        clientY: number,
        overrideConfig?: TooltipConfig<any>
      ) => this.showTooltip(content, clientX, clientY, theme, overrideConfig),
      hideTooltip: () => this.hideTooltip(),
      showLegendTooltip: (
        content: TooltipInput<LegendItem>,
        clientX: number,
        clientY: number
      ) => this.showLegendTooltip(content, clientX, clientY, theme),
      hideLegendTooltip: () => this.hideLegendTooltip(),
      resolveFill: (matchCtx: FillMatchContext) =>
        this.patternEngine.resolveFill(matchCtx),
      resolveDefUrl: (raw: string | undefined, baseColor: string) =>
        this.patternEngine.resolveDefUrl(raw, baseColor),
      state: this._chartState
    };

    const prepareModelAndMarkers = () => {
      this.prepareContext(ctx);
      if (
        this.supportsMarkers &&
        ctx.markers.length === 0 &&
        this.resolveMarkersConfig().length > 0
      ) {
        this.setupMarkersAndThresholds(ctx);
      }
    };

    prepareModelAndMarkers();

    const layers = this.getResolvedLayerSequence();
    const builtInLegendsLayer = layers.find(
      (layerDef) => layerDef.builtIn && layerDef.name === 'legends'
    );
    this.#measuredLegendSize = null;
    if (
      this.autoSize &&
      legendConfig.enabled &&
      builtInLegendsLayer &&
      !(this.chartType === 'heatmap' && isHeatmapColorLegend(legendConfig))
    ) {
      ctx.state.__measureLegendOnly = true;
      ctx.state.__measuredLegendLayout = null;
      try {
        builtInLegendsLayer.render(ctx);
      } finally {
        ctx.state.__measureLegendOnly = false;
      }
      const measured = ctx.state.__measuredLegendLayout as ComputedLegendLayout | null;
      if (measured && measured.items.length > 0) {
        this.#measuredLegendSize = {
          position: legendConfig.position,
          wrap: legendConfig.wrap,
          width: dims.width,
          height: dims.height,
          boxWidth: measured.boxWidth,
          boxHeight: measured.boxHeight
        };
        const refined = resolveChartLayout(this, this._config, this.labelEngine, this.#measuredLegendSize);
        const rm = refined.dimensions.margin;
        if (
          rm.top !== dims.margin.top ||
          rm.right !== dims.margin.right ||
          rm.bottom !== dims.margin.bottom ||
          rm.left !== dims.margin.left
        ) {
          layout = refined;
          dims = refined.dimensions;
          this._lastMargin = dims.margin;
          this._chartState.__legendInnerClearance = refined.legendInnerClearance;
          rootGroup.setAttribute('transform', `translate(${dims.margin.left}, ${dims.margin.top})`);
          ctx.margin = dims.margin;
          ctx.innerWidth = dims.innerWidth;
          ctx.innerHeight = dims.innerHeight;
          const resetThresholds = this.markerEngine.createThresholdContext([]);
          ctx.markers = [];
          ctx.thresholds = resetThresholds;
          ctx.evaluateThresholds = resetThresholds.evaluate;
          ctx.xScale = undefined;
          ctx.yScale = undefined;
          ctx.colorScale = createOrdinalColorScale(theme);
          prepareModelAndMarkers();
        }
      }
    }

    // Snapshot the final plottable layout so turning autoSize off (or keeping
    // it off after initial render) freezes outer size, margins, and plot
    // position across subsequent legend/title/control/container changes.
    if (this.autoSize || !this.#frozenLayout) {
      this.#frozenLayout = createFrozenChartLayout(this, this._config, layout);
    }

    let activeRenderer: ActiveChartRenderer = 'svg';
    ctx.state.__webglPending = false;
    const rMode = this.renderer;
    if (
      this.supportsWebGL &&
      containerEl &&
      (rMode === 'webgl' || (rMode === 'auto' && this.getWebGLItemCount(ctx) >= this.webglThreshold))
    ) {
      // Custom layers receive the full drawing API, including operations
      // that are unrelated to the chart's built-in layers.
      const needsFullRenderer =
        this.localName !== `mc-${this.chartType}-chart` ||
        layers.some(layer => !layer.builtIn || this.#resolveBuiltInLayerExtensions(layer).length > 0);
      const factory = getWebGLSurfaceFactory(needsFullRenderer ? undefined : this.chartType);
      if (!factory) {
        if (this.loadWebGLRenderer(needsFullRenderer)) {
          ctx.state.__webglPending = true;
        }
      } else {
        const surface = this.#webglSurface;
        if (surface && (
          (!surface.isAvailable && !surface.isContextLost) ||
          (needsFullRenderer && this.#webglSurfaceFactory !== factory)
        )) {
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
    ctx.renderer = this.#activeRenderer = activeRenderer;
    svg.setAttribute('data-renderer', activeRenderer);
    containerEl?.setAttribute('data-renderer', activeRenderer);

    if (this.chartTitle) {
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
          data: {
            id: 'chart-title',
            text: this.chartTitle
          }
        });
      }
      rootGroup.appendChild(titleG);
    }

    layers.forEach((layerDef, index) => {
      const isNewLayer = !this._renderedLayerSet.has(layerDef.name);
      const retain = layerDef.builtIn && retainedLayers.includes(layerDef.name)
        && !this.#retainedItemGroups?.has(layerDef.name);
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
      if (layerDef.builtIn) {
        const extensions = this.#resolveBuiltInLayerExtensions(layerDef);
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
      } else {
        layerDef.render(ctx);
      }

      this._renderedLayerSet.add(layerDef.name);

      if (isNewLayer) {
        this.dispatchEvent(
          new CustomEvent('mc-layer-rendered', {
            bubbles: true,
            composed: true,
            detail: {
              layerName: layerDef.name,
              index,
              total: layers.length,
              chartType: this.chartType
            }
          })
        );
      }
    });

    this.afterRender(ctx);
    this.#finalizeSelectionAfterRender(svg, containerEl, selectionConfig);

    if (ariaTableContainer) {
      ariaTableContainer.innerHTML =
        isInteractive && ariaConfig.enabled && ariaConfig.includeDataTable
          ? this.ariaEngine.buildAccessibleDataTableHtml(
              effectiveTitle,
              this._decoratedAriaItems,
              i18n
            )
          : '';
    }

    if (zoomFeatureEnabled) {
      this.#viewController ??= createZoomController(
        this,
        (zoomed) => this.#setCustomState('zoomed', zoomed),
        () => {
          this.toggleZoom();
        }
      );
      this.#viewController?.setBrushPreviewHandler?.((rect) => {
        if (this.#activeRenderer === 'webgl') {
          this.#webglSurface?.setBrushRect?.(rect);
        }
      });
      this.#viewController?.bindControls();
      this.#viewController?.configure(svg, viewportGroup, viewConfig, dims);
      if (this.#activeRenderer === 'webgl' && this.#webglSurface?.isAvailable) {
        this.#webglSurface.setTransform(
          this.#viewController?.getTransform() ?? { k: 1, x: 0, y: 0 }
        );
      }
    } else {
      this.#viewController?.destroy();
      viewportGroup.removeAttribute('transform');
      this.shadowRoot.querySelector('.mc-view-slider')?.remove();
      svg.querySelector('.mc-view-brush')?.remove();
      this.#setCustomState('zoomed', false);
      if (this.#activeRenderer === 'webgl' && this.#webglSurface?.isAvailable) {
        this.#webglSurface.setTransform({ k: 1, x: 0, y: 0 });
      }
    }
    this.#setCustomState('rendered', true);
    this.#commitChartState('ready');
  }

  #handleAriaItemFocus(
    item: AriaItemDescriptor,
    label: string,
    description?: string,
    element?: SVGElement
  ): void {
    if (!this.resolveIsInteractive()) return;
    const ariaConfig = this.resolveAriaConfig();
    if (ariaConfig.announceOnFocus) {
      const liveEl = this.shadowRoot?.querySelector(
        '.mc-aria-live'
      ) as HTMLDivElement | null;
      if (liveEl) {
        liveEl.textContent = description ? `${label}. ${description}` : label;
      }
    }
    this.dispatchEvent(
      new CustomEvent('mc-aria-focus', {
        bubbles: true,
        composed: true,
        detail: { item, label, description, chartType: this.chartType }
      })
    );

    if (element) {
      const i18n = this.resolveI18n();
      const formattedValue = typeof item.value === 'number'
        ? i18n.formatNumber(item.value, { useGrouping: false })
        : String(item.value ?? '');
      const content = getItemTooltipContent(element);
      const anchor = content?.anchor ?? item.anchor ?? resolveElementAnchor(element);
      const container = this.shadowRoot?.querySelector(
        '.mc-chart-container'
      ) as HTMLDivElement | null;
      const containerRect = container?.getBoundingClientRect();
      const clientX = anchor
        ? anchor.relative
          ? (containerRect?.left ?? 0) + anchor.left + anchor.width / 2
          : anchor.left + anchor.width / 2
        : (containerRect?.left ?? 0) + (containerRect?.width ?? 0) / 2;
      const clientY = anchor
        ? anchor.relative
          ? (containerRect?.top ?? 0) + anchor.top
          : anchor.top
        : (containerRect?.top ?? 0) + (containerRect?.height ?? 0) / 2;

      this.showTooltip(
        {
          title: item.category || item.label || item.seriesId || item.id,
          label:
            item.seriesId && item.category
              ? item.seriesId
              : item.source && item.target
              ? `${item.source} → ${item.target}`
              : item.label || i18n.messages.value,
          seriesId: item.seriesId,
          category: item.category,
          value: item.value,
          formattedValue:
            item.formattedValue ??
            (item.percentage !== undefined && item.value !== undefined
              ? `${formattedValue} (${i18n.formatPercent(item.percentage / 100, { minimumFractionDigits: 1, maximumFractionDigits: 1 })})`
              : item.value !== undefined
              ? formattedValue
              : undefined),
          color: item.color,
          percentage: item.percentage,
          datum: item.datum,
          ...content,
          anchor,
          source: 'keyboard'
        },
        clientX,
        clientY,
        undefined,
        { position: 'item' }
      );
    }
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
    this.dispatchEvent(
      new CustomEvent('mc-item-activate', {
        bubbles: true,
        composed: true,
        detail: { item, label, chartType: this.chartType }
      })
    );
  }

  #navigateAriaItems(
    currentEl: SVGElement,
    delta: number | 'first' | 'last'
  ): void {
    const allItems = Array.from(
      this.shadowRoot?.querySelectorAll('.mc-aria-item[tabindex="0"]') ?? []
    ) as SVGElement[];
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
    if (currIdx === -1) return;
    const nextIdx = (currIdx + delta + allItems.length) % allItems.length;
    allItems[nextIdx]?.focus();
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
    return this.#getInternalTooltip('.mc-legend-tooltip');
  }

  /**
   * Returns the single internal `<mc-tooltip>` Web Component instance owned by
   * this chart (one per chart for performance), or `null` when static
   * (`isInteractive = false`) or when `features.tooltip` is `false`.
   */


  public getTooltipElement(): MCTooltipElement | null {
    return this.#getInternalTooltip('.mc-tooltip');
  }

  #getInternalTooltip(selector: string): MCTooltipElement | null {
    if (!this.resolveIsInteractive() || !isChartFeatureEnabled('tooltip')) {
      return null;
    }
    this.#syncInteractiveTooltips(true);
    return this.shadowRoot?.querySelector<MCTooltipElement>(selector) ?? null;
  }

  public showLegendTooltip(
    content: TooltipInput<LegendItem>,
    clientX: number,
    clientY: number,
    theme?: ChartTheme
  ): void {
    const container = this.#getInteractiveContainer();
    if (!container) return;

    const legendConfig = this.resolveLegendConfig();
    if (!legendConfig.enableTooltip || legendConfig.tooltip.enabled === false) {
      this.hideLegendTooltip();
      return;
    }

    const payload = this.#createTooltipPayload('legend', content, clientX, clientY);
    const config: TooltipConfig<LegendItem> =
      payload.source === 'keyboard' || (legendConfig.tooltip.position ?? payload.positionMode) === 'item'
        ? { ...legendConfig.tooltip }
        : { offsetX: 10, offsetY: -36, ...legendConfig.tooltip };
    this.#showTooltipForTarget('legend', payload, config, container, theme);
  }

  public showTooltip(
    content: TooltipInput,
    clientX: number,
    clientY: number,
    theme?: ChartTheme,
    overrideConfig?: TooltipConfig<any>
  ): void {
    const container = this.#getInteractiveContainer();
    if (!container) return;

    const baseConfig = this.resolveTooltipConfig();
    const config = overrideConfig ? { ...baseConfig, ...overrideConfig } : baseConfig;
    if (config.enabled === false) {
      this.hideTooltip();
      return;
    }

    const payload = this.#createTooltipPayload('item', content, clientX, clientY);
    this.#showTooltipForTarget('item', payload, config, container, theme);
  }

  #getInteractiveContainer(): HTMLDivElement | null {
    if (!this.resolveIsInteractive()) return null;
    return this.shadowRoot?.querySelector<HTMLDivElement>('.mc-chart-container') ?? null;
  }

  #createTooltipPayload<TDatum>(
    target: TooltipTarget,
    content: TooltipInput<TDatum>,
    clientX: number,
    clientY: number
  ): TooltipPayload<TDatum> {
    const isHtml = typeof content === 'string';
    return {
      ...(isHtml ? undefined : content),
      chartType: this.chartType,
      target: isHtml ? target : content.target ?? target,
      ...(isHtml ? { defaultHtml: content } : undefined),
      data: this._data,
      clientX,
      clientY
    };
  }

  #showTooltipForTarget(
    target: TooltipTarget,
    payload: TooltipPayload,
    config: TooltipConfig,
    container: HTMLDivElement,
    theme?: ChartTheme
  ): void {
    const source = payload.source ?? 'pointer';
    const requestedMode =
      source === 'keyboard'
        ? 'item'
        : normalizeTooltipPosition(config.position) ?? payload.positionMode ?? 'follow';
    payload.positionMode = requestedMode === 'item' && payload.anchor ? 'item' : 'follow';
    payload.source = source;

    const activeTheme = theme ?? this.resolveTheme();
    const rect = container.getBoundingClientRect();
    const i18n = this.resolveI18n();
    const tooltip = this.#getTooltipForTarget(target);

    if (tooltip && typeof tooltip.show === 'function') {
      if (!tooltip.show(payload, activeTheme, rect, config, i18n)) {
        this.#setActiveTooltip(target, null);
        return;
      }
    } else if (typeof config.formatter === 'function') {
      const formatted = config.formatter(payload);
      if (formatted === null) {
        if (target === 'legend') this.hideLegendTooltip();
        else this.hideTooltip();
        return;
      }
      if (typeof formatted === 'string') {
        payload.defaultHtml = formatted;
      }
    }

    for (const slotted of this.#getSlottedTooltips()) {
      if (typeof (slotted as any).show === 'function') {
        const result = (slotted as any).show(payload, activeTheme, rect, config, i18n);
        if (result === false) {
          this.#setActiveTooltip(target, null);
          return;
        }
      }
    }

    this.#setActiveTooltip(target, payload);
    this.dispatchEvent(new CustomEvent(
      target === 'legend' ? 'mc-legend-tooltip-show' : 'mc-tooltip-show',
      { bubbles: true, composed: true, detail: payload }
    ));
  }

  #setActiveTooltip(target: TooltipTarget, payload: TooltipPayload | null): void {
    this.#tooltipVisible[target] = payload !== null;
    if (target === 'item') this.#activeItemTooltipPayload = payload;
  }

  #getTooltipForTarget(target: TooltipTarget): MCTooltipElement | null {
    return target === 'legend'
      ? this.getLegendTooltipElement()
      : this.getTooltipElement();
  }

  public hideLegendTooltip(): void {
    this.#hideTooltipForTarget('legend');
  }

  public hideTooltip(): void {
    this.#hideTooltipForTarget('item');
  }

  #hideTooltipForTarget(target: TooltipTarget): void {
    const tooltip = this.#getTooltipForTarget(target);
    let wasVisible = this.#tooltipVisible[target];
    if (tooltip) {
      wasVisible = wasVisible || !tooltip.hidden;
      if (typeof tooltip.hide === 'function') tooltip.hide();
      else tooltip.hidden = true;
    }
    for (const slotted of this.#getSlottedTooltips()) {
      if (typeof (slotted as any).hide === 'function') {
        (slotted as any).hide(target);
      }
    }
    this.#setActiveTooltip(target, null);
    if (wasVisible) {
      this.dispatchEvent(new CustomEvent(
        target === 'legend' ? 'mc-legend-tooltip-hide' : 'mc-tooltip-hide',
        {
          bubbles: true,
          composed: true,
          detail: { target, chartType: this.chartType }
        }
      ));
    }
  }

  #hideKeyboardTooltip(): void {
    const tooltip = this.getTooltipElement();
    if (
      this.#activeItemTooltipPayload?.source === 'keyboard' ||
      (tooltip && tooltip.activeSource === 'keyboard')
    ) {
      this.hideTooltip();
    }
  }

  #getSlottedTooltips(): HTMLElement[] {
    const slot = this.shadowRoot?.querySelector<HTMLSlotElement>(
      'slot[name="tooltip"]'
    );
    const assigned =
      slot && typeof slot.assignedElements === 'function'
        ? slot.assignedElements({ flatten: true })
        : Array.from(this.querySelectorAll(':scope > [slot="tooltip"]'));
    return assigned.filter((el): el is HTMLElement => el instanceof HTMLElement);
  }

  #syncInteractiveTooltips(isInteractive: boolean): void {
    const container = this.shadowRoot?.querySelector(
      '.mc-chart-container'
    ) as HTMLDivElement | null;
    if (!container) return;

    const existingTip = container.querySelector<MCTooltipElement>(
      ':scope > mc-tooltip.mc-tooltip'
    );
    const existingLegendTip = container.querySelector<MCTooltipElement>(
      ':scope > mc-tooltip.mc-legend-tooltip'
    );

    if (!isInteractive) {
      this.#tooltipVisible.item = false;
      this.#tooltipVisible.legend = false;
      this.#activeItemTooltipPayload = null;
      existingTip?.remove();
      existingLegendTip?.remove();
      return;
    }

    if (!isChartFeatureEnabled('tooltip')) {
      existingTip?.remove();
      existingLegendTip?.remove();
      return;
    }

    const insertBefore = container.querySelector('.mc-tooltip-slot, .mc-aria-live');
    this.#syncTooltipHost(
      container, insertBefore, existingTip, 'mc-tooltip', 'tooltip-host',
      'tooltip, container: tooltip-container, header: tooltip-header, body: tooltip-body, row: tooltip-row, swatch: tooltip-swatch, label: tooltip-label, value: tooltip-value, badge: tooltip-badge'
    );
    this.#syncTooltipHost(
      container, insertBefore, existingLegendTip, 'mc-legend-tooltip', 'legend-tooltip-host',
      'tooltip: legend-tooltip, container: legend-tooltip-container, header: legend-tooltip-header, body: legend-tooltip-body, row: legend-tooltip-row, swatch: legend-tooltip-swatch, label: legend-tooltip-label, value: legend-tooltip-value, badge: legend-tooltip-badge'
    );
  }

  #syncTooltipHost(
    container: HTMLDivElement,
    insertBefore: Element | null,
    existing: MCTooltipElement | null,
    className: string,
    part: string,
    exportParts: string
  ): void {
    if (existing) {
      if (typeof existing.sync === 'function') existing.sync();
      return;
    }

    const tooltip = document.createElement('mc-tooltip') as MCTooltipElement;
    tooltip.className = className;
    tooltip.setAttribute('part', part);
    tooltip.setAttribute('exportparts', exportParts);
    tooltip.hidden = true;
    container.insertBefore(tooltip, insertBefore);
  }

  #syncTooltipPointerTracking(isInteractive: boolean): void {
    const svg = this.shadowRoot?.querySelector(
      '.mc-chart-svg'
    ) as SVGSVGElement | null;
    if (!svg) return;

    if (!isInteractive) {
      if (this.#tooltipMoveHandler) {
        svg.removeEventListener('mousemove', this.#tooltipMoveHandler);
        this.#tooltipMoveHandler = null;
      }
      if (this.#tooltipTouchDismissHandler && typeof document !== 'undefined') {
        document.removeEventListener(
          'pointerdown',
          this.#tooltipTouchDismissHandler,
          true
        );
        this.#tooltipTouchDismissHandler = null;
      }
      return;
    }

    if (!this.#tooltipTouchDismissHandler && typeof document !== 'undefined') {
      this.#tooltipTouchDismissHandler = (e: PointerEvent) => {
        if (e.pointerType !== 'touch') return;
        if (!this.#tooltipVisible.item && !this.#tooltipVisible.legend) return;
        const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
        const insideHost = path.length > 0 ? path.includes(this) : this.contains(e.target as Node);
        if (!insideHost) {
          this.hideTooltip();
          this.hideLegendTooltip();
          return;
        }
        // Tapping empty chart canvas (not an interactive mark/legend/control) dismisses touch tooltips
        const hitInteractive = path.some(
          (node) =>
            node instanceof Element &&
            (node.hasAttribute('data-event-target') ||
              node.classList.contains('mc-aria-item') ||
              node.classList.contains('mc-view-controls') ||
              node.classList.contains('mc-view-slider'))
        );
        if (!hitInteractive) {
          this.hideTooltip();
          this.hideLegendTooltip();
        }
      };
      document.addEventListener(
        'pointerdown',
        this.#tooltipTouchDismissHandler,
        { capture: true, passive: true }
      );
    }

    if (this.#tooltipMoveHandler) return;
    this.#tooltipMoveHandler = (e: MouseEvent) => {
      const container = this.shadowRoot?.querySelector(
        '.mc-chart-container'
      ) as HTMLDivElement | null;
      if (!container) return;

      const tooltip = this.getTooltipElement();
      if (
        tooltip &&
        !tooltip.hidden &&
        tooltip.activePositionMode === 'follow' &&
        tooltip.activeSource !== 'keyboard' &&
        typeof tooltip.moveToPointer === 'function'
      ) {
        tooltip.moveToPointer(
          e.clientX,
          e.clientY,
          container.getBoundingClientRect()
        );
      }

      if (
        this.#tooltipVisible.item &&
        this.#activeItemTooltipPayload &&
        this.#activeItemTooltipPayload.positionMode === 'follow' &&
        this.#activeItemTooltipPayload.source !== 'keyboard'
      ) {
        this.#activeItemTooltipPayload.clientX = e.clientX;
        this.#activeItemTooltipPayload.clientY = e.clientY;
        const slottedList = this.#getSlottedTooltips();
        if (slottedList.length > 0) {
          const rect = container.getBoundingClientRect();
          for (const slotted of slottedList) {
            if (typeof (slotted as any).moveToPointer === 'function') {
              (slotted as any).moveToPointer(e.clientX, e.clientY, rect);
            }
          }
        }
      }
    };
    svg.addEventListener('mousemove', this.#tooltipMoveHandler);
  }

  #isInsideTooltipSlot(node: Node | null): boolean {
    const el =
      node instanceof Element ? node : node?.parentElement ?? null;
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
      this.#mutationObserver.observe(this, {
        childList: true,
        subtree: true
      });
    }

    this.addEventListener('mc-layer-change', (e) => {
      e.stopPropagation();
      if (this._isConnected && !this.#isTogglingZoom && !this.#suppressAttributeRender) {
        this.render();
      }
    });
  }

  #syncViewControlButtons(
    viewConfig: ViewConfig,
    i18n: ChartI18n = this.resolveI18n()
  ): void {
    const controlsEl = this.shadowRoot?.querySelector(
      '.mc-view-controls'
    ) as HTMLDivElement | null;
    if (!controlsEl) return;

    controlsEl.dataset.position = viewConfig.controlsPosition ?? 'bottom-right';
    const pad =
      typeof viewConfig.controlsPadding === 'object'
        ? viewConfig.controlsPadding
        : undefined;
    for (const side of ['top', 'right', 'bottom', 'left'] as const) {
      const val = pad?.[side];
      if (val !== undefined) {
        controlsEl.style.setProperty(`--mc-vc-${side}`, `${val}px`);
      } else {
        controlsEl.style.removeProperty(`--mc-vc-${side}`);
      }
    }

    const zoomable = Boolean(viewConfig.zoomable);
    for (const [zoom, key] of [
      ['in', 'zoomIn'],
      ['out', 'zoomOut'],
      ['reset', 'resetZoom']
    ] as const) {
      const button = controlsEl.querySelector<HTMLButtonElement>(
        `[data-zoom="${zoom}"]`
      );
      if (!button) continue;
      button.setAttribute('aria-label', i18n.messages[key]);
      if (zoom === 'reset') {
        button.title = i18n.messages.resetZoomLabel;
      }
      button.disabled = !zoomable;
    }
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

  #setupStateSlotListeners(): void {
    const stateEl = this.getStateElement();
    if (!stateEl || (stateEl as any).__mcStateSlotsBound) return;
    (stateEl as any).__mcStateSlotsBound = true;

    const slots = stateEl.querySelectorAll('slot[name="loading"], slot[name="empty"]');
    slots.forEach((slot) => {
      slot.addEventListener('slotchange', () => {
        if (typeof stateEl.sync === 'function') {
          stateEl.sync();
        }
      });
    });
  }

  #syncAriaBusy(): void {
    const busy = this.loading || this.#isStreamingLayers;
    if (busy) {
      if (this.getAttribute('aria-busy') !== 'true') {
        this.setAttribute('aria-busy', 'true');
      }
    } else if (this.hasAttribute('aria-busy')) {
      this.removeAttribute('aria-busy');
    }
    if (this.#internals) {
      this.#internals.ariaBusy = busy ? 'true' : 'false';
    }
  }

  #syncStateOverlay(nextState: ChartStateKind, theme: ChartTheme): void {
    this.#setCustomState('loading', nextState === 'loading');
    this.#setCustomState('empty', nextState === 'empty');
    this.#syncAriaBusy();

    const stateEl = this.getStateElement();
    if (!stateEl) return;
    if (nextState === 'ready' || !isChartFeatureEnabled('chartState')) {
      stateEl.hidden = true;
      return;
    }

    const isDark = theme.mode === 'dark';
    stateEl.style.setProperty(
      '--_mc-state-bg',
      isDark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(255, 255, 255, 0.84)'
    );
    stateEl.style.setProperty(
      '--_mc-state-color',
      theme.mutedTextColor || (isDark ? '#cbd5e1' : '#475569')
    );
    stateEl.style.setProperty(
      '--_mc-state-spinner-color',
      theme.colors?.[0] || '#6366f1'
    );

    stateEl.loadingText = this.loadingText;
    stateEl.emptyText = this.emptyText;
    stateEl.state = nextState;
    stateEl.hidden = false;
    if (typeof stateEl.sync === 'function') {
      stateEl.sync();
    }
  }

  #commitChartState(nextState: ChartStateKind): void {
    if (this.#currentChartState === nextState) return;
    const previousState = this.#currentChartState;
    this.#currentChartState = nextState;
    const detail: ChartStateChangeDetail = {
      state: nextState,
      previousState,
      chartType: this.chartType
    };
    this.dispatchEvent(
      new CustomEvent<ChartStateChangeDetail>('mc-state-change', {
        bubbles: true,
        composed: true,
        detail
      })
    );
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
