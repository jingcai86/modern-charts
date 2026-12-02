import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  registerModernCharts,
  type MCScatterChart,
  type ScatterSeries,
  type ScatterSymbolType
} from '../src/index';
import {
  RENDERER_MODES,
  installRendererHarness,
  readRenderedScatterNodes,
  stubSvgBoundingRect,
  type RendererTestHarness
} from './helpers/renderer-harness';

const SAMPLE_SERIES: ScatterSeries[] = [
  {
    id: 'Group A',
    symbol: 'diamond',
    data: [
      { x: 10, y: 20, size: 10, label: 'A1' },
      { x: 50, y: 80, size: 30, label: 'A2', symbol: 'star', symbolRotate: 30 }
    ]
  },
  {
    id: 'Group B',
    data: [
      { x: 90, y: 40, size: 20, label: 'B1' }
    ]
  }
];

describe.each(RENDERER_MODES)(
  'Scatter Chart Nivo & ECharts Attributes (Issue #73) [%s]',
  (renderer) => {
    let harness: RendererTestHarness;

    beforeAll(() => {
      registerModernCharts();
    });

    beforeEach(() => {
      harness = installRendererHarness(renderer);
    });

    afterEach(() => {
      harness.restore();
      document.body.innerHTML = '';
    });

    it('renders all 9 symbol shapes (chart-level, series-level, point-level) and applies symbolRotate', () => {
      const scatter = document.createElement('mc-scatter-chart') as MCScatterChart;
      document.body.appendChild(scatter);

      scatter.config = {
        width: 520,
        height: 320,
        renderer,
        symbol: 'triangle',
        symbolRotate: 45,
        data: SAMPLE_SERIES
      };

      const nodes = readRenderedScatterNodes(scatter, harness);
      expect(nodes.length).toBe(3);

      // A1 inherits series symbol 'diamond' and chart symbolRotate 45
      expect(nodes[0].symbol).toBe('diamond');
      expect(nodes[0].symbolRotate).toBeCloseTo(45, 2);

      // A2 uses point-level symbol 'star' and point-level symbolRotate 30
      expect(nodes[1].symbol).toBe('star');
      expect(nodes[1].symbolRotate).toBeCloseTo(30, 2);

      // B1 inherits chart-level symbol 'triangle'
      expect(nodes[2].symbol).toBe('triangle');

      if (renderer === 'svg') {
        const svgNodes = Array.from(
          scatter.shadowRoot!.querySelectorAll<SVGElement>('.mc-scatter-node')
        );
        expect(svgNodes[0].getAttribute('transform')).toContain('rotate(45 ');
      }

      // Verify remaining symbol types render cleanly in both SVG and WebGL
      const allShapes: ScatterSymbolType[] = [
        'circle',
        'rect',
        'roundRect',
        'triangle',
        'diamond',
        'pin',
        'arrow',
        'cross',
        'star'
      ];
      for (const shape of allShapes) {
        scatter.config = {
          width: 400,
          height: 260,
          renderer,
          symbol: shape,
          data: [{ id: 'S', data: [{ x: 10, y: 20 }] }]
        };
        const rendered = readRenderedScatterNodes(scatter, harness);
        expect(rendered).toHaveLength(1);
        expect(rendered[0].symbol).toBe(shape);
        if (renderer === 'svg') {
          const el = scatter.shadowRoot!.querySelector('.mc-scatter-node')!;
          if (shape === 'circle') {
            expect(el.tagName.toLowerCase()).toBe('circle');
          } else {
            expect(el.tagName.toLowerCase()).toBe('path');
            expect(el.getAttribute('d')).toContain('M');
          }
        }
      }
    });

    it('applies blendMode, plot clipPath, and deterministic jitter for overlapping points', () => {
      const scatter = document.createElement('mc-scatter-chart') as MCScatterChart;
      document.body.appendChild(scatter);

      const overlappingData: ScatterSeries[] = [
        {
          id: 'Overlap',
          data: [
            { x: 50, y: 50, label: 'P1' },
            { x: 50, y: 50, label: 'P2' },
            { x: 50, y: 50, label: 'P3' }
          ]
        }
      ];

      scatter.config = {
        width: 500,
        height: 300,
        renderer,
        blendMode: 'multiply',
        clip: true,
        jitter: 12,
        data: overlappingData
      };

      const nodesLayer = scatter.shadowRoot!.querySelector('.mc-layer--nodes')!;
      expect(nodesLayer.getAttribute('data-clipped')).toBe('true');
      if (renderer === 'svg') {
        expect(nodesLayer.getAttribute('clip-path')).toMatch(
          /^url\(#mc-scatter-plot-clip-/
        );
        const svgNode = scatter.shadowRoot!.querySelector<SVGElement>('.mc-scatter-node')!;
        expect(svgNode.style.mixBlendMode).toBe('multiply');
      }

      const nodes1 = readRenderedScatterNodes(scatter, harness);
      expect(nodes1[0].clipped).toBe(true);
      expect(nodes1[0].blendMode).toBe('multiply');

      const coords1 = nodes1.map((n) => `${n.px.toFixed(3)},${n.py.toFixed(3)}`);
      // All 3 overlapping points should be separated by jitter
      expect(new Set(coords1).size).toBe(3);

      // Re-rendering produces the exact same deterministic jitter positions
      scatter.render();
      const coords2 = readRenderedScatterNodes(scatter, harness).map(
        (n) => `${n.px.toFixed(3)},${n.py.toFixed(3)}`
      );
      expect(coords2).toEqual(coords1);
    });

    it('highlights the nearest scatter node when hovering the useMesh spatial overlay', () => {
      const scatter = document.createElement('mc-scatter-chart') as MCScatterChart;
      document.body.appendChild(scatter);

      scatter.config = {
        width: 500,
        height: 300,
        renderer,
        useMesh: true,
        data: SAMPLE_SERIES
      };

      const rendered = readRenderedScatterNodes(scatter, harness);
      const targetX = rendered[2].px;
      const targetY = rendered[2].py;
      const margin = scatter.resolveDimensions().margin;

      if (renderer === 'svg') {
        const mesh = scatter.shadowRoot!.querySelector<SVGRectElement>('.mc-scatter-mesh')!;
        expect(mesh).not.toBeNull();
        const nodes = Array.from(
          scatter.shadowRoot!.querySelectorAll<SVGElement>('.mc-scatter-node')
        );
        mesh.dispatchEvent(
          new MouseEvent('mousemove', {
            bubbles: true,
            clientX: targetX + margin.left,
            clientY: targetY + margin.top
          })
        );
        expect(nodes[2].getAttribute('data-mesh-active')).toBe('true');
        expect(nodes[0].getAttribute('data-mesh-active')).toBeNull();

        mesh.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
        expect(nodes[2].getAttribute('data-mesh-active')).toBeNull();
      } else {
        stubSvgBoundingRect(scatter);
        const hit = scatter.shadowRoot!.querySelector<SVGRectElement>(
          '.mc-scatter-webgl-hit'
        )!;
        const highlight = scatter.shadowRoot!.querySelector<SVGElement>(
          '.mc-scatter-webgl-highlight'
        )!;
        expect(hit).not.toBeNull();
        hit.dispatchEvent(
          new MouseEvent('mousemove', {
            bubbles: true,
            clientX: targetX + margin.left + 8,
            clientY: targetY + margin.top + 8
          })
        );
        expect(highlight.getAttribute('display')).toBeNull();
        expect(highlight.getAttribute('data-active-index')).toBe('2');

        hit.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
        expect(highlight.getAttribute('display')).toBe('none');
        expect(highlight.getAttribute('data-active-index')).toBeNull();
      }
    });
  }
);
