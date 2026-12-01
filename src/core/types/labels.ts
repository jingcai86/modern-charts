import type { BarDatum } from './data';
import type { TooltipConfig } from './interaction';

export type LabelTargetType =
  | 'all'
  | 'axis-tick'
  | 'axis-title'
  | 'data'
  | 'bar-outer'
  | 'arc'
  | 'arc-link'
  | 'cell'
  | 'radar-axis'
  | 'radar-point'
  | 'node'
  | 'link'
  | 'legend'
  | 'title'
  | 'center'
  | 'marker'
  | 'custom';

export type LabelRenderMode = 'svg' | 'foreignObject' | 'custom';

export type LabelOverflowStrategy =
  | 'truncate'
  | 'rotate'
  | 'both'
  | 'wrap'
  | 'wrap-truncate'
  | 'rotate-wrap-truncate'
  | 'none';

export interface LabelOverflowConfig {
  /**
   * Overflow strategy applied when text exceeds `maxWidth` or `maxChars`:
   * - `'truncate'` (default): truncates with ellipsis using `@chenglou/pretext`.
   * - `'rotate'`: rotates the label up to `maxRotation` (default `45°`; supports negative values like `-45`).
   * - `'both'`: rotates (`maxRotation`) AND truncates to fit `maxWidth` / `maxChars`.
   * - `'wrap'`: wraps all text to fit `maxWidth`.
   * - `'wrap-truncate'`: wraps with truncation when character, line, or height limits are exceeded.
   * - `'rotate-wrap-truncate'`: rotates overflowing labels and wraps with truncation limits.
   * - `'none'`: disables truncation and automatic overflow rotation.
   */
  strategy?: LabelOverflowStrategy;
  /** Maximum available pixel width measured via `@chenglou/pretext` before overflow triggers. */
  maxWidth?: number;
  /** Maximum character (grapheme) count before overflow triggers. */
  maxChars?: number;
  /** Maximum displayed line count in strategies that truncate. */
  maxLines?: number;
  /** Ellipsis suffix appended when truncating. Default `'…'`. */
  ellipsis?: string;
  /**
   * Maximum rotation angle in degrees for strategies that rotate on overflow.
   * Default `45`. Supports negative values (e.g. `-45`).
   */
  maxRotation?: number;
  /**
   * Show full text on hover and keyboard focus when a label is truncated or
   * rotated because of overflow. Defaults to `true`.
   */
  enableTooltip?: boolean;
  /**
   * Customize or explicitly disable (`false`) the full-text label tooltip using
   * the standard `TooltipConfig` API.
   */
  tooltip?: boolean | TooltipConfig<LabelDescriptor>;
}

export interface ResolvedLabelOverflowConfig {
  strategy: LabelOverflowStrategy;
  maxWidth?: number;
  maxChars?: number;
  maxLines?: number;
  ellipsis: string;
  maxRotation: number;
  enableTooltip: boolean;
  tooltip?: TooltipConfig<LabelDescriptor>;
}

export interface LabelTruncateResult {
  text: string;
  originalText: string;
  lines: MeasuredLabelLine[];
  truncated: boolean;
  overflowTriggered: boolean;
  appliedStrategy: LabelOverflowStrategy;
  appliedRotation: number;
  naturalWidth: number;
  width: number;
}

export interface LabelPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface LabelDescriptor {
  id?: string;
  text: string;
  x: number;
  y: number;
  type: Exclude<LabelTargetType, 'all'>;
  anchor?: 'start' | 'middle' | 'end';
  baseline?: 'auto' | 'middle' | 'hanging' | 'central' | 'alphabetic';
  rotation?: number;
  maxWidth?: number;
  maxChars?: number;
  maxHeight?: number;
  maxLines?: number;
  ellipsis?: string;
  overflow?: LabelOverflowStrategy | LabelOverflowConfig;
  maxRotation?: number;
  enableTooltip?: boolean;
  tooltip?: boolean | TooltipConfig<LabelDescriptor>;
  lineHeight?: number;
  fontSize?: number;
  fontWeight?: string | number;
  fontFamily?: string;
  color?: string;
  background?: string;
  borderColor?: string;
  borderRadius?: number;
  padding?: LabelPadding;
  renderMode?: LabelRenderMode;
  templateHtml?: string;
  /** Optional SVG/HTML/emoji icon to render inside the label (especially in `<foreignObject>` mode) */
  icon?: string | SVGElement | HTMLElement;
  iconPosition?: 'start' | 'end';
  iconSize?: number;
  iconGap?: number;
  className?: string;
  renderer?: CustomLabelRenderer;
  datum?: unknown;
  meta?: Record<string, unknown>;
}

