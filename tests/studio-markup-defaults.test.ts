import { describe, expect, it } from 'vitest';
import {
  findChartConfigBlock,
  formatConfigAsJsObject,
  generateWebComponentHtmlSnippet,
  parseConfigObjectLiteral
} from '../apps/studio/utils/code-sync';
import type { ChartCatalogEntry } from '../apps/studio/catalog';
import type { ChartConfig } from '../src/index';

const DEFAULTS = { animate: true } as const;

const barEntry = {
  id: 'bar',
  tagName: 'mc-bar-chart',
  title: 'Bar Chart',
  defaultLayers: ['grid', 'axes', 'bars']
} as unknown as ChartCatalogEntry;

describe('Studio markup default annotations', () => {
  it('annotates top-level values equal to the mapped library default, comma before the comment', () => {
    const out = formatConfigAsJsObject(
      { animate: true, title: 'Sales', data: [1, 2] },
      0,
      undefined,
      DEFAULTS
    );
    expect(out).toContain('animate: true, // default');
    expect(out).toContain("title: 'Sales',");
    expect(out).not.toContain("title: 'Sales', // default");
  });

  it('does not annotate non-default values or nested keys', () => {
    const outFalse = formatConfigAsJsObject({ animate: false }, 0, undefined, DEFAULTS);
    expect(outFalse).not.toContain('// default');

    const nested = formatConfigAsJsObject(
      { animation: { enabled: true }, animate: true },
      0,
      undefined,
      { enabled: true }
    );
    // Only root-level `animate` is annotated; nested `enabled` and non-mapped keys are not.
    expect(nested).not.toContain('enabled: true // default');
    expect(nested).not.toContain('animate: true // default');
    expect(nested).toContain('enabled: true');
  });

  it('generated snippets carry the annotation note and annotate the default animate value', () => {
    const config: ChartConfig<any> = {
      animate: true,
      title: 'Quarterly Revenue',
      indexBy: 'quarter',
      keys: ['Cloud'],
      data: [{ quarter: 'Q1', Cloud: 12 }]
    };
    const snippet = generateWebComponentHtmlSnippet(
      barEntry,
      config,
      'system',
      "import { registerBarChart } from 'modern-charts';"
    );
    expect(snippet).toContain('restate a library default');
    expect(snippet).toContain('animate: true, // default');
  });

  it('annotated snippets still round-trip through the live editor parsers', () => {
    const snippet = generateWebComponentHtmlSnippet(
      barEntry,
      { animate: true, title: 'Sales', data: [{ a: 1 }] },
      'system',
      "import { registerBarChart } from 'modern-charts';"
    );
    const block = findChartConfigBlock(snippet);
    expect(block).not.toBeNull();
    const parsed = parseConfigObjectLiteral(block!.literal);
    expect(parsed.animate).toBe(true);
    expect(parsed.title).toBe('Sales');
    // The comment must not leak a stray key or swallow the trailing comma.
    expect(Object.keys(parsed).sort()).toEqual(['animate', 'data', 'title']);
  });
});