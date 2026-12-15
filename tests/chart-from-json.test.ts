import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CHART_JSON_TYPES,
  renderChartFromJson,
  validateChartJsonConfig
} from '../src/core/chart-from-json';

const hosts: HTMLElement[] = [];

function host(): HTMLElement {
  const el = document.createElement('div');
  document.body.appendChild(el);
  hosts.push(el);
  return el;
}

afterEach(() => {
  while (hosts.length) {
    hosts.pop()!.remove();
  }
});

const BAR_ROWS = [
  { quarter: 'Q1', sales: 120 },
  { quarter: 'Q2', sales: 160 },
  { quarter: 'Q3', sales: 90 }
];

describe('validateChartJsonConfig', () => {
  it('accepts valid configs and rejects shape mismatches with specifics', () => {
    expect(validateChartJsonConfig('bar', { data: BAR_ROWS })).toBeNull();
    expect(validateChartJsonConfig('bar', { data: [] })).toMatch(/non-empty array/);
    expect(
      validateChartJsonConfig('sankey', {
        data: { nodes: [{ id: 'a' }], links: [{ source: 'a', target: 'ghost', value: 1 }] }
      })
    ).toMatch(/unknown node id/);
    expect(validateChartJsonConfig('scatter', { data: [{ x: 'Monday', y: 1 }] })).toMatch(
      /numeric "x"/
    );
    expect(validateChartJsonConfig('gauge', { data: { label: 'no value' } })).toMatch(
      /numeric "value"/
    );
    expect(
      validateChartJsonConfig('tree', { data: { name: 'root', children: [{ value: 2 }] } })
    ).toMatch(/string "name"/);
    expect(validateChartJsonConfig('pie', undefined)).toMatch(/requires "config.data"/);
  });

  it('covers every advertised type in CHART_JSON_TYPES', () => {
    expect(CHART_JSON_TYPES).toHaveLength(18);
    for (const type of CHART_JSON_TYPES) {
      expect(typeof validateChartJsonConfig(type, undefined)).toBe('string');
    }
  });
});

