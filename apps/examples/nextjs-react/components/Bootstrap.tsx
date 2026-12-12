'use client';

import { useEffect } from 'react';

/**
 * Client-side bootstrap: dynamically imports the library so the server-rendered
 * `<mc-sankey-chart>` host upgrades after hydration. The import stays inside
 * `useEffect` so DOM-touching code never runs during the server render.
 */
export function Bootstrap() {
  useEffect(() => {
    void import('modern-charts');
  }, []);
  return null;
}
