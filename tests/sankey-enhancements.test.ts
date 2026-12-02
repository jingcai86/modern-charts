import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  registerModernCharts,
  type MCSankeyChart,
  type SankeyData
} from '../src/index';
import {
  RENDERER_MODES,
  dispatchPlotPointerEvent,
  installRendererHarness,
  readRenderedSankey,
  type RendererTestHarness
} from './helpers/renderer-harness';

const BRANCHING_DAG: SankeyData = {
  nodes: [
    { id: 'A', name: 'Source A' },
    { id: 'B', name: 'Stage B' },
    { id: 'C', name: 'Stage C' },
    { id: 'D', name: 'Final Sink D' },
    { id: 'EarlySink', name: 'Early Sink' },
    { id: 'ParallelE', name: 'Parallel E' }
  ],
  links: [
    { source: 'A', target: 'B', value: 40 },
    { source: 'B', target: 'C', value: 40 },
    { source: 'C', target: 'D', value: 40 },
    { source: 'A', target: 'EarlySink', value: 20 },
    { source: 'A', target: 'ParallelE', value: 25 },
    { source: 'ParallelE', target: 'D', value: 25 }
  ]
};

describe.each(RENDERER_MODES)(
  'Sankey Vertical Layout, Alignment, Curveness & Focus Modes (Issue #71) [%s]',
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

    it('renders both horizontal (left->right) and vertical (top->bottom) Sankey layouts with directional link gradients', () => {
      const sankey = document.createElement('mc-sankey-chart') as MCSankeyChart;
      document.body.appendChild(sankey);

      // 1. Horizontal layout (default)
      sankey.config = {
        width: 560,
        height: 360,
        renderer,
        layout: 'horizontal',
        nodeWidth: 20,
        data: BRANCHING_DAG
      };

      const hSnap = readRenderedSankey(sankey, harness);
      const hNodeA = hSnap.nodes.find((n) => n.id === 'A')!;
      const hNodeD = hSnap.nodes.find((n) => n.id === 'D')!;
      expect(hNodeA.width).toBe(20);
      expect(hNodeD.x).toBeGreaterThan(hNodeA.x);

      const hLink0 = hSnap.links[0];
      expect(hLink0.tx).toBeGreaterThan(hLink0.sx);
      expect(hLink0.isVertical).toBe(false);
      expect(hLink0.sourceRgb).not.toEqual(hLink0.targetRgb);

      if (renderer === 'svg') {
        const hGrad = sankey.shadowRoot!.querySelector<SVGLinearGradientElement>(
          'defs linearGradient#mc-sankey-grad-0'
        )!;
        expect(Number(hGrad.getAttribute('x2'))).toBeGreaterThan(
          Number(hGrad.getAttribute('x1'))
        );
        expect(hGrad.getAttribute('y1')).toBe('0');
        expect(hGrad.getAttribute('y2')).toBe('0');
      }

      // 2. Vertical layout (top -> bottom)
      sankey.config = {
        ...sankey.config,
        layout: 'vertical'
      };

      const vSnap = readRenderedSankey(sankey, harness);
      const vNodeA = vSnap.nodes.find((n) => n.id === 'A')!;
      const vNodeD = vSnap.nodes.find((n) => n.id === 'D')!;
      expect(vNodeA.height).toBe(20);
      expect(vNodeD.y).toBeGreaterThan(vNodeA.y);

      const vLink0 = vSnap.links[0];
      expect(vLink0.ty).toBeGreaterThan(vLink0.sy);
      expect(vLink0.isVertical).toBe(true);
      expect(vLink0.sourceRgb).not.toEqual(vLink0.targetRgb);

      const vLabelText = sankey.shadowRoot!.querySelector(
        '.mc-layer--labels .mc-label text'
      )!;
      expect(vLabelText.getAttribute('text-anchor')).toBe('middle');

      // Every vertical link ribbon stays strictly bounded between source.y1 and target.y0
      for (const link of vSnap.links) {
        const srcNode = vSnap.nodes.find((n) => n.id === link.sourceId)!;
        const dstNode = vSnap.nodes.find((n) => n.id === link.targetId)!;
        const srcBottom = srcNode.y + srcNode.height;
        const dstTop = dstNode.y;
        expect(link.sy).toBeGreaterThanOrEqual(srcBottom - 0.01);
        expect(link.ty).toBeLessThanOrEqual(dstTop + 0.01);
      }

      if (renderer === 'svg') {
        const vGrad = sankey.shadowRoot!.querySelector<SVGLinearGradientElement>(
          'defs linearGradient#mc-sankey-grad-0'
        )!;
        expect(Number(vGrad.getAttribute('y2'))).toBeGreaterThan(
          Number(vGrad.getAttribute('y1'))
        );
        expect(vGrad.getAttribute('x1')).toBe('0');
        expect(vGrad.getAttribute('x2')).toBe('0');

        sankey.shadowRoot!
          .querySelectorAll<SVGPathElement>('.mc-sankey-link')
          .forEach((linkEl) => {
            const srcId = linkEl.getAttribute('data-source')!;
            const dstId = linkEl.getAttribute('data-target')!;
            const srcRect = sankey.shadowRoot!.querySelector<SVGRectElement>(
              `.mc-sankey-node[data-node-id="${srcId}"]`
            )!;
            const dstRect = sankey.shadowRoot!.querySelector<SVGRectElement>(
              `.mc-sankey-node[data-node-id="${dstId}"]`
            )!;
            const srcBottom =
              Number(srcRect.getAttribute('y')) +
              Number(srcRect.getAttribute('height'));
            const dstTop = Number(dstRect.getAttribute('y'));

            const coords = Array.from(
              linkEl.getAttribute('d')!.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)
            ).map((m) => Number(m[2]));
            expect(coords.length).toBeGreaterThan(0);
            for (const y of coords) {
              expect(y).toBeGreaterThanOrEqual(srcBottom - 0.01);
              expect(y).toBeLessThanOrEqual(dstTop + 0.01);
            }
          });
      }
    });

    it('supports justify, start, end, and center stage alignments', () => {
      const sankey = document.createElement('mc-sankey-chart') as MCSankeyChart;
      document.body.appendChild(sankey);

      const getCol = (id: string): number =>
        readRenderedSankey(sankey, harness).nodes.find((n) => n.id === id)!.column;

      // 1. justify (default): EarlySink has 0 outgoing links -> pushed to maxCol (3)
      sankey.config = {
        width: 560,
        height: 340,
        renderer,
        align: 'justify',
        data: BRANCHING_DAG
      };
      expect(getCol('A')).toBe(0);
      expect(getCol('D')).toBe(3);
      expect(getCol('EarlySink')).toBe(3);
      expect(getCol('ParallelE')).toBe(1);

      // 2. start: EarlySink stays at earliest topological depth (1)
      sankey.config = { ...sankey.config, align: 'start' };
      expect(getCol('EarlySink')).toBe(1);
      expect(getCol('ParallelE')).toBe(1);

      // 3. end: EarlySink (latest=3) and ParallelE (feeds D at 3 -> latest=2) pulled right
      sankey.config = { ...sankey.config, align: 'end' };
      expect(getCol('EarlySink')).toBe(3);
      expect(getCol('ParallelE')).toBe(2);

      // 4. center: EarlySink centered between fwd=1 and latest=3 -> 2
      sankey.config = { ...sankey.config, align: 'center' };
      expect(getCol('EarlySink')).toBe(2);
    });

    it('applies borderRadius, nodePadding, and curveness to nodes and Bezier links', () => {
      const sankey = document.createElement('mc-sankey-chart') as MCSankeyChart;
      document.body.appendChild(sankey);

      sankey.config = {
        width: 560,
        height: 340,
        renderer,
        borderRadius: 11,
        nodePadding: 24,
        curveness: 0,
        data: BRANCHING_DAG
      };

      const snap = readRenderedSankey(sankey, harness);
      expect(snap.nodes[0].rx).toBe(11);
      expect(snap.links[0].curveness).toBe(0);

      if (renderer === 'svg') {
        // When curveness = 0, ribbon control point 1 equals start point
        const straightD = sankey.shadowRoot!
          .querySelector<SVGPathElement>('.mc-sankey-link')!
          .getAttribute('d')!;
        const m =
          /^M([^,]+),([^\s]+)\s+C([^,]+),([^\s]+)\s+([^,]+),([^\s]+)\s+([^,]+),([^\s]+)\s+L/.exec(
            straightD
          );
        expect(m).not.toBeNull();
        expect(Number(m![1])).toBeCloseTo(Number(m![3]), 2);
        expect(Number(m![5])).toBeCloseTo(Number(m![7]), 2);
      }
    });

    it('distinguishes 1-hop adjacency focus from full end-to-end trajectory focus on hover', () => {
      const sankey = document.createElement('mc-sankey-chart') as MCSankeyChart;
      document.body.appendChild(sankey);

      const getNodeState = (id: string) =>
        readRenderedSankey(sankey, harness).nodes.find((n) => n.id === id)!.focusState;

      // 1. adjacency mode: hovering Stage B highlights A, B, C (1-hop) and dims D (2 hops away) & ParallelE
      sankey.config = {
        width: 560,
        height: 340,
        renderer,
        focusMode: 'adjacency',
        data: BRANCHING_DAG
      };

      const adjSnap = readRenderedSankey(sankey, harness);
      const nodeB = adjSnap.nodes.find((n) => n.id === 'B')!;
      const nodeBEl = sankey.shadowRoot!.querySelector<SVGRectElement>(
        '.mc-sankey-node[data-node-id="B"]'
      );

      dispatchPlotPointerEvent(
        sankey,
        renderer,
        renderer === 'svg' ? 'mouseenter' : 'mousemove',
        nodeB.x + nodeB.width / 2,
        nodeB.y + nodeB.height / 2,
        nodeBEl
      );

      expect(getNodeState('A')).toBe('active');
      expect(getNodeState('B')).toBe('active');
      expect(getNodeState('C')).toBe('active');
      expect(getNodeState('D')).toBe('dimmed');
      expect(getNodeState('ParallelE')).toBe('dimmed');

      dispatchPlotPointerEvent(
        sankey,
        renderer,
        'mouseleave',
        nodeB.x + nodeB.width / 2,
        nodeB.y + nodeB.height / 2,
        nodeBEl
      );
      expect(getNodeState('D')).toBeNull();

      // 2. trajectory mode: hovering Stage B highlights entire A -> B -> C -> D chain while dimming ParallelE & EarlySink
      sankey.config = {
        width: 560,
        height: 340,
        renderer,
        focusMode: 'trajectory',
        data: BRANCHING_DAG
      };

      const trajSnap = readRenderedSankey(sankey, harness);
      const nodeBTraj = trajSnap.nodes.find((n) => n.id === 'B')!;
      const nodeBTrajEl = sankey.shadowRoot!.querySelector<SVGRectElement>(
        '.mc-sankey-node[data-node-id="B"]'
      );
      dispatchPlotPointerEvent(
        sankey,
        renderer,
        renderer === 'svg' ? 'mouseenter' : 'mousemove',
        nodeBTraj.x + nodeBTraj.width / 2,
        nodeBTraj.y + nodeBTraj.height / 2,
        nodeBTrajEl
      );

      expect(getNodeState('A')).toBe('active');
      expect(getNodeState('B')).toBe('active');
      expect(getNodeState('C')).toBe('active');
      expect(getNodeState('D')).toBe('active');
      expect(getNodeState('ParallelE')).toBe('dimmed');
      expect(getNodeState('EarlySink')).toBe('dimmed');
    });
  }
);
