export interface FocusRingRectLike {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface FocusRingGeometry {
  left: number;
  top: number;
  width: number;
  height: number;
  borderRadius: string;
}

export interface FocusRingGeometryOptions {
  pad?: number;
  inset?: number;
  cornerRadius?: number;
}

const DEFAULT_FOCUS_PAD = 2;
const DEFAULT_CONTAINER_INSET = 2;
const DEFAULT_CORNER_RADIUS = 12;
const BASE_RING_RADIUS = 'var(--mc-focus-radius, 6px)';
const CONCENTRIC_CORNER_RADIUS =
  'max(var(--mc-focus-radius, 6px), calc(var(--_mc-radius) - 2px))';

export function computeFocusRingGeometry(
  targetRect: FocusRingRectLike,
  containerRect: FocusRingRectLike,
  options?: FocusRingGeometryOptions
): FocusRingGeometry | null {
  if (containerRect.width <= 0 || containerRect.height <= 0) return null;
  if (targetRect.width <= 0 && targetRect.height <= 0) return null;

  const pad = options?.pad ?? DEFAULT_FOCUS_PAD;
  const inset = options?.inset ?? DEFAULT_CONTAINER_INSET;
  const cornerZone = Math.max(inset, options?.cornerRadius ?? DEFAULT_CORNER_RADIUS);

  const maxLeft = Math.max(0, containerRect.width - inset);
  const maxTop = Math.max(0, containerRect.height - inset);
  const left = Math.min(maxLeft, Math.max(inset, targetRect.left - containerRect.left - pad));
  const top = Math.min(maxTop, Math.max(inset, targetRect.top - containerRect.top - pad));
  const right = Math.max(left, Math.min(containerRect.width - inset, targetRect.right - containerRect.left + pad));
  const bottom = Math.max(top, Math.min(containerRect.height - inset, targetRect.bottom - containerRect.top + pad));

  const width = right - left;
  const height = bottom - top;
  if (width <= 0 || height <= 0) return null;

  const nearLeft = left < cornerZone;
  const nearTop = top < cornerZone;
  const nearRight = containerRect.width - right < cornerZone;
  const nearBottom = containerRect.height - bottom < cornerZone;

  const tl = nearTop && nearLeft ? CONCENTRIC_CORNER_RADIUS : BASE_RING_RADIUS;
  const tr = nearTop && nearRight ? CONCENTRIC_CORNER_RADIUS : BASE_RING_RADIUS;
  const br = nearBottom && nearRight ? CONCENTRIC_CORNER_RADIUS : BASE_RING_RADIUS;
  const bl = nearBottom && nearLeft ? CONCENTRIC_CORNER_RADIUS : BASE_RING_RADIUS;

  const borderRadius =
    tl === tr && tr === br && br === bl ? tl : `${tl} ${tr} ${br} ${bl}`;

  return { left, top, width, height, borderRadius };
}

function isFocusVisibleTarget(element: Element): boolean {
  if (typeof element.matches !== 'function') return true;
  try {
    return element.matches(':focus-visible');
  } catch {
    try {
      return element.matches(':focus');
    } catch {
      return true;
    }
  }
}

function readContainerCornerRadius(container: HTMLElement): number {
  if (typeof getComputedStyle !== 'function') return DEFAULT_CORNER_RADIUS;
  const parsed = Number.parseFloat(getComputedStyle(container).borderTopLeftRadius);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : DEFAULT_CORNER_RADIUS;
}

export function hideChartFocusRing(shadowRoot: ShadowRoot | null): void {
  if (!shadowRoot) return;
  const container = shadowRoot.querySelector<HTMLElement>('.mc-chart-container');
  const ring = shadowRoot.querySelector<HTMLElement>('.mc-focus-ring');
  if (ring) ring.hidden = true;
  container?.removeAttribute('data-focus-ring-active');
}

export function syncChartFocusRing(
  shadowRoot: ShadowRoot | null,
  explicitTarget?: Element | null
): boolean {
  if (!shadowRoot) return false;
  const container = shadowRoot.querySelector<HTMLElement>('.mc-chart-container');
  const svg = shadowRoot.querySelector<SVGSVGElement>('.mc-chart-svg');
  const ring = shadowRoot.querySelector<HTMLElement>('.mc-focus-ring');
  if (!container || !svg || !ring) return false;

  const target = explicitTarget === undefined ? shadowRoot.activeElement : explicitTarget;
  if (
    !target ||
    target === svg ||
    !svg.contains(target) ||
    !isFocusVisibleTarget(target)
  ) {
    hideChartFocusRing(shadowRoot);
    return false;
  }

  const geometry = computeFocusRingGeometry(
    target.getBoundingClientRect(),
    container.getBoundingClientRect(),
    { cornerRadius: readContainerCornerRadius(container) }
  );

  if (!geometry) {
    hideChartFocusRing(shadowRoot);
    return false;
  }

  ring.style.left = `${geometry.left}px`;
  ring.style.top = `${geometry.top}px`;
  ring.style.width = `${geometry.width}px`;
  ring.style.height = `${geometry.height}px`;
  ring.style.setProperty('--_mc-focus-radius', geometry.borderRadius);
  ring.hidden = false;
  container.setAttribute('data-focus-ring-active', '');
  return true;
}
