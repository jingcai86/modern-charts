import type { TooltipConfig } from '../components/mc-tooltip.types';
import type { LabelDescriptor } from './label-engine.types';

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
