import type {
  WebGLChartSurface,
  WebGLSurfaceFactory
} from './webgl-renderer.types';

let factory: WebGLSurfaceFactory | null = null;
const listeners = new Set<() => void>();

export function registerWebGLSurfaceFactory(next: WebGLSurfaceFactory): void {
  if (factory === next) return;
  factory = next;
  for (const fn of [...listeners]) fn();
}

export function createWebGLSurface(
  container: HTMLElement,
  svg: SVGSVGElement,
  onContextRestored?: () => void
): WebGLChartSurface | null {
  return factory ? factory(container, svg, onContextRestored) : null;
}

export function subscribeWebGLRenderer(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isWebGLSurfaceRegistered(): boolean {
  return factory !== null;
}
