import { lazyTemplate } from '../core/dom';
import type { ChartI18n } from '../core/i18n';
import type {
  ChartTheme,
  TooltipAnchorRect,
  TooltipConfig,
  TooltipPayload,
  TooltipPositionMode,
  TooltipRenderer
} from '../core/types';
import type { MCTooltipElement } from './mc-tooltip';

import {
  buildDefaultTooltipContent,
  interpolateTooltipTemplate,
  renderStructuredTooltip
} from './tooltip-view-content';

export { buildDefaultTooltipContent } from './tooltip-view-content';

const getTooltipTemplate = lazyTemplate(`
  <div class="mc-tooltip-surface" part="tooltip container">
    <div class="mc-tooltip-header" part="header" hidden></div>
    <div class="mc-tooltip-body" part="body"></div>
  </div>
  <slot style="display:none"></slot>
`);

let sharedTooltipSheet: CSSStyleSheet | null = null;
function getTooltipStyleSheet(): CSSStyleSheet | null {
  if (sharedTooltipSheet) return sharedTooltipSheet;
  if (
    typeof CSSStyleSheet !== 'undefined' &&
    'replaceSync' in CSSStyleSheet.prototype
  ) {
    sharedTooltipSheet = new CSSStyleSheet();
    sharedTooltipSheet.replaceSync(`
      @layer base {
        :host {
          position: absolute;
          top: 0;
          left: 0;
          pointer-events: none;
          z-index: var(--mc-z-tooltip, 20);
          display: block;
          max-width: var(--mc-tooltip-max-width, var(--_mc-tooltip-max-width, 280px));
          will-change: transform;
        }

        :host([hidden]),
        :host([data-config-only]) {
          display: none;
        }

        .mc-tooltip-surface {
          background: var(--mc-tooltip-bg, var(--_mc-tooltip-bg, rgba(15, 23, 42, 0.95)));
          color: var(--mc-tooltip-color, var(--_mc-tooltip-color, #f8fafc));
          border: 1px solid var(--mc-tooltip-border, var(--_mc-tooltip-border, #334155));
          border-radius: var(--mc-tooltip-radius, 8px);
          padding: var(--mc-tooltip-padding, 8px 11px);
          font-size: var(--mc-tooltip-font-size, 12px);
          line-height: 1.45;
          box-shadow: var(--mc-tooltip-shadow, 0 10px 26px rgba(0, 0, 0, 0.24));
          backdrop-filter: blur(8px);
          box-sizing: border-box;
        }

        .mc-tooltip-header {
          font-weight: 700;
          margin-bottom: 4px;
          word-break: break-word;
        }

        .mc-tooltip-header[hidden] {
          display: none;
        }

        .mc-tooltip-header.mc-tooltip-header--solo {
          margin-bottom: 0;
          font-weight: 600;
        }

        .mc-tooltip-body {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .mc-tooltip-body[hidden] {
          display: none;
        }

        .mc-tooltip-row {
          display: flex;
          align-items: center;
          gap: 6px;
          justify-content: space-between;
        }

        .mc-tooltip-row-left {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          min-width: 0;
        }

        .mc-tooltip-swatch {
          width: 8px;
          height: 8px;
          border-radius: 999px;
          flex-shrink: 0;
          display: inline-block;
        }

        .mc-tooltip-label {
          opacity: 0.88;
        }

        .mc-tooltip-value {
          font-weight: 700;
          margin-inline-start: 6px;
          font-variant-numeric: tabular-nums;
        }

        .mc-tooltip-badge {
          margin-top: 3px;
          font-size: 11px;
          font-weight: 600;
          color: #fda4af;
        }
      }
    `);
  }
  return sharedTooltipSheet;
}

