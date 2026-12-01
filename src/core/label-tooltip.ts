import { physicalLabelAnchor } from './label-markup';
import { needsFullTextTooltip } from './label-overflow';
import { resolveElementAnchor } from './tooltip-anchor';
import type {
  LabelDescriptor,
  LabelPadding,
  MeasuredLabel,
  ResolvedLabelOverflowConfig,
  TooltipConfig,
  TooltipInput
} from './types';

const SVG_NS = 'http://www.w3.org/2000/svg';

export interface LabelTooltipHandlers {
  showTooltip: (
    content: TooltipInput<LabelDescriptor>,
    clientX: number,
    clientY: number,
    overrideConfig?: TooltipConfig<LabelDescriptor>
  ) => void;
  hideTooltip: () => void;
  /** Controls keyboard focus for labels with full-text tooltips (default `true`). */
  isFocusable?: boolean;
}

export function decorateRenderedLabel(
  group: SVGGElement,
  descriptor: LabelDescriptor,
  measured: MeasuredLabel,
  overflow: ResolvedLabelOverflowConfig,
  direction: 'ltr' | 'rtl',
  handlers?: LabelTooltipHandlers
): void {
  group.setAttribute('data-truncated', measured.truncated ? 'true' : 'false');
  group.setAttribute('data-overflow-strategy', measured.appliedStrategy);
  if (measured.appliedRotation !== 0) {
    group.setAttribute(
      'data-applied-rotation',
      String(measured.appliedRotation)
    );
  }

  if (!needsFullTextTooltip(measured)) {
    return;
  }

  group.setAttribute('data-full-text', measured.originalText);
  group.setAttribute('aria-label', measured.originalText);

  if (!overflow.enableTooltip || !handlers) {
    return;
  }

  const isFocusable = handlers.isFocusable !== false;
  group.classList.add('mc-label--interactive');
  if (isFocusable) {
    group.setAttribute('tabindex', '0');
  }

  // Ensure SVG labels without a background pill still have an easy hit box
  if (
    !group.querySelector('foreignObject') &&
    !group.querySelector('.mc-label-bg') &&
    !group.querySelector('.mc-label-hit')
  ) {
    const anchor = physicalLabelAnchor(direction, descriptor.anchor);
    const baseline = descriptor.baseline ?? 'middle';
    const padding: LabelPadding = descriptor.padding ?? {
      top: 0,
      right: 0,
      bottom: 0,
      left: 0
    };
    const hitW = Math.max(16, measured.boxWidth + 4);
    const hitH = Math.max(14, measured.boxHeight + 4);
    let rectX = -padding.left - 2;
    if (anchor === 'center') {
      rectX = -hitW / 2;
    } else if (anchor === 'right') {
      rectX = -measured.width - measured.iconExtraWidth - padding.left - 2;
    }
    let rectY = -padding.top - 2;
    if (baseline === 'middle' || baseline === 'central') {
      rectY = -hitH / 2;
    } else if (baseline !== 'hanging') {
      rectY = -hitH + padding.bottom + 2;
    }

    const hitRect = document.createElementNS(SVG_NS, 'rect');
    hitRect.setAttribute('class', 'mc-label-hit');
    hitRect.setAttribute('x', String(rectX));
    hitRect.setAttribute('y', String(rectY));
    hitRect.setAttribute('width', String(hitW));
    hitRect.setAttribute('height', String(hitH));
    hitRect.setAttribute('rx', '3');
    hitRect.setAttribute('fill', 'transparent');
    group.insertBefore(hitRect, group.firstChild);
  }

  const foContainer = group.querySelector(
    '.mc-fo-label'
  ) as HTMLElement | null;
  if (foContainer) {
    foContainer.style.pointerEvents = 'auto';
  }

  const customTip = overflow.tooltip;
  const tooltipOverride: TooltipConfig<LabelDescriptor> = {
    enabled: true,
    position: customTip?.position ?? 'item',
    anchorGap: customTip?.anchorGap ?? 8,
    offsetX: customTip?.offsetX,
    offsetY: customTip?.offsetY,
    className: customTip?.className,
    formatter: customTip?.formatter,
    renderer: customTip?.renderer,
    templateHtml: customTip?.templateHtml
  };

  const showLabelTooltip = (
    source: 'pointer' | 'keyboard',
    clientX: number,
    clientY: number
  ): void => {
    const fallbackAnchor = {
      left: descriptor.x - measured.boxWidth / 2,
      top: descriptor.y - measured.boxHeight / 2,
      width: Math.max(16, measured.boxWidth),
      height: Math.max(14, measured.boxHeight),
      relative: true
    };
    handlers.showTooltip(
      {
        title: measured.originalText,
        value: measured.originalText,
        formattedValue: measured.originalText,
        datum: {
          ...descriptor,
          text: measured.originalText,
          meta: {
            ...(descriptor.meta ?? {}),
            truncated: measured.truncated,
            displayText: measured.displayText,
            appliedStrategy: measured.appliedStrategy,
            appliedRotation: measured.appliedRotation
          }
        },
        source,
        anchor: resolveElementAnchor(group, fallbackAnchor)
      },
      clientX,
      clientY,
      tooltipOverride
    );
  };

  group.addEventListener('mouseenter', (e: MouseEvent) => {
    showLabelTooltip('pointer', e.clientX, e.clientY);
  });
  group.addEventListener('mouseleave', () => {
    handlers.hideTooltip();
  });
  if (isFocusable) {
    group.addEventListener('focus', () => {
      const r = group.getBoundingClientRect();
      showLabelTooltip('keyboard', r.left + r.width / 2, r.top);
    });
    group.addEventListener('blur', () => {
      handlers.hideTooltip();
    });
    group.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handlers.hideTooltip();
      }
    });
  }
}
