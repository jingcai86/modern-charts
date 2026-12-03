import type { LabelEngine } from './label-engine';
import type { ChartTheme, LabelDescriptor, LabelPadding, MeasuredLabel } from './types';

const SVG_NS = 'http://www.w3.org/2000/svg';
const XHTML_NS = 'http://www.w3.org/1999/xhtml';

export interface LabelMarkupContext extends Pick<LabelEngine, 'buildFontString' | 'interpolateTemplate'> {
  getDirection: () => 'ltr' | 'rtl';
}

export function physicalLabelAnchor(
  direction: 'ltr' | 'rtl',
  anchor: LabelDescriptor['anchor'] = 'middle'
): 'left' | 'center' | 'right' {
  if (anchor === 'middle') return 'center';
  return (anchor === 'start') === (direction === 'ltr') ? 'left' : 'right';
}

export function needsForeignObject(descriptor: LabelDescriptor): boolean {
  return Boolean(descriptor.templateHtml) ||
    descriptor.icon instanceof HTMLElement ||
    descriptor.icon instanceof SVGElement ||
    (typeof descriptor.icon === 'string' && descriptor.icon.trim().startsWith('<'));
}

export function readLabelTextOptions(element: Element): Pick<LabelDescriptor, 'textStyle' | 'textPart'> {
  return {
    textStyle: element.getAttribute('text-style') ?? undefined,
    textPart: element.getAttribute('text-part') ?? undefined
  };
}

function ensureForeignObjectDimensions(
  fo: SVGForeignObjectElement,
  descriptor: LabelDescriptor,
  measured: MeasuredLabel,
  direction: 'ltr' | 'rtl'
): void {
  const boxW = Math.max(28, measured.boxWidth + 16);
  const boxH = Math.max(20, measured.boxHeight + 8);
  const anchor = physicalLabelAnchor(direction, descriptor.anchor);
  const baseline = descriptor.baseline ?? 'middle';

  if (!fo.hasAttribute('width')) {
    fo.setAttribute('width', String(Math.ceil(boxW)));
  }
  if (!fo.hasAttribute('height')) {
    fo.setAttribute('height', String(Math.ceil(boxH)));
  }
  if (!fo.hasAttribute('x')) {
    const w = Number(fo.getAttribute('width')) || boxW;
    const offsetX =
      anchor === 'center' ? -w / 2 : anchor === 'right' ? -w : 0;
    fo.setAttribute('x', String(Math.round(offsetX)));
  }
  if (!fo.hasAttribute('y')) {
    const h = Number(fo.getAttribute('height')) || boxH;
    const offsetY =
      baseline === 'middle' || baseline === 'central'
        ? -h / 2
        : baseline !== 'hanging'
        ? -h
        : 0;
    fo.setAttribute('y', String(Math.round(offsetY)));
  }
  fo.setAttribute('direction', direction);
  fo.style.direction = direction;
  fo.setAttribute('overflow', 'visible');
}

function createGroupWrapper(
  descriptor: LabelDescriptor,
  measured: MeasuredLabel,
  direction: 'ltr' | 'rtl'
): SVGGElement {
  const g = document.createElementNS(SVG_NS, 'g');
  const modeClass =
    descriptor.renderMode === 'foreignObject' ? 'mc-label-fo' : 'mc-label-svg';
  g.setAttribute(
    'class',
    `mc-label ${modeClass} mc-label--${descriptor.type}${
      descriptor.className ? ` ${descriptor.className}` : ''
    }`
  );
  g.setAttribute('part', `label label-${descriptor.type}`);
  g.setAttribute('data-label-type', descriptor.type);
  g.setAttribute('data-label-mode', descriptor.renderMode ?? 'svg');
  g.setAttribute('direction', direction);
  if (descriptor.id) {
    g.setAttribute('data-label-id', descriptor.id);
  }

  const x = Number.isFinite(descriptor.x) ? descriptor.x : 0;
  const y = Number.isFinite(descriptor.y) ? descriptor.y : 0;
  const rotation = measured.appliedRotation;
  if (rotation !== 0) {
    g.setAttribute(
      'transform',
      `translate(${x}, ${y}) rotate(${rotation})`
    );
  } else {
    g.setAttribute('transform', `translate(${x}, ${y})`);
  }
  return g;
}

function applyTextStyle(text: SVGTextElement | HTMLSpanElement, descriptor: LabelDescriptor): void {
  if (descriptor.textStyle) text.style.cssText = descriptor.textStyle;
  if (descriptor.textPart) text.setAttribute('part', descriptor.textPart);
}