export interface MeasuredLabelLine {
  text: string;
  width: number;
}

export interface MeasuredLabel {
  text: string;
  originalText: string;
  displayText: string;
  font: string;
  lines: MeasuredLabelLine[];
  lineCount: number;
  width: number;
  height: number;
  naturalWidth: number;
  lineHeight: number;
  truncated: boolean;
  overflowTriggered: boolean;
  appliedStrategy: LabelOverflowStrategy;
  appliedRotation: number;
  iconExtraWidth: number;
  boxWidth: number;
  boxHeight: number;
}

export interface LabelStyleOverride {
  target: LabelTargetType;
  renderMode?: LabelRenderMode;
  maxWidth?: number;
  maxChars?: number;
  maxLines?: number;
  ellipsis?: string;
  overflow?: LabelOverflowStrategy | LabelOverflowConfig;
  maxRotation?: number;
  enableTooltip?: boolean;
  tooltip?: boolean | TooltipConfig<LabelDescriptor>;
  lineHeight?: number;
  fontSize?: number;
  fontWeight?: string | number;
  fontFamily?: string;
  color?: string;
  background?: string;
  borderColor?: string;
  borderRadius?: number;
  padding?: LabelPadding;
  rotation?: number;
  templateHtml?: string;
  icon?: string | SVGElement | HTMLElement;
  iconPosition?: 'start' | 'end';
  iconSize?: number;
  iconGap?: number;
  formatter?: ((text: string, descriptor: LabelDescriptor) => string) | string;
  renderer?: CustomLabelRenderer;
}

export type CustomLabelRenderer = (
  descriptor: LabelDescriptor,
  measured: MeasuredLabel,
  defaultRender: () => SVGGElement
) => SVGElement | SVGForeignObjectElement | HTMLElement | string | null | undefined;

export type BarOuterLabelScope = 'auto' | 'bar' | 'stack';
export type BarOuterLabelPosition = 'auto' | 'top' | 'bottom';
export type BarNegativeLabelPosition =
  | 'outside-bottom'
  | 'chart-bottom'
  | 'above-zero';

export interface BarOuterLabelDatum {
  scope: 'bar' | 'stack';
  sign: 'positive' | 'negative';
  category: string;
  key?: string;
  keys: string[];
  value: number;
  positiveTotal: number;
  negativeTotal: number;
  netTotal: number;
  barCount: number;
  row: BarDatum;
}

/**
 * Configuration for outer bar labels (e.g. stack totals above positive bars
 * and/or below negative bars, or per-bar outer labels in grouped mode).
 * Coexists independently with centered inside bar labels (`enableLabels`).
 */
export interface BarOuterLabelConfig {
  /** Enable outer / summary labels. Default `false`. */
  enabled?: boolean;
  /**
   * Granularity of outer labels:
   * - `'auto'` (default): stack totals in stacked mode, per-bar labels in grouped mode.
   * - `'stack'`: one summary label per category stack (positive and/or negative).
   * - `'bar'`: one outer label per individual bar item.
   */
  scope?: BarOuterLabelScope;
  /**
   * Placement for positive bars/stacks (default `'auto'` -> `'top'` for positive,
   * follows `negativePosition` for negative).
   */
  position?: BarOuterLabelPosition;
  /**
   * Placement for negative bars/stacks (default `'outside-bottom'`):
   * - `'outside-bottom'`: just outside the negative end of the bar.
   * - `'chart-bottom'`: aligned along the bottom of the plot area (or left edge in horizontal layout).
   * - `'above-zero'`: placed just above the zero baseline (or right of zero in horizontal layout).
   */
  negativePosition?: BarNegativeLabelPosition;
  /** Pixel padding away from the bar edge (or plot edge for `'chart-bottom'`). Default `8`. */
  padding?: number;
  /** Optional custom formatter receiving the outer label datum (stack totals or bar value). */
  formatter?: (datum: BarOuterLabelDatum) => string;
  renderMode?: LabelRenderMode;
  fontSize?: number;
  fontWeight?: string | number;
  fontFamily?: string;
  color?: string;
  background?: string;
  borderColor?: string;
  borderRadius?: number;
  boxPadding?: LabelPadding;
  maxWidth?: number;
  maxChars?: number;
  ellipsis?: string;
  overflow?: LabelOverflowStrategy | LabelOverflowConfig;
  maxRotation?: number;
  enableTooltip?: boolean;
  tooltip?: boolean | TooltipConfig<LabelDescriptor>;
  icon?: string | SVGElement | HTMLElement;
  iconPosition?: 'start' | 'end';
  iconSize?: number;
  iconGap?: number;
  templateHtml?: string;
  renderer?: CustomLabelRenderer;
}
