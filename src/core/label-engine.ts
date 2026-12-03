import {
  prepareWithSegments,
  clearCache as clearPretextCache,
  type PreparedTextWithSegments
} from '@chenglou/pretext';
import {
  needsForeignObject,
  renderCustomLabel,
  renderDefaultLabel,
  type LabelMarkupContext
} from './label-markup';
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

function copyLabelStyle<K extends keyof LabelDescriptor>(
  descriptor: LabelDescriptor,
  override: Pick<LabelDescriptor, K>,
  keys: readonly K[]
): void {
  for (const key of keys) {
    const value = override[key];
    if (value !== undefined) descriptor[key] = value;
  }
}

const overflowStyleKeys = ['maxChars', 'maxLines', 'ellipsis', 'maxRotation'] as const;
const labelStyleKeys = [
  'lineHeight', 'fontSize', 'fontWeight', 'fontFamily', 'color', 'background',
  'borderColor', 'borderRadius', 'padding', 'rotation', 'templateHtml', 'textStyle', 'textPart'
] as const;
const iconStyleKeys = ['iconPosition', 'iconSize', 'iconGap'] as const;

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
      const isSpecific = ov.target === descriptor.type;
      if (ov.target === 'all' || isSpecific) {
        matchedOverride = ov;
        if (ov.renderMode) descriptor.renderMode = ov.renderMode;
        if (ov.maxWidth !== undefined) {
          descriptor.maxWidth =
            isSpecific || descriptor.maxWidth === undefined
              ? ov.maxWidth
              : Math.min(descriptor.maxWidth, ov.maxWidth);
        }
        copyLabelStyle(descriptor, ov, overflowStyleKeys);
        if (ov.overflow !== undefined) {
          const prevOverflow = normalizeOverflowInput(descriptor.overflow);
          const nextOverflow = normalizeOverflowInput(ov.overflow);
          const mergedOverflow: LabelOverflowConfig = {
            ...prevOverflow,
            ...nextOverflow
          };
          if (
            descriptor.enableTooltip === false &&
            !isSpecific &&
            nextOverflow.enableTooltip !== false
          ) {
            mergedOverflow.enableTooltip = false;
          }
          if (
            nextOverflow.maxWidth !== undefined &&
            descriptor.maxWidth !== undefined &&
            !isSpecific
          ) {
            mergedOverflow.maxWidth = Math.min(descriptor.maxWidth, nextOverflow.maxWidth);
          }
          descriptor.overflow = mergedOverflow;
          if (nextOverflow.maxWidth !== undefined) {
            descriptor.maxWidth = mergedOverflow.maxWidth;
          }
        }
        if (ov.enableTooltip !== undefined) {
          if (
            descriptor.enableTooltip === undefined ||
            isSpecific ||
            ov.enableTooltip === false
          ) {
            descriptor.enableTooltip = ov.enableTooltip;
          }
        }
        if (ov.tooltip !== undefined) {
          if (
            descriptor.enableTooltip !== false ||
            isSpecific ||
            ov.tooltip === false
          ) {
            descriptor.tooltip = ov.tooltip;
          }
        }
        copyLabelStyle(descriptor, ov, labelStyleKeys);
        if (ov.icon !== undefined && descriptor.icon === undefined)
          descriptor.icon = ov.icon;
        copyLabelStyle(descriptor, ov, iconStyleKeys);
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
      descriptor.renderMode = needsForeignObject(descriptor)
        ? 'foreignObject'
        : theme.labelRenderMode ?? 'svg';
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
    const svgLayout = descriptor.svgLayout &&
      descriptor.text &&
      descriptor.renderMode !== 'foreignObject' &&
      !needsForeignObject(descriptor)
      ? descriptor.svgLayout
      : undefined;
    const measured = svgLayout
      ? svgLayout.measure(
          descriptor,
          this.buildFontString(descriptor, theme).fontSize,
          overflow.maxWidth,
          options => this.measure(descriptor.text, options, theme)
        )
      : this.measure(descriptor.text, descriptor, theme);
    if (!measured || (measured.lineCount === 0 && !descriptor.templateHtml && !descriptor.icon)) {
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

    let defaultGroup: SVGGElement | undefined;
    const defaultRender = () => {
      defaultGroup = renderDefaultLabel(descriptor, measured, theme, this.markup);
      return defaultGroup;
    };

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
        const wrapper = svgLayout && customNode === defaultGroup
          ? defaultGroup
          : renderCustomLabel(customNode, descriptor, measured, theme, this.markup);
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
