import type { ViewConfig } from '../../core/types';
import { MCConfigBaseElement } from './mc-config-base';

/**
 * `<mc-view-layer>`
 * ECharts-inspired Viewport / Roam / DataZoom layer component enabling pan, zoom,
 * zoom bounds, and optional interactive on-chart zoom controls.
 */
export class MCViewLayer extends MCConfigBaseElement {
  static observedAttributes = [
    'zoomable',
    'pannable',
    'brush',
    'slider',
    'start',
    'end',
    'min-zoom',
    'max-zoom',
    'direction',
    'show-controls',
    'initial-zoom',
    'initial-pan-x',
    'initial-pan-y'
  ];

  public applyFromConfig(viewCfg: Partial<ViewConfig>): void {
    if (viewCfg.zoomable !== undefined)
      this.setAttribute('zoomable', String(viewCfg.zoomable));
    if (viewCfg.pannable !== undefined)
      this.setAttribute('pannable', String(viewCfg.pannable));
    if (viewCfg.brush !== undefined)
      this.setAttribute('brush', String(viewCfg.brush));
    if (viewCfg.slider !== undefined)
      this.setAttribute('slider', String(viewCfg.slider));
    if (viewCfg.start !== undefined)
      this.setAttribute('start', String(viewCfg.start));
    if (viewCfg.end !== undefined)
      this.setAttribute('end', String(viewCfg.end));
    if (viewCfg.minZoom !== undefined)
      this.setAttribute('min-zoom', String(viewCfg.minZoom));
    if (viewCfg.maxZoom !== undefined)
      this.setAttribute('max-zoom', String(viewCfg.maxZoom));
    if (viewCfg.direction) this.setAttribute('direction', viewCfg.direction);
    if (viewCfg.showControls !== undefined)
      this.setAttribute('show-controls', String(viewCfg.showControls));
    if (viewCfg.initialZoom !== undefined)
      this.setAttribute('initial-zoom', String(viewCfg.initialZoom));
    if (viewCfg.initialPanX !== undefined)
      this.setAttribute('initial-pan-x', String(viewCfg.initialPanX));
    if (viewCfg.initialPanY !== undefined)
      this.setAttribute('initial-pan-y', String(viewCfg.initialPanY));
  }

  public getViewConfig(): ViewConfig {
    const brush =
      this.hasAttribute('brush') && this.getAttribute('brush') !== 'false';
    const slider =
      this.hasAttribute('slider') && this.getAttribute('slider') !== 'false';
    const start = this.hasAttribute('start')
      ? Math.max(0, Math.min(95, Number(this.getAttribute('start'))))
      : 0;
    const end = this.hasAttribute('end')
      ? Math.max(start + 5, Math.min(100, Number(this.getAttribute('end'))))
      : 100;
    const zoomable =
      !this.hasAttribute('zoomable') ||
      this.getAttribute('zoomable') !== 'false';
    const pannable =
      !this.hasAttribute('pannable') ||
      this.getAttribute('pannable') !== 'false';
    return {
      enabled: zoomable || pannable || brush || slider || start > 0 || end < 100,
      zoomable,
      pannable,
      brush,
      slider,
      start,
      end,
      minZoom: this.hasAttribute('min-zoom')
        ? Number(this.getAttribute('min-zoom'))
        : 0.5,
      maxZoom: this.hasAttribute('max-zoom')
        ? Number(this.getAttribute('max-zoom'))
        : 8,
      direction:
        (this.getAttribute('direction') as 'xy' | 'x' | 'y') || 'xy',
      showControls:
        !this.hasAttribute('show-controls') ||
        this.getAttribute('show-controls') !== 'false',
      initialZoom: this.hasAttribute('initial-zoom')
        ? Number(this.getAttribute('initial-zoom'))
        : 1,
      initialPanX: this.hasAttribute('initial-pan-x')
        ? Number(this.getAttribute('initial-pan-x'))
        : 0,
      initialPanY: this.hasAttribute('initial-pan-y')
        ? Number(this.getAttribute('initial-pan-y'))
        : 0
    };
  }
}
