import type {
  ChartRenderContext,
  MCBaseChart,
  ThemeModePreference
} from '../../../src/index';
import { guideCallback } from './callback-source';
import { createLiveConfigEditor } from './shared';

export function renderD3Guide(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  const mounted: MCBaseChart<any>[] = [];

  const introCard = document.createElement('section');
  introCard.className = 'panel-card guide-section';
  introCard.innerHTML = `
    <h2 class="panel-title">Direct Access to D3 via <code>ctx.d3</code></h2>
    <p class="guide-prose">
      <code>modern-charts</code> bundles <strong>D3 v7 (<code>d3 ^7.9.0</code>)</strong> — see the
      <a href="https://d3js.org/api" target="_blank" rel="noopener noreferrer">official D3 API Reference</a> —
      and exposes a curated chart-focused <code>ctx.d3</code> namespace on every custom layer and built-in layer extension
      (selections, shapes &amp; curves, scales, hierarchies, statistics/arrays, and <code>d3.format</code>), alongside
      the chart’s computed <code>ctx.xScale</code>, <code>ctx.yScale</code>, <code>ctx.colorScale</code>,
      <code>ctx.layerGroup</code>, and tooltip helpers (<code>ctx.showTooltip</code> / <code>ctx.hideTooltip</code>).
      If a custom layer needs additional D3 modules such as <code>d3-geo</code> or <code>d3-force</code>, call
      <code>registerChartD3(d3)</code> with the full <code>d3</code> package.
      Edit the live <code>chart.config</code> editors below to watch the D3 overlays recompute immediately from your updated data.
    </p>
  `;
  container.appendChild(introCard);

  // Example 1: D3 Area Confidence Band + Linear Trendline
  const ex1 = document.createElement('section');
  ex1.className = 'panel-card guide-section';
  ex1.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">Example 1: D3 Confidence Ribbon &amp; Interactive Mean Overlay</h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          Uses <code>ctx.d3.area()</code>, <code>ctx.d3.curveMonotoneX</code>, <code>ctx.d3.select(ctx.layerGroup)</code>,
          and <code>ctx.d3.format('.1f')</code> to draw a dynamic confidence interval &amp; OLS trendline around the primary series.
        </p>
      </div>
      <div class="guide-controls-row">
        <label for="d3-band-slider" style="font-size:0.82rem;color:var(--text-muted);font-weight:600;">
          Confidence Band: <strong id="d3-band-val">±15%</strong>
        </label>
        <input type="range" id="d3-band-slider" min="5" max="30" step="1" value="15" />
      </div>
    </div>
    <div class="guide-example-grid">
      <div class="guide-chart-stage" id="guide-d3-chart-1"></div>
      <div id="guide-d3-code-1"></div>
    </div>
  `;
  container.appendChild(ex1);

  const forecastData = [
    {
      id: 'Forecast Demand',
      data: [
        { x: 'W1', y: 64 },
        { x: 'W2', y: 78 },
        { x: 'W3', y: 72 },
        { x: 'W4', y: 95 },
        { x: 'W5', y: 108 },
        { x: 'W6', y: 102 },
        { x: 'W7', y: 124 }
      ]
    }
  ];

  let bandPct = 15;
  const confidenceLayer = {
    name: 'd3-confidence-band',
    render: guideCallback(function renderConfidenceBand(ctx: ChartRenderContext<typeof forecastData>) {
      const { d3, xScale, yScale, layerGroup } = ctx;
      const pts = ctx.data?.[0]?.data ?? [];
      if (!pts.length || !xScale || !yScale) return;

      const pct = (ctx.config as { confidenceBandPct?: number }).confidenceBandPct ?? 15;
      const ratio = pct / 100;
      const root = d3.select(layerGroup);

      // 1. D3 area generator for upper/lower confidence envelope
      const ribbon = d3
        .area<{ x: string; y: number }>()
        .x((d) => xScale(d.x))
        .y0((d) => yScale(Number(d.y) * (1 - ratio)))
        .y1((d) => yScale(Number(d.y) * (1 + ratio)))
        .curve(d3.curveMonotoneX);

      root
        .append('path')
        .datum(pts)
        .attr('d', ribbon)
        .attr('fill', '#06b6d4')
        .attr('fill-opacity', 0.2)
        .attr('stroke', '#06b6d4')
        .attr('stroke-opacity', 0.45)
        .attr('stroke-dasharray', '3 3')
        .style('cursor', 'pointer')
        .on('pointermove', (event: PointerEvent) => {
          const mean = d3.mean(pts, (d) => Number(d.y)) ?? 0;
          ctx.showTooltip(
            `<strong>D3 Confidence Band (±${pct}%)</strong><br/>Series Mean: ${d3.format('.1f')(mean)}`,
            event.clientX,
            event.clientY
          );
        })
        .on('pointerleave', () => ctx.hideTooltip());

      // 2. D3 linear trendline from first to last least-squares estimate
      const n = pts.length;
      const meanX = (n - 1) / 2;
      const meanY = d3.mean(pts, (d) => Number(d.y)) ?? 0;
      let num = 0;
      let den = 0;
      pts.forEach((p, i) => {
        num += (i - meanX) * (Number(p.y) - meanY);
        den += (i - meanX) ** 2;
      });
      const slope = den ? num / den : 0;
      const intercept = meanY - slope * meanX;

      const trendLine = d3
        .line<{ x: string; y: number }>()
        .x((d) => xScale(d.x))
        .y((_, i) => yScale(intercept + slope * i));

      root
        .append('path')
        .datum(pts)
        .attr('d', trendLine)
        .attr('fill', 'none')
        .attr('stroke', '#f59e0b')
        .attr('stroke-width', 2)
        .attr('stroke-dasharray', '6 4')
        .attr('pointer-events', 'none');
    })
  };

  const d3Chart1 = document.createElement('mc-line-chart') as MCBaseChart<any>;
  ex1.querySelector('#guide-d3-chart-1')!.appendChild(d3Chart1);
  mounted.push(d3Chart1);

  const slider = ex1.querySelector('#d3-band-slider') as HTMLInputElement;
  const sliderVal = ex1.querySelector('#d3-band-val') as HTMLElement;

  const getConfidenceBandTitle = () => `Demand Forecast with D3 ±${bandPct}% Ribbon & OLS Trend`;
  const buildD3Chart1Config = () => ({
    confidenceBandPct: bandPct,
    title: getConfidenceBandTitle(),
    palette: 'bootstrap',
    curve: 'monotoneX',
    yScale: { type: 'linear', min: 30, max: 175 },
    data: forecastData,
    layers: ['grid', confidenceLayer, 'axes', 'lines', 'points', 'legends']
  });
  let activeD3Config: Record<string, any> = buildD3Chart1Config();

  const applyD3Chart1 = (cfg: Record<string, any>) => {
    const { confidenceBandPct } = cfg;
    if (typeof confidenceBandPct === 'number' && Number.isFinite(confidenceBandPct)) {
      bandPct = Math.max(1, Math.min(50, confidenceBandPct));
      slider.value = String(Math.max(5, Math.min(30, bandPct)));
      sliderVal.textContent = `±${bandPct}%`;
    }
    activeD3Config = { ...cfg, confidenceBandPct: bandPct };
    d3Chart1.setConfig({
      autoSize: true,
      themeMode,
      enableArea: false,
      margin: { top: 44, right: 24, bottom: 60, left: 52 },
      ...activeD3Config
    });
  };

  applyD3Chart1(activeD3Config);

  const editor1 = createLiveConfigEditor({
    title: 'D3 Confidence Ribbon & Trend Config (Live)',
    initialConfig: activeD3Config,
    layerRegistry: { 'd3-confidence-band': confidenceLayer },
    hint: 'Edit confidenceBandPct, data points, curve, or yScale — the D3 ribbon & OLS trendline recompute live.',
    onConfigChange: (nextCfg) => {
      applyD3Chart1(nextCfg);
    },
    onReset: () => {
      bandPct = 15;
      const resetCfg = buildD3Chart1Config();
      applyD3Chart1(resetCfg);
      editor1.syncConfig(resetCfg);
    }
  });
  ex1.querySelector('#guide-d3-code-1')!.appendChild(editor1.element);

  slider.addEventListener('input', () => {
    const previousTitle = getConfidenceBandTitle();
    bandPct = Number(slider.value);
    const nextCfg = {
      ...activeD3Config,
      confidenceBandPct: bandPct,
      title: activeD3Config.title === previousTitle ? getConfidenceBandTitle() : activeD3Config.title
    };
    applyD3Chart1(nextCfg);
    editor1.syncConfig(nextCfg);
  });

  // Example 2: D3 Statistical IQR Box + Centroid Crosshair on <mc-scatter-chart>
  const ex2 = document.createElement('section');
  ex2.className = 'panel-card guide-section';
  ex2.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">Example 2: D3 Statistical IQR Box &amp; Centroid on Scatter Chart</h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          Uses <code>ctx.d3.quantile()</code> and <code>ctx.d3.mean()</code> across all scatter points to render an
          interquartile range (25th–75th percentile) bounding box and centroid crosshair directly in SVG.
          Add or modify scatter coordinates in the editor to watch the IQR box shift live.
        </p>
      </div>
    </div>
    <div class="guide-example-grid">
      <div class="guide-chart-stage" id="guide-d3-chart-2"></div>
      <div id="guide-d3-code-2"></div>
    </div>
  `;
  container.appendChild(ex2);

  const scatterData = [
    {
      id: 'Cluster A',
      data: [
        { x: 24, y: 42, size: 12 },
        { x: 31, y: 55, size: 16 },
        { x: 39, y: 61, size: 14 },
        { x: 46, y: 52, size: 18 },
        { x: 52, y: 69, size: 20 },
        { x: 64, y: 74, size: 15 }
      ]
    },
    {
      id: 'Cluster B',
      data: [
        { x: 42, y: 38, size: 11 },
        { x: 58, y: 49, size: 14 },
        { x: 71, y: 63, size: 19 },
        { x: 79, y: 81, size: 22 },
        { x: 86, y: 77, size: 16 }
      ]
    }
  ];

  const d3QuartileLayer = {
    name: 'd3-iqr-box',
    render: guideCallback(function renderQuartileBox(ctx: ChartRenderContext<typeof scatterData>) {
      const { d3, xScale, yScale, layerGroup } = ctx;
      const allPts = (ctx.data ?? []).flatMap((s) => s.data ?? []);
      if (allPts.length < 4 || !xScale || !yScale) return;

      const xs = allPts.map((p) => Number(p.x)).sort(d3.ascending);
      const ys = allPts.map((p) => Number(p.y)).sort(d3.ascending);

      const q1x = d3.quantile(xs, 0.25) ?? xs[0];
      const q3x = d3.quantile(xs, 0.75) ?? xs[xs.length - 1];
      const q1y = d3.quantile(ys, 0.25) ?? ys[0];
      const q3y = d3.quantile(ys, 0.75) ?? ys[ys.length - 1];
      const mx = d3.mean(xs) ?? 0;
      const my = d3.mean(ys) ?? 0;

      const root = d3.select(layerGroup);

      // IQR shaded region
      root
        .append('rect')
        .attr('x', xScale(q1x))
        .attr('y', yScale(q3y))
        .attr('width', Math.max(0, xScale(q3x) - xScale(q1x)))
        .attr('height', Math.max(0, yScale(q1y) - yScale(q3y)))
        .attr('rx', 6)
        .attr('fill', '#a855f7')
        .attr('fill-opacity', 0.14)
        .attr('stroke', '#a855f7')
        .attr('stroke-width', 1.5)
        .attr('stroke-dasharray', '5 3')
        .attr('pointer-events', 'none');

      // Centroid crosshair
      const cx = xScale(mx);
      const cy = yScale(my);
      root
        .append('line')
        .attr('x1', cx - 10)
        .attr('x2', cx + 10)
        .attr('y1', cy)
        .attr('y2', cy)
        .attr('stroke', '#ec4899')
        .attr('stroke-width', 2)
        .attr('pointer-events', 'none');
      root
        .append('line')
        .attr('x1', cx)
        .attr('x2', cx)
        .attr('y1', cy - 10)
        .attr('y2', cy + 10)
        .attr('stroke', '#ec4899')
        .attr('stroke-width', 2)
        .attr('pointer-events', 'none');

      ctx.renderLabel(layerGroup, {
        text: `IQR Box • Mean (${mx.toFixed(0)}, ${my.toFixed(0)})`,
        x: xScale(q1x) + 6,
        y: yScale(q3y) - 8,
        type: 'custom',
        anchor: 'start',
        fontSize: 11,
        fontWeight: 700,
        color: '#c084fc'
      });
    })
  };

  const d3Chart2 = document.createElement('mc-scatter-chart') as MCBaseChart<any>;
  ex2.querySelector('#guide-d3-chart-2')!.appendChild(d3Chart2);
  mounted.push(d3Chart2);

  const initialD3Cfg2 = {
    title: 'Scatter Clusters with D3 Quantile IQR Box',
    palette: 'antd',
    xTitle: 'Latency (ms)',
    yTitle: 'Throughput (req/s)',
    xScale: { type: 'linear', min: 10, max: 100 },
    yScale: { type: 'linear', min: 20, max: 100 },
    data: scatterData,
    layers: ['grid', d3QuartileLayer, 'axes', 'points', 'legends']
  };

  const applyD3Chart2 = (cfg: Record<string, any>) => {
    d3Chart2.setConfig({
      autoSize: true,
      themeMode,
      margin: { top: 44, right: 24, bottom: 64, left: 54 },
      ...cfg
    });
  };
  applyD3Chart2(initialD3Cfg2);

  const editor2 = createLiveConfigEditor({
    title: 'D3 Statistical IQR Scatter Config (Live)',
    initialConfig: initialD3Cfg2,
    layerRegistry: { 'd3-iqr-box': d3QuartileLayer },
    hint: 'Edit Cluster A/B points, xScale, or yScale — the D3 quantile IQR box & centroid update live.',
    onConfigChange: (nextCfg) => {
      applyD3Chart2(nextCfg);
    }
  });
  ex2.querySelector('#guide-d3-code-2')!.appendChild(editor2.element);

  return mounted;
}
