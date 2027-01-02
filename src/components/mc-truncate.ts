import { HTMLElementBase } from '../core/dom';
import { needsFullTextTooltip } from '../core/label-overflow';
import {
  DEFAULT_MAX_ROTATION,
  DEFAULT_TRUNCATE_ELLIPSIS,
  normalizeOverflowStrategy,
  resolveLabelOverflowConfig,
  truncateTextWithPretext
} from '../core/label-truncate';
import type {
  LabelDescriptor,
  LabelOverflowConfig,
  LabelOverflowStrategy,
  LabelStyleOverride,
  LabelTargetType,
  LabelTruncateResult,
  TooltipConfig
} from '../core/types';
import type { MCTooltipElement } from './mc-tooltip';
import { hideStandaloneTooltip } from './standalone-tooltip';
import { bindStandaloneTruncateEvents, initializeTruncateView } from './truncate-standalone-view';

function parseOptionalNumber(raw: string | null): number | undefined {
  if (raw === null || raw.trim() === '') return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * `<mc-truncate>` Shared Pretext Truncation & Overflow Web Component.
 *
 * Powered by `@chenglou/pretext` (zero DOM layout reflow), supporting:
 * - Width (`max-width`) and/or character-count (`max-chars`) overflow triggers
 * - Overflow strategies: `'truncate'` (default), `'rotate'`, `'both'`, `'wrap'`, `'wrap-truncate'`, `'rotate-wrap-truncate'`, `'skip'`, `'skip-rotate'`, `'skip-wrap'`, and `'none'`
 * - Optional full-text tooltips for truncation or automatic overflow rotation on hover and keyboard focus. Enable them with `enable-tooltip="true"`.
 *
 * Dual role:
 * 1. **Declarative config element** inside any `<mc-*-chart>` or `<mc-label>` (with optional `for="axis-tick|data|title|..."` targeting and nested `<mc-tooltip>`).
 * 2. **Standalone reusable `<mc-truncate>` component** for rendering truncated/rotated text anywhere in an app.
 */
export class MCTruncateElement extends HTMLElementBase {
  static observedAttributes = [
    'for',
    'text',
    'max-width',
    'max-chars',
    'max-lines',
    'ellipsis',
    'strategy',
    'max-rotation',
    'skip-gap',
    'rotation',
    'enable-tooltip',
    'font-size',
    'font-weight',
    'font-family',
    'color',
    'theme-mode',
    'standalone'
  ];

  #tooltipConfig?: boolean | TooltipConfig<LabelDescriptor>;
  #lastResult: LabelTruncateResult | null = null;
  #eventsBound = false;

  constructor() {
    super();
    const shadow = this.attachShadow({ mode: 'open' });
    initializeTruncateView(shadow);
  }

  connectedCallback(): void {
    const slot = this.shadowRoot?.querySelector('slot');
    slot?.addEventListener('slotchange', () => {
      this.#syncModeAndRender();
      this.#notifyParent();
    });
    this.#bindStandaloneEvents();
    this.#syncModeAndRender();
    this.#notifyParent();
  }

  connectedMoveCallback(): void {
    this.#syncModeAndRender();
    this.#notifyParent();
  }

  attributeChangedCallback(
    _name: string,
    oldVal: string | null,
    newVal: string | null
  ): void {
    if (oldVal !== newVal) {
      this.#syncModeAndRender();
      this.#notifyParent();
    }
  }

  get target(): LabelTargetType {
    return (this.getAttribute('for') as LabelTargetType) || 'all';
  }
  set target(val: LabelTargetType) {
    this.setAttribute('for', val);
  }

  get text(): string {
    return this.getAttribute('text') ?? '';
  }
  set text(val: string) {
    if (val) this.setAttribute('text', val);
    else this.removeAttribute('text');
  }

  get maxWidth(): number | undefined {
    return parseOptionalNumber(this.getAttribute('max-width'));
  }
  set maxWidth(val: number | undefined) {
    if (val !== undefined) this.setAttribute('max-width', String(val));
    else this.removeAttribute('max-width');
  }

  get maxChars(): number | undefined {
    return parseOptionalNumber(this.getAttribute('max-chars'));
  }
  set maxChars(val: number | undefined) {
    if (val !== undefined) this.setAttribute('max-chars', String(val));
    else this.removeAttribute('max-chars');
  }

  get maxLines(): number | undefined {
    return parseOptionalNumber(this.getAttribute('max-lines'));
  }
  set maxLines(val: number | undefined) {
    if (val !== undefined) this.setAttribute('max-lines', String(val));
    else this.removeAttribute('max-lines');
  }

  get ellipsis(): string {
    return this.getAttribute('ellipsis') ?? DEFAULT_TRUNCATE_ELLIPSIS;
  }
  set ellipsis(val: string) {
    this.setAttribute('ellipsis', val);
  }

  get strategy(): LabelOverflowStrategy {
    return normalizeOverflowStrategy(this.getAttribute('strategy')) ?? 'truncate';
  }
  set strategy(val: LabelOverflowStrategy) {
    this.setAttribute('strategy', val);
  }

  get maxRotation(): number {
    return (
      parseOptionalNumber(this.getAttribute('max-rotation')) ??
      DEFAULT_MAX_ROTATION
    );
  }
  set maxRotation(val: number) {
    this.setAttribute('max-rotation', String(val));
  }

  get skipGap(): number | undefined {
    return parseOptionalNumber(this.getAttribute('skip-gap'));
  }
  set skipGap(val: number | undefined) {
    if (val !== undefined) this.setAttribute('skip-gap', String(val));
    else this.removeAttribute('skip-gap');
  }

  get rotation(): number | undefined {
    return parseOptionalNumber(this.getAttribute('rotation'));
  }
  set rotation(val: number | undefined) {
    if (val !== undefined) this.setAttribute('rotation', String(val));
    else this.removeAttribute('rotation');
  }

  get enableTooltip(): boolean {
    return resolveLabelOverflowConfig({ overflow: this.toOverflowConfig() }).enableTooltip;
  }
  set enableTooltip(val: boolean) {
    this.setAttribute('enable-tooltip', String(Boolean(val)));
  }

  get tooltip(): boolean | TooltipConfig<LabelDescriptor> | undefined {
    if (this.#tooltipConfig !== undefined) return this.#tooltipConfig;
    return this.#getNestedTooltipConfig();
  }
  set tooltip(val: boolean | TooltipConfig<LabelDescriptor> | undefined) {
    this.#tooltipConfig = val;
    this.#syncModeAndRender();
    this.#notifyParent();
  }

  get lastResult(): LabelTruncateResult | null {
    return this.#lastResult;
  }

  public getTooltipElement(): MCTooltipElement | null {
    return (
      (this.shadowRoot?.querySelector(
        '.mc-truncate-tooltip'
      ) as MCTooltipElement | null) ?? null
    );
  }

  /**
   * Returns a normalized `LabelOverflowConfig` describing this element's truncation/rotation rules.
   */
  public toOverflowConfig(): LabelOverflowConfig {
    const strategy = normalizeOverflowStrategy(this.getAttribute('strategy'));
    const attrEnable = this.hasAttribute('enable-tooltip')
      ? this.getAttribute('enable-tooltip') !== 'false'
      : undefined;
    const nestedTooltip = this.#getNestedTooltipConfig();

    let resolvedTooltip: boolean | TooltipConfig<LabelDescriptor> | undefined;
    if (this.#tooltipConfig === false) {
      resolvedTooltip = false;
    } else if (
      this.#tooltipConfig &&
      typeof this.#tooltipConfig === 'object'
    ) {
      resolvedTooltip = nestedTooltip
        ? { ...nestedTooltip, ...this.#tooltipConfig }
        : { ...this.#tooltipConfig };
    } else {
      resolvedTooltip = nestedTooltip ?? this.#tooltipConfig;
    }

    const enableTooltip =
      attrEnable !== undefined
        ? attrEnable
        : resolvedTooltip === false
        ? false
        : typeof resolvedTooltip === 'object' &&
          resolvedTooltip.enabled === false
        ? false
        : undefined;

    return {
      ...(strategy ? { strategy } : {}),
      ...(this.maxWidth !== undefined ? { maxWidth: this.maxWidth } : {}),
      ...(this.maxChars !== undefined ? { maxChars: this.maxChars } : {}),
      ...(this.maxLines !== undefined ? { maxLines: this.maxLines } : {}),
      ...(this.hasAttribute('ellipsis') ? { ellipsis: this.ellipsis } : {}),
      ...(this.hasAttribute('max-rotation')
        ? { maxRotation: this.maxRotation }
        : {}),
      ...(this.skipGap !== undefined ? { skipGap: this.skipGap } : {}),
      ...(enableTooltip !== undefined ? { enableTooltip } : {}),
      ...(resolvedTooltip !== undefined ? { tooltip: resolvedTooltip } : {})
    };
  }

  /**
   * Converts this declarative `<mc-truncate>` into a `LabelStyleOverride`
   * consumable directly by `LabelEngine`.
   */
  public toStyleOverride(): LabelStyleOverride {
    const overflow = this.toOverflowConfig();
    return {
      target: this.target,
      overflow,
      ...(overflow.maxWidth !== undefined
        ? { maxWidth: overflow.maxWidth }
        : {}),
      ...(overflow.maxChars !== undefined
        ? { maxChars: overflow.maxChars }
        : {}),
      ...(overflow.maxLines !== undefined
        ? { maxLines: overflow.maxLines }
        : {}),
      ...(overflow.ellipsis !== undefined
        ? { ellipsis: overflow.ellipsis }
        : {}),
      ...(overflow.maxRotation !== undefined
        ? { maxRotation: overflow.maxRotation }
        : {}),
      ...(overflow.enableTooltip !== undefined
        ? { enableTooltip: overflow.enableTooltip }
        : {}),
      ...(overflow.tooltip !== undefined ? { tooltip: overflow.tooltip } : {}),
      ...(this.rotation !== undefined ? { rotation: this.rotation } : {})
    };
  }

  public renderStandalone(): void {
    const textEl = this.shadowRoot?.querySelector(
      '.mc-truncate-text'
    ) as HTMLSpanElement | null;
    if (!textEl) return;

    if (this.#isConfigOnly()) {
      textEl.textContent = '';
      this.#lastResult = null;
      hideStandaloneTooltip(this.getTooltipElement());
      return;
    }

    const sourceText = this.#extractStandaloneText();
    const fontSize = parseOptionalNumber(this.getAttribute('font-size')) ?? 12;
    const fontWeight = this.getAttribute('font-weight') || 500;
    const fontFamily =
      this.getAttribute('font-family') ||
      'Inter, -apple-system, BlinkMacSystemFont, sans-serif';
    const color = this.getAttribute('color');

    const overflow = resolveLabelOverflowConfig(this.toStyleOverride());
    const result = truncateTextWithPretext(sourceText, {
      fontSize,
      fontWeight,
      fontFamily,
      maxWidth: overflow.maxWidth,
      maxChars: overflow.maxChars,
      maxLines: overflow.maxLines,
      ellipsis: overflow.ellipsis,
      strategy: overflow.strategy,
      maxRotation: overflow.maxRotation,
      rotation: this.rotation
    });
    this.#lastResult = result;

    textEl.textContent = result.text;
    textEl.style.fontSize = `${fontSize}px`;
    textEl.style.fontWeight = String(fontWeight);
    textEl.style.fontFamily = fontFamily;
    if (color) {
      textEl.style.color = color;
    } else {
      textEl.style.removeProperty('color');
    }

    const hostEl = this.shadowRoot?.querySelector(
      '.mc-truncate-host'
    ) as HTMLElement | null;
    if (result.appliedRotation !== 0) {
      textEl.style.transform = `rotate(${result.appliedRotation}deg)`;
      if (hostEl) {
        const rad = (result.appliedRotation * Math.PI) / 180;
        const height = result.lines.length * Math.round(fontSize * 1.35);
        const cos = Math.abs(Math.cos(rad));
        const sin = Math.abs(Math.sin(rad));
        const rotW = Math.ceil(result.width * cos + height * sin);
        const rotH = Math.ceil(result.width * sin + height * cos);
        hostEl.style.minWidth = `${rotW}px`;
        hostEl.style.minHeight = `${rotH}px`;
      }
    } else {
      textEl.style.removeProperty('transform');
      if (hostEl) {
        hostEl.style.removeProperty('min-width');
        hostEl.style.removeProperty('min-height');
      }
    }

    this.setAttribute('data-truncated', result.truncated ? 'true' : 'false');
    this.setAttribute('data-overflow-strategy', result.appliedStrategy);
    if (result.appliedRotation !== 0) {
      this.setAttribute('data-applied-rotation', String(result.appliedRotation));
    } else {
      this.removeAttribute('data-applied-rotation');
    }

    const canShowFullText = needsFullTextTooltip(result);
    if (canShowFullText) {
      this.setAttribute('data-full-text', result.originalText);
      textEl.setAttribute('aria-label', result.originalText);
    } else {
      this.removeAttribute('data-full-text');
      textEl.removeAttribute('aria-label');
    }

    const interactive = canShowFullText && overflow.enableTooltip;
    textEl.classList.toggle('mc-truncate-text--interactive', interactive);
    if (interactive) {
      textEl.setAttribute('tabindex', '0');
    } else {
      textEl.removeAttribute('tabindex');
      hideStandaloneTooltip(this.getTooltipElement());
    }
  }

  #isConfigOnly(): boolean {
    if (this.hasAttribute('standalone')) return false;
    if (this.hasAttribute('for')) return true;
    const parentTag = this.parentElement?.tagName.toLowerCase() ?? '';
    return parentTag.startsWith('mc-');
  }

  #syncModeAndRender(): void {
    if (this.#isConfigOnly()) {
      this.setAttribute('data-config-only', '');
    } else {
      this.removeAttribute('data-config-only');
    }
    this.renderStandalone();
  }

  #extractStandaloneText(): string {
    const attrText = this.getAttribute('text');
    if (attrText !== null) return attrText;
    // Collect direct text nodes so nested <mc-tooltip> template text is excluded
    let raw = '';
    for (const node of Array.from(this.childNodes)) {
      if (node.nodeType === Node.TEXT_NODE) {
        raw += node.textContent ?? '';
      }
    }
    return raw.trim();
  }

  #getNestedTooltipConfig(): TooltipConfig<LabelDescriptor> | undefined {
    const tipEl = Array.from(this.children).find(
      (el) => el.tagName.toLowerCase() === 'mc-tooltip'
    ) as MCTooltipElement | undefined;
    if (tipEl && typeof tipEl.toTooltipConfig === 'function') {
      return tipEl.toTooltipConfig() as TooltipConfig<LabelDescriptor>;
    }
    return undefined;
  }

  #bindStandaloneEvents(): void {
    if (this.#eventsBound) return;
    const textEl = this.shadowRoot?.querySelector(
      '.mc-truncate-text'
    ) as HTMLSpanElement | null;
    if (!textEl) return;
    this.#eventsBound = true;

    bindStandaloneTruncateEvents(this, textEl, () => this.#lastResult);
  }

  #notifyParent(): void {
    this.dispatchEvent(
      new CustomEvent('mc-layer-change', {
        bubbles: true,
        composed: true,
        detail: { source: 'mc-truncate', element: this }
      })
    );
  }
}