function positionTooltip(
  host: MCTooltipElement,
  mode: TooltipPositionMode,
  payload: TooltipPayload,
  containerRect: DOMRect,
  config: TooltipConfig,
  surface: HTMLElement
): void {
  const pad = 8;
  const tipWidth = host.offsetWidth || surface.offsetWidth || 160;
  const tipHeight = host.offsetHeight || surface.offsetHeight || 56;
  const hasRealRect = containerRect.width > 0 || containerRect.height > 0;
  const containerW =
    containerRect.width || host.parentElement?.clientWidth || 600;
  const containerH =
    containerRect.height || host.parentElement?.clientHeight || 360;

  const viewportW =
    typeof window !== 'undefined' && window.innerWidth > 0
      ? window.innerWidth
      : containerW;
  const viewportH =
    typeof window !== 'undefined' && window.innerHeight > 0
      ? window.innerHeight
      : containerH;

  const minX = hasRealRect ? Math.max(pad, pad - containerRect.left) : pad;
  const maxX = Math.max(
    minX,
    hasRealRect
      ? Math.min(
          containerW - tipWidth - pad,
          viewportW - containerRect.left - tipWidth - pad
        )
      : containerW - tipWidth - pad
  );
  const minY = hasRealRect ? Math.max(pad, pad - containerRect.top) : pad;
  const maxY = Math.max(
    minY,
    hasRealRect
      ? Math.min(
          containerH - tipHeight - pad,
          viewportH - containerRect.top - tipHeight - pad
        )
      : containerH - tipHeight - pad
  );

  if (mode === 'item' && payload.anchor) {
    const anchor: TooltipAnchorRect = payload.anchor;
    const ax = anchor.relative
      ? anchor.left
      : anchor.left - containerRect.left;
    const ay = anchor.relative
      ? anchor.top
      : anchor.top - containerRect.top;
    const aw = Math.max(0, anchor.width);
    const ah = Math.max(0, anchor.height);
    const offsetX = Number.isFinite(config.offsetX) ? config.offsetX! : 0;
    const gap = Number.isFinite(config.offsetY)
      ? config.offsetY!
      : (config.anchorGap ?? 10);

    const centeredX = ax + aw / 2 - tipWidth / 2 + offsetX;
    const x = Math.max(minX, Math.min(centeredX, maxX));

    const aboveY = ay - tipHeight - gap;
    const belowY = ay + ah + gap;
    let y: number;
    let placement: 'top' | 'bottom';

    if (aboveY >= minY) {
      y = Math.min(aboveY, maxY);
      placement = 'top';
    } else if (belowY <= maxY) {
      y = Math.max(minY, belowY);
      placement = 'bottom';
    } else {
      const roomAbove = ay - minY;
      const roomBelow = maxY + tipHeight - (ay + ah);
      if (roomAbove >= roomBelow) {
        y = minY;
        placement = 'top';
      } else {
        y = maxY;
        placement = 'bottom';
      }
    }

    host.setAttribute('data-placement', placement);
    host.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    return;
  }

  const offsetX = Number.isFinite(config.offsetX) ? config.offsetX! : 14;
  const offsetY = Number.isFinite(config.offsetY) ? config.offsetY! : 14;
  const localX = payload.clientX - containerRect.left;
  const localY = payload.clientY - containerRect.top;

  let rawX = localX + offsetX;
  if (rawX > maxX && offsetX >= 0 && localX - tipWidth - offsetX >= minX) {
    rawX = localX - tipWidth - offsetX;
  }
  let rawY = localY + offsetY;
  if (rawY > maxY && offsetY >= 0 && localY - tipHeight - offsetY >= minY) {
    rawY = localY - tipHeight - offsetY;
  }

  const x = Math.max(minX, Math.min(rawX, maxX));
  const y = Math.max(minY, Math.min(rawY, maxY));

  host.setAttribute('data-placement', 'follow');
  host.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
}

export interface TooltipViewController {
  buildDefaultContent: (
    payload: TooltipPayload,
    i18n: ChartI18n
  ) => HTMLElement;
  show: (
    payload: TooltipPayload,
    resolvedMode: TooltipPositionMode,
    theme: ChartTheme,
    containerRect: DOMRect,
    config: TooltipConfig,
    i18n: ChartI18n,
    hostRenderer?: TooltipRenderer,
    hostFormatter?: (payload: TooltipPayload) => string | null | undefined
  ) => boolean;
  moveToPointer: (
    payload: TooltipPayload,
    containerRect: DOMRect,
    config: TooltipConfig
  ) => void;
}

