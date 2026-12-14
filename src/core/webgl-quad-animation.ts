import type { AnimationConfig, AnimationEasingName } from './animation-engine.types';
import {
  easeBackOut,
  easeBounceOut,
  easeCubicOut,
  easeElasticOut,
  easeLinear,
  easeQuadOut
} from './animation-easings';
import type { WebGLSurfaceContext } from './webgl-surface';

/**
 * Resolves the shared easing curves (animation-easings.ts) for quad transitions
 * so they use the same motion language as the SVG motion presets, without
 * importing AnimationEngine — whose WAAPI keyframe logic would otherwise be
 * pulled into every WebGL chunk and bust the bundle-size budget.
 */
function resolveQuadEasing(easing: AnimationEasingName | undefined): (t: number) => number {
  switch (easing) {
    case 'linear':
      return easeLinear;
    case 'quad-out':
      return easeQuadOut;
    case 'back-out':
      return easeBackOut;
    case 'elastic-out':
      return easeElasticOut;
    case 'bounce-out':
      return easeBounceOut;
    case 'cubic-out':
    default:
      return easeCubicOut;
  }
}

/**
 * Numeric GPU buffer contents for one quad-family frame: vec4 rect (x, y, w, h),
 * vec4 fill color, vec2 corner radius/shape flag, and one group id per instance.
 */
export interface QuadFrameSnapshot {
  rects: Float32Array;
  fillColors: Float32Array;
  cornerAndShape: Float32Array;
  groupIds: Float32Array;
  count: number;
  /** Draw mode of the producing renderer; transitions only run within one mode. */
  mode: string;
}

export type QuadEntranceKind = 'bars-vertical' | 'bars-horizontal' | 'fade';

