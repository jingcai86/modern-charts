import {
  prepareWithSegments,
  clearCache as clearPretextCache,
  type PreparedTextWithSegments
} from '@chenglou/pretext';
import { renderCustomLabel, renderDefaultLabel, type LabelMarkupContext } from './label-markup';
import { measureLabel } from './label-measure';
import { decorateRenderedLabel, type LabelTooltipHandlers } from './label-tooltip';
import {
  ensureCanvasTextMeasurementSupport,
  normalizeOverflowInput,
  resolveLabelOverflowConfig
} from './label-truncate';
import { replaceTemplatePlaceholders } from './template';
import type {
  ChartTheme,
  CustomLabelRenderer,
  LabelDescriptor,
  LabelOverflowConfig,
  LabelStyleOverride,
  MeasuredLabel
} from './types';

export type { LabelTooltipHandlers } from './label-tooltip';

ensureCanvasTextMeasurementSupport();

export class LabelEngine {
  private direction: 'ltr' | 'rtl' = 'ltr';
  private preparedCache = new Map<string, PreparedTextWithSegments>();
  private overrides: LabelStyleOverride[] = [];
  private customRenderer?: CustomLabelRenderer;
  private tooltipHandlers?: LabelTooltipHandlers;
  private readonly markup: LabelMarkupContext = {
    getDirection: () => this.direction,
    buildFontString: (...args) => this.buildFontString(...args),
    interpolateTemplate: (...args) => this.interpolateTemplate(...args)
  };

  /** Sets the writing direction used by logical start/end label anchors. */
  public setDirection(direction: 'ltr' | 'rtl'): void {
    this.direction = direction;
  }

  public setOverrides(overrides: LabelStyleOverride[]): void {
    this.overrides = overrides;
  }

  public getOverrides(): LabelStyleOverride[] {
    return this.overrides;
  }

  public setCustomRenderer(renderer?: CustomLabelRenderer): void {
    this.customRenderer = renderer;
  }

  public setTooltipHandlers(handlers?: LabelTooltipHandlers): void {
    this.tooltipHandlers = handlers;
  }

  public clearCache(): void {
    this.preparedCache.clear();
    clearPretextCache();
  }

  public buildFontString(
    descriptor: Partial<LabelDescriptor>,
    theme: ChartTheme
  ): {
    font: string;
    fontSize: number;
    fontWeight: string | number;
    fontFamily: string;
  } {
    const fontSize = descriptor.fontSize ?? theme.fontSize ?? 12;
    const fontWeight = descriptor.fontWeight ?? 500;
    const fontFamily =
      descriptor.fontFamily ?? theme.fontFamily ?? 'Inter, sans-serif';
    const font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    return { font, fontSize, fontWeight, fontFamily };
  }

  public getPrepared(text: string, font: string): PreparedTextWithSegments {
    const key = `${font}::${text}`;
    let prepared = this.preparedCache.get(key);
    if (!prepared) {
      prepared = prepareWithSegments(text, font);
      if (this.preparedCache.size > 2000) {
        const oldestKey = this.preparedCache.keys().next().value;
        if (oldestKey !== undefined) {
          this.preparedCache.delete(oldestKey);
        }
      }
      this.preparedCache.set(key, prepared);
    }
    return prepared;
  }

