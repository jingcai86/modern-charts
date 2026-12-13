import type { WebGLSurfaceFactory } from './webgl-renderer.types';

const factories = new Map<string | undefined, WebGLSurfaceFactory>();
const listeners = new Set<(chartType?: string) => void>();

export function registerWebGLSurfaceFactory(
  next: WebGLSurfaceFactory,
  chartType?: string
): void {
  if (factories.get(chartType) === next) return;
  factories.set(chartType, next);
  for (const listener of [...listeners]) listener(chartType);
}

// The full renderer serves every chart. Otherwise, only use the factory
// registered for this chart type.
export function getWebGLSurfaceFactory(
  chartType?: string
): WebGLSurfaceFactory | undefined {
  return factories.get(undefined) ?? factories.get(chartType);
}

export function subscribeWebGLRenderer(
  listener: (chartType?: string) => void
): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isWebGLSurfaceRegistered(): boolean {
  return factories.size > 0;
}

/**
 * Clears registered WebGL surface factories and listeners (used by test teardown
 * when Vitest workers are shared with `isolate: false`).
 */
export function resetWebGLRegistry(): void {
  factories.clear();
  listeners.clear();
}
