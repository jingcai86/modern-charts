'use client';

import { useEffect, useRef, useState } from 'react';

/** Minimal typed view of the custom-element properties used by this demo. */
interface ChartElement extends HTMLElement {
  config?: unknown;
}

const INITIAL_CONFIG = `{
  "title": "Energy flows",
  "nodeWidth": 18,
  "nodePadding": 24,
  "data": {
    "nodes": [
      { "id": "Solar", "name": "Solar" },
      { "id": "Wind", "name": "Wind" },
      { "id": "Gas", "name": "Gas" },
      { "id": "Grid", "name": "Grid" },
      { "id": "Homes", "name": "Homes" },
      { "id": "Industry", "name": "Industry" }
    ],
    "links": [
      { "source": "Solar", "target": "Grid", "value": 34 },
      { "source": "Wind", "target": "Grid", "value": 28 },
      { "source": "Gas", "target": "Grid", "value": 18 },
      { "source": "Grid", "target": "Homes", "value": 52 },
      { "source": "Grid", "target": "Industry", "value": 28 }
    ]
  }
}`;

export function ChartsDemo() {
  const chartRef = useRef<ChartElement>(null);
  const [configText, setConfigText] = useState(INITIAL_CONFIG);
  const [status, setStatus] = useState('Live — the chart updates as you type.');
  const [hasError, setHasError] = useState(false);

  const apply = (text: string) => {
    const chart = chartRef.current;
    if (!chart) return;
    try {
      chart.config = JSON.parse(text);
      setStatus('Live — the chart updates as you type.');
      setHasError(false);
    } catch (err) {
      setStatus('Config error: ' + (err as Error).message);
      setHasError(true);
    }
  };

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      // Load the library client-side only: the dynamic import keeps the DOM
      // touching code out of the server render, so SSR stays safe.
      const { registerModernCharts } = await import('modern-charts');
      if (cancelled) return;
      await registerModernCharts();
      if (cancelled) return;
      apply(INITIAL_CONFIG);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => apply(configText), 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configText]);

  return (
    <main>
      <section className="stage">
        <h2>Sankey chart</h2>
        <div className="chart-box">
          <mc-sankey-chart ref={chartRef} />
        </div>
      </section>

      <aside className="panel">
        <h2>Live config (JSON)</h2>
        <textarea
          spellCheck={false}
          value={configText}
          onChange={(event) => setConfigText(event.target.value)}
        />
        <p className={hasError ? 'status error' : 'status'}>{status}</p>
      </aside>
    </main>
  );
}