function renderSvgTextLabel(
  descriptor: LabelDescriptor,
  measured: MeasuredLabel,
  theme: ChartTheme,
  context: LabelMarkupContext
): SVGGElement {
  const g = createGroupWrapper(descriptor, measured, context.getDirection());
  const { fontSize, fontWeight, fontFamily } = context.buildFontString(
    descriptor,
    theme
  );
  const anchor = descriptor.anchor ?? 'middle';
  const physicalAnchor = physicalLabelAnchor(context.getDirection(), anchor);
  const baseline = descriptor.baseline ?? 'middle';
  const padding: LabelPadding = descriptor.padding ?? {
    top: descriptor.background ? 3 : 0,
    right: descriptor.background ? 6 : 0,
    bottom: descriptor.background ? 3 : 0,
    left: descriptor.background ? 6 : 0
  };

  const totalHeight = measured.height;
  let startY = 0;
  if (baseline === 'middle' || baseline === 'central') {
    startY = -totalHeight / 2 + measured.lineHeight * 0.78;
  } else if (baseline === 'hanging') {
    startY = measured.lineHeight * 0.82;
  } else {
    startY = -totalHeight + measured.lineHeight * 0.88;
  }

  if (descriptor.background) {
    const rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('class', 'mc-label-bg');
    let rectX = -padding.left;
    if (physicalAnchor === 'center') {
      rectX = -measured.boxWidth / 2;
    } else if (physicalAnchor === 'right') {
      rectX = -measured.width - measured.iconExtraWidth - padding.left;
    }
    let rectY = -padding.top;
    if (baseline === 'middle' || baseline === 'central') {
      rectY = -measured.boxHeight / 2;
    } else if (baseline !== 'hanging') {
      rectY = -measured.boxHeight + padding.bottom;
    }
    rect.setAttribute('x', String(rectX));
    rect.setAttribute('y', String(rectY));
    rect.setAttribute('width', String(Math.max(12, measured.boxWidth)));
    rect.setAttribute('height', String(Math.max(12, measured.boxHeight)));
    rect.setAttribute('rx', String(descriptor.borderRadius ?? 4));
    rect.setAttribute('fill', descriptor.background);
    if (descriptor.borderColor) {
      rect.setAttribute('stroke', descriptor.borderColor);
      rect.setAttribute('stroke-width', '1');
    }
    g.appendChild(rect);
  }

  const textEl = document.createElementNS(SVG_NS, 'text');
  textEl.setAttribute('class', 'mc-label-text');
  textEl.setAttribute('text-anchor', anchor);
  textEl.setAttribute('direction', context.getDirection());
  textEl.setAttribute('unicode-bidi', 'isolate');
  textEl.setAttribute('fill', descriptor.color ?? theme.textColor);
  textEl.setAttribute('font-size', `${fontSize}px`);
  textEl.setAttribute('font-weight', String(fontWeight));
  textEl.setAttribute('font-family', fontFamily);
  applyTextStyle(textEl, descriptor);

  const iconPrefix =
    typeof descriptor.icon === 'string' &&
    !descriptor.icon.trim().startsWith('<')
      ? descriptor.iconPosition === 'end'
        ? ''
        : descriptor.text
        ? `${descriptor.icon} `
        : descriptor.icon
      : '';
  const iconSuffix =
    typeof descriptor.icon === 'string' &&
    !descriptor.icon.trim().startsWith('<') &&
    descriptor.iconPosition === 'end'
      ? descriptor.text
        ? ` ${descriptor.icon}`
        : descriptor.icon
      : '';

  if (descriptor.svgLayout && descriptor.text) {
    descriptor.svgLayout.renderText(g, textEl, descriptor, measured, fontSize, iconPrefix, iconSuffix);
    return g;
  }

  if (measured.lines.length <= 1) {
    textEl.setAttribute('x', '0');
    textEl.setAttribute('y', String(startY));
    textEl.textContent = `${iconPrefix}${
      measured.lines[0]?.text ?? descriptor.text
    }${iconSuffix}`;
  } else {
    measured.lines.forEach((line, idx) => {
      const tspan = document.createElementNS(SVG_NS, 'tspan');
      tspan.setAttribute('x', '0');
      tspan.setAttribute('y', String(startY + idx * measured.lineHeight));
      tspan.textContent =
        idx === 0
          ? `${iconPrefix}${line.text}`
          : idx === measured.lines.length - 1
          ? `${line.text}${iconSuffix}`
          : line.text;
      textEl.appendChild(tspan);
    });
  }

  g.appendChild(textEl);
  return g;
}

