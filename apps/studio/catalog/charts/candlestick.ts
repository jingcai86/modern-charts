import { SAMPLE_CANDLESTICK_DATA } from '../../sample-data';
import type { ChartCatalogEntry } from '../types';

export const CANDLESTICK_CHART_ENTRY: ChartCatalogEntry = {
  id: 'candlestick',
  title: 'Candlestick OHLC Chart',
  tagName: 'mc-candlestick-chart',
  status: 'stable',
  summary:
    'Financial OHLC (open, high, low, close) candlestick chart showing period price movements with high-low wicks, open-close bodies, configurable bullish/bearish colors, hollow-up style, price markers, and all-four-value tooltips.',
  subComponents: [
    'mc-theme-layer',
    'mc-scale-layer',
    'mc-view-layer',
    'mc-animation-layer',
    'mc-aria-layer',
    'mc-marker-layer',
    'mc-label',
    'mc-candlestick-item'
  ],
  defaultLayers: ['grid', 'axes', 'candles', 'markers', 'legends'],
  supportsMarkers: true,
  supportsCartesianScales: true,
  supportsViewZoom: true,
  createDefaultConfig: (themeMode) => ({
    data: SAMPLE_CANDLESTICK_DATA,
    autoSize: true,
    title: 'Daily Price Action (OHLC)',
    xTitle: 'Session',
    yTitle: 'Price (USD)',
    upColor: themeMode === 'dark' ? '#22c55e' : '#16a34a',
    downColor: themeMode === 'dark' ? '#ef4444' : '#dc2626',
    hollowUp: false,
    wickWidth: 1.75,
    borderRadius: 2,
    padding: 0.32,
    themeMode,
    palette: 'shadcn',
    view: { zoomable: true, pannable: true, showControls: true, maxZoom: 8 },
    animate: true,
    motionConfig: 'default',
    ariaLabel: 'Daily OHLC price movement candlestick chart',
    isInteractive: true,
    isFocusable: true
  }),
  specificAttributes: [
    {
      configPath: 'upColor',
      attrName: 'up-color',
      category: 'Chart-Specific',
      control: 'color',
      description: 'Fill and wick color for bullish periods where close >= open.',
      defaultValue: '#16a34a'
    },
    {
      configPath: 'downColor',
      attrName: 'down-color',
      category: 'Chart-Specific',
      control: 'color',
      description: 'Fill and wick color for bearish periods where close < open.',
      defaultValue: '#dc2626'
    },
    {
      configPath: 'hollowUp',
      attrName: 'hollow-up',
      category: 'Chart-Specific',
      control: 'boolean',
      description:
        'Renders bullish candles with a hollow background fill and colored outline.',
      defaultValue: false
    },
    {
      configPath: 'wickWidth',
      attrName: 'wick-width',
      category: 'Chart-Specific',
      control: 'range',
      min: 0.75,
      max: 5,
      step: 0.25,
      description: 'Stroke width of the high-to-low shadow wicks in pixels.',
      defaultValue: 1.75
    },
    {
      configPath: 'borderRadius',
      attrName: 'border-radius',
      category: 'Chart-Specific',
      control: 'range',
      min: 0,
      max: 8,
      step: 1,
      description: 'Corner radius applied to each candle body rectangle.',
      defaultValue: 2
    },
    {
      configPath: 'padding',
      attrName: 'padding',
      category: 'Chart-Specific',
      control: 'range',
      min: 0.1,
      max: 0.75,
      step: 0.05,
      description: 'Band padding ratio between adjacent candlestick periods.',
      defaultValue: 0.32
    },
    {
      configPath: 'xTitle',
      attrName: 'x-title',
      category: 'Chart-Specific',
      control: 'text',
      description: 'Label title displayed along the horizontal time-period axis.',
      defaultValue: 'Session'
    },
    {
      configPath: 'yTitle',
      attrName: 'y-title',
      category: 'Chart-Specific',
      control: 'text',
      description: 'Label title displayed along the vertical price axis.',
      defaultValue: 'Price (USD)'
    }
  ]
};
