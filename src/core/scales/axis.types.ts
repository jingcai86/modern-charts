export type ScaleType =
  | 'linear'
  | 'point'
  | 'band'
  | 'time'
  | 'log'
  | 'symlog'
  | 'sqrt'
  | 'ordinal'
  | 'sequential';

export type AxisPosition =
  | 'top'
  | 'right'
  | 'bottom'
  | 'left'
  | 'both'
  | 'none';

export interface ScaleAxisConfig {
  type: ScaleType;
  position?: AxisPosition;
  title?: string;
  tickCount?: number;
  /**
   * Axis label skipping (Issue #383) for auto-generated ticks:
   * - `true` (default): auto-fit — each tick label is measured with the
   *   pretext-backed LabelEngine and labels are spaced evenly so every kept
   *   label fits with `labelSkipGap` pixels between them.
   * - `false`: render every tick label (no measurement, legacy behavior).
   * - `number N`: deterministic fixed stride — keep 1 label per N ticks.
   * Ignored when explicit tick values are supplied programmatically.
   */
  labelSkip?: boolean | number;
  /** Breathing room in pixels between labels kept by auto-fit `labelSkip` (default `6`). */
  labelSkipGap?: number;
  min?: number | 'auto';
  max?: number | 'auto';
  stacked?: boolean;
  reverse?: boolean;
  nice?: boolean;
  clamp?: boolean;
  padding?: number;
  innerPadding?: number;
  outerPadding?: number;
  base?: number;
  constant?: number;
  scheme?: string;
}

export interface ScaleConfig {
  x: ScaleAxisConfig;
  y: ScaleAxisConfig;
  color?: {
    type?: 'ordinal' | 'sequential' | 'diverging';
    scheme?: string;
    domain?: [number, number];
  };
  size?: {
    min?: number;
    max?: number;
  };
}
