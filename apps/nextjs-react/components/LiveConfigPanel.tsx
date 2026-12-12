'use client';

import { useEffect, useState } from 'react';

/** Minimal typed view of the custom-element properties used by this demo. */
interface ChartElement extends HTMLElement {
  config?: unknown;
}

interface LiveConfigPanelProps {
  chartId: string;
  initialConfig: string;
}

export function LiveConfigPanel({ chartId, initialConfig }: LiveConfigPanelProps) {
  const [configText, setConfigText] = useState(initialConfig);
  const [status, setStatus] = useState('Waiting for the client bundle to bootstrap…');
  const [hasError, setHasError] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      // Load the library client-side only: the dynamic import keeps the DOM
      // touching code out of the server render, so SSR stays safe. Once the
      // elements are registered, the server-rendered host upgrades itself
      // from its declarative config attribute.
      const { registerModernCharts } = await import('modern-charts');
      if (cancelled) return;
      await registerModernCharts();
      if (cancelled) return;
      setReady(true);
      setStatus('Hydrated — server-rendered chart upgraded; edits below override live.');
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      const chart = document.getElementById(chartId) as ChartElement | null;
      if (!chart) return;
      try {
        chart.config = JSON.parse(configText);
        setStatus('Live — the chart updates as you type.');
        setHasError(false);
      } catch (err) {
        setStatus('Config error: ' + (err as Error).message);
        setHasError(true);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [configText, chartId, ready]);

  return (
    <aside className="panel">
      <label htmlFor={`${chartId}-config`}>Live config (JSON)</label>
      <textarea
        id={`${chartId}-config`}
        spellCheck={false}
        value={configText}
        onChange={(event) => setConfigText(event.target.value)}
      />
      <p className={hasError ? 'status error' : 'status'}>{status}</p>
    </aside>
  );
}
