import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { MCSankeyChart } from '../src/charts/mc-sankey-chart';
import type { TooltipPayload } from '../src/components/mc-tooltip.types';
import type { SankeyData } from '../src/core/types';
import { getSharedWebGLContextPool } from '../src/core/webgl-context-pool';
import { SANKEY_RIBBON_VERTEX_COUNT } from '../src/core/webgl-sankey';
import { registerSankeyChart } from '../src/entries/sankey';
import {
  dispatchPlotPointerEvent,
  installRendererHarness,
  readRenderedSankey,
  type RendererTestHarness
} from './helpers/renderer-harness';

const data: SankeyData = {
  nodes: [{ id: 'source' }, { id: 'target' }],
  links: [{ source: 'source', target: 'target', value: 10 }]
};

describe('Sankey WebGL layer and interaction parity', () => {
  let harness: RendererTestHarness;
  let chart: MCSankeyChart;

  beforeEach(async () => {
    harness = installRendererHarness('webgl');
    await registerSankeyChart({ features: { webgl: true } });
    chart = document.createElement('mc-sankey-chart') as MCSankeyChart;
    chart.config = { data, width: 640, height: 380, renderer: 'webgl', animate: false };
    document.body.appendChild(chart);
  });

  afterEach(() => {
    chart.remove();
    harness.restore();
    getSharedWebGLContextPool().reset();
  });

  it('draws and picks only enabled built-in layers, including when a layer is replaced', () => {
    const { nodes: [node], links: [link] } = readRenderedSankey(chart, harness);
    const capture = harness.getCapture(chart)!;
    const clicked: string[] = [];
    chart.on('sankeyNode:click', () => clicked.push('node'));
    chart.on('sankeyLink:click', () => clicked.push('link'));

    chart.config = {
      ...chart.config,
      layers: ['links', { name: 'nodes', render: () => '<circle r="4" />' }]
    };
    expect(capture.getLatestFrameDrawCalls().map((draw) => draw.count))
      .toEqual([SANKEY_RIBBON_VERTEX_COUNT]);
    expect(chart.shadowRoot!.querySelector('.mc-layer--nodes circle')).not.toBeNull();
    dispatchPlotPointerEvent(chart, 'webgl', 'click', node.x + node.width / 2, node.y + node.height / 2);
    dispatchPlotPointerEvent(chart, 'webgl', 'click', (link.sx + link.tx) / 2, (link.sy + link.ty) / 2);
    expect(clicked).toEqual(['link']);

    chart.config = { ...chart.config, layers: ['nodes'] };
    expect(capture.getLatestFrameDrawCalls().map((draw) => draw.count)).toEqual([6]);
    dispatchPlotPointerEvent(chart, 'webgl', 'click', (link.sx + link.tx) / 2, (link.sy + link.ty) / 2);
    dispatchPlotPointerEvent(chart, 'webgl', 'click', node.x + node.width / 2, node.y + node.height / 2);
    expect(clicked).toEqual(['link', 'node']);

    chart.config = { ...chart.config, layers: ['labels'] };
    expect(chart.shadowRoot!.querySelector<HTMLCanvasElement>('.mc-chart-webgl')?.hidden).toBe(true);
  });

  it('ignores points outside a rounded node corner', () => {
    chart.config = { ...chart.config, borderRadius: 8 };
    const node = readRenderedSankey(chart, harness).nodes[0];
    const clicked: string[] = [];
    chart.on('sankeyNode:click', (event) => clicked.push(event.targetId ?? ''));

    dispatchPlotPointerEvent(chart, 'webgl', 'click', node.x + 1, node.y + 1);
    expect(clicked).toHaveLength(0);
    dispatchPlotPointerEvent(chart, 'webgl', 'click', node.x + 8, node.y + 8);
    expect(clicked).toEqual([node.id]);
  });

  it('uses the SVG hover tooltip lifecycle and anchors without adding a WebGL outline', () => {
    chart.config = { ...chart.config, tooltip: { position: 'item' } };
    const { nodes: [node], links: [link] } = readRenderedSankey(chart, harness);
    const marks = [
      { selector: '.mc-sankey-node', x: node.x + node.width / 2, y: node.y + node.height / 2 },
      { selector: '.mc-sankey-link', x: (link.sx + link.tx) / 2, y: (link.sy + link.ty) / 2 }
    ];
    const shown: TooltipPayload[] = [];
    chart.addEventListener('mc-tooltip-show', event => {
      shown.push((event as CustomEvent<TooltipPayload>).detail);
    });

    const readTooltips = (renderer: 'svg' | 'webgl') => {
      chart.renderer = renderer;
      shown.length = 0;
      for (const { selector, x, y } of marks) {
        const svgMark = chart.shadowRoot!.querySelector(selector);
        const enterEvent = renderer === 'svg' ? 'mouseenter' : 'mousemove';
        dispatchPlotPointerEvent(chart, renderer, enterEvent, x, y, svgMark);
        dispatchPlotPointerEvent(chart, renderer, 'mousemove', x + 1, y, svgMark);
        expect(chart.shadowRoot!.querySelector('.mc-sankey-webgl-highlight')).toBeNull();
        dispatchPlotPointerEvent(chart, renderer, 'mouseleave', x, y, svgMark);
        expect(chart.getTooltipElement()?.hidden).toBe(true);
      }
      expect(shown).toHaveLength(marks.length);
      return shown.map(({ title, label, formattedValue, anchor, datum }) => ({
        title, label, formattedValue, anchor, datum
      }));
    };

    expect(readTooltips('webgl')).toEqual(readTooltips('svg'));
  });

  it.each(['none', 'adjacency'] as const)('preserves paint alpha on %s hover', (focusMode) => {
    chart.config = {
      ...chart.config,
      focusMode,
      linkOpacity: 0,
      defs: [{ id: 'dots', type: 'dots' }],
      fill: [{ match: { target: 'link' }, id: 'rgba(255, 0, 0, 0.4)' }]
    };
    const link = readRenderedSankey(chart, harness).links[0];
    const capture = harness.getCapture(chart)!;
    const x = (link.sx + link.tx) / 2;
    const y = (link.sy + link.ty) / 2;
    const linkAlphas = () => {
      const draw = capture.getLatestFrameDrawCalls().find(({ count }) => count === SANKEY_RIBBON_VERTEX_COUNT)!;
      return [draw.attributes.get(3)![3], draw.attributes.get(4)![3]];
    };

    expect(linkAlphas()).toEqual([0, 0]);
    dispatchPlotPointerEvent(chart, 'webgl', 'mousemove', x, y);
    linkAlphas().forEach((alpha) => expect(alpha).toBeCloseTo(0.35 * 0.4));
    dispatchPlotPointerEvent(chart, 'webgl', 'mouseleave', x, y);
    expect(linkAlphas()).toEqual([0, 0]);
  });
});
