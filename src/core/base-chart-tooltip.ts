import {
  normalizeTooltipPosition,
  type MCTooltipElement
} from '../components/mc-tooltip';
import { emitChartEvent } from './base-chart-state';
import { isChartFeatureEnabled } from './features';
import type { ChartI18n } from './i18n';
import { getItemTooltipContent } from './item-tooltip-content';
import { resolveElementAnchor } from './tooltip-anchor';
import type {
  AriaItemDescriptor,
  ChartTheme,
  LegendItem,
  ResolvedLegendConfig,
  TooltipConfig,
  TooltipInput,
  TooltipPayload,
  TooltipTarget
} from './types';

const TOOLTIP_SUBPARTS = [
  'container',
  'header',
  'body',
  'row',
  'swatch',
  'label',
  'value',
  'badge'
];

function buildExportParts(prefix: string): string {
  const root = prefix === 'tooltip' ? 'tooltip' : `tooltip: ${prefix}`;
  return [root, ...TOOLTIP_SUBPARTS.map((part) => `${part}: ${prefix}-${part}`)].join(', ');
}

function getChartContainer(host: TooltipHostLike): HTMLDivElement | null {
  return host.shadowRoot?.querySelector<HTMLDivElement>('.mc-chart-container') ?? null;
}

function getTooltipForTarget(
  host: TooltipHostLike,
  target: TooltipTarget
): MCTooltipElement | null {
  return getInternalTooltip(host, target === 'legend' ? '.mc-legend-tooltip' : '.mc-tooltip');
}

export interface TooltipHostLike extends HTMLElement {
  readonly chartType: string;
  resolveIsInteractive(): boolean;
  resolveTheme(): ChartTheme;
  resolveI18n(): ChartI18n;
  resolveTooltipConfig(): TooltipConfig;
  resolveLegendConfig(): ResolvedLegendConfig;
}

type TooltipStateTuple = [
  moveHandler: ((e: MouseEvent) => void) | null,
  touchDismissHandler: ((e: PointerEvent) => void) | null,
  itemVisible: boolean,
  legendVisible: boolean,
  activeItemPayload: TooltipPayload | null
];

const MOVE_HANDLER = 0;
const TOUCH_HANDLER = 1;
const ITEM_VISIBLE = 2;
const LEGEND_VISIBLE = 3;
const ACTIVE_ITEM = 4;

const hostStates = new WeakMap<TooltipHostLike, TooltipStateTuple>();

function getState(host: TooltipHostLike): TooltipStateTuple {
  let state = hostStates.get(host);
  if (!state) {
    state = [null, null, false, false, null];
    hostStates.set(host, state);
  }
  return state;
}

function setActiveTooltip(
  state: TooltipStateTuple,
  target: TooltipTarget,
  payload: TooltipPayload | null
): void {
  const shown = payload !== null;
  if (target === 'legend') {
    state[LEGEND_VISIBLE] = shown;
  } else {
    state[ITEM_VISIBLE] = shown;
    state[ACTIVE_ITEM] = payload;
  }
}

function getSlottedTooltips(host: TooltipHostLike): HTMLElement[] {
  const slot = host.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="tooltip"]');
  const assigned =
    slot?.assignedElements?.({ flatten: true }) ??
    Array.from(host.querySelectorAll(':scope > [slot="tooltip"]'));
  return assigned.filter((el): el is HTMLElement => el instanceof HTMLElement);
}

function ensureTooltipHost(
  container: HTMLDivElement,
  insertBefore: Element | null,
  existing: MCTooltipElement | null,
  className: string,
  part: string,
  exportParts: string
): void {
  if (existing) {
    existing.sync?.();
    return;
  }
  const tooltip = document.createElement('mc-tooltip') as MCTooltipElement;
  tooltip.className = className;
  tooltip.setAttribute('part', part);
  tooltip.setAttribute('exportparts', exportParts);
  tooltip.hidden = true;
  container.insertBefore(tooltip, insertBefore);
}

