import type { TooltipConfig } from '../components/mc-tooltip.types';
import type { MeasuredLabel } from './label-measure.types';
import type { LabelOverflowConfig, LabelOverflowStrategy } from './label-overflow-config.types';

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

export type LabelRenderMode = 'svg' | 'foreignObject';

export interface LabelPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** A sector in the label parent's coordinate system, with D3's top-zero angles in radians. */
export interface CurvedLabelArc {
  startAngle: number;
  endAngle: number;
  innerRadius: number;
  outerRadius: number;
  padAngle?: number;
  padRadius?: number;
  cornerRadius?: number;
}

/** @internal A chart can supply SVG geometry without adding it to the shared label engine. */
export interface SvgLabelLayout {
  measure: (
    descriptor: LabelDescriptor,
    fontSize: number,
    maxWidth: number | undefined,
    measure: (descriptor: LabelDescriptor) => MeasuredLabel
  ) => MeasuredLabel | null;
  renderText: (
    group: SVGGElement,
    text: SVGTextElement,
    descriptor: LabelDescriptor,
    measured: MeasuredLabel,
    fontSize: number,
    iconPrefix: string,
    iconSuffix: string
  ) => void;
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
  /** Geometry for a chart-provided curved SVG label. */
  arc?: CurvedLabelArc;
  /** @internal Geometry and rendering for the default SVG label. */
  svgLayout?: SvgLabelLayout;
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
  /** Inline CSS declarations for the generated text, applied after measurement. */
  textStyle?: string;
  /** Space-separated names exposed through `::part()` on the generated text. */
  textPart?: string;
  background?: string;
  borderColor?: string;
  borderRadius?: number;
  padding?: LabelPadding;
  /** Built-in rendering mode. Defaults to SVG text. */
  renderMode?: LabelRenderMode;
  templateHtml?: string;
  /** Text icon, or SVG/HTML markup or element in foreignObject mode. */
  icon?: string | SVGElement | HTMLElement;
  iconPosition?: 'start' | 'end';
  iconSize?: number;
  iconGap?: number;
  className?: string;
  renderer?: CustomLabelRenderer;
  datum?: unknown;
  meta?: Record<string, unknown>;
}

export interface LabelStyleOverride {
  target: LabelTargetType;
  /** Built-in rendering mode. Use renderer for custom output. */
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
  /** Inline CSS declarations for the generated text, applied after measurement. */
  textStyle?: string;
  /** Space-separated names exposed through `::part()` on the generated text. */
  textPart?: string;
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
