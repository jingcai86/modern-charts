import { lazyTemplate } from '../core/dom';
import { needsFullTextTooltip } from '../core/label-overflow';
import { resolveLabelOverflowConfig } from '../core/label-truncate';
import { createDefaultTheme } from '../core/theme';
import { resolveElementAnchor } from '../core/tooltip-anchor';
import type {
  LabelDescriptor,
  LabelTruncateResult,
  ThemeModePreference,
  TooltipPayload
} from '../core/types';
import type { MCTruncateElement } from './mc-truncate';
import { getStandaloneTooltipViewport, hideStandaloneTooltip } from './standalone-tooltip';

const getTruncateTemplate = lazyTemplate(`
  <span class="mc-truncate-host" part="container">
    <span class="mc-truncate-text" part="text"></span>
    <mc-tooltip
      class="mc-truncate-tooltip"
      part="tooltip-host"
      exportparts="tooltip, container: tooltip-container, header: tooltip-header, body: tooltip-body"
      hidden
    ></mc-tooltip>
  </span>
  <slot style="display:none"></slot>
`);

let sharedTruncateSheet: CSSStyleSheet | null = null;
function getTruncateStyleSheet(): CSSStyleSheet | null {
  if (sharedTruncateSheet) return sharedTruncateSheet;
  if (
    typeof CSSStyleSheet !== 'undefined' &&
    'replaceSync' in CSSStyleSheet.prototype
  ) {
    sharedTruncateSheet = new CSSStyleSheet();
    sharedTruncateSheet.replaceSync(`
      :host {
        display: inline-block;
        position: relative;
        vertical-align: middle;
        --_mc-truncate-color: var(--mc-truncate-color, inherit);
        --_mc-truncate-font: var(--mc-truncate-font, inherit);
      }
      :host([hidden]),
      :host([data-config-only]) {
        display: none;
      }
      .mc-truncate-host {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: var(--_mc-truncate-color);
        font-family: var(--_mc-truncate-font);
      }
      .mc-truncate-tooltip {
        position: fixed;
        top: 0;
        left: 0;
        width: max-content;
        max-width: 280px;
        z-index: 9999;
      }
      .mc-truncate-text {
        display: inline-block;
        white-space: pre;
        transform-origin: center center;
        outline: none;
      }
      .mc-truncate-text.mc-truncate-text--interactive {
        cursor: pointer;
      }
      .mc-truncate-text.mc-truncate-text--interactive:focus-visible {
        outline: 2px solid var(--mc-focus-color, #38bdf8);
        outline-offset: 2px;
        border-radius: 3px;
      }
    `);
  }
  return sharedTruncateSheet;
}

export function initializeTruncateView(shadow: ShadowRoot): void {
  const sheet = getTruncateStyleSheet();
  if (sheet && 'adoptedStyleSheets' in shadow) {
    shadow.adoptedStyleSheets = [sheet];
  }
  shadow.append(getTruncateTemplate().content.cloneNode(true));
}

export function bindStandaloneTruncateEvents(
  element: MCTruncateElement,
  textEl: HTMLSpanElement,
  getResult: () => LabelTruncateResult | null
): void {
  const show = (
    source: 'pointer' | 'keyboard',
    clientX: number,
    clientY: number
  ) => {
    const result = getResult();
    const overflow = resolveLabelOverflowConfig(element.toStyleOverride());
    if (!result || !needsFullTextTooltip(result) || !overflow.enableTooltip) return;
    const tooltip = element.getTooltipElement();
    const hostEl = element.shadowRoot?.querySelector(
      '.mc-truncate-host'
    ) as HTMLElement | null;
    if (!tooltip || !hostEl || typeof tooltip.show !== 'function') return;

    const themeMode =
      (element.getAttribute('theme-mode') as ThemeModePreference) || 'light';
    const theme = createDefaultTheme(themeMode, 'shadcn');
    const customTip = overflow.tooltip;
    const anchor = resolveElementAnchor(textEl, {
      left: 0,
      top: 0,
      width: Math.max(20, result.width),
      height: 20,
      relative: true
    });
    const payload: TooltipPayload<LabelDescriptor> = {
      chartType: 'truncate',
      title: result.originalText,
      value: result.originalText,
      formattedValue: result.originalText,
      datum: {
        text: result.originalText,
        x: 0,
        y: 0,
        type: 'custom',
        meta: {
          truncated: result.truncated,
          displayText: result.text,
          appliedStrategy: result.appliedStrategy,
          appliedRotation: result.appliedRotation
        }
      },
      clientX,
      clientY,
      source,
      anchor
    };

    tooltip.show(payload, theme, getStandaloneTooltipViewport(), {
      enabled: true,
      position: customTip?.position ?? 'item',
      anchorGap: customTip?.anchorGap ?? 8,
      offsetX: customTip?.offsetX,
      offsetY: customTip?.offsetY,
      className: customTip?.className,
      formatter: customTip?.formatter,
      renderer: customTip?.renderer,
      templateHtml: customTip?.templateHtml
    });
  };

  textEl.addEventListener('mouseenter', (e: MouseEvent) => {
    show('pointer', e.clientX, e.clientY);
  });
  textEl.addEventListener('mouseleave', () => {
    hideStandaloneTooltip(element.getTooltipElement());
  });
  textEl.addEventListener('focus', () => {
    const r = textEl.getBoundingClientRect();
    show('keyboard', r.left + r.width / 2, r.top);
  });
  textEl.addEventListener('blur', () => {
    hideStandaloneTooltip(element.getTooltipElement());
  });
  textEl.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      hideStandaloneTooltip(element.getTooltipElement());
    }
  });
}