  public resolveDescriptor(
    raw: LabelDescriptor,
    theme: ChartTheme
  ): { descriptor: LabelDescriptor; override?: LabelStyleOverride } {
    const descriptor: LabelDescriptor = { ...raw };
    let matchedOverride: LabelStyleOverride | undefined;

    for (const ov of this.overrides) {
      if (ov.target === 'all' || ov.target === descriptor.type) {
        matchedOverride = ov;
        if (ov.renderMode) descriptor.renderMode = ov.renderMode;
        if (ov.maxWidth !== undefined) {
          if (ov.target === descriptor.type || descriptor.maxWidth === undefined) {
            descriptor.maxWidth = ov.maxWidth;
          } else {
            descriptor.maxWidth = Math.min(descriptor.maxWidth, ov.maxWidth);
          }
        }
        if (ov.maxChars !== undefined) descriptor.maxChars = ov.maxChars;
        if (ov.maxLines !== undefined) descriptor.maxLines = ov.maxLines;
        if (ov.ellipsis !== undefined) descriptor.ellipsis = ov.ellipsis;
        if (ov.maxRotation !== undefined) {
          descriptor.maxRotation = ov.maxRotation;
        }
        if (ov.overflow !== undefined) {
          const prevOverflow = normalizeOverflowInput(descriptor.overflow);
          const nextOverflow = normalizeOverflowInput(ov.overflow);
          const mergedOverflow: LabelOverflowConfig = {
            ...prevOverflow,
            ...nextOverflow
          };
          if (
            nextOverflow.maxWidth !== undefined &&
            descriptor.maxWidth !== undefined &&
            ov.target !== descriptor.type
          ) {
            mergedOverflow.maxWidth = Math.min(
              descriptor.maxWidth,
              nextOverflow.maxWidth
            );
          }
          if (
            descriptor.enableTooltip === false &&
            ov.target !== descriptor.type &&
            nextOverflow.enableTooltip !== false
          ) {
            mergedOverflow.enableTooltip = false;
          }
          descriptor.overflow = mergedOverflow;
          if (
            nextOverflow.maxWidth !== undefined &&
            (ov.target === descriptor.type || descriptor.maxWidth === undefined)
          ) {
            descriptor.maxWidth = nextOverflow.maxWidth;
          } else if (
            nextOverflow.maxWidth !== undefined &&
            descriptor.maxWidth !== undefined
          ) {
            descriptor.maxWidth = Math.min(
              descriptor.maxWidth,
              nextOverflow.maxWidth
            );
          }
        }
        if (ov.enableTooltip !== undefined) {
          if (
            descriptor.enableTooltip === undefined ||
            ov.target === descriptor.type ||
            ov.enableTooltip === false
          ) {
            descriptor.enableTooltip = ov.enableTooltip;
          }
        }
        if (ov.tooltip !== undefined) {
          if (
            descriptor.enableTooltip !== false ||
            ov.target === descriptor.type ||
            ov.tooltip === false
          ) {
            descriptor.tooltip = ov.tooltip;
          }
        }
        if (ov.lineHeight !== undefined) descriptor.lineHeight = ov.lineHeight;
        if (ov.fontSize !== undefined) descriptor.fontSize = ov.fontSize;
        if (ov.fontWeight !== undefined) descriptor.fontWeight = ov.fontWeight;
        if (ov.fontFamily !== undefined) descriptor.fontFamily = ov.fontFamily;
        if (ov.color !== undefined) descriptor.color = ov.color;
        if (ov.background !== undefined) descriptor.background = ov.background;
        if (ov.borderColor !== undefined)
          descriptor.borderColor = ov.borderColor;
        if (ov.borderRadius !== undefined)
          descriptor.borderRadius = ov.borderRadius;
        if (ov.padding !== undefined) descriptor.padding = ov.padding;
        if (ov.rotation !== undefined) descriptor.rotation = ov.rotation;
        if (ov.templateHtml !== undefined)
          descriptor.templateHtml = ov.templateHtml;
        if (ov.icon !== undefined && descriptor.icon === undefined)
          descriptor.icon = ov.icon;
        if (ov.iconPosition !== undefined)
          descriptor.iconPosition = ov.iconPosition;
        if (ov.iconSize !== undefined) descriptor.iconSize = ov.iconSize;
        if (ov.iconGap !== undefined) descriptor.iconGap = ov.iconGap;
        if (ov.formatter) {
          if (typeof ov.formatter === 'function') {
            descriptor.text = ov.formatter(descriptor.text, descriptor);
          } else if (typeof ov.formatter === 'string') {
            descriptor.text = this.interpolateTemplate(
              ov.formatter,
              descriptor
            );
          }
        }
      }
    }

    if (!descriptor.renderMode) {
      // If an HTML/SVG icon or templateHtml is attached, default to foreignObject unless explicitly 'svg'
      if (descriptor.templateHtml || descriptor.icon instanceof HTMLElement || descriptor.icon instanceof SVGElement || (typeof descriptor.icon === 'string' && descriptor.icon.trim().startsWith('<'))) {
        descriptor.renderMode = 'foreignObject';
      } else {
        descriptor.renderMode = theme.labelRenderMode ?? 'svg';
      }
    }
    if (!descriptor.color) {
      descriptor.color = theme.textColor;
    }

    return { descriptor, override: matchedOverride };
  }

  /**
   * Computes extra horizontal & vertical space required by embedded icons
   * (either via `descriptor.icon` or inline `<svg>`, `<img>`, `[data-icon]` inside `templateHtml`).
   */
  public computeIconMetrics(
    options: Partial<LabelDescriptor>,
    fontSize: number
  ): { iconExtraWidth: number; minIconHeight: number } {
    const iconSize = options.iconSize ?? Math.round(fontSize * 1.15);
    const iconGap = options.iconGap ?? 5;
    let iconCount = 0;

    if (options.icon) {
      iconCount += 1;
    }
    if (options.templateHtml) {
      let templateIconCount = 0;
      const tokenRegex = /<(?:svg|img)\b|\bdata-icon\b|class=(?:"([^"]*)"|'([^']*)')/gi;
      for (const match of options.templateHtml.matchAll(tokenRegex)) {
        if (match[1] !== undefined || match[2] !== undefined) {
          const classVal = match[1] ?? match[2] ?? '';
          if (classVal.toLowerCase().includes('icon')) {
            templateIconCount += 1;
          }
        } else {
          templateIconCount += 1;
        }
      }
      if (templateIconCount > 0) {
        iconCount = Math.max(iconCount, templateIconCount);
      }
    }

