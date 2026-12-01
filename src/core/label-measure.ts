import type { LabelEngine } from './label-engine';
import { resolveLabelOverflowConfig, truncateWithPretext } from './label-truncate';
import type { ChartTheme, LabelDescriptor, LabelPadding, MeasuredLabel } from './types';

export function measureLabel(
  rawText: string,
  options: Partial<LabelDescriptor>,
  theme: ChartTheme,
  engine: Pick<LabelEngine, 'buildFontString' | 'computeIconMetrics' | 'getPrepared'>
): MeasuredLabel {
  const text = String(rawText ?? '');
  const { font, fontSize } = engine.buildFontString(options, theme);
  const lineHeight = options.lineHeight ?? Math.round(fontSize * 1.35);
  const padding: LabelPadding = options.padding ?? {
    top: options.background ? 3 : 0,
    right: options.background ? 6 : 0,
    bottom: options.background ? 3 : 0,
    left: options.background ? 6 : 0
  };

  const { iconExtraWidth, minIconHeight } = engine.computeIconMetrics(
    options,
    fontSize
  );

  const overflow = resolveLabelOverflowConfig(options);
  const explicitRotation = options.rotation ?? 0;

  if (text.length === 0 && iconExtraWidth === 0) {
    return {
      text: '',
      originalText: '',
      displayText: '',
      font,
      lines: [],
      lineCount: 0,
      width: 0,
      height: 0,
      naturalWidth: 0,
      lineHeight,
      truncated: false,
      overflowTriggered: false,
      appliedStrategy: overflow.strategy,
      appliedRotation: explicitRotation,
      iconExtraWidth: 0,
      boxWidth: 0,
      boxHeight: 0
    };
  }

  if (text.length === 0) {
    return {
      text: '',
      originalText: '',
      displayText: '',
      font,
      lines: [],
      lineCount: 1,
      width: iconExtraWidth,
      height: minIconHeight,
      naturalWidth: iconExtraWidth,
      lineHeight,
      truncated: false,
      overflowTriggered: false,
      appliedStrategy: overflow.strategy,
      appliedRotation: explicitRotation,
      iconExtraWidth,
      boxWidth: iconExtraWidth + padding.left + padding.right,
      boxHeight: Math.max(lineHeight, minIconHeight) + padding.top + padding.bottom
    };
  }

  const availWidth =
    overflow.maxWidth !== undefined && overflow.maxWidth > 0
      ? Math.max(
          12,
          overflow.maxWidth - padding.left - padding.right - iconExtraWidth
        )
      : undefined;
  const availHeight =
    options.maxHeight && options.maxHeight > 0
      ? Math.max(
          lineHeight,
          options.maxHeight - padding.top - padding.bottom
        )
      : undefined;

  const truncRes = truncateWithPretext(text, {
    font,
    lineHeight,
    availWidth,
    maxHeight: availHeight,
    explicitRotation: options.rotation,
    overflow,
    getPrepared: (t, f) => engine.getPrepared(t, f)
  });

  const lines = truncRes.lines;
  const width = truncRes.width;
  const height = Math.max(lines.length * lineHeight, minIconHeight);

  return {
    text: truncRes.text,
    originalText: truncRes.originalText,
    displayText: truncRes.text,
    font,
    lines,
    lineCount: lines.length,
    width,
    height,
    naturalWidth: truncRes.naturalWidth + iconExtraWidth,
    lineHeight,
    truncated: truncRes.truncated,
    overflowTriggered: truncRes.overflowTriggered,
    appliedStrategy: truncRes.appliedStrategy,
    appliedRotation: truncRes.appliedRotation,
    iconExtraWidth,
    boxWidth: width + iconExtraWidth + padding.left + padding.right,
    boxHeight: height + padding.top + padding.bottom
  };
}