function renderForeignObjectLabel(
  descriptor: LabelDescriptor,
  measured: MeasuredLabel,
  theme: ChartTheme,
  context: LabelMarkupContext
): SVGGElement {
  const g = createGroupWrapper(descriptor, measured, context.getDirection());
  const htmlContent = descriptor.templateHtml
    ? context.interpolateTemplate(descriptor.templateHtml, descriptor, measured)
    : undefined;

  // Support raw <foreignObject> inside <template> directly!
  if (
    htmlContent &&
    htmlContent.trim().toLowerCase().startsWith('<foreignobject')
  ) {
    g.innerHTML = htmlContent.trim();
    const rawFo = g.querySelector('foreignObject');
    if (rawFo) {
      ensureForeignObjectDimensions(rawFo, descriptor, measured, context.getDirection());
    }
    return g;
  }

  const fo = createForeignObjectNode(
    descriptor,
    measured,
    htmlContent,
    theme,
    context
  );
  g.appendChild(fo);
  return g;
}

function createForeignObjectNode(
  descriptor: LabelDescriptor,
  measured: MeasuredLabel,
  content: string | HTMLElement | undefined,
  theme: ChartTheme,
  context: LabelMarkupContext
): SVGForeignObjectElement {
  const fo = document.createElementNS(SVG_NS, 'foreignObject');
  const { fontSize, fontWeight, fontFamily } = context.buildFontString(
    descriptor,
    theme
  );
  const anchor = descriptor.anchor ?? 'middle';
  const physicalAnchor = physicalLabelAnchor(context.getDirection(), anchor);
  const baseline = descriptor.baseline ?? 'middle';

  const hasBoxStyle = Boolean(descriptor.background || descriptor.borderColor);
  const extraW = hasBoxStyle ? 18 : 4;
  const extraH = hasBoxStyle ? 8 : 2;
  const boxW = Math.max(hasBoxStyle ? 26 : 16, measured.boxWidth + extraW);
  const boxH = Math.max(hasBoxStyle ? 20 : 16, measured.boxHeight + extraH);

  let offsetX = 0;
  if (physicalAnchor === 'center') offsetX = -boxW / 2;
  else if (physicalAnchor === 'right') offsetX = -boxW;

  let offsetY = 0;
  if (baseline === 'middle' || baseline === 'central') offsetY = -boxH / 2;
  else if (baseline !== 'hanging') offsetY = -boxH;

  fo.setAttribute('x', String(Math.round(offsetX)));
  fo.setAttribute('y', String(Math.round(offsetY)));
  fo.setAttribute('width', String(Math.ceil(boxW)));
  fo.setAttribute('height', String(Math.ceil(boxH)));
  fo.setAttribute('direction', context.getDirection());
  fo.style.direction = context.getDirection();
  fo.setAttribute('overflow', 'visible');

  const container = document.createElementNS(
    XHTML_NS,
    'div'
  ) as HTMLDivElement;
  container.setAttribute('xmlns', XHTML_NS);
  container.setAttribute('dir', context.getDirection());
  container.className = `mc-fo-label mc-fo-label--${descriptor.type}`;
  const justify =
    anchor === 'middle'
      ? 'center'
      : anchor === 'end'
      ? 'flex-end'
      : 'flex-start';
  const textAlign = anchor === 'middle' ? 'center' : anchor;
  const iconGap = descriptor.iconGap ?? 5;

  const styles: string[] = [
    'display: inline-flex',
    'align-items: center',
    `gap: ${iconGap}px`,
    `justify-content: ${justify}`,
    `text-align: ${textAlign}`,
    `direction: ${context.getDirection()}`,
    'width: 100%',
    'height: 100%',
    'box-sizing: border-box',
    `font-family: ${fontFamily}`,
    `font-size: ${fontSize}px`,
    `font-weight: ${fontWeight}`,
    `line-height: ${measured.lineHeight}px`,
    `color: ${descriptor.color ?? theme.textColor}`,
    'overflow-wrap: break-word',
    'pointer-events: none',
    'user-select: none'
  ];
  if (descriptor.background) {
    styles.push(`background: ${descriptor.background}`);
  }
  if (descriptor.borderColor) {
    styles.push(`border: 1px solid ${descriptor.borderColor}`);
  }
  if (descriptor.borderRadius !== undefined || hasBoxStyle) {
    styles.push(`border-radius: ${descriptor.borderRadius ?? 6}px`);
  }
  if (descriptor.padding) {
    styles.push(
      `padding: ${descriptor.padding.top}px ${descriptor.padding.right}px ${descriptor.padding.bottom}px ${descriptor.padding.left}px`
    );
  } else if (hasBoxStyle) {
    styles.push('padding: 2px 6px');
  }

  container.style.cssText = styles.join('; ');

  if (content instanceof HTMLElement) {
    container.replaceChildren(content);
  } else if (typeof content === 'string') {
    container.innerHTML = content;
  } else {
    const iconNode = buildIconNode(descriptor, fontSize);
    const hasText = Boolean(descriptor.text);
    const textSpan = hasText
      ? (document.createElementNS(XHTML_NS, 'span') as HTMLSpanElement)
      : null;
    if (textSpan) {
      textSpan.className = 'mc-fo-label-text';
      textSpan.textContent = measured.displayText;
      applyTextStyle(textSpan, descriptor);
    }

    if (iconNode && textSpan && descriptor.iconPosition === 'end') {
      container.append(textSpan, iconNode);
    } else if (iconNode && textSpan) {
      container.append(iconNode, textSpan);
    } else if (iconNode) {
      container.append(iconNode);
    } else if (textSpan) {
      container.append(textSpan);
    }
  }

  fo.appendChild(container);
  return fo;
}

