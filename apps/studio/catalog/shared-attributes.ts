export { COMMON_ATTRIBUTES } from './common-attributes';
export { LEGEND_ATTRIBUTES, VIEW_ZOOM_ATTRIBUTES } from './legend-and-view-attributes';
export { MARKER_THRESHOLD_ATTRIBUTES } from './marker-threshold-attributes';

export const SVG_ICON_PRESETS: Record<string, string | undefined> = {
  none: undefined,
  check: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.5"><circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/></svg>`,
  warn: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" stroke-width="2.5"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg>`,
  bolt: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2.5"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`
};