describe('validateChartJsonConfig per-type schemas', () => {
  it('accepts valid data for every type', () => {
    const valid: Record<string, any> = {
      bar: [{ q: 'Q1', sales: 120 }],
      radar: [{ q: 'Q1', sales: 120 }],
      line: [{ id: 's', data: [{ x: 'Mon', y: 1 }] }],
      scatter: [{ x: 1, y: 2 }],
      pie: [{ id: 'a', value: 10 }],
      funnel: [{ label: 'a', value: 10 }],
      heatmap: [{ id: 'g', data: [{ x: 'Mon', y: 3 }] }],
      'radial-bar': [{ id: 'g', data: [{ x: 'Mon', y: 3 }] }],
      sankey: {
        nodes: [{ id: 'a' }, { id: 'b' }],
        links: [{ source: 'a', target: 'b', value: 5 }]
      },
      tree: { name: 'root', children: [{ name: 'leaf', value: 3 }] },
      treemap: { name: 'root', children: [{ name: 'leaf', value: 3 }] },
      sunburst: { name: 'root', children: [{ name: 'leaf', value: 3 }] },
      'circle-packing': { name: 'root', value: 3 },
      gauge: { value: 42 },
      candlestick: [{ date: '2024-01-01', open: 1, high: 3, low: 0.5, close: 2 }],
      chord: { keys: ['a', 'b'], matrix: [[1, 2], [3, 4]] },
      boxplot: [{ category: 'A', min: 0, q1: 2, median: 4, q3: 6, max: 8 }],
      bump: [{ id: 's', data: [{ x: 'Mon', y: 1 }] }]
    };
    for (const type of CHART_JSON_TYPES) {
      expect(validateChartJsonConfig(type as any, { data: valid[type] })).toBeNull();
    }
  });

  it('rejects each type with its documented mismatch message', () => {
    expect(validateChartJsonConfig('bar', { data: [{ a: 'x' }] })).toMatch(
      /at least one numeric field/
    );
    expect(validateChartJsonConfig('radar', { data: 'not-rows' })).toMatch(
      /non-empty array of rows/
    );
    expect(validateChartJsonConfig('line', { data: [{ id: 's', data: [] }] })).toMatch(
      /series "s" is empty/
    );
    expect(
      validateChartJsonConfig('line', { data: [{ id: 's', data: [{ x: 'Mon', y: 'z' }] }] })
    ).toMatch(/numeric "y"/);
    expect(validateChartJsonConfig('line', { data: [{ nope: true }] })).toMatch(
      /\{ id, data: \[\{ x, y \}\] \} series or \{ x, y \} rows/
    );
    expect(validateChartJsonConfig('scatter', { data: [{ x: 1, y: 'z' }] })).toMatch(
      /numeric "y"/
    );
    expect(validateChartJsonConfig('scatter', { data: [{ x: 1, y: 2 }, { x: 'a', y: 3 }] })).toMatch(
      /numeric "x"/
    );
    expect(validateChartJsonConfig('pie', { data: [{ id: 'a' }] })).toMatch(/numeric "value"/);
    expect(validateChartJsonConfig('funnel', { data: [{ label: 'a', value: 'ten' }] })).toMatch(
      /numeric "value"/
    );
    expect(validateChartJsonConfig('heatmap', { data: [{ id: 'g' }] })).toMatch(
      /groups must be \{ id, data/
    );
    expect(
      validateChartJsonConfig('heatmap', { data: [{ id: 'g', data: [{ x: 'Mon' }] }] })
    ).toMatch(/cells must carry "x" and a numeric "y"/);
    expect(validateChartJsonConfig('radial-bar', { data: { nodes: [] } })).toMatch(
      /non-empty array of groups/
    );
    expect(
      validateChartJsonConfig('sankey', { data: { nodes: ['a'], links: [] } })
    ).toMatch(/nodes must be objects with string "id"/);
    expect(validateChartJsonConfig('sankey', { data: { nodes: [{ id: 'a' }] } })).toMatch(
      /carry a "links" array/
    );
    expect(
      validateChartJsonConfig('sankey', {
        data: { nodes: [{ id: 'a' }, { id: 'b' }], links: [{ source: 'a', target: 'b' }] }
      })
    ).toMatch(/links must carry string "source"/);
    expect(validateChartJsonConfig('sankey', { data: [{ nope: 1 }] })).toMatch(
      /\{ nodes, links \} object/
    );
    expect(
      validateChartJsonConfig('tree', { data: { name: 'root', children: 'nope' } })
    ).toMatch(/non-array "children"/);
    expect(
      validateChartJsonConfig('treemap', {
        data: { name: 'root', children: [{ name: 'leaf', value: 'three' }] }
      })
    ).toMatch(/non-numeric "value"/);
    expect(
      validateChartJsonConfig('sunburst', { data: { name: 'root', children: [{ value: 1 }] } })
    ).toMatch(/string "name"/);
    expect(validateChartJsonConfig('circle-packing', { data: 'flat' })).toMatch(
      /\{ name, children\? \} hierarchy object/
    );
    expect(validateChartJsonConfig('gauge', { data: 'nope' })).toMatch(/numeric "value"/);
    expect(
      validateChartJsonConfig('candlestick', {
        data: [{ date: '2024-01-01', open: 1, high: 3, low: 0.5 }]
      })
    ).toMatch(/date, open, high, low, and close/);
    expect(validateChartJsonConfig('candlestick', { data: [] })).toMatch(/non-empty array/);
    expect(
      validateChartJsonConfig('chord', { data: { keys: [1, 2], matrix: [[1]] } })
    ).toMatch(/keys must be an array of strings/);
    expect(
      validateChartJsonConfig('chord', { data: { keys: ['a'], matrix: [[1], [2, 'x']] } })
    ).toMatch(/numeric 2D array/);
    expect(validateChartJsonConfig('chord', { data: 'nope' })).toMatch(/\{ keys, matrix \} object/);
    expect(
      validateChartJsonConfig('chord', { data: { keys: ['a', 'b', 'c'], matrix: [[1, 2], [3, 4]] } })
    ).toMatch(/must be square: 3 keys but 2 matrix rows/);
    expect(
      validateChartJsonConfig('chord', { data: { keys: ['a', 'b'], matrix: [[1, 2, 3], [4, 5, 6]] } })
    ).toMatch(/row 0 has 3 entries but there are 2 keys/);
    expect(
      validateChartJsonConfig('chord', { data: { keys: ['a', 'b'], matrix: [[0, -5], [2, 0]] } })
    ).toMatch(/row 0 contains a negative value/);
    expect(validateChartJsonConfig('chord', { data: { keys: [], matrix: [] } })).toMatch(
      /requires at least one key/
    );
    expect(
      validateChartJsonConfig('boxplot', {
        data: [{ category: 'A', min: 0, q1: 2, median: 4, q3: 6 }]
      })
    ).toMatch(/category, min, q1, median, q3, and max/);
    expect(validateChartJsonConfig('bump', { data: [{ id: 's' }] })).toMatch(
      /series must be \{ id, data/
    );
    expect(validateChartJsonConfig('histogram' as any, { data: [] })).toMatch(/Unknown chart type/);
  });
});
describe('renderChartFromJson', () => {
  it('renders an explicit bar chart from a JSON string', async () => {
    const doc = JSON.stringify({
      type: 'bar',
      config: { indexBy: 'quarter', keys: ['sales'], data: BAR_ROWS, animate: false }
    });
    const target = host();
    const result = await renderChartFromJson(doc, target);
    expect(result.type).toBe('bar');
    expect(result.chart.tagName.toLowerCase()).toBe('mc-bar-chart');
    expect(target.contains(result.chart)).toBe(true);
    expect(result.chart.config.width).toBe(640);
    expect(result.chart.config.height).toBe(400);
    await vi.waitFor(() => {
      expect(
        result.chart.shadowRoot!.querySelectorAll('[data-item-component="mc-bar-item"]').length
      ).toBe(3);
    });
  });

  it('rejects a document without "type" instead of guessing', async () => {
    const target = host();
    await expect(
      renderChartFromJson({ config: { data: BAR_ROWS, animate: false } } as any, target)
    ).rejects.toThrow(/Missing required "type" field/);
    expect(target.children.length).toBe(0);
    await expect(
      renderChartFromJson('{"config":{"data":[]}}', target)
    ).rejects.toThrow(/Set it to one of: bar/);
  });

  it('ignores event hookup fields instead of interpreting them', async () => {
    const target = host();
    const result = await renderChartFromJson(
      {
        type: 'bar',
        config: { data: BAR_ROWS, animate: false, events: { onClick: 'alert("pwned")' } }
      },
      target
    );
    expect((result.chart.config as any).events).toBeUndefined();
    expect(target.contains(result.chart)).toBe(true);
  });

  it('rejects malformed input with actionable messages', async () => {
    const target = host();
    await expect(renderChartFromJson('{not json', target)).rejects.toThrow(/Invalid JSON input/);
    await expect(renderChartFromJson('[]', target)).rejects.toThrow(/must be an object/);
    await expect(
      renderChartFromJson({ type: 'histogram' as any, config: {} }, target)
    ).rejects.toThrow(/Unknown chart type/);
  });

  it('keeps an explicit width/height instead of applying the 640×400 default', async () => {
    const target = host();
    const result = await renderChartFromJson(
      { type: 'bar', config: { data: BAR_ROWS, animate: false, width: 900, height: 300 } },
      target
    );
    expect(result.chart.config.width).toBe(900);
    expect(result.chart.config.height).toBe(300);
  });

  it('mounts a sankey from an explicit-typed object document', async () => {
    const target = host();
    const result = await renderChartFromJson(
      {
        type: 'sankey',
        config: {
          animate: false,
          data: {
            nodes: [{ id: 'in' }, { id: 'out' }],
            links: [{ source: 'in', target: 'out', value: 3 }]
          }
        }
      },
      target
    );
    expect(result.type).toBe('sankey');
    expect(result.chart.tagName.toLowerCase()).toBe('mc-sankey-chart');
  });
});