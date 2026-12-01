/**
 * Lightweight numeric & categorical scale primitives for standalone chart bundles.
 * Avoids pulling `d3-color`, `d3-interpolate`, and `d3-format` into charts that
 * only perform numeric/categorical axis and layout mapping.
 */

export * from './scales/numeric';
export * from './scales/categorical';