export function syncInteractiveTooltips(
  host: TooltipHostLike,
  isInteractive: boolean
): void {
  const container = getChartContainer(host);
  if (!container) return;

  const existingTip = container.querySelector<MCTooltipElement>(':scope > mc-tooltip.mc-tooltip');
  const existingLegendTip = container.querySelector<MCTooltipElement>(
    ':scope > mc-tooltip.mc-legend-tooltip'
  );

  if (!isInteractive) {
    const state = getState(host);
    state[ITEM_VISIBLE] = false;
    state[LEGEND_VISIBLE] = false;
    state[ACTIVE_ITEM] = null;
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
  ensureTooltipHost(container, insertBefore, existingTip, 'mc-tooltip', 'tooltip-host', buildExportParts('tooltip'));
  ensureTooltipHost(
    container,
    insertBefore,
    existingLegendTip,
    'mc-legend-tooltip',
    'legend-tooltip-host',
    buildExportParts('legend-tooltip')
  );
}

export function getInternalTooltip(
  host: TooltipHostLike,
  selector: '.mc-tooltip' | '.mc-legend-tooltip'
): MCTooltipElement | null {
  if (!host.resolveIsInteractive() || !isChartFeatureEnabled('tooltip')) {
    return null;
  }
  syncInteractiveTooltips(host, true);
  return host.shadowRoot?.querySelector<MCTooltipElement>(selector) ?? null;
}

function showTooltipForTarget(
  host: TooltipHostLike,
  target: TooltipTarget,
  payload: TooltipPayload,
  config: TooltipConfig,
  container: HTMLDivElement,
  theme?: ChartTheme
): void {
  const state = getState(host);
  const source = payload.source ?? 'pointer';
  const requestedMode =
    source === 'keyboard'
      ? 'item'
      : normalizeTooltipPosition(config.position) ?? payload.positionMode ?? 'follow';
  payload.positionMode = requestedMode === 'item' && payload.anchor ? 'item' : 'follow';
  payload.source = source;

  const activeTheme = theme ?? host.resolveTheme();
  const rect = container.getBoundingClientRect();
  const i18n = host.resolveI18n();
  const tooltip = getTooltipForTarget(host, target);

  if (tooltip?.show) {
    if (!tooltip.show(payload, activeTheme, rect, config, i18n)) {
      setActiveTooltip(state, target, null);
      return;
    }
  } else if (config.formatter) {
    const formatted = config.formatter(payload);
    if (formatted === null) {
      hideTooltipForTarget(host, target);
      return;
    }
    if (typeof formatted === 'string') {
      payload.defaultHtml = formatted;
    }
  }

  for (const slotted of getSlottedTooltips(host)) {
    if ((slotted as any).show?.(payload, activeTheme, rect, config, i18n) === false) {
      setActiveTooltip(state, target, null);
      return;
    }
  }

  setActiveTooltip(state, target, payload);
  emitChartEvent(
    host,
    target === 'legend' ? 'mc-legend-tooltip-show' : 'mc-tooltip-show',
    payload
  );
}

function createTooltipPayload<TDatum>(
  host: TooltipHostLike,
  data: unknown,
  target: TooltipTarget,
  content: TooltipInput<TDatum>,
  clientX: number,
  clientY: number
): TooltipPayload<TDatum> {
  const isHtml = typeof content === 'string';
  return {
    ...(isHtml ? undefined : content),
    chartType: host.chartType,
    target: isHtml ? target : content.target ?? target,
    ...(isHtml ? { defaultHtml: content } : undefined),
    data,
    clientX,
    clientY
  };
}

export function showLegendTooltipForHost(
  host: TooltipHostLike,
  data: unknown,
  content: TooltipInput<LegendItem>,
  clientX: number,
  clientY: number,
  theme?: ChartTheme
): void {
  if (!host.resolveIsInteractive()) return;
  const container = getChartContainer(host);
  if (!container) return;

  const legendConfig = host.resolveLegendConfig();
  if (!legendConfig.enableTooltip || legendConfig.tooltip.enabled === false) {
    hideTooltipForTarget(host, 'legend');
    return;
  }

  const payload = createTooltipPayload(host, data, 'legend', content, clientX, clientY);
  const config: TooltipConfig<LegendItem> =
    payload.source === 'keyboard' ||
    (legendConfig.tooltip.position ?? payload.positionMode) === 'item'
      ? { ...legendConfig.tooltip }
      : { offsetX: 10, offsetY: -36, ...legendConfig.tooltip };
  showTooltipForTarget(host, 'legend', payload, config, container, theme);
}

export function showItemTooltipForHost(
  host: TooltipHostLike,
  data: unknown,
  content: TooltipInput,
  clientX: number,
  clientY: number,
  theme?: ChartTheme,
  overrideConfig?: TooltipConfig<any>
): void {
  if (!host.resolveIsInteractive()) return;
  const container = getChartContainer(host);
  if (!container) return;

  const baseConfig = host.resolveTooltipConfig();
  const config = overrideConfig ? { ...baseConfig, ...overrideConfig } : baseConfig;
  if (config.enabled === false) {
    hideTooltipForTarget(host, 'item');
    return;
  }

  const payload = createTooltipPayload(host, data, 'item', content, clientX, clientY);
  showTooltipForTarget(host, 'item', payload, config, container, theme);
}

export function hideTooltipForTarget(
  host: TooltipHostLike,
  target: TooltipTarget
): void {
  const state = getState(host);
  const tooltip = getTooltipForTarget(host, target);
  let wasVisible = state[target === 'legend' ? LEGEND_VISIBLE : ITEM_VISIBLE];
  if (tooltip) {
    wasVisible = wasVisible || !tooltip.hidden;
    if (tooltip.hide) tooltip.hide();
    else tooltip.hidden = true;
  }
  for (const slotted of getSlottedTooltips(host)) {
    (slotted as any).hide?.(target);
  }
  setActiveTooltip(state, target, null);
  if (wasVisible) {
    emitChartEvent(host, target === 'legend' ? 'mc-legend-tooltip-hide' : 'mc-tooltip-hide', {
      target,
      chartType: host.chartType
    });
  }
}

export function hideKeyboardItemTooltip(host: TooltipHostLike): void {
  const state = getState(host);
  const tooltip = getInternalTooltip(host, '.mc-tooltip');
  if (
    state[ACTIVE_ITEM]?.source === 'keyboard' ||
    (tooltip && tooltip.activeSource === 'keyboard')
  ) {
    hideTooltipForTarget(host, 'item');
  }
}

export function syncTooltipPointerTracking(
  host: TooltipHostLike,
  isInteractive: boolean
): void {
  const svg = host.shadowRoot?.querySelector<SVGSVGElement>('.mc-chart-svg');
  if (!svg) return;
  const state = getState(host);

  if (!isInteractive) {
    if (state[MOVE_HANDLER]) {
      svg.removeEventListener('mousemove', state[MOVE_HANDLER]);
      state[MOVE_HANDLER] = null;
    }
    if (state[TOUCH_HANDLER] && typeof document !== 'undefined') {
      document.removeEventListener('pointerdown', state[TOUCH_HANDLER], true);
      state[TOUCH_HANDLER] = null;
    }
    return;
  }

  if (!state[TOUCH_HANDLER] && typeof document !== 'undefined') {
    state[TOUCH_HANDLER] = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' || (!state[ITEM_VISIBLE] && !state[LEGEND_VISIBLE])) return;
      const path = e.composedPath?.() ?? [];
      const insideHost = path.length > 0 ? path.includes(host) : host.contains(e.target as Node);
      const hitInteractive =
        insideHost &&
        path.some(
          (node) =>
            node instanceof Element &&
            (node.hasAttribute('data-event-target') ||
              node.classList.contains('mc-aria-item') ||
              node.classList.contains('mc-view-controls') ||
              node.classList.contains('mc-view-slider'))
        );
      if (!hitInteractive) {
        hideTooltipForTarget(host, 'item');
        hideTooltipForTarget(host, 'legend');
      }
    };
    document.addEventListener('pointerdown', state[TOUCH_HANDLER], {
      capture: true,
      passive: true
    });
  }

  if (state[MOVE_HANDLER]) return;
  state[MOVE_HANDLER] = (e: MouseEvent) => {
    const container = getChartContainer(host);
    if (!container) return;

    const tooltip = getInternalTooltip(host, '.mc-tooltip');
    if (
      tooltip &&
      !tooltip.hidden &&
      tooltip.activePositionMode === 'follow' &&
      tooltip.activeSource !== 'keyboard'
    ) {
      tooltip.moveToPointer?.(e.clientX, e.clientY, container.getBoundingClientRect());
    }

    const active = state[ACTIVE_ITEM];
    if (
      state[ITEM_VISIBLE] &&
      active &&
      active.positionMode === 'follow' &&
      active.source !== 'keyboard'
    ) {
      active.clientX = e.clientX;
      active.clientY = e.clientY;
      const slottedList = getSlottedTooltips(host);
      if (slottedList.length > 0) {
        const rect = container.getBoundingClientRect();
        for (const slotted of slottedList) {
          (slotted as any).moveToPointer?.(e.clientX, e.clientY, rect);
        }
      }
    }
  };
  svg.addEventListener('mousemove', state[MOVE_HANDLER]);
}

export function showTooltipForAriaFocus(
  host: TooltipHostLike,
  data: unknown,
  item: AriaItemDescriptor,
  element: SVGElement
): void {
  const i18n = host.resolveI18n();
  const formattedValue =
    typeof item.value === 'number'
      ? i18n.formatNumber(item.value, { useGrouping: false })
      : String(item.value ?? '');
  const content = getItemTooltipContent(element);
  const anchor = content?.anchor ?? item.anchor ?? resolveElementAnchor(element);
  const rect = getChartContainer(host)?.getBoundingClientRect();
  const baseLeft = rect?.left ?? 0;
  const baseTop = rect?.top ?? 0;
  const clientX = anchor
    ? (anchor.relative ? baseLeft : 0) + anchor.left + anchor.width / 2
    : baseLeft + (rect?.width ?? 0) / 2;
  const clientY = anchor
    ? (anchor.relative ? baseTop : 0) + anchor.top
    : baseTop + (rect?.height ?? 0) / 2;

  showItemTooltipForHost(
    host,
    data,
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
          ? `${formattedValue} (${i18n.formatPercent(item.percentage / 100, {
              minimumFractionDigits: 1,
              maximumFractionDigits: 1
            })})`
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
