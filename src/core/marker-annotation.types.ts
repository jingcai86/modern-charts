import type { TooltipConfig } from '../components/mc-tooltip.types';
import type { CustomLabelRenderer, LabelPadding, LabelStyleOverride } from './label-engine.types';
import type { ResolvedMarker } from './marker-engine.types';

export type MarkerAnnotationPosition = 'left' | 'right' | 'top' | 'bottom';

export interface MarkerAnnotationConfig {
  /** Text shown in the outside annotation badge/callout. */
  text?: string;
  /** Optional icon (SVG string, emoji, or DOM element) shown outside (can be used with or without text). */
  icon?: string | SVGElement | HTMLElement;
  /**
   * Outside side of the plot where the mark line/area reaches:
   * - Horizontal (`axis: 'y'`) markers default to `'right'` (`'left'` / `'right'` align at the mark's Y).
   * - Vertical (`axis: 'x'`) markers default to `'top'` (`'top'` / `'bottom'` align at the mark's X).
   * All 4 sides (`'left' | 'right' | 'top' | 'bottom'`) are supported.
   */
  position?: MarkerAnnotationPosition;
  /** Gap in px between the plot boundary (where the mark reaches) and the outside annotation. Default `8`. */
  padding?: number;
  offsetX?: number;
  offsetY?: number;
  color?: string;
  background?: string;
  borderColor?: string;
  borderRadius?: number;
  fontSize?: number;
  fontWeight?: string | number;
  fontFamily?: string;
  /** Optional inner box padding when `background` or `borderColor` is set. */
  labelPadding?: LabelPadding;
  formatter?: LabelStyleOverride['formatter'];
  renderer?: CustomLabelRenderer;
  /** Show a tooltip on hover and keyboard focus. Default `true`. */
  enableTooltip?: boolean;
  /**
   * Customize or disable the annotation tooltip (`false` disables it; pass a string
   * for custom summary text or a `TooltipConfig` for `formatter`/`renderer`/`offsetX`/`offsetY`).
   */
  tooltip?: boolean | string | TooltipConfig<ResolvedMarker>;
}
