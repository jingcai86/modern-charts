import type { ChartI18n } from '../core/i18n';
import type { ThresholdEvaluationResult } from '../core/marker-engine.types';
import type { ChartTheme } from '../core/theme.types';
import type { TooltipAnchorRect } from '../core/tooltip-anchor.types';

export interface TooltipItemEntry {
  id?: string;
  label: string;
  value: number | string;
  formattedValue?: string;
  color?: string;
  percentage?: number;
  badge?: string;
  datum?: Record<string, any>;
}

export type TooltipPositionMode = 'follow' | 'item';

export type TooltipTarget = 'item' | 'legend';

export interface TooltipHideDetail {
  target: TooltipTarget;
  chartType: string;
}

export interface CustomTooltipElement extends HTMLElement {
  show?: (
    payload: TooltipPayload<any>,
    theme: ChartTheme,
    containerRect: DOMRect,
    config: TooltipConfig<any>,
    i18n: ChartI18n
  ) => boolean | void;
  moveToPointer?: (
    clientX: number,
    clientY: number,
    containerRect: DOMRect
  ) => void;
  hide?: (target?: TooltipTarget) => void;
}

/**
 * Unified structured payload passed to `<mc-tooltip>`, custom elements in `slot="tooltip"`,
 * and client `tooltip.formatter` / `tooltip.renderer` callbacks across all 16 charts.
 */
export interface TooltipPayload<TDatum = any> {
  chartType: string;
  /** Distinguishes chart item tooltip requests (`'item'`) from legend tooltip requests (`'legend'`). */
  target?: TooltipTarget;
  title?: string;
  label?: string;
  seriesId?: string;
  category?: string;
  value?: number | string;
  formattedValue?: string;
  color?: string;
  percentage?: number;
  badge?: string;
  items?: TooltipItemEntry[];
  datum?: TDatum;
  data?: unknown;
  threshold?: ThresholdEvaluationResult;
  clientX: number;
  clientY: number;
  /** Optional item bounding box or point anchor used when `tooltip.position` is `'item'` (or on keyboard focus). */
  anchor?: TooltipAnchorRect;
  /** Resolved positioning mode applied for this tooltip display (`'item'` or `'follow'`). */
  positionMode?: TooltipPositionMode;
  /** Trigger source (`'pointer'` hover/move vs `'keyboard'` focus navigation). */
  source?: 'pointer' | 'keyboard';
  defaultHtml?: string;
}

export type TooltipInput<TDatum = any> =
  | string
  | Omit<TooltipPayload<TDatum>, 'chartType' | 'clientX' | 'clientY' | 'data'>;

export type TooltipRenderer<TDatum = any> = (
  payload: TooltipPayload<TDatum>,
  defaultRender: () => HTMLElement
) => HTMLElement | DocumentFragment | string | null | undefined;

export interface TooltipConfig<TDatum = any> {
  /** Enable or disable the unified chart tooltip. Default `true`. */
  enabled?: boolean;
  /**
   * Tooltip positioning mode:
   * - `'item'`: anchors centered on top of the active item (flips below when near the top edge).
   * - `'follow'`: follows the mouse/pointer with edge flipping and boundary clamping.
   * Defaults to a per-chart sensible mode (`'item'` for bar/scatter/radar/gauge; `'follow'` for line/pie/sunburst/heatmap/treemap/sankey).
   */
  position?: TooltipPositionMode;
  /** Gap in pixels between the anchored item and the tooltip in `'item'` mode. Overridden by `offsetY` when `offsetY` is set. Default `10`. */
  anchorGap?: number;
  /** Horizontal pixel offset from the item center in `'item'` mode (default `0`; positive shifts right, negative shifts left) or from the pointer in `'follow'` mode (default `14`). */
  offsetX?: number;
  /** Vertical pixel offset from the item edge in `'item'` mode (overrides `anchorGap` when set) or from the pointer in `'follow'` mode (default `14`). */
  offsetY?: number;
  /** Maximum tooltip width (number in pixels or any CSS `<length>` / `'none'`). Default `280px`; also overridable via `--mc-tooltip-max-width` or `::part(tooltip)`. */
  maxWidth?: number | string;
  /** Optional custom CSS class added to `<mc-tooltip>`. */
  className?: string;
  /** Custom formatter returning an HTML/text string (or null to hide). */
  formatter?: (payload: TooltipPayload<TDatum>) => string | null | undefined;
  /**
   * Full custom renderer returning an `HTMLElement`, `DocumentFragment`,
   * HTML string, or `null` (to suppress). Receives `defaultRender()` to
   * wrap or extend the default structured tooltip DOM.
   */
  renderer?: TooltipRenderer<TDatum>;
  /** Optional declarative HTML template string (populated from `<mc-tooltip><template>...</template></mc-tooltip>`). */
  templateHtml?: string;
}
