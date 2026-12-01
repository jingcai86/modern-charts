const clamp = (value: number, lo: number, hi: number): number =>
  Math.max(Math.min(lo, hi), Math.min(Math.max(lo, hi), value));

export interface ChartViewSlider {
  setEnabled(enabled: boolean): void;
  setRange(startPct: number, endPct: number): void;
  remove(): void;
}

export function createChartViewSlider(
  container: HTMLDivElement,
  innerWidth: number,
  isZoomable: () => boolean,
  applyPercentRange: (startPct: number, endPct: number) => void
): ChartViewSlider {
  const sliderEl = document.createElement('div');
  sliderEl.className = 'mc-view-slider';
  sliderEl.setAttribute('part', 'datazoom-slider');
  sliderEl.setAttribute('role', 'group');
  sliderEl.setAttribute('aria-label', 'Chart data zoom range slider');
  sliderEl.style.cssText =
    'height:18px;border-radius:6px;background:rgba(148,163,184,0.16);border:1px solid rgba(148,163,184,0.3);z-index:5;user-select:none;touch-action:none;';

  const sliderWindowEl = document.createElement('div');
  sliderWindowEl.className = 'mc-view-slider-window';
  sliderWindowEl.style.cssText =
    'position:absolute;top:0;bottom:0;left:0%;width:100%;background:rgba(56,189,248,0.24);border-left:3px solid #0284c7;border-right:3px solid #0284c7;border-radius:4px;cursor:grab;box-sizing:border-box;';

  const leftHandle = document.createElement('button');
  leftHandle.type = 'button';
  leftHandle.className = 'mc-view-slider-handle mc-view-slider-handle--start';
  leftHandle.setAttribute('data-handle', 'start');
  leftHandle.setAttribute('aria-label', 'Zoom range start');
  leftHandle.style.cssText =
    'position:absolute;left:-5px;top:2px;bottom:2px;width:8px;padding:0;border:none;border-radius:3px;background:#0284c7;cursor:ew-resize;';

  const rightHandle = document.createElement('button');
  rightHandle.type = 'button';
  rightHandle.className = 'mc-view-slider-handle mc-view-slider-handle--end';
  rightHandle.setAttribute('data-handle', 'end');
  rightHandle.setAttribute('aria-label', 'Zoom range end');
  rightHandle.style.cssText =
    'position:absolute;right:-5px;top:2px;bottom:2px;width:8px;padding:0;border:none;border-radius:3px;background:#0284c7;cursor:ew-resize;';

  sliderWindowEl.append(leftHandle, rightHandle);
  sliderEl.appendChild(sliderWindowEl);
  container.appendChild(sliderEl);

  let sliderDragMode: 'window' | 'start' | 'end' | null = null;
  const setEnabled = (enabled: boolean): void => {
    sliderEl.setAttribute('aria-disabled', String(!enabled));
    leftHandle.disabled = !enabled;
    rightHandle.disabled = !enabled;
    if (!enabled) sliderDragMode = null;
  };
  setEnabled(isZoomable());

  let dragStartX = 0;
  let origStart = 0;
  let origEnd = 100;

  sliderEl.addEventListener('pointerdown', (e: PointerEvent) => {
    if (!isZoomable()) return;
    const target = e.target as HTMLElement;
    const handle = target.getAttribute('data-handle');
    sliderDragMode =
      handle === 'start'
        ? 'start'
        : handle === 'end'
        ? 'end'
        : 'window';
    dragStartX = e.clientX;
    origStart = Number(sliderEl.getAttribute('data-start') ?? 0);
    origEnd = Number(sliderEl.getAttribute('data-end') ?? 100);
    sliderEl.setPointerCapture?.(e.pointerId);
    e.stopPropagation();
  });

  sliderEl.addEventListener('pointermove', (e: PointerEvent) => {
    if (!isZoomable() || !sliderDragMode) return;
    const trackW = Math.max(40, sliderEl.clientWidth || innerWidth);
    const deltaPct = ((e.clientX - dragStartX) / trackW) * 100;
    if (sliderDragMode === 'start') {
      applyPercentRange(clamp(origStart + deltaPct, 0, origEnd - 5), origEnd);
    } else if (sliderDragMode === 'end') {
      applyPercentRange(origStart, clamp(origEnd + deltaPct, origStart + 5, 100));
    } else {
      const span = origEnd - origStart;
      const nextS = clamp(origStart + deltaPct, 0, 100 - span);
      applyPercentRange(nextS, nextS + span);
    }
  });

  const endSliderDrag = () => {
    sliderDragMode = null;
  };
  sliderEl.addEventListener('pointerup', endSliderDrag);
  sliderEl.addEventListener('pointercancel', endSliderDrag);

  const setRange = (startPct: number, endPct: number): void => {
    const s = clamp(startPct, 0, 95);
    const e = clamp(endPct, s + 5, 100);
    sliderWindowEl.style.left = `${s}%`;
    sliderWindowEl.style.width = `${e - s}%`;
    sliderEl.setAttribute('data-start', String(Math.round(s)));
    sliderEl.setAttribute('data-end', String(Math.round(e)));
  };

  return {
    setEnabled,
    setRange,
    remove: () => sliderEl.remove()
  };
}
