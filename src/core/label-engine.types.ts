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

export type LabelRenderMode = 'svg' | 'foreignObject' | 'custom';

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
