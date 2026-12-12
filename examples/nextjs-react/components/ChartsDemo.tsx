'use client';

import { useEffect, useRef } from 'react';

/** Minimal typed view of the custom-element properties used by this demo. */
interface ChartElement extends HTMLElement {
  config?: Record<string, unknown>;
  data?: unknown;
}

const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'];

export function ChartsDemo() {
  const barRef = useRef<ChartElement>(null);
  const lineRef = useRef<ChartElement>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      // Load the library client-side only: the dynamic import keeps the DOM
      // touching code out of the server render, so SSR stays safe.
      const { registerModernCharts } = await import('modern-charts');
      if (cancelled) return;
      await registerModernCharts({ features: { zoom: true } });
      if (cancelled) return;

      if (barRef.current) {
        barRef.current.config = {
          title: 'Quarterly cloud vs edge revenue',
          indexBy: 'quarter',
          keys: ['Cloud', 'Edge'],
          legend: true,
          barMaxWidth: 34
        };
        barRef.current.data = [
          { quarter: 'Q1', Cloud: 132, Edge: 101 },
          { quarter: 'Q2', Cloud: 168, Edge: 118 },
          { quarter: 'Q3', Cloud: 184, Edge: 126 },
          { quarter: 'Q4', Cloud: 151, Edge: 140 }
        ];
      }

      const months = (fn: (i: number) => number) =>
        Array.from({ length: 24 }, (_, i) => ({ x: `m${i}`, y: fn(i) }));
      if (lineRef.current) {
        lineRef.current.config = {
          title: 'Monthly revenue vs costs',
          legend: true,
          animate: false,
          view: {
            enabled: true,
            zoomable: true,
            pannable: true,
            slider: true,
            showControls: true,
            start: 20,
            end: 80
          },
          data: [
            { id: 'revenue', data: months((i) => Math.round(124 + 11 * i + 20 * Math.sin(i / 2))) },
            { id: 'costs', data: months((i) => Math.round(96 + 4 * i + 8 * Math.cos(i / 3))) }
          ]
        };
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const randomize = () => {
    const bar = barRef.current;
    if (!bar) return;
    bar.data = QUARTERS.map((quarter) => ({
      quarter,
      Cloud: Math.round(100 + Math.random() * 120),
      Edge: Math.round(80 + Math.random() * 90)
    }));
  };

  return (
    <main>
      <section className="card">
        <h2>Bar chart — property API + live update</h2>
        <p>
          Config and data are assigned through refs after the client-side bootstrap;
          “Randomize data” swaps <code>chart.data</code> with a keyed morph transition.
        </p>
        <p>
          <button type="button" onClick={randomize}>
            Randomize data
          </button>
        </p>
        <div className="chart-box">
          <mc-bar-chart ref={barRef} />
        </div>
      </section>

      <section className="card">
        <h2>Line chart — client-side property API with zoom + slider</h2>
        <p>
          The library is dynamically imported inside <code>useEffect</code>, so the server
          render never touches the DOM; <code>view</code> enables zoom, pan, controls and
          the range slider.
        </p>
        <div className="chart-box">
          <mc-line-chart ref={lineRef} />
        </div>
      </section>
    </main>
  );
}
