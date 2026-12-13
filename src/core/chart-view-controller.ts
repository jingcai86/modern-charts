import { createChartViewSlider, type ChartViewSlider } from './chart-view-slider';
import type { ChartDimensions, ViewConfig } from './types';
import { registerZoomControllerFactory } from './features';

const SVG_NS = 'http://www.w3.org/2000/svg';

// Idempotence marker for bindControls(): keyed by the controls element so
// re-binding is a no-op without stamping a property onto DOM nodes. A
// WeakSet keeps the element GC-able together with its shadow root.
const boundControls = new WeakSet<Element>();

export class ChartViewController {
  #transform = { k: 1, x: 0, y: 0 };
  #zoomable = false;
  #onBrushPreview:
    | ((rect: { x0: number; y0: number; x1: number; y1: number } | null) => void)
    | null = null;
  #interaction: {
    scaleBy: (factor: number) => void;
    reset: () => void;
    setZoomable: (zoomable: boolean) => void;
    destroy: () => void;
  } | null = null;

  constructor(
    private readonly host: HTMLElement,
    private readonly onZoomChange: (zoomed: boolean) => void
  ) {}

  setBrushPreviewHandler(
    handler:
      | ((rect: { x0: number; y0: number; x1: number; y1: number } | null) => void)
      | null
  ): void {
    this.#onBrushPreview = handler;
  }

  get hasInteraction(): boolean {
    return this.#interaction !== null;
  }

  get zoomable(): boolean {
    return this.#zoomable;
  }

  getTransform(): { k: number; x: number; y: number } {
    return { ...this.#transform };
  }

  scaleBy(factor: number): void {
    if (!this.#zoomable) return;
    this.#interaction?.scaleBy(factor);
  }

  reset(): void {
    if (!this.#zoomable) return;
    this.#interaction?.reset();
  }

  setZoomable(zoomable: boolean): void {
    this.#zoomable = Boolean(zoomable);
    this.#interaction?.setZoomable(this.#zoomable);
  }

  destroy(): void {
    this.#interaction?.destroy();
    this.#interaction = null;
  }

  bindControls(): void {
    const controls = this.host.shadowRoot?.querySelector<HTMLDivElement>('.mc-view-controls');
    if (!controls || boundControls.has(controls)) return;
    boundControls.add(controls);

    const findPresetButton = (event: Event) => event.composedPath().find(
      (target): target is HTMLButtonElement => target instanceof HTMLButtonElement &&
        target.parentElement === controls && target.hasAttribute('data-zoom')
    );

    controls.addEventListener('click', (event) => {
      const button = findPresetButton(event);
      if (!button || button.disabled) return;

      const action = button.dataset.zoom;
      if (action === 'in') {
        this.scaleBy(1.25);
      } else if (action === 'out') {
        this.scaleBy(0.8);
      } else if (action === 'reset') {
        this.reset();
      }
    });

    const onKey = (event: KeyboardEvent, keyup: boolean) => {
      if (event.isComposing || event.keyCode === 229) return;
      const isSpace = event.key === ' ' || event.key === 'Spacebar';
      if (!isSpace && (keyup || event.key !== 'Enter')) return;
      const button = findPresetButton(event);
      if (!button || button.disabled) return;

      event.preventDefault();
      if (!keyup) button.click();
    };
    controls.addEventListener('keydown', (event) => onKey(event, false));
    controls.addEventListener('keyup', (event) => onKey(event, true));
  }

  configure(
    svg: SVGSVGElement,
    viewportGroup: SVGGElement,
    viewConfig: ViewConfig,
    dims: ChartDimensions
  ): void {
    this.destroy();

    const container = this.host.shadowRoot?.querySelector(
      '.mc-chart-container'
    ) as HTMLDivElement | null;
    const existingSlider = container?.querySelector('.mc-view-slider');
    existingSlider?.remove();
    svg.querySelector('.mc-view-brush')?.remove();

    this.#zoomable = Boolean(viewConfig.zoomable);

    if (!viewConfig.enabled && !viewConfig.showControls) {
      svg.style.touchAction = '';
      this.#transform = { k: 1, x: 0, y: 0 };
      viewportGroup.removeAttribute('transform');
      this.onZoomChange(false);
      return;
    }

    const syncTouchAction = (): void => {
      if (this.#zoomable || viewConfig.brush) {
        svg.style.touchAction = 'none';
      } else if (viewConfig.pannable) {
        svg.style.touchAction =
          viewConfig.direction === 'x'
            ? 'pan-y'
            : viewConfig.direction === 'y'
            ? 'pan-x'
            : 'none';
      } else {
        svg.style.touchAction = '';
      }
    };
    syncTouchAction();

    const getMinK = (): number =>
      this.#zoomable || viewConfig.brush || viewConfig.slider
        ? viewConfig.minZoom
        : 1;
    const getMaxK = (): number =>
      this.#zoomable || viewConfig.brush || viewConfig.slider
        ? viewConfig.maxZoom
        : 1;

    const clamp = (value: number, lo: number, hi: number): number =>
      Math.max(Math.min(lo, hi), Math.min(Math.max(lo, hi), value));

    let slider: ChartViewSlider | null = null;

    const applyTransform = (nextK: number, nextX: number, nextY: number): void => {
      const k = clamp(nextK, getMinK(), getMaxK());
      const rawX = viewConfig.direction === 'y' ? 0 : nextX;
      const rawY = viewConfig.direction === 'x' ? 0 : nextY;
      const tx =
        viewConfig.direction === 'y'
          ? 0
          : clamp(rawX, dims.width * (1 - 1.5 * k), dims.width * 0.5 * k);
      const ty =
        viewConfig.direction === 'x'
          ? 0
          : clamp(rawY, dims.height * (1 - 1.5 * k), dims.height * 0.5 * k);

      this.#transform = { k, x: tx, y: ty };
      viewportGroup.setAttribute(
        'transform',
        `translate(${tx}, ${ty}) scale(${k})`
      );
      this.onZoomChange(k !== 1 || tx !== 0 || ty !== 0);

      const spanPct = clamp(100 / k, 5, 100);
      const startPct = clamp(
        (-tx / Math.max(1, dims.width * k)) * 100,
        0,
        100 - spanPct
      );
      const endPct = clamp(startPct + spanPct, startPct + 5, 100);
      slider?.setRange(startPct, endPct);

      this.host.dispatchEvent(
        new CustomEvent('mc-zoom', {
          bubbles: true,
          composed: true,
          detail: { k, x: tx, y: ty }
        })
      );
    };

    const applyPercentRange = (startPct: number, endPct: number): void => {
      const s = clamp(startPct, 0, 95);
      const e = clamp(endPct, s + 5, 100);
      const span = e - s;
      const nextK = clamp(100 / span, getMinK(), getMaxK());
      const nextX =
        viewConfig.direction === 'y'
          ? 0
          : -(s / 100) * dims.width * nextK;
      const nextY =
        viewConfig.direction === 'y'
          ? -(s / 100) * dims.height * nextK
          : 0;
      applyTransform(nextK, nextX, nextY);
    };

    if (viewConfig.slider && container) {
      slider = createChartViewSlider(
        container,
        dims.innerWidth,
        () => this.#zoomable,
        applyPercentRange
      );
    }

    const scaleBy = (
      factor: number,
      cx = dims.width / 2,
      cy = dims.height / 2
    ): void => {
      if (!this.#zoomable) return;
      const prev = this.#transform;
      const nextK = clamp(prev.k * factor, getMinK(), getMaxK());
      const ratio = nextK / prev.k;
      const nextX = cx - (cx - prev.x) * ratio;
      const nextY = cy - (cy - prev.y) * ratio;
      applyTransform(nextK, nextX, nextY);
    };

    const toSvgCoords = (event: MouseEvent, fallbackX = event.clientX, fallbackY = event.clientY) => {
      const transform = svg.clientWidth > 0 ? svg.getScreenCTM() : null;
      if (transform) {
        return new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse());
      }
      const rect = svg.getBoundingClientRect();
      return {
        x: rect.width > 0 ? event.clientX - rect.left : fallbackX,
        y: rect.height > 0 ? event.clientY - rect.top : fallbackY
      };
    };

    const onWheel = (e: WheelEvent): void => {
      if (!this.#zoomable) return;
      e.preventDefault();
      const { x, y } = toSvgCoords(e, dims.width / 2, dims.height / 2);
      const deltaScale = e.deltaMode === 1 ? 0.05 : e.deltaMode ? 1 : 0.002;
      scaleBy(Math.pow(2, -e.deltaY * deltaScale), x, y);
    };

    let pointerDown = false;
    let dragging = false;
    let isBrushing = false;
    let brushRectEl: SVGRectElement | null = null;
    let capturedPointerId: number | null = null;
    let activeSinglePointerId: number | null = null;
    let startX = 0;
    let startY = 0;
    let origX = 0;
    let origY = 0;

    // Multi-touch pinch-to-zoom & double-tap reset state
    const touchPointers = new Map<number, { x: number; y: number }>();
    let isPinching = false;
    let pinchStartDist = 0;
    let pinchStartMidX = 0;
    let pinchStartMidY = 0;
    let pinchStartK = 1;
    let pinchStartX = 0;
    let pinchStartY = 0;
    let lastTouchTapTime = 0;
    let lastTouchTapX = 0;
    let lastTouchTapY = 0;

    const getPinchMetrics = (): { dist: number; midX: number; midY: number } | null => {
      if (touchPointers.size < 2) return null;
      const iter = touchPointers.values();
      const p1 = iter.next().value;
      const p2 = iter.next().value;
      if (!p1 || !p2) return null;
      return {
        dist: Math.max(1, Math.hypot(p2.x - p1.x, p2.y - p1.y)),
        midX: (p1.x + p2.x) / 2,
        midY: (p1.y + p2.y) / 2
      };
    };

    const clearBrushVisual = (): void => {
      if (brushRectEl) {
        brushRectEl.remove();
        brushRectEl = null;
        this.#onBrushPreview?.(null);
      }
    };

    const onPointerDown = (e: PointerEvent): void => {
      if (e.button !== 0 && e.pointerType !== 'touch') return;
      const pt = toSvgCoords(e);

      if (e.pointerType === 'touch') {
        touchPointers.set(e.pointerId, pt);
        if (touchPointers.size === 2 && this.#zoomable) {
          // Transition cleanly into two-finger pinch-to-zoom + pan
          clearBrushVisual();
          isBrushing = false;
          pointerDown = false;
          dragging = true;
          isPinching = true;
          activeSinglePointerId = null;
          lastTouchTapTime = 0;
          const metrics = getPinchMetrics()!;
          pinchStartDist = metrics.dist;
          pinchStartMidX = metrics.midX;
          pinchStartMidY = metrics.midY;
          pinchStartK = this.#transform.k;
          pinchStartX = this.#transform.x;
          pinchStartY = this.#transform.y;
          svg.setPointerCapture?.(e.pointerId);
          return;
        }
      }

      const wantBrush =
        this.#zoomable && (Boolean(viewConfig.brush) || e.shiftKey);
      if (!wantBrush && !viewConfig.pannable) return;
      pointerDown = true;
      dragging = false;
      isBrushing = wantBrush;
      capturedPointerId = null;
      activeSinglePointerId = e.pointerId;
      startX = pt.x;
      startY = pt.y;
      origX = this.#transform.x;
      origY = this.#transform.y;
    };

    const onPointerMove = (e: PointerEvent): void => {
      if (e.pointerType === 'touch' && touchPointers.has(e.pointerId)) {
        touchPointers.set(e.pointerId, toSvgCoords(e));
        if (isPinching && this.#zoomable) {
          const metrics = getPinchMetrics();
          if (metrics && pinchStartDist > 0) {
            const nextK = clamp(
              pinchStartK * (metrics.dist / pinchStartDist),
              getMinK(),
              getMaxK()
            );
            const ratio = nextK / pinchStartK;
            const nextX = metrics.midX - (pinchStartMidX - pinchStartX) * ratio;
            const nextY = metrics.midY - (pinchStartMidY - pinchStartY) * ratio;
            applyTransform(nextK, nextX, nextY);
          }
          return;
        }
      }

      if (!pointerDown) return;
      if (activeSinglePointerId !== null && e.pointerId !== activeSinglePointerId) {
        return;
      }
      const dragSlop = e.pointerType === 'touch' ? 8 : 4;
      if (isBrushing) {
        if (!this.#zoomable) return;
        const pt = toSvgCoords(e);
        const dx = pt.x - startX;
        const dy = pt.y - startY;
        if (!dragging) {
          if (Math.hypot(dx, dy) < dragSlop) return;
          dragging = true;
          capturedPointerId = e.pointerId;
          svg.setPointerCapture?.(e.pointerId);
          brushRectEl = document.createElementNS(SVG_NS, 'rect');
          brushRectEl.setAttribute('class', 'mc-view-brush');
          brushRectEl.setAttribute('fill', 'rgba(56, 189, 248, 0.18)');
          brushRectEl.setAttribute('stroke', '#0284c7');
          brushRectEl.setAttribute('stroke-width', '1.5');
          brushRectEl.setAttribute('stroke-dasharray', '4 2');
          brushRectEl.setAttribute('pointer-events', 'none');
          svg.appendChild(brushRectEl);
        }
        if (brushRectEl) {
          const bx =
            viewConfig.direction === 'y'
              ? dims.margin.left
              : Math.min(startX, pt.x);
          const by =
            viewConfig.direction === 'x'
              ? dims.margin.top
              : Math.min(startY, pt.y);
          const bw =
            viewConfig.direction === 'y'
              ? dims.innerWidth
              : Math.max(2, Math.abs(dx));
          const bh =
            viewConfig.direction === 'x'
              ? dims.innerHeight
              : Math.max(2, Math.abs(dy));
          brushRectEl.setAttribute('x', String(bx));
          brushRectEl.setAttribute('y', String(by));
          brushRectEl.setAttribute('width', String(bw));
          brushRectEl.setAttribute('height', String(bh));
          this.#onBrushPreview?.({
            x0: bx,
            y0: by,
            x1: bx + bw,
            y1: by + bh
          });
        }
        return;
      }

      const { x, y } = toSvgCoords(e);
      const dx = x - startX;
      const dy = y - startY;
      if (!dragging) {
        if (Math.hypot(dx, dy) < dragSlop) return;
        dragging = true;
        capturedPointerId = e.pointerId;
        svg.setPointerCapture?.(e.pointerId);
      }
      applyTransform(
        this.#transform.k,
        origX + dx,
        origY + dy
      );
    };

    const onPointerEnd = (e: PointerEvent): void => {
      if (e.pointerType === 'touch') {
        touchPointers.delete(e.pointerId);
        if (isPinching) {
          if (touchPointers.size < 2) {
            isPinching = false;
            const remaining = touchPointers.entries().next().value as
              | [number, { x: number; y: number }]
              | undefined;
            if (remaining && viewConfig.pannable) {
              activeSinglePointerId = remaining[0];
              pointerDown = true;
              dragging = true;
              startX = remaining[1].x;
              startY = remaining[1].y;
              origX = this.#transform.x;
              origY = this.#transform.y;
            } else {
              pointerDown = false;
              dragging = false;
              activeSinglePointerId = null;
            }
          }
          try {
            svg.releasePointerCapture?.(e.pointerId);
          } catch {
            // Pointer may not have been captured.
          }
          return;
        }
      }

      if (!pointerDown) return;
      if (isBrushing && dragging && this.#zoomable) {
        const pt = toSvgCoords(e);
        const x0 = Math.min(startX, pt.x);
        const x1 = Math.max(startX, pt.x);
        const y0 = Math.min(startY, pt.y);
        const y1 = Math.max(startY, pt.y);
        clearBrushVisual();

        const spanW = Math.max(12, x1 - x0);
        const startPct = clamp((x0 / Math.max(1, dims.width)) * 100, 0, 95);
        const endPct = clamp(
          ((x0 + spanW) / Math.max(1, dims.width)) * 100,
          startPct + 5,
          100
        );
        applyPercentRange(startPct, endPct);
        this.host.dispatchEvent(
          new CustomEvent('mc-brush', {
            bubbles: true,
            composed: true,
            detail: {
              x0,
              y0,
              x1,
              y1,
              start: Math.round(startPct * 10) / 10,
              end: Math.round(endPct * 10) / 10,
              ...this.#transform
            }
          })
        );
      } else {
        clearBrushVisual();
        // Double-tap on touch resets zoom when zoomed in
        if (
          e.type === 'pointerup' &&
          e.pointerType === 'touch' &&
          !dragging &&
          this.#zoomable
        ) {
          const now = Date.now();
          const pt = toSvgCoords(e);
          const isZoomed =
            this.#transform.k !== 1 ||
            this.#transform.x !== 0 ||
            this.#transform.y !== 0;
          if (
            isZoomed &&
            now - lastTouchTapTime <= 320 &&
            Math.hypot(pt.x - lastTouchTapX, pt.y - lastTouchTapY) <= 28
          ) {
            lastTouchTapTime = 0;
            applyTransform(1, 0, 0);
          } else {
            lastTouchTapTime = now;
            lastTouchTapX = pt.x;
            lastTouchTapY = pt.y;
          }
        }
      }
      pointerDown = false;
      dragging = false;
      isBrushing = false;
      activeSinglePointerId = null;
      if (capturedPointerId !== null) {
        svg.releasePointerCapture?.(capturedPointerId);
        capturedPointerId = null;
      }
    };

    svg.addEventListener('wheel', onWheel, { passive: false });
    svg.addEventListener('pointerdown', onPointerDown);
    svg.addEventListener('pointermove', onPointerMove);
    svg.addEventListener('pointerup', onPointerEnd);
    svg.addEventListener('pointercancel', onPointerEnd);

    this.#interaction = {
      scaleBy: (factor: number) => scaleBy(factor),
      reset: () => {
        if (!this.#zoomable) return;
        applyTransform(1, 0, 0);
      },
      setZoomable: (nextZoomable: boolean) => {
        viewConfig.zoomable = nextZoomable;
        slider?.setEnabled(nextZoomable);
        syncTouchAction();
        if (!nextZoomable) {
          isPinching = false;
          touchPointers.clear();
          if (isBrushing) {
            clearBrushVisual();
            isBrushing = false;
            pointerDown = false;
            dragging = false;
          }
        }
      },
      destroy: () => {
        svg.style.touchAction = '';
        touchPointers.clear();
        svg.removeEventListener('wheel', onWheel);
        svg.removeEventListener('pointerdown', onPointerDown);
        svg.removeEventListener('pointermove', onPointerMove);
        svg.removeEventListener('pointerup', onPointerEnd);
        svg.removeEventListener('pointercancel', onPointerEnd);
        slider?.remove();
        clearBrushVisual();
      }
    };

    if (
      (viewConfig.start !== undefined && viewConfig.start > 0) ||
      (viewConfig.end !== undefined && viewConfig.end < 100)
    ) {
      applyPercentRange(viewConfig.start ?? 0, viewConfig.end ?? 100);
    } else if (
      viewConfig.initialZoom !== 1 ||
      viewConfig.initialPanX !== 0 ||
      viewConfig.initialPanY !== 0
    ) {
      applyTransform(
        viewConfig.initialZoom,
        viewConfig.initialPanX,
        viewConfig.initialPanY
      );
    } else {
      this.#transform = { k: 1, x: 0, y: 0 };
      viewportGroup.removeAttribute('transform');
      slider?.setRange(0, 100);
      this.onZoomChange(false);
    }
  }
}

registerZoomControllerFactory(
  (host, onZoomChange) => new ChartViewController(host, onZoomChange)
);
