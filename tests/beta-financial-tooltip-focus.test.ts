import { beforeEach, describe, expect, it } from 'vitest';
import {
  configureChartFeatures,
  registerModernCharts,
  type MCBaseChart,
  type TooltipPayload
} from '../src/index';

registerModernCharts();

const candlestickData = [
  { date: 'Session', open: 100, high: 112, low: 96, close: 108 }
];
const boxplotData = [
  { category: 'Service', min: 10, q1: 20, median: 28, q3: 35, max: 51, outliers: [58] }
];

describe('Financial chart hover tooltips and focus isolation (Issue #294)', () => {
  beforeEach(() => {
    document.body.replaceChildren();
    void configureChartFeatures({ tooltip: true });
  });

  it.each([
    ['candlestick', '.mc-candlestick-item', candlestickData, ['open', 'high', 'low', 'close']],
    ['boxplot', '.mc-boxplot-item', boxplotData, ['max', 'q3', 'median', 'q1', 'min', 'iqr', 'outliers']],
    ['boxplot', '.mc-boxplot-outlier', boxplotData, ['value', 'median', 'whisker']]
  ] as const)('shows the rich %s tooltip on hover without invoking a tooltip on focus for %s', (id, selector, data, keys) => {
    const chart = document.createElement(`mc-${id}-chart`) as MCBaseChart;
    document.body.append(chart);
    chart.config = {
      data,
      width: 640,
      height: 360,
      animate: false,
      tooltip: { position: 'follow' }
    };

    const payloads: TooltipPayload[] = [];
    const focusEvents: CustomEvent[] = [];
    chart.addEventListener('mc-tooltip-show', (event) => {
      payloads.push((event as CustomEvent<TooltipPayload>).detail);
    });
    chart.addEventListener('mc-aria-focus', (event) => {
      focusEvents.push(event as CustomEvent);
    });
    const item = chart.shadowRoot!.querySelector<SVGElement>(selector)!;
    item.dispatchEvent(new MouseEvent('mouseenter'));
    const tooltip = chart.getTooltipElement()!;
    expect(tooltip.hidden).toBe(false);
    expect(payloads).toHaveLength(1);
    expect(payloads[0].items?.map((row) => row.id)).toEqual(keys);

    // Clicking/focusing while hovered must NOT replace the hover tooltip
    item.dispatchEvent(new FocusEvent('focus'));
    expect(focusEvents).toHaveLength(1);
    expect(payloads).toHaveLength(1);
    expect(tooltip.getAttribute('data-trigger-source')).toBe('pointer');

    // Leaving hides the hover tooltip; focusing again alone does NOT open a tooltip
    item.dispatchEvent(new MouseEvent('mouseleave'));
    expect(tooltip.hidden).toBe(true);
    item.dispatchEvent(new FocusEvent('focus'));
    expect(focusEvents).toHaveLength(2);
    expect(payloads).toHaveLength(1);
    expect(tooltip.hidden).toBe(true);
  });
});
