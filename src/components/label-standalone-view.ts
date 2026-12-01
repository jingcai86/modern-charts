import { lazyTemplate } from '../core/dom';
import type { LabelEngine } from '../core/label-engine';
import { createDefaultTheme } from '../core/theme';
import type {
  CustomLabelRenderer,
  LabelDescriptor,
  MeasuredLabel,
  TooltipConfig,
  TooltipInput,
  TooltipPayload
} from '../core/types';
import type { MCLabelElement } from './mc-label';
import { getStandaloneTooltipViewport, hideStandaloneTooltip } from './standalone-tooltip';

const getLabelTemplate = lazyTemplate(`
  <div class="mc-label-host" part="container">
    <svg class="mc-label-standalone-svg" part="svg" xmlns="http://www.w3.org/2000/svg"></svg>
    <mc-tooltip
      class="mc-label-tooltip"
      part="tooltip-host"
      exportparts="tooltip, container: tooltip-container, header: tooltip-header, body: tooltip-body"
      hidden
    ></mc-tooltip>
    <slot style="display:none"></slot>
  </div>
`);

let sharedLabelSheet: CSSStyleSheet | null = null;
function getLabelStyleSheet(): CSSStyleSheet | null {
  if (sharedLabelSheet) return sharedLabelSheet;
  if (
    typeof CSSStyleSheet !== 'undefined' &&
    'replaceSync' in CSSStyleSheet.prototype
  ) {
    sharedLabelSheet = new CSSStyleSheet();
    sharedLabelSheet.replaceSync(`
      :host {
        display: inline-block;
        vertical-align: middle;
        --_mc-label-color: var(--mc-label-color, #1e293b);
        --_mc-label-font: var(--mc-label-font, Inter, -apple-system, BlinkMacSystemFont, sans-serif);
      }
      :host([hidden]) {
        display: none;
      }
      :host([for]) {
        display: none;
      }
      .mc-label-host {
        position: relative;
        display: inline-flex;
        align-items: center;
      }
      .mc-label-tooltip {
        position: fixed;
        top: 0;
        left: 0;
        width: max-content;
        max-width: 280px;
        z-index: 9999;
      }
      .mc-label-standalone-svg {
        overflow: visible;
        display: block;
      }
      .mc-label--interactive,
      .mc-label--interactive * {
        pointer-events: auto;
        cursor: pointer;
      }
      .mc-label--interactive:focus-visible {
        outline: 2px solid var(--mc-focus-color, #38bdf8);
        outline-offset: 2px;
      }
    `);
  }
  return sharedLabelSheet;
}

export function initializeLabelView(shadow: ShadowRoot): void {
  const sheet = getLabelStyleSheet();
  if (sheet && 'adoptedStyleSheets' in shadow) {
    shadow.adoptedStyleSheets = [sheet];
  }
  shadow.append(getLabelTemplate().content.cloneNode(true));
}

export function renderStandaloneLabel(
  label: MCLabelElement,
  engine: LabelEngine,
  renderer: CustomLabelRenderer | undefined,
  onMeasure: (measured: MeasuredLabel) => void
): void {
  const isChartConfig =
    label.hasAttribute('for') ||
    (label.parentElement &&
      label.parentElement.tagName.toLowerCase().startsWith('mc-'));

  const svg = label.shadowRoot?.querySelector(
    '.mc-label-standalone-svg'
  ) as SVGSVGElement | null;
  if (!svg) return;

  if (isChartConfig && !label.hasAttribute('standalone')) {
    svg.replaceChildren();
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    return;
  }

  let directText = '';
  for (const node of Array.from(label.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) {
      directText += node.textContent ?? '';
    }
  }
  const text = label.text || directText.trim();
  if (!text && !label.getTemplateHtml() && !label.icon) {
    svg.replaceChildren();
    return;
  }

  const theme = createDefaultTheme('light', 'shadcn');
  const inheritedDirection = label.closest('[dir]')?.getAttribute('dir');
  const direction = inheritedDirection === 'rtl' || inheritedDirection === 'ltr'
    ? inheritedDirection
    : getComputedStyle(label).direction;
  engine.setDirection(direction === 'rtl' ? 'rtl' : 'ltr');
  engine.setCustomRenderer(renderer);
  engine.setTooltipHandlers({
    showTooltip: (
      content: TooltipInput<LabelDescriptor>,
      clientX: number,
      clientY: number,
      overrideConfig?: TooltipConfig<LabelDescriptor>
    ) => {
      const tip = label.getTooltipElement();
      const host = label.shadowRoot?.querySelector(
        '.mc-label-host'
      ) as HTMLElement | null;
      if (!tip || !host || typeof tip.show !== 'function') return;
      const payload: TooltipPayload<LabelDescriptor> =
        typeof content === 'string'
          ? {
              chartType: 'label',
              defaultHtml: content,
              clientX,
              clientY
            }
          : {
              ...content,
              chartType: 'label',
              clientX,
              clientY
            };
      tip.show(payload, theme, getStandaloneTooltipViewport(), overrideConfig);
    },
    hideTooltip: () => hideStandaloneTooltip(label.getTooltipElement())
  });

  const desc = label.toDescriptor(0, 0);
  desc.text = text;
  desc.anchor = 'middle';
  desc.baseline = 'middle';

  const measured = engine.measure(desc.text, desc, theme);
  onMeasure(measured);

  const rad = Math.abs((measured.appliedRotation * Math.PI) / 180);
  const rotatedW =
    measured.appliedRotation !== 0
      ? measured.boxWidth * Math.cos(rad) + measured.boxHeight * Math.sin(rad)
      : measured.boxWidth;
  const rotatedH =
    measured.appliedRotation !== 0
      ? measured.boxWidth * Math.sin(rad) + measured.boxHeight * Math.cos(rad)
      : measured.boxHeight;

  const w = Math.max(40, Math.ceil(rotatedW) + 24);
  const h = Math.max(24, Math.ceil(rotatedH) + 12);
  desc.x = w / 2;
  desc.y = h / 2;

  svg.setAttribute('width', String(w));
  svg.setAttribute('height', String(h));
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.replaceChildren();
  engine.renderLabel(svg, desc, theme);
}
