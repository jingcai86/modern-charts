import { describe, it, expect, vi } from 'vitest';
import { ChartViewController } from '../src/core/chart-view-controller';

function makeHost(): [HTMLElement, ShadowRoot] {
  const host = document.createElement('div');
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML =
    '<div class="mc-view-controls"><button data-zoom="in"></button></div>';
  return [host, root];
}

describe('ChartViewController bindControls()', () => {
  it('binds control listeners exactly once per controls element', () => {
    const [host, root] = makeHost();
    const controller = new ChartViewController(host, () => {});
    const scaleBy = vi.spyOn(controller, 'scaleBy');

    controller.bindControls();
    controller.bindControls();

    root.querySelector('button')?.click();

    expect(scaleBy).toHaveBeenCalledTimes(1);
    expect(scaleBy).toHaveBeenCalledWith(1.25);
  });

  it('binds again when the controls element is replaced', () => {
    const [host, root] = makeHost();
    const controller = new ChartViewController(host, () => {});
    const scaleBy = vi.spyOn(controller, 'scaleBy');

    controller.bindControls();
    root.innerHTML =
      '<div class="mc-view-controls"><button data-zoom="in"></button></div>';
    controller.bindControls();

    root.querySelector('button')?.click();

    expect(scaleBy).toHaveBeenCalledTimes(1);
  });
});