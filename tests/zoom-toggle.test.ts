import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  configureChartFeatures,
  getChartFeatures,
  isChartFeatureEnabled,
  registerModernCharts,
  type MCBaseChart
} from '../src/index';
import { registerBarChart } from '../src/entries/bar';
import { registerLineChart } from '../src/entries/line';
import { registerPieChart } from '../src/entries/pie';
import { registerHeatmapChart } from '../src/entries/heatmap';
import { registerRadarChart } from '../src/entries/radar';
import { registerSunburstChart } from '../src/entries/sunburst';
import { registerSankeyChart } from '../src/entries/sankey';
import { registerChordChart } from '../src/entries/chord';
import { registerScatterChart } from '../src/entries/scatter';
import { registerTreemapChart } from '../src/entries/treemap';
import { registerCirclePackingChart } from '../src/entries/circle-packing';
import { registerGaugeChart } from '../src/entries/gauge';
import { registerFunnelChart } from '../src/entries/funnel';
import { registerBumpChart } from '../src/entries/bump';
import { registerBoxplotChart } from '../src/entries/boxplot';
import { registerRadialBarChart } from '../src/entries/radial-bar';
import { TESTBED_CHARTS as CHART_CATALOG } from '../apps/testbed/fixtures/chart-registry';
import { SAMPLE_BAR_DATA, SAMPLE_LINE_DATA } from '../apps/testbed/fixtures/sample-data';

beforeAll(async () => {
  await registerModernCharts();
});

afterEach(async () => {
  document.body.replaceChildren();
  await configureChartFeatures({ features: { zoom: false } });
});

describe('Opt-in zoom feature bootstrapping (default false across all charts)', () => {
  it('defaults zoom feature to false on registerModernCharts() and all 10 register<Chart>() entrypoints, and enables when features.zoom is true', async () => {
    await configureChartFeatures({ features: { zoom: false } });
    expect(isChartFeatureEnabled('zoom')).toBe(false);
    expect(getChartFeatures().zoom).toBe(false);

    // Calling registerModernCharts() and all 10 per-chart registrars without options keeps zoom: false
    await registerModernCharts();
    const registrars = [
      registerBarChart,
      registerLineChart,
      registerPieChart,
      registerHeatmapChart,
      registerRadarChart,
      registerSunburstChart,
      registerSankeyChart,
      registerChordChart,
      registerScatterChart,
      registerTreemapChart,
      registerCirclePackingChart,
      registerGaugeChart,
      registerFunnelChart,
      registerBumpChart,
      registerBoxplotChart,
      registerRadialBarChart
    ];
    for (const registerFn of registrars) {
      await registerFn();
      expect(isChartFeatureEnabled('zoom')).toBe(false);
    }

    // Mount a chart while zoom feature is false (default)
    const bar = document.createElement('mc-bar-chart') as MCBaseChart<any>;
    bar.config = {
      width: 480,
      height: 280,
      animate: false,
      indexBy: 'quarter',
      keys: ['Cloud'],
      data: SAMPLE_BAR_DATA,
      view: { zoomable: true, pannable: true, showControls: true }
    };
    document.body.appendChild(bar);

    expect(bar.isFeatureEnabled('zoom')).toBe(false);
    expect(bar.zoomable).toBe(false);
    const controls = bar.shadowRoot!.querySelector<HTMLElement>(
      '.mc-view-controls'
    )!;
    expect(controls.hidden).toBe(true);
    expect(bar.toggleZoom()).toBe(false);
    bar.zoomIn();
    bar.zoomOut();
    bar.resetZoom();
    expect(
      bar.shadowRoot!.querySelector('.mc-chart-viewport')!.hasAttribute('transform')
    ).toBe(false);

    // Enable zoom via per-chart bootstrap function
    await registerBarChart({ features: { zoom: true } });
    expect(isChartFeatureEnabled('zoom')).toBe(true);
    expect(bar.isFeatureEnabled('zoom')).toBe(true);
    expect(bar.zoomable).toBe(true);
    expect(controls.hidden).toBe(false);

    bar.zoomIn();
    expect(
      bar.shadowRoot!.querySelector('.mc-chart-viewport')!.getAttribute('transform')
    ).toContain('scale(1.25)');

    // Disabling zoom feature at runtime hides controls and resets transform
    await registerBarChart({ features: { zoom: false } });
    expect(bar.isFeatureEnabled('zoom')).toBe(false);
    expect(controls.hidden).toBe(true);
    expect(
      bar.shadowRoot!.querySelector('.mc-chart-viewport')!.hasAttribute('transform')
    ).toBe(false);
  });
});

describe('Viewport zoom controls across all chart types', () => {
  it('renders only Zoom In, Zoom Out, and Reset and supports programmatic locking', async () => {
    await registerModernCharts({ features: { zoom: true } });
    expect(CHART_CATALOG).toHaveLength(18);

    for (const entry of CHART_CATALOG) {
      const chart = document.createElement(entry.tagName) as MCBaseChart<any>;
      const config = entry.createDefaultConfig('dark');
      chart.config = {
        ...config,
        width: 520,
        height: 320,
        animate: false,
        view: { zoomable: true, pannable: true, showControls: true }
      };
      document.body.appendChild(chart);

      const controls = chart.shadowRoot!.querySelector<HTMLElement>(
        '.mc-view-controls'
      )!;
      expect(controls.hidden, entry.id).toBe(false);
      const buttons = Array.from(controls.querySelectorAll<HTMLButtonElement>('button'));
      expect(buttons.map((button) => button.dataset.zoom), entry.id).toEqual(['in', 'out', 'reset']);
      expect(buttons.every((button) => button.getAttribute('aria-label')), entry.id).toBe(true);
      const [zoomInBtn, zoomOutBtn, resetBtn] = buttons;

      // Zoom in while zoom is enabled.
      const viewport = chart.shadowRoot!.querySelector<SVGGElement>(
        '.mc-chart-viewport'
      )!;
      zoomInBtn.click();
      const zoomedTransform = viewport.getAttribute('transform');
      expect(zoomedTransform, entry.id).toContain('scale(1.25)');

      // Lock the view through the API without resetting the zoom level.
      chart.setZoomEnabled(false);
      expect(chart.zoomable, entry.id).toBe(false);
      expect(zoomInBtn.disabled, entry.id).toBe(true);
      expect(zoomOutBtn.disabled, entry.id).toBe(true);
      expect(resetBtn.disabled, entry.id).toBe(true);

      // Disabled controls and wheel gestures leave the view unchanged.
      zoomInBtn.click();
      zoomOutBtn.click();
      resetBtn.click();
      chart.zoomIn();
      chart.zoomOut();
      chart.resetZoom();
      const svg = chart.shadowRoot!.querySelector<SVGSVGElement>(
        '.mc-chart-svg'
      )!;
      const wheelEvent = Object.assign(
        new MouseEvent('wheel', {
          clientX: 120,
          clientY: 120,
          cancelable: true
        }),
        { deltaY: -20, deltaMode: WheelEvent.DOM_DELTA_LINE }
      );
      expect(svg.dispatchEvent(wheelEvent), entry.id).toBe(true);
      expect(viewport.getAttribute('transform'), entry.id).toBe(
        zoomedTransform
      );

      chart.zoomable = true;
      expect(chart.zoomable, entry.id).toBe(true);
      expect(zoomInBtn.disabled, entry.id).toBe(false);

      // Reset works again once zoom is re-enabled.
      resetBtn.click();
      expect(viewport.getAttribute('transform'), entry.id).toBe(
        'translate(0, 0) scale(1)'
      );

      chart.remove();
    }
  }, 20000);

  it('prevents brush and slider zoom gestures from changing the view when zoom is disabled', async () => {
    await registerModernCharts({ features: { zoom: true } });
    const line = document.createElement('mc-line-chart') as MCBaseChart<any>;
    line.config = {
      width: 500,
      height: 300,
      animate: false,
      data: SAMPLE_LINE_DATA,
      view: {
        zoomable: true,
        pannable: false,
        brush: true,
        slider: true,
        showControls: true
      }
    };
    document.body.appendChild(line);

    const svg = line.shadowRoot!.querySelector<SVGSVGElement>('.mc-chart-svg')!;
    const viewport = line.shadowRoot!.querySelector<SVGGElement>(
      '.mc-chart-viewport'
    )!;

    line.viewConfig = {
      zoomable: true,
      pannable: false,
      brush: true,
      slider: true,
      showControls: true
    };
    const slider = line.shadowRoot!.querySelector<HTMLElement>(
      '.mc-view-slider'
    )!;
    const sliderWindow = slider.querySelector<HTMLElement>(
      '.mc-view-slider-window'
    )!;

    // Start an active brush drag, then toggle zoom off mid-gesture to verify cleanup
    svg.dispatchEvent(
      new PointerEvent('pointerdown', { button: 0, clientX: 60, clientY: 60 })
    );
    svg.dispatchEvent(
      new PointerEvent('pointermove', { clientX: 160, clientY: 140 })
    );
    expect(svg.querySelector('.mc-view-brush')).not.toBeNull();

    // Disable zoom via toggleZoom(false)
    line.toggleZoom(false);
    expect(line.zoomable).toBe(false);
    expect(slider.getAttribute('aria-disabled')).toBe('true');

    // Attempt brush drag while zoom is disabled
    svg.dispatchEvent(
      new PointerEvent('pointerdown', { button: 0, clientX: 80, clientY: 80 })
    );
    svg.dispatchEvent(
      new PointerEvent('pointermove', { clientX: 240, clientY: 180 })
    );
    expect(svg.querySelector('.mc-view-brush')).toBeNull();
    svg.dispatchEvent(
      new PointerEvent('pointerup', { clientX: 240, clientY: 180 })
    );
    expect(viewport.hasAttribute('transform')).toBe(false);

    // Attempt slider drag while zoom is disabled
    sliderWindow.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, clientX: 100 })
    );
    slider.dispatchEvent(
      new PointerEvent('pointermove', { bubbles: true, clientX: 220 })
    );
    slider.dispatchEvent(
      new PointerEvent('pointerup', { bubbles: true, clientX: 220 })
    );
    expect(viewport.hasAttribute('transform')).toBe(false);

    line.setZoomEnabled(true);
    expect(line.zoomable).toBe(true);
  });
});
