export const baseChartStyles = `
@layer base, theme, state;

@layer base {
  :host {
    display: block;
    position: relative;
    width: 100%;
    height: 100%;
    min-height: 240px;
    box-sizing: border-box;
    container-type: inline-size;
    --_mc-bg: var(--mc-bg, transparent);
    --_mc-text: var(--mc-text-color, #1e293b);
    --_mc-font: var(--mc-font-family, Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
    --_mc-radius: var(--mc-border-radius, 12px);
    --_mc-focus-ring: var(--mc-focus-color, #38bdf8);
    border-radius: var(--_mc-radius);
    font-family: var(--_mc-font);
    color: var(--_mc-text);
  }

  :host(:focus-visible) {
    outline: var(--mc-focus-width, 2px) solid var(--_mc-focus-ring);
    outline-offset: calc(-1 * var(--mc-focus-width, 2px));
  }

  :host([hidden]) {
    display: none;
  }

  .mc-chart-container {
    position: relative;
    width: 100%;
    height: 100%;
    min-height: inherit;
    background: var(--_mc-bg);
    border-radius: var(--_mc-radius);
    box-sizing: border-box;
  }

  .mc-chart-container:focus-visible,
  .mc-chart-svg:focus-visible {
    outline: var(--mc-focus-width, 2px) solid var(--_mc-focus-ring);
    outline-offset: calc(-1 * var(--mc-focus-width, 2px));
  }

  .mc-chart-svg {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: inherit;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    overflow: hidden;
    transition: opacity 220ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .mc-chart-webgl {
    border-radius: inherit;
  }

  :host(:state(loading)) .mc-chart-svg,
  :host([aria-busy="true"]) .mc-chart-svg,
  :host(:state(loading)) .mc-chart-webgl,
  :host([aria-busy="true"]) .mc-chart-webgl {
    opacity: 0.38;
  }

  .mc-chart-state {
    border-radius: inherit;
    overflow: hidden;
    opacity: 1;
    translate: 0 0;
    transition:
      display 220ms,
      opacity 220ms cubic-bezier(0.22, 1, 0.36, 1),
      translate 220ms cubic-bezier(0.22, 1, 0.36, 1);
    transition-behavior: allow-discrete;
  }

  @starting-style {
    .mc-chart-state {
      opacity: 0;
      translate: 0 6px;
    }
  }

  .mc-chart-state[hidden] {
    display: none;
    opacity: 0;
    translate: 0 6px;
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .mc-chart-state,
    .mc-chart-state[hidden] {
      translate: none;
      transition-duration: 0.1s;
    }

    @starting-style {
      .mc-chart-state {
        translate: none;
      }
    }
  }

  .mc-aria-item {
    outline: none;
  }

  .mc-aria-item:focus-visible {
    outline: 2.5px solid var(--_mc-focus-ring);
    outline-offset: 2px;
    filter: brightness(1.16) drop-shadow(0 0 5px var(--_mc-focus-ring));
  }

  .visually-hidden:where(:not(:focus-within, :active)) {
    position: absolute !important;
    clip-path: inset(50%) !important;
    overflow: hidden !important;
    width: 1px !important;
    height: 1px !important;
    margin: -1px !important;
    padding: 0 !important;
    border: 0 !important;
    white-space: nowrap !important;
  }

  .mc-layer {
    transition: opacity 260ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .mc-layer--markers,
  .mc-layer--markers *,
  .mc-marker,
  .mc-marker *,
  .mc-layer--labels,
  .mc-layer--labels *,
  .mc-layer--outerLabels,
  .mc-layer--outerLabels *,
  .mc-layer--arcLabels,
  .mc-layer--arcLabels *,
  .mc-layer--pointLabels,
  .mc-layer--pointLabels *,
  .mc-layer--grid,
  .mc-layer--grid * {
    pointer-events: none;
  }

  .mc-layer--markers .mc-marker-annotation,
  .mc-layer--markers .mc-marker-annotation *,
  .mc-label--interactive,
  .mc-label--interactive * {
    pointer-events: auto;
  }

  [data-event-target] {
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .mc-label--interactive {
    cursor: pointer;
    outline: none;
  }

  [data-event-target]:focus-visible,
  .mc-label--interactive:focus-visible {
    outline: 2px solid var(--_mc-focus-ring);
    outline-offset: 2px;
  }

  .mc-focus-ring {
    position: absolute;
    pointer-events: none;
    box-sizing: border-box;
    z-index: var(--mc-z-focus, 12);
    border: var(--mc-focus-width, 2px) solid var(--_mc-focus-ring);
    border-radius: var(--_mc-focus-radius, var(--mc-focus-radius, 6px));
    box-shadow: 0 0 0 1px var(--mc-focus-halo, rgba(15, 23, 42, 0.28));
  }

  .mc-focus-ring[hidden] {
    display: none;
  }

  .mc-chart-container[data-focus-ring-active] .mc-chart-svg :focus-visible {
    outline: none;
  }

  .mc-chart-svg[data-has-selection="true"] [data-selectable="true"]:not([data-selected="true"]) {
    opacity: 0.36;
    transition: opacity 150ms ease, filter 150ms ease, stroke-width 150ms ease;
  }

  [data-selectable="true"][data-selected="true"],
  .mc-item--selected {
    opacity: 1 !important;
    filter: brightness(1.08) drop-shadow(0 0 6px var(--_mc-focus-ring));
  }

  :is(path, rect, circle, polygon)[data-selectable="true"][data-selected="true"],
  g[data-selectable="true"][data-selected="true"] > :is(rect, path) {
    stroke: var(--mc-selected-stroke, var(--_mc-text));
    stroke-width: var(--mc-selected-stroke-width, 2.5px);
  }

  .mc-chart-container--static,
  .mc-chart-container--static * {
    cursor: default !important;
  }
  @keyframes mc-layer-reveal {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    .mc-layer--entering {
      animation: mc-layer-reveal
        var(--mc-layer-reveal-duration, var(--_mc-layer-reveal-duration, 320ms))
        var(--mc-layer-reveal-easing, var(--_mc-layer-reveal-easing, cubic-bezier(0.22, 1, 0.36, 1)))
        forwards;
    }
  }

  .mc-view-controls {
    --_y: 10px;
    --_x: 12px;
    --_t: var(--mc-vc-top, var(--_y));
    --_r: var(--mc-vc-right, var(--_x));
    --_b: var(--mc-vc-bottom, var(--_y));
    --_l: var(--mc-vc-left, var(--_x));
    position: absolute;
    inset: auto var(--_r) var(--_b) auto;
    display: inline-flex;
    align-items: center;
    gap: var(--mc-vc-gap, 4px);
    background: var(--mc-vc-bg, var(--_mc-vc-bg, rgba(15, 23, 42, 0.06)));
    backdrop-filter: var(--mc-vc-backdrop, blur(6px));
    padding: var(--mc-vc-padding, 3px);
    border-radius: var(--mc-vc-radius, 8px);
    border: 1px solid var(--mc-vc-border, var(--_mc-vc-border, rgba(148, 163, 184, 0.25)));
    z-index: var(--mc-z-controls, 5);
  }
  .mc-view-controls[data-position="bottom-left"] { inset: auto auto var(--_b) var(--_l); }
  .mc-view-controls[data-position="bottom-center"] { inset: auto var(--_r) var(--_b) var(--_l); }
  .mc-view-controls[data-position="top-left"] { inset: var(--_t) auto auto var(--_l); }
  .mc-view-controls[data-position="top-center"] { inset: var(--_t) var(--_r) auto var(--_l); }
  .mc-view-controls[data-position="top-right"] { inset: var(--_t) var(--_r) auto auto; }
  .mc-view-controls[data-position="left-center"] { inset: var(--_t) auto var(--_b) var(--_l); }
  .mc-view-controls[data-position="right-center"] { inset: var(--_t) var(--_r) var(--_b) auto; }
  .mc-view-controls:is([data-position="top-center"], [data-position="bottom-center"]) { margin-inline: auto; inline-size: max-content; }
  .mc-view-controls:is([data-position="left-center"], [data-position="right-center"]) { margin-block: auto; block-size: max-content; flex-direction: column; }

  .mc-view-controls[hidden] {
    display: none;
  }

  .mc-chart-container:has(.mc-heatmap-color-legend[data-legend-position^="bottom"]):has(> .mc-view-controls[data-position^="bottom"]:not([hidden])) {
    display: grid;
    grid-template-rows: minmax(0, 1fr);

    > .mc-view-controls[data-position^="bottom"] {
      position: static;
      inset: auto;
      justify-self: end;
      margin: 0 var(--_r) var(--_b) var(--_l);
    }

    > .mc-view-controls[data-position="bottom-left"] {
      justify-self: start;
    }

    > .mc-view-controls[data-position="bottom-center"] {
      justify-self: center;
    }
  }

  .mc-view-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-inline-size: var(--mc-vc-btn-size, 26px);
    min-block-size: var(--mc-vc-btn-size, 26px);
    font: inherit;
    font-size: var(--mc-vc-btn-font-size, 11px);
    font-weight: 600;
    line-height: 1;
    padding: var(--mc-vc-btn-padding, 4px 7px);
    border: var(--mc-vc-btn-border, none);
    border-radius: var(--mc-vc-btn-radius, 5px);
    background: var(--mc-vc-btn-bg, var(--_mc-vc-btn-bg, rgba(255, 255, 255, 0.82)));
    color: var(--mc-vc-btn-color, var(--_mc-vc-btn-color, #1e293b));
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    transition: background 150ms ease, transform 100ms ease;
  }
  @media (pointer: coarse) {
    .mc-view-controls {
      gap: var(--mc-vc-touch-gap, var(--mc-vc-gap, 6px));
      padding: var(--mc-vc-touch-padding, var(--mc-vc-padding, 4px));
      border-radius: var(--mc-vc-touch-radius, var(--mc-vc-radius, 10px));
    }

    .mc-view-btn {
      min-inline-size: var(--mc-vc-touch-btn-size, var(--mc-vc-btn-size, 44px));
      min-block-size: var(--mc-vc-touch-btn-size, var(--mc-vc-btn-size, 44px));
      font-size: var(--mc-vc-touch-btn-font-size, var(--mc-vc-btn-font-size, 14px));
      padding: var(--mc-vc-touch-btn-padding, var(--mc-vc-btn-padding, 8px 12px));
      border-radius: var(--mc-vc-touch-btn-radius, var(--mc-vc-btn-radius, 8px));
    }
  }
  @container (max-width: 420px) {
    .mc-view-controls {
      --_y: var(--mc-vc-compact-inset, 6px);
      --_x: var(--mc-vc-compact-inset, 6px);
      max-inline-size: calc(100% - 2 * var(--mc-vc-compact-inset, 6px));
      flex-wrap: wrap;
    }
  }

  .mc-view-btn:hover:not(:disabled) {
    background: var(--mc-vc-btn-hover-bg, var(--_mc-vc-btn-hover-bg, #ffffff));
  }

  .mc-view-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .mc-view-btn:focus-visible {
    outline: 2px solid var(--_mc-focus-ring);
    outline-offset: 2px;
  }

  .mc-view-btn:active:not(:disabled) {
    transform: scale(0.96);
  }

  .mc-tooltip,
  .mc-legend-tooltip {
    position: absolute;
    top: 0;
    left: 0;
    pointer-events: none;
    z-index: var(--mc-z-tooltip, 20);
    transition: opacity 120ms ease, transform 90ms ease;
  }

  .mc-legend-tooltip {
    z-index: var(--mc-z-legend-tooltip, 21);
  }

  .mc-tooltip[hidden],
  .mc-legend-tooltip[hidden] {
    display: none;
  }
}
    `;
