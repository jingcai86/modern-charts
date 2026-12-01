export interface TooltipAnchorRect {
  /** Anchor left coordinate (viewport client px, or container-relative px when `relative: true`). */
  left: number;
  /** Anchor top coordinate (viewport client px, or container-relative px when `relative: true`). */
  top: number;
  /** Anchor width in pixels. */
  width: number;
  /** Anchor height in pixels. */
  height: number;
  /** When true, `left`/`top` are relative to `.mc-chart-container` instead of viewport client coords. */
  relative?: boolean;
}
