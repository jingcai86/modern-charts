# `<mc-candlestick-chart>` — Candlestick OHLC Chart

- **Tag**: `<mc-candlestick-chart>`
- **Subpath Import**: `import 'modern-charts/candlestick';`
- **Class / Item Exports**: `MCCandlestickChart`, `MCCandlestickItem`, `computeCandlestickChartModel`, `registerCandlestickChart`
- **Default Layers**: `['grid', 'axes', 'candles', 'markers', 'legends']`
- **Supports Markers/Thresholds**: Yes (`markers` / `<mc-marker>`)
- **Supports Cartesian Scales**: Yes (`xScale` band, `yScale` linear/log)

## WebGL2 Rendering

Set `renderer: 'webgl'` to prefer WebGL2 or use `renderer: 'auto'` with `webglThreshold` to activate it for dense data. The chart falls back to SVG when WebGL2 is unavailable.

WebGL2 draws candle bodies and wicks. Axes and legends stay in SVG, and candles retain OHLC tooltips and selection.

All visible candles support pointer hit testing. Dense WebGL charts expose up to 100 candle targets for keyboard navigation.

## Data Schema (`CandlestickDatum[]`)

Array of OHLC period records. Each candle draws a body between `open` and `close` and a wick between `low` and `high`.

```ts
interface CandlestickDatum {
  date: string | number | Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}
```

## Chart-Specific Config Options & Attributes

| `chart.config` Key | HTML Attribute | Type | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `upColor` | `up-color` | `string` | `'#16a34a'` (`'#22c55e'` dark) | Fill and wick color when `close >= open` |
| `downColor` | `down-color` | `string` | `'#dc2626'` (`'#ef4444'` dark) | Fill and wick color when `close < open` |
| `upBorderColor` | `up-border-color` | `string` | `upColor` | Border and wick color for bullish candles |
| `downBorderColor` | `down-border-color` | `string` | `downColor` | Border and wick color for bearish candles |
| `neutralColor` | `neutral-color` | `string` | `upColor` | Color for doji candles where `open === close` |
| `hollowUp` | `hollow-up` | `boolean` | `false` | Render bullish candles hollow with colored outline |
| `candleWidth` | `candle-width` | `number` | Auto | Explicit candle body width in pixels |
| `wickWidth` | `wick-width` | `number` | `1.75` | High-low wick stroke width in pixels |
| `borderRadius` | `border-radius` | `number` | `2` | Candle body corner radius in pixels |
| `padding` | `padding` | `number` (`0.05`–`0.85`) | `0.32` | Band padding between adjacent periods |
| `indexBy` | `index-by` | `string` | `'date'` | Property key used for X-axis period labels |
| `xTitle` | `x-title` | `string` | `undefined` | X-axis title |
| `yTitle` | `y-title` | `string` | `undefined` | Y-axis title |

## Minimal Working Example

```html
<mc-candlestick-chart id="ohlc" style="width: 100%; height: 380px;"></mc-candlestick-chart>
<script type="module">
  import 'modern-charts/candlestick';

  document.getElementById('ohlc').config = {
    data: [
      { date: 'Jan 02', open: 142.0, high: 146.5, low: 140.2, close: 145.4 },
      { date: 'Jan 03', open: 145.4, high: 148.8, low: 143.9, close: 147.6 },
      { date: 'Jan 04', open: 147.6, high: 149.2, low: 144.0, close: 144.8 },
      { date: 'Jan 05', open: 144.8, high: 146.1, low: 141.5, close: 142.3 },
      { date: 'Jan 06', open: 142.3, high: 145.7, low: 140.8, close: 145.1 }
    ],
    upColor: '#16a34a',
    downColor: '#dc2626',
    title: 'Daily Price Action',
    yTitle: 'Price (USD)',
    ariaLabel: 'Daily OHLC price movement candlestick chart'
  };
</script>
```

## Common Pitfalls

- Each datum must provide finite numeric `open`, `high`, `low`, and `close` values.
- The Y scale automatically fits tightly around the `[min(low), max(high)]` range with 6% vertical padding rather than forcing zero; override via `min` / `max` or `yScale`.
- Tooltips always show all four OHLC values (`Open`, `High`, `Low`, `Close`) along with period change.
