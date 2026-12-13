import { describe, it, expect } from 'vitest';
// @ts-expect-error -- untyped ESM GitHub Actions script
import { computeLabelsForFiles } from '../.github/scripts/auto-label-pr.mjs';
// @ts-expect-error -- untyped ESM GitHub Actions script
import { syncAiContextSchema, verifyDemoHostingCoverage } from '../.github/scripts/sync-ai-context.mjs';
// @ts-expect-error -- untyped ESM GitHub Actions script
import { buildLighthouseMarkdown } from '../.github/scripts/post-lighthouse-comment.mjs';

describe('GitHub Actions Bot Automations', () => {
  it('computes accurate area and chart:<name> PR labels from changed file paths', () => {
    const files = [
      'src/charts/mc-bar-chart.ts',
      'src/charts/mc-heatmap-chart.ts',
      'src/charts/mc-circle-packing-chart.ts',
      'src/components/mc-legend.ts',
      'apps/studio/main.ts',
      'apps/context/charts.schema.json',
      '.github/workflows/ci.yml',
      'tests/bot-automations.test.ts',
    ];
    const labels = computeLabelsForFiles(files);
    expect(labels).toEqual([
      'ai-context',
      'chart:bar',
      'chart:circle-packing',
      'chart:heatmap',
      'ci',
      'core',
      'studio',
      'tests',
    ]);
  });

  it('verifies all 16 chart defaultLayers stay synchronized with apps/context/charts.schema.json', () => {
    const report = syncAiContextSchema({ writeChanges: false });
    expect(report.totalCharts).toBe(18);
    expect(report.inSync).toBe(true);
    expect(report.updatedCharts).toBe(0);
    expect(report.updatedChartIds).toEqual([]);
  });

  it('verifies demo apps and hosting routes stay covered by the AI context files', () => {
    const coverage = verifyDemoHostingCoverage();
    expect(coverage.inSync).toBe(true);
    expect(coverage.missing).toEqual([]);
  });

  it('parses inline LHCI manifest JSON and formats 0-100 Lighthouse scores', () => {
    const markdown = buildLighthouseMarkdown({
      LHCI_MANIFEST_PATH: JSON.stringify([
        {
          url: 'http://localhost:40793/index.html',
          isRepresentativeRun: true,
          summary: {
            performance: 0.62,
            accessibility: 0.93,
            'best-practices': 0.96,
            seo: 0.9
          }
        }
      ]),
      LHCI_LINKS: JSON.stringify({
        'http://localhost:40793/index.html':
          'https://storage.googleapis.com/lighthouse-infrastructure.appspot.com/reports/example.html'
      })
    });
    expect(markdown).toContain('🟠 **62** / 100');
    expect(markdown).toContain('🟢 **93** / 100');
    expect(markdown).toContain('🟢 **96** / 100');
    expect(markdown).toContain('🟢 **90** / 100');
    expect(markdown).toContain('| **Accessibility** | 🟢 **93** / 100 | `>= 85 · error` |');
    expect(markdown).toContain('| **Best Practices** | 🟢 **96** / 100 | `>= 85 · error` |');
    expect(markdown).toContain('View Full Lighthouse HTML Report');
  });

  it('formats multi-route LHCI manifests across Studio and demo routes', () => {
    const markdown = buildLighthouseMarkdown({
      LHCI_MANIFEST_PATH: JSON.stringify([
        {
          url: 'http://localhost:40793/',
          isRepresentativeRun: true,
          summary: { performance: 0.9, accessibility: 1, 'best-practices': 1, seo: 1 }
        },
        {
          url: 'http://localhost:40793/html/',
          isRepresentativeRun: true,
          summary: { performance: 0.95, accessibility: 0.98, 'best-practices': 1, seo: 0.9 }
        },
        {
          url: 'http://localhost:40793/angular/',
          isRepresentativeRun: true,
          summary: { performance: 0.88, accessibility: 1, 'best-practices': 1, seo: 0.9 }
        },
        {
          url: 'http://localhost:40793/next/',
          isRepresentativeRun: true,
          summary: { performance: 0.92, accessibility: 1, 'best-practices': 1, seo: 1 }
        }
      ]),
      LHCI_LINKS: JSON.stringify({
        'http://localhost:40793/': 'https://example.com/studio.html',
        'http://localhost:40793/html/': 'https://example.com/html.html',
        'http://localhost:40793/angular/': 'https://example.com/angular.html',
        'http://localhost:40793/next/': 'https://example.com/next.html'
      })
    });
    expect(markdown).toContain('Studio (`/`)');
    expect(markdown).toContain('HTML (`/html/`)');
    expect(markdown).toContain('Angular (`/angular/`)');
    expect(markdown).toContain('Next.js (`/next/`)');
    expect(markdown).toContain('[View](https://example.com/next.html)');
  });
});
