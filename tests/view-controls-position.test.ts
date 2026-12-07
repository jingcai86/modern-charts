import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  registerModernCharts,
  type MCBarChart,
  type MCTreeChart,
  type ViewControlsPosition
} from '../src/index';
import { baseChartStyles } from '../src/core/chart-styles';
import { CHART_CATALOG } from '../apps/studio/catalog';
import { renderChartDetailPage } from '../apps/studio/pages/chart-detail/index';

const ALL_POSITIONS: readonly ViewControlsPosition[] = [
  'top-left',
  'top-center',
  'top-right',
  'right-center',
  'bottom-right',
  'bottom-center',
  'bottom-left',
  'left-center'
];

describe('Customizable zoom controls position and padding', () => {
  beforeAll(() => {
    registerModernCharts({ features: { zoom: true } });
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  function mountBarChart(): MCBarChart {
    const chart = document.createElement('mc-bar-chart') as MCBarChart;
    document.body.appendChild(chart);
    return chart;
  }

  it('defaults to bottom-right with no inline padding overrides and applies all 8 positions via config.view', () => {
    const chart = mountBarChart();
    const baseData = [{ id: 'Q1', sales: 42 }, { id: 'Q2', sales: 68 }];

    chart.setConfig({
      data: baseData,
      indexBy: 'id',
      keys: ['sales'],
      animate: false,
      view: { zoomable: true, showControls: true }
    });

    const controls = chart.shadowRoot!.querySelector<HTMLDivElement>('.mc-view-controls')!;
    expect(controls.hidden).toBe(false);
    expect(controls.dataset.position).toBe('bottom-right');
    for (const side of ['top', 'right', 'bottom', 'left']) {
      expect(controls.style.getPropertyValue(`--mc-vc-${side}`)).toBe('');
    }

    for (const pos of ALL_POSITIONS) {
      chart.setConfig({
        data: baseData,
        indexBy: 'id',
        keys: ['sales'],
        animate: false,
        view: { zoomable: true, showControls: true, controlsPosition: pos }
      });
      expect(controls.dataset.position).toBe(pos);
      expect(chart.resolveViewConfig().controlsPosition).toBe(pos);
    }

    // Invalid position falls back to bottom-right
    chart.setConfig({
      data: baseData,
      indexBy: 'id',
      keys: ['sales'],
      animate: false,
      view: {
        zoomable: true,
        showControls: true,
        controlsPosition: 'center-middle' as unknown as ViewControlsPosition
      }
    });
    expect(controls.dataset.position).toBe('bottom-right');
    expect(chart.resolveViewConfig().controlsPosition).toBe('bottom-right');
  });

  it('applies uniform and per-side controlsPadding, clamps negative values, and clears unset sides', () => {
    const chart = mountBarChart();
    const baseCfg = {
      data: [{ id: 'Q1', sales: 42 }],
      indexBy: 'id',
      keys: ['sales'],
      animate: false
    };

    // Uniform numeric padding
    chart.setConfig({
      ...baseCfg,
      view: { zoomable: true, showControls: true, controlsPosition: 'top-left', controlsPadding: 18 }
    });
    const controls = chart.shadowRoot!.querySelector<HTMLDivElement>('.mc-view-controls')!;
    expect(controls.style.getPropertyValue('--mc-vc-top')).toBe('18px');
    expect(controls.style.getPropertyValue('--mc-vc-right')).toBe('18px');
    expect(controls.style.getPropertyValue('--mc-vc-bottom')).toBe('18px');
    expect(controls.style.getPropertyValue('--mc-vc-left')).toBe('18px');

    // Partial per-side object clears untouched sides and clamps negatives to 0
    chart.setConfig({
      ...baseCfg,
      view: {
        zoomable: true,
        showControls: true,
        controlsPosition: 'right-center',
        controlsPadding: { top: 24, right: -5 }
      }
    });
    expect(controls.dataset.position).toBe('right-center');
    expect(controls.style.getPropertyValue('--mc-vc-top')).toBe('24px');
    expect(controls.style.getPropertyValue('--mc-vc-right')).toBe('0px');
    expect(controls.style.getPropertyValue('--mc-vc-bottom')).toBe('');
    expect(controls.style.getPropertyValue('--mc-vc-left')).toBe('');

    // Removing controlsPadding clears all inline custom properties
    chart.setConfig({
      ...baseCfg,
      view: { zoomable: true, showControls: true, controlsPosition: 'top-center' }
    });
    for (const side of ['top', 'right', 'bottom', 'left']) {
      expect(controls.style.getPropertyValue(`--mc-vc-${side}`)).toBe('');
    }
  });

  it('supports declarative <mc-view-layer> controls-position and controls-padding attributes', () => {
    const chart = mountBarChart();
    const viewLayer = document.createElement('mc-view-layer');
    viewLayer.setAttribute('zoomable', 'true');
    viewLayer.setAttribute('show-controls', 'true');
    viewLayer.setAttribute('controls-position', 'left-center');
    viewLayer.setAttribute('controls-padding', '8 16');
    viewLayer.setAttribute('controls-padding-left', '28');
    chart.appendChild(viewLayer);

    chart.setConfig({
      data: [{ id: 'Q1', sales: 42 }],
      indexBy: 'id',
      keys: ['sales'],
      animate: false
    });

    const resolved = chart.resolveViewConfig();
    expect(resolved.controlsPosition).toBe('left-center');
    expect(resolved.controlsPadding).toEqual({ top: 8, right: 16, bottom: 8, left: 28 });

    const controls = chart.shadowRoot!.querySelector<HTMLDivElement>('.mc-view-controls')!;
    expect(controls.dataset.position).toBe('left-center');
    expect(controls.style.getPropertyValue('--mc-vc-left')).toBe('28px');
    expect(controls.style.getPropertyValue('--mc-vc-top')).toBe('8px');

    // 4-value shorthand
    viewLayer.removeAttribute('controls-padding-left');
    viewLayer.setAttribute('controls-padding', '4 10 14 20');
    viewLayer.setAttribute('controls-position', 'bottom-center');
    expect(chart.resolveViewConfig().controlsPosition).toBe('bottom-center');
    expect(chart.resolveViewConfig().controlsPadding).toEqual({
      top: 4,
      right: 10,
      bottom: 14,
      left: 20
    });
  });

  it('includes CSS rules for all 8 positions and reserves top vs. bottom clearance on edge-filling charts', () => {
    const tree = document.createElement('mc-tree-chart') as MCTreeChart;
    document.body.appendChild(tree);
    const treeData = {
      name: 'Root',
      children: [{ name: 'A' }, { name: 'B' }]
    };

    tree.setConfig({
      data: treeData,
      autoSize: true,
      animate: false,
      legend: { enabled: false },
      view: { zoomable: true, showControls: true, controlsPosition: 'bottom-right' }
    });
    const bottomDims = tree.resolveDimensions();
    expect(bottomDims.margin.bottom).toBeGreaterThanOrEqual(38);
    expect(bottomDims.margin.top).toBe(20);

    tree.setConfig({
      data: treeData,
      autoSize: true,
      animate: false,
      legend: { enabled: false },
      view: { zoomable: true, showControls: true, controlsPosition: 'top-right' }
    });
    const topDims = tree.resolveDimensions();
    expect(topDims.margin.top).toBeGreaterThanOrEqual(38);
    expect(topDims.margin.bottom).toBe(20);

    // Verify shared shadow stylesheet contains positioning rules for side & corner placements
    for (const pos of ALL_POSITIONS.filter((p) => p !== 'bottom-right')) {
      expect(baseChartStyles).toContain(`[data-position="${pos}"]`);
    }
    expect(baseChartStyles).toContain('flex-direction: column');
    expect(baseChartStyles).toContain('[data-position^="bottom"]');
  });

  it('exposes controlsPosition (8 choices) and 4-side controlsPadding controls in Studio Chart Detail', () => {
    const root = document.createElement('div');
    document.body.appendChild(root);
    const pieEntry = CHART_CATALOG.find((item) => item.id === 'pie')!;
    renderChartDetailPage(root, pieEntry);

    const chart = root.querySelector('mc-pie-chart')!;
    const posSelect = root.querySelector<HTMLSelectElement>(
      '[data-config-path="view.controlsPosition"] select'
    )!;
    const padTopInput = root.querySelector<HTMLInputElement>(
      '[data-config-path="view.controlsPadding.top"] input[type="range"]'
    )!;
    expect(posSelect).not.toBeNull();
    expect(Array.from(posSelect.options).map((o) => o.value)).toEqual(
      expect.arrayContaining([...ALL_POSITIONS])
    );
    expect(posSelect.options.length).toBe(8);

    posSelect.value = 'top-left';
    posSelect.dispatchEvent(new Event('change', { bubbles: true }));
    padTopInput.value = '24';
    padTopInput.dispatchEvent(new Event('input', { bubbles: true }));

    const controls = chart.shadowRoot!.querySelector<HTMLDivElement>('.mc-view-controls')!;
    expect(controls.dataset.position).toBe('top-left');
    expect(controls.style.getPropertyValue('--mc-vc-top')).toBe('24px');
  });
});
