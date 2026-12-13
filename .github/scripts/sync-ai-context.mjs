#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

export function syncAiContextSchema({ writeChanges = true } = {}) {
  const schemaPath = resolve('apps/context/charts.schema.json');
  const schema = JSON.parse(readFileSync(schemaPath, 'utf8'));

  const updatedCharts = [];
  const chartStatuses = [];

  for (const chart of schema.charts ?? []) {
    const chartFile = resolve(`src/charts/${chart.tag}.ts`);
    const src = readFileSync(chartFile, 'utf8');

    const layersMatch = src.match(
      /get\s+defaultLayers\(\)\s*:\s*string\[\]\s*\{\s*return\s*\[([\s\S]*?)\];/
    );
    if (layersMatch) {
      const parsedLayers = Array.from(
        layersMatch[1].matchAll(/['"]([^'"]+)['"]/g),
        (m) => m[1]
      );
      if (
        parsedLayers.length > 0 &&
        JSON.stringify(chart.defaultLayers) !== JSON.stringify(parsedLayers)
      ) {
        chart.defaultLayers = parsedLayers;
        updatedCharts.push(chart.id);
      }
    }

    chartStatuses.push({
      id: chart.id,
      tag: chart.tag,
      layersCount: chart.defaultLayers?.length ?? 0
    });
  }

  if (writeChanges && updatedCharts.length > 0) {
    writeFileSync(schemaPath, `${JSON.stringify(schema, null, 2)}\n`);
  }

  const report = {
    totalCharts: chartStatuses.length,
    updatedCharts: updatedCharts.length,
    updatedChartIds: updatedCharts,
    inSync: true,
    charts: chartStatuses
  };

  if (writeChanges) {
    writeFileSync('ai-context-report.json', JSON.stringify(report, null, 2));
  }

  return report;
}

const DEMO_APPS = [
  'apps/examples/html',
  'apps/examples/angular',
  'apps/examples/nextjs-react'
];
const CONTEXT_FILES = [
  'apps/context/llms.txt',
  'apps/context/llms-full.txt',
  'apps/context/architecture.md'
];
const HOSTING_ROUTES = ['/html/', '/angular/', '/next/'];

/**
 * Guards the demos/hosting half of the AI context: the machine-readable
 * context files must keep referencing the shipped demo apps and hosting
 * routes, and the demo workspaces must still exist. Run by CI next to the
 * schema sync so drift fails the build instead of shipping stale context.
 */
export function verifyDemoHostingCoverage() {
  const missing = [];

  for (const file of CONTEXT_FILES) {
    const text = readFileSync(resolve(file), 'utf8');
    if (!text.includes('apps/examples')) {
      missing.push(`${file} does not reference apps/examples`);
    }
    for (const route of HOSTING_ROUTES) {
      if (!text.includes(route)) {
        missing.push(`${file} does not reference hosting route ${route}`);
      }
    }
  }

  for (const app of DEMO_APPS) {
    if (!existsSync(resolve(app))) {
      missing.push(`demo app directory missing: ${app}`);
    }
  }

  return { inSync: missing.length === 0, missing };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const report = syncAiContextSchema({ writeChanges: true });
  if (report.updatedCharts > 0) {
    console.log(
      `[sync-ai-context] Synchronized ${report.updatedCharts} chart definition(s) in apps/context/charts.schema.json.`
    );
  } else {
    console.log(
      `[sync-ai-context] All ${report.totalCharts} charts in apps/context/charts.schema.json are in sync.`
    );
  }

  const coverage = verifyDemoHostingCoverage();
  if (coverage.inSync) {
    console.log(
      '[sync-ai-context] Demo apps & hosting routes are covered by apps/context/llms.txt, llms-full.txt, and architecture.md.'
    );
  } else {
    console.error(
      `[sync-ai-context] Demo/hosting context drift detected:\n${coverage.missing.map((m) => `  - ${m}`).join('\n')}`
    );
    process.exitCode = 1;
  }
}