export function createTooltipView(
  host: MCTooltipElement,
  shadow: ShadowRoot
): TooltipViewController {
  const sheet = getTooltipStyleSheet();
  if (sheet && 'adoptedStyleSheets' in shadow) {
    shadow.adoptedStyleSheets = [sheet];
  }
  shadow.append(getTooltipTemplate().content.cloneNode(true));

  const surface = shadow.querySelector<HTMLElement>('.mc-tooltip-surface')!;
  const headerEl = shadow.querySelector<HTMLElement>('.mc-tooltip-header')!;
  const bodyEl = shadow.querySelector<HTMLElement>('.mc-tooltip-body')!;

  return {
    buildDefaultContent(payload: TooltipPayload, i18n: ChartI18n): HTMLElement {
      return buildDefaultTooltipContent(payload, i18n);
    },
    show(
      payload: TooltipPayload,
      resolvedMode: TooltipPositionMode,
      _theme: ChartTheme,
      containerRect: DOMRect,
      config: TooltipConfig,
      i18n: ChartI18n,
      hostRenderer?: TooltipRenderer,
      hostFormatter?: (payload: TooltipPayload) => string | null | undefined
    ): boolean {
      if (typeof config.maxWidth === 'number' && Number.isFinite(config.maxWidth) && config.maxWidth > 0) {
        host.style.setProperty('--_mc-tooltip-max-width', `${config.maxWidth}px`);
      } else if (typeof config.maxWidth === 'string' && config.maxWidth.trim()) {
        host.style.setProperty('--_mc-tooltip-max-width', config.maxWidth.trim());
      } else {
        host.style.removeProperty('--_mc-tooltip-max-width');
      }

      const defaultRender = (): HTMLElement => {
        const container = document.createElement('div');
        container.className = 'mc-tooltip-default-wrapper';
        if (payload.title) {
          const hdr = document.createElement('div');
          hdr.className = 'mc-tooltip-header';
          hdr.setAttribute('part', 'header');
          hdr.textContent = payload.title;
          container.appendChild(hdr);
        }
        container.appendChild(buildDefaultTooltipContent(payload, i18n));
        return container;
      };

      // Trust boundary: customRenderer / customFormatter / templateHtml outputs
      // are injected as raw HTML below. They are authored by the consuming
      // application through chart configuration, never from chart data, so they
      // must be trusted. Chart-data values interpolated through
      // interpolateTooltipTemplate are HTML-escaped in tooltip-view-content.ts.
      const customRenderer = config.renderer ?? hostRenderer;
      const customFormatter = config.formatter ?? hostFormatter;

      if (customRenderer) {
        const customOut = customRenderer(payload, defaultRender);
        if (customOut === null) {
          host.hide();
          return false;
        }
        headerEl.hidden = true;
        headerEl.textContent = '';
        bodyEl.hidden = false;
        bodyEl.replaceChildren();
        if (customOut === undefined) {
          renderStructuredTooltip(payload, headerEl, bodyEl, i18n);
        } else if (typeof customOut === 'string') {
          bodyEl.innerHTML = customOut;
        } else {
          bodyEl.replaceChildren(customOut);
        }
      } else if (customFormatter) {
        const formatted = customFormatter(payload);
        if (formatted === null) {
          host.hide();
          return false;
        }
        headerEl.hidden = true;
        headerEl.textContent = '';
        bodyEl.hidden = false;
        if (formatted === undefined) {
          renderStructuredTooltip(payload, headerEl, bodyEl, i18n);
        } else {
          bodyEl.innerHTML = formatted;
        }
      } else if (config.templateHtml) {
        headerEl.hidden = true;
        headerEl.textContent = '';
        bodyEl.hidden = false;
        bodyEl.innerHTML = interpolateTooltipTemplate(
          config.templateHtml,
          payload,
          i18n
        );
      } else {
        renderStructuredTooltip(payload, headerEl, bodyEl, i18n);
      }

      host.hidden = false;
      positionTooltip(
        host,
        resolvedMode,
        payload,
        containerRect,
        config,
        surface
      );
      return true;
    },
    moveToPointer(
      payload: TooltipPayload,
      containerRect: DOMRect,
      config: TooltipConfig
    ): void {
      positionTooltip(host, 'follow', payload, containerRect, config, surface);
    }
  };
}
