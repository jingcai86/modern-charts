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
  initialZoom: number;
  initialPanX: number;
  initialPanY: number;
}
