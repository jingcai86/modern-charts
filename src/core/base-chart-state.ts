import type { MCChartStateElement } from '../components/mc-chart-state';
import { isChartFeatureEnabled } from './features';
import type { ChartI18n } from './i18n';
import type { ChartStateKind, ChartTheme, ViewConfig } from './types';

export function emitChartEvent<TDetail>(
  host: EventTarget,
  type: string,
  detail: TDetail,
  cancelable = false
): boolean {
  return host.dispatchEvent(
    new CustomEvent<TDetail>(type, {
      bubbles: true,
      composed: true,
      cancelable,
      detail
    })
  );
}

export function syncViewControlButtons(
  shadowRoot: ShadowRoot | null,
  viewConfig: ViewConfig,
  i18n: ChartI18n,
  theme?: ChartTheme
): void {
  const controlsEl = shadowRoot?.querySelector<HTMLDivElement>('.mc-view-controls');
  if (!controlsEl) return;

  if (theme) {
    const isDark = theme.mode === 'dark';
    controlsEl.style.setProperty(
      '--_mc-vc-bg',
      isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(15, 23, 42, 0.06)'
    );
    controlsEl.style.setProperty(
      '--_mc-vc-border',
      isDark ? 'rgba(148, 163, 184, 0.32)' : 'rgba(148, 163, 184, 0.25)'
    );
    controlsEl.style.setProperty(
      '--_mc-vc-btn-bg',
      isDark ? 'rgba(30, 41, 59, 0.88)' : 'rgba(255, 255, 255, 0.82)'
    );
    controlsEl.style.setProperty(
      '--_mc-vc-btn-hover-bg',
      isDark ? 'rgba(51, 65, 85, 0.96)' : '#ffffff'
    );
    controlsEl.style.setProperty(
      '--_mc-vc-btn-color',
      theme.textColor || (isDark ? '#e2e8f0' : '#1e293b')
    );
  }

  controlsEl.dataset.position = viewConfig.controlsPosition ?? 'bottom-right';
  const pad =
    typeof viewConfig.controlsPadding === 'object' ? viewConfig.controlsPadding : undefined;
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
    const button = controlsEl.querySelector<HTMLButtonElement>(`[data-zoom="${zoom}"]`);
    if (!button) continue;
    button.setAttribute('aria-label', i18n.messages[key]);
    if (zoom === 'reset') {
      button.title = i18n.messages.resetZoomLabel;
    }
    button.disabled = !zoomable;
  }
}

export function bindStateSlotListeners(stateEl: MCChartStateElement | null): void {
  if (!stateEl || (stateEl as any).__mcStateSlotsBound) return;
  (stateEl as any).__mcStateSlotsBound = true;

  const slots = stateEl.querySelectorAll('slot[name="loading"], slot[name="empty"]');
  slots.forEach((slot) => {
    slot.addEventListener('slotchange', () => {
      stateEl.sync?.();
    });
  });
}

export function syncAriaBusyAttribute(
  host: HTMLElement,
  internals: ElementInternals | null,
  busy: boolean
): void {
  if (busy) {
    if (host.getAttribute('aria-busy') !== 'true') {
      host.setAttribute('aria-busy', 'true');
    }
  } else if (host.hasAttribute('aria-busy')) {
    host.removeAttribute('aria-busy');
  }
  if (internals) {
    internals.ariaBusy = busy ? 'true' : 'false';
  }
}

export function syncStateOverlayElement(
  stateEl: MCChartStateElement | null,
  nextState: ChartStateKind,
  theme: ChartTheme,
  loadingText: string,
  emptyText: string
): void {
  if (!stateEl) return;
  if (nextState === 'ready' || !isChartFeatureEnabled('chartState')) {
    stateEl.hidden = true;
    return;
  }

  const isDark = theme.mode === 'dark';
  stateEl.style.setProperty(
    '--_mc-state-bg',
    isDark
      ? 'rgba(15, 23, 42, var(--mc-state-bg-opacity, 0.78))'
      : 'rgba(255, 255, 255, var(--mc-state-bg-opacity, 0.84))'
  );
  stateEl.style.setProperty(
    '--_mc-state-color',
    theme.mutedTextColor || (isDark ? '#cbd5e1' : '#475569')
  );
  stateEl.style.setProperty('--_mc-state-spinner-color', theme.colors?.[0] || '#6366f1');

  stateEl.loadingText = loadingText;
  stateEl.emptyText = emptyText;
  stateEl.state = nextState;
  stateEl.hidden = false;
  stateEl.sync?.();
}

export function didI18nChange(previous: ChartI18n | undefined, next: ChartI18n): boolean {
  if (!previous) return false;
  if (
    previous.locale !== next.locale ||
    previous.timeZone !== next.timeZone ||
    previous.direction !== next.direction
  ) {
    return true;
  }
  return (Object.keys(next.messages) as Array<keyof typeof next.messages>).some(
    (key) => previous.messages[key] !== next.messages[key]
  );
}
