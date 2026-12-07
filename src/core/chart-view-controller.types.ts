export type ViewControlsPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'right-center'
  | 'bottom-right'
  | 'bottom-center'
  | 'bottom-left'
  | 'left-center';

export interface ViewControlsPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface ViewConfig {
  enabled: boolean;
  zoomable: boolean;
  pannable: boolean;
  brush?: boolean;
  slider?: boolean;
  start?: number;
  end?: number;
  minZoom: number;
  maxZoom: number;
  direction: 'xy' | 'x' | 'y';
  /**
   * Shows the Zoom In, Zoom Out, and Reset buttons and any `zoom-controls-extra` slot content.
   * Replace button icons with the `zoom-in-icon`, `zoom-out-icon`, or `zoom-reset-icon` slot.
   */
  showControls: boolean;
  /** Placement of the floating zoom controls toolbar around the chart perimeter (default: `'bottom-right'`). */
  controlsPosition?: ViewControlsPosition;
  /** Edge padding / inset in pixels for the zoom controls toolbar (number for uniform padding or per-side object). */
  controlsPadding?: number | Partial<ViewControlsPadding>;
  initialZoom: number;
  initialPanX: number;
  initialPanY: number;
}