    if (iconCount === 0) {
      return { iconExtraWidth: 0, minIconHeight: 0 };
    }

    return {
      iconExtraWidth: iconCount * (iconSize + iconGap),
      minIconHeight: iconSize
    };
  }

  /**
   * Measures text (plus any embedded `<foreignObject>` icons) using `@chenglou/pretext`
   * without triggering any DOM layout or reflow.
   */
  public measure(
    rawText: string,
    options: Partial<LabelDescriptor> = {},
    theme: ChartTheme
  ): MeasuredLabel {
    return measureLabel(rawText, options, theme, this);
  }

  /**
   * Renders a label into an SVG container using the universal label system.
   * Supports:
   * - 'svg' mode: `<g class="mc-label"><rect (optional)/><text><tspan.../></text></g>`
   * - 'foreignObject' mode: `<g class="mc-label mc-label-fo"><foreignObject ...>HTML + Icons</foreignObject></g>`
   * - 'custom' renderer callback (which can return a raw `<foreignObject>`, an `SVGElement`, an `HTMLElement` with icons, or an HTML/SVG string!)
   */
  public renderLabel(
    parent: SVGElement,
    rawDescriptor: LabelDescriptor,
    theme: ChartTheme
  ): SVGGElement | null {
    const { descriptor, override } = this.resolveDescriptor(
      rawDescriptor,
      theme
    );
    if (!descriptor.text && !descriptor.templateHtml && !descriptor.icon) {
      return null;
    }

    const overflow = resolveLabelOverflowConfig(descriptor);
    const measured = this.measure(descriptor.text, descriptor, theme);
    if (
      measured.lineCount === 0 &&
      !descriptor.templateHtml &&
      !descriptor.icon
    ) {
      return null;
    }

    // For auto-rotated hanging X-axis ticks, align anchor so text tilts cleanly away from the axis line
    if (
      measured.appliedRotation !== 0 &&
      measured.overflowTriggered &&
      descriptor.rotation === undefined &&
      descriptor.type === 'axis-tick' &&
      descriptor.baseline === 'hanging' &&
      (descriptor.anchor ?? 'middle') === 'middle'
    ) {
      descriptor.anchor = (measured.appliedRotation > 0) === (this.direction === 'ltr')
        ? 'start'
        : 'end';
    }

    const defaultRender = () =>
      renderDefaultLabel(descriptor, measured, theme, this.markup);

    const activeCustomRenderer =
      override?.renderer ?? descriptor.renderer ?? this.customRenderer;
    if (activeCustomRenderer) {
      const customNode = activeCustomRenderer(
        descriptor,
        measured,
        defaultRender
      );
      if (customNode === null) return null;
      if (customNode !== undefined) {
        const wrapper = renderCustomLabel(customNode, descriptor, measured, theme, this.markup);
        decorateRenderedLabel(wrapper, descriptor, measured, overflow, this.direction, this.tooltipHandlers);
        parent.appendChild(wrapper);
        return wrapper;
      }
    }

    const renderedGroup = defaultRender();
    decorateRenderedLabel(renderedGroup, descriptor, measured, overflow, this.direction, this.tooltipHandlers);
    parent.appendChild(renderedGroup);
    return renderedGroup;
  }

  public interpolateTemplate(
    template: string,
    descriptor: LabelDescriptor,
    measured?: MeasuredLabel
  ): string {
    const datumObj =
      descriptor.datum && typeof descriptor.datum === 'object'
        ? (descriptor.datum as Record<string, unknown>)
        : {};
    const metaObj = descriptor.meta ?? {};
    const iconStr =
      typeof descriptor.icon === 'string' ? descriptor.icon : '';
    const displayText = measured ? measured.displayText : descriptor.text;
    const originalText = measured ? measured.originalText : descriptor.text;
    return replaceTemplatePlaceholders(template, (key) => {
      if (key === 'text') return displayText;
      if (key === 'originalText' || key === 'fullText') return originalText;
      if (key === 'type') return descriptor.type;
      if (key === 'icon') return iconStr;
      if (key === 'id') return String(descriptor.id ?? datumObj.id ?? '');
      if (key === 'color') return String(descriptor.color ?? '');
      if (key in metaObj) return String(metaObj[key] ?? '');
      if (key in datumObj) return String(datumObj[key] ?? '');
      return '';
    });
  }
}