/** Skip CPU-side per-frame interpolation when there are too many quads to tween affordably. */
const MAX_ANIMATED_QUADS = 1500;

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function sameGroupIds(a: Float32Array, b: Float32Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * True when `prev` and `next` describe the same instances (identical group ids and
 * array shapes within one draw mode) so their numeric buffers can be interpolated.
 */
export function canTransitionQuadFrames(
  prev: QuadFrameSnapshot | null,
  next: QuadFrameSnapshot,
  config: AnimationConfig | undefined
): boolean {
  if (!prev || !config?.enabled || !(config.duration > 0)) return false;
  if (prefersReducedMotion()) return false;
  if (next.count === 0 || next.count > MAX_ANIMATED_QUADS) return false;
  if (prev.count !== next.count || prev.mode !== next.mode) return false;
  return (
    sameGroupIds(prev.groupIds, next.groupIds) &&
    prev.rects.length === next.rects.length &&
    prev.fillColors.length === next.fillColors.length &&
    prev.cornerAndShape.length === next.cornerAndShape.length
  );
}

/**
 * Builds the collapsed first frame for entrance animations, mirroring the SVG
 * motion language: bars grow from their own baseline (scaleY/scaleX 0) and start
 * at 0.25 alpha like the SVG bar keyframes; non-bar quad families fade in.
 */
export function buildEntranceQuadSnapshot(
  next: QuadFrameSnapshot,
  kind: QuadEntranceKind
): QuadFrameSnapshot {
  const rects = new Float32Array(next.rects);
  const fillColors = new Float32Array(next.fillColors);
  if (kind === 'bars-vertical') {
    for (let i = 0; i < next.count; i++) {
      const o = i * 4;
      rects[o + 1] += rects[o + 3];
      rects[o + 3] = 0;
    }
  } else if (kind === 'bars-horizontal') {
    for (let i = 0; i < next.count; i++) {
      rects[i * 4 + 2] = 0;
    }
  }
  for (let o = 3; o < fillColors.length; o += 4) {
    fillColors[o] *= 0.25;
  }
  return {
    rects,
    fillColors,
    cornerAndShape: new Float32Array(next.cornerAndShape),
    groupIds: new Float32Array(next.groupIds),
    count: next.count,
    mode: next.mode
  };
}

export interface QuadTransitionOptions {
  surface: WebGLSurfaceContext;
  /** Previous settled (or collapsing) frame, or null when nothing can tween. */
  prev: QuadFrameSnapshot | null;
  next: QuadFrameSnapshot;
  config: AnimationConfig | undefined;
  /** Entrance style to apply when `prev` cannot tween; null disables entrance animation. */
  entranceKind: QuadEntranceKind | null;
  upload: (frame: QuadFrameSnapshot) => void;
  draw: () => void;
}

/**
 * Tweens quad buffers from `prev` (or a collapsed entrance frame) to `next` with
 * per-instance stagger, matching the SVG motion presets (duration + stagger +
 * easing). Draws the first frame synchronously so callers see movement immediately.
 * Returns true when an animation is running; false means the caller should upload
 * `next` directly (no animation available or desired).
 */
export function runQuadBufferTransition(opts: QuadTransitionOptions): boolean {
  const { surface, prev, next, config, entranceKind, upload, draw } = opts;
  surface.cancelQuadAnimation();

  let from: QuadFrameSnapshot | null = prev;
  if (from) {
    if (!canTransitionQuadFrames(from, next, config)) return false;
  } else {
    if (
      !config?.enabled ||
      !(config.duration > 0) ||
      !entranceKind ||
      prefersReducedMotion() ||
      next.count === 0 ||
      next.count > MAX_ANIMATED_QUADS
    ) {
      return false;
    }
    from = buildEntranceQuadSnapshot(next, entranceKind);
  }

  if (typeof requestAnimationFrame !== 'function') return false;

  const easing = resolveQuadEasing(config!.easing);
  const duration = Math.max(1, config!.duration);
  const stagger = Math.max(0, config!.stagger ?? 0);
  const count = next.count;
  const delays = new Float32Array(count);
  let maxDelay = 0;
  for (let i = 0; i < count; i++) {
    const delay = Math.min(800, i * stagger);
    delays[i] = delay;
    if (delay > maxDelay) maxDelay = delay;
  }
  const total = duration + maxDelay;
  const scratchRects = new Float32Array(next.rects.length);
  const scratchFills = new Float32Array(next.fillColors.length);
  const scratchCorners = new Float32Array(next.cornerAndShape.length);
  const fromFrame = from;
  let start: number | null = null;

  const step = (now: number): void => {
    if (start === null) start = now;
    const elapsed = now - start;
    for (let i = 0; i < count; i++) {
      const local = Math.min(1, Math.max(0, (elapsed - delays[i]) / duration));
      const t = easing(local);
      const ro = i * 4;
      const co = i * 2;
      for (let k = 0; k < 4; k++) {
        scratchRects[ro + k] =
          fromFrame.rects[ro + k] + (next.rects[ro + k] - fromFrame.rects[ro + k]) * t;
        scratchFills[ro + k] =
          fromFrame.fillColors[ro + k] + (next.fillColors[ro + k] - fromFrame.fillColors[ro + k]) * t;
      }
      for (let k = 0; k < 2; k++) {
        scratchCorners[co + k] =
          fromFrame.cornerAndShape[co + k] +
          (next.cornerAndShape[co + k] - fromFrame.cornerAndShape[co + k]) * t;
      }
    }
    upload({
      rects: scratchRects,
      fillColors: scratchFills,
      cornerAndShape: scratchCorners,
      groupIds: next.groupIds,
      count,
      mode: next.mode
    });
    draw();
    if (elapsed < total) {
      surface.quadAnimRaf = requestAnimationFrame(step);
    } else {
      surface.quadAnimRaf = null;
      surface.quadAnimSettle = null;
    }
  };

  surface.quadAnimSettle = () => {
    upload(next);
    draw();
  };
  const now =
    typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();
  step(now);
  return true;
}