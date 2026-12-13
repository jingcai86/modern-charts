import { afterEach, describe, expect, it } from 'vitest';
import {
  configureChartFeatures,
  configureI18n,
  registerModernCharts,
  type MCBaseChart,
  type TooltipPayload
} from '../src/index';

registerModernCharts();

function createChart(type: 'candlestick' | 'boxplot', data: object[]): MCBaseChart {
  const chart = document.createElement(`mc-${type}-chart`) as MCBaseChart;
  document.body.append(chart);
  chart.config = { data, width: 640, height: 360, animate: false };
  return chart;
}

function showTooltip(chart: MCBaseChart, item: Element, event: Event): TooltipPayload {
  const payloads: TooltipPayload[] = [];
  chart.addEventListener('mc-tooltip-show', (shown) => {
    payloads.push((shown as CustomEvent<TooltipPayload>).detail);
  }, { once: true });
  item.dispatchEvent(event);
  expect(payloads).toHaveLength(1);
  return payloads[0];
}

describe('Financial chart localization', () => {
  afterEach(() => {
    document.body.replaceChildren();
    configureI18n({});
  });

  it('updates OHLC tooltips, legend entries and accessible summaries when the locale changes', async () => {
    await configureChartFeatures({ tooltip: true });
    const chart = createChart('candlestick', [
      { date: 'Session', open: 100.5, high: 110.5, low: 90.5, close: 105.5 }
    ]);

    configureI18n({
      locale: 'de-DE',
      messages: {
        candlestickOpen: 'Eröffnung',
        candlestickHigh: 'Hoch',
        candlestickLow: 'Tief',
        candlestickClose: 'Schluss',
        candlestickUp: 'Gestiegen (Schluss ≥ Eröffnung)',
        candlestickDown: 'Gefallen (Schluss < Eröffnung)',
        ariaCandlestick: '{{label}}: Eröffnung {{open}}, Hoch {{high}}, Tief {{low}}, Schluss {{close}}'
      }
    });

    const candle = chart.shadowRoot!.querySelector('.mc-candlestick-item')!;
    expect(candle.getAttribute('aria-label')).toBe('Session: Eröffnung 100,5, Hoch 110,5, Tief 90,5, Schluss 105,5');
    const legends = [...chart.shadowRoot!.querySelectorAll('.mc-legend-item')];
    expect(legends.map((legend) => legend.textContent)).toEqual([
      'Gestiegen (Schluss ≥ Eröffnung)',
      'Gefallen (Schluss < Eröffnung)'
    ]);

    const tooltip = showTooltip(chart, candle, new MouseEvent('mouseenter'));
    expect(tooltip.items?.map((row) => row.label)).toEqual(['Eröffnung', 'Hoch', 'Tief', 'Schluss']);
    expect(tooltip.items?.[0].formattedValue).toBe('100,5');
    candle.dispatchEvent(new MouseEvent('mouseleave'));
    candle.dispatchEvent(new FocusEvent('focus'));
    expect(chart.getTooltipElement()?.hidden).toBe(true);
  });

  it('keeps unchanged prices in the legend swatch that uses their fill color', () => {
    const chart = createChart('candlestick', [
      { date: 'Doji', open: 100, high: 110, low: 90, close: 100 }
    ]);
    const upColor = '#16a34a';
    const downColor = '#dc2626';
    const neutralColor = '#64748b';
    chart.setConfig({ upColor, downColor });

    const legend = () => Array.from(chart.shadowRoot!.querySelectorAll('.mc-legend-item'), (entry) => [
      entry.textContent,
      entry.querySelector('.mc-legend-swatch')?.getAttribute('fill')
    ]);

    expect(legend()).toEqual([
      ['Up (Close ≥ Open)', upColor],
      ['Down (Close < Open)', downColor]
    ]);

    chart.setConfig({ neutralColor });
    expect(chart.shadowRoot!.querySelector('.mc-candlestick-body')?.getAttribute('fill')).toBe(neutralColor);
    expect(legend()).toEqual([
      ['Up (Close > Open)', upColor],
      ['Down (Close < Open)', downColor],
      ['Unchanged (Close = Open)', neutralColor]
    ]);

    chart.setConfig({ neutralColor: downColor });
    expect(legend()).toEqual([
      ['Up (Close > Open)', upColor],
      ['Down or unchanged (Close ≤ Open)', downColor]
    ]);
  });

  it('localizes distribution and outlier tooltips and summaries independently of their data', async () => {
    await configureChartFeatures({ tooltip: true });
    const chart = createChart('boxplot', [
      { category: 'Service', min: 10.5, q1: 20.5, median: 28.5, q3: 35.5, max: 51.5, outliers: [58, 6] }
    ]);
    configureI18n({
      locale: 'fr-FR',
      messages: {
        ariaBoxplotBox: '{{label}} : min. {{min}}, Q1 {{q1}}, médiane {{median}}, Q3 {{q3}}, max. {{max}}',
        ariaBoxplotOutlierCount: '{{summary}}, {{count}} valeurs aberrantes',
        boxplotMedian: 'Médiane ({{percent}})',
        boxplotIqrBadge: 'Écart interquartile : {{value}}',
        boxplotOutliers: 'Valeurs aberrantes',
        boxplotOutlierTitle: '{{label}} — Valeur aberrante',
        boxplotOutlierLabel: 'Valeur aberrante de {{label}}',
        boxplotAboveUpperWhisker: 'Au-dessus de la moustache supérieure',
        boxplotBelowLowerWhisker: 'Sous la moustache inférieure'
      }
    });

    const box = chart.shadowRoot!.querySelector('.mc-boxplot-item')!;
    expect(box.getAttribute('aria-label')).toBe(
      'Service : min. 10,5, Q1 20,5, médiane 28,5, Q3 35,5, max. 51,5, 2 valeurs aberrantes'
    );
    const boxTooltip = showTooltip(chart, box, new MouseEvent('mouseenter'));
    const half = new Intl.NumberFormat('fr-FR', { style: 'percent' }).format(0.5);
    expect(boxTooltip.items?.find((item) => item.id === 'median')?.label).toBe(`Médiane (${half})`);
    expect(boxTooltip.items?.find((item) => item.id === 'outliers')?.label).toBe('Valeurs aberrantes');
    expect(boxTooltip.badge).toBe('Écart interquartile : 15');
    box.dispatchEvent(new MouseEvent('mouseleave'));
    box.dispatchEvent(new FocusEvent('focus'));
    expect(chart.getTooltipElement()?.hidden).toBe(true);

    const [above, below] = chart.shadowRoot!.querySelectorAll('.mc-boxplot-outlier');
    expect(above.getAttribute('aria-label')).toContain('Valeur aberrante de Service');
    for (const [outlier, badge] of [
      [above, 'Au-dessus de la moustache supérieure'],
      [below, 'Sous la moustache inférieure']
    ] as const) {
      const tooltip = showTooltip(chart, outlier, new MouseEvent('mouseenter'));
      expect(tooltip).toMatchObject({
        title: 'Service — Valeur aberrante',
        badge,
        datum: { category: 'Service' }
      });
    }
  });
});