function buildIconNode(
  descriptor: LabelDescriptor,
  fontSize: number
): HTMLElement | null {
  if (!descriptor.icon) return null;
  const iconSize = descriptor.iconSize ?? Math.round(fontSize * 1.15);
  const wrap = document.createElementNS(XHTML_NS, 'span') as HTMLSpanElement;
  wrap.className = 'mc-fo-label-icon';
  wrap.setAttribute('data-icon', 'true');
  wrap.style.cssText = `display:inline-flex;align-items:center;justify-content:center;width:${iconSize}px;height:${iconSize}px;flex-shrink:0;`;

  if (
    descriptor.icon instanceof HTMLElement ||
    descriptor.icon instanceof SVGElement
  ) {
    wrap.appendChild(descriptor.icon.cloneNode(true));
  } else if (typeof descriptor.icon === 'string') {
    if (descriptor.icon.trim().startsWith('<')) {
      wrap.innerHTML = descriptor.icon;
    } else {
      wrap.textContent = descriptor.icon;
    }
  }
  return wrap;
}

export function renderDefaultLabel(
  descriptor: LabelDescriptor,
  measured: MeasuredLabel,
  theme: ChartTheme,
  context: LabelMarkupContext
): SVGGElement {
  if (descriptor.renderMode === 'foreignObject' || needsForeignObject(descriptor)) {
    return renderForeignObjectLabel(descriptor, measured, theme, context);
  }
  return renderSvgTextLabel(descriptor, measured, theme, context);
}

export function renderCustomLabel(
  customNode: string | SVGElement | HTMLElement,
  descriptor: LabelDescriptor,
  measured: MeasuredLabel,
  theme: ChartTheme,
  context: LabelMarkupContext
): SVGGElement {
  const wrapper = createGroupWrapper(descriptor, measured, context.getDirection());
  if (typeof customNode === 'string') {
    const trimmed = customNode.trim();
    if (trimmed.toLowerCase().startsWith('<foreignobject')) {
      wrapper.innerHTML = trimmed;
      const foEl = wrapper.querySelector('foreignObject');
      if (foEl) ensureForeignObjectDimensions(foEl, descriptor, measured, context.getDirection());
    } else if (
      trimmed.startsWith('<text') ||
      trimmed.startsWith('<g') ||
      trimmed.startsWith('<rect')
    ) {
      wrapper.innerHTML = trimmed;
    } else {
      const fo = createForeignObjectNode(
        descriptor,
        measured,
        customNode,
        theme,
        context
      );
      wrapper.appendChild(fo);
    }
  } else if (
    customNode instanceof SVGElement &&
    customNode.tagName.toLowerCase() === 'foreignobject'
  ) {
    ensureForeignObjectDimensions(
      customNode as SVGForeignObjectElement,
      descriptor,
      measured,
      context.getDirection()
    );
    wrapper.appendChild(customNode);
  } else if (customNode instanceof SVGElement) {
    wrapper.appendChild(customNode);
  } else if (customNode instanceof HTMLElement) {
    const fo = createForeignObjectNode(
      descriptor,
      measured,
      customNode,
      theme,
      context
    );
    wrapper.appendChild(fo);
  }
  return wrapper;
}
