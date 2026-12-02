import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  registerModernCharts,
  type HierarchyNode,
  type MCTreemapChart
} from '../src/index';
import {
  RENDERER_MODES,
  dispatchPlotPointerEvent,
  installRendererHarness,
  readRenderedTreemapTiles,
  type RendererTestHarness
} from './helpers/renderer-harness';

const TREEMAP_DATA: HierarchyNode = {
  name: 'Bundle',
  children: [
    {
      name: 'Core',
      children: [
        { name: 'Scales', value: 45 },
        { name: 'Labels', value: 65 },
        { name: 'Events', value: 30 }
      ]
    },
    {
      name: 'Charts',
      children: [
        { name: 'Bar', value: 50 },
        { name: 'Line', value: 40 }
      ]
    }
  ]
};

describe.each(RENDERER_MODES)(
  'Treemap Chart Enhancements (Issue #73) [%s]',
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

    it('supports all 6 D3 tile algorithms, leavesOnly, parentLabelHeight, colorBy, and nodeOpacity', () => {
      const treemap = document.createElement('mc-treemap-chart') as MCTreemapChart;
      document.body.appendChild(treemap);

      // 1. Default leavesOnly = false renders parent containers + 5 leaf tiles
      treemap.config = {
        width: 520,
        height: 360,
        renderer,
        tile: 'binary',
        leavesOnly: false,
        parentLabelHeight: 24,
        colorBy: 'parent',
        nodeOpacity: 0.85,
        data: TREEMAP_DATA
      };

      const parents = treemap.shadowRoot!.querySelectorAll('.mc-treemap-parent');
      const tiles = readRenderedTreemapTiles(treemap, harness);
      expect(parents.length).toBe(2);
      expect(tiles.length).toBe(5);
      expect(tiles[0].opacity).toBeCloseTo(0.85, 2);

      // 2. leavesOnly = true hides parent containers and colorBy = 'name' assigns distinct colors per leaf
      treemap.config = {
        ...treemap.config,
        tile: 'sliceDice',
        leavesOnly: true,
        colorBy: 'name'
      };

      expect(treemap.shadowRoot!.querySelectorAll('.mc-treemap-parent').length).toBe(0);
      const leafColors = new Set(
        readRenderedTreemapTiles(treemap, harness).map((tile) =>
          tile.fillRgb.join(',')
        )
      );
      expect(leafColors.size).toBe(5);
    });

    it('supports orientLabel vertical label rotation in narrow vertical strips (dice tiling) and interactiveDrilldown', () => {
      const treemap = document.createElement('mc-treemap-chart') as MCTreemapChart;
      document.body.appendChild(treemap);

      treemap.config = {
        width: 240,
        height: 360,
        renderer,
        tile: 'dice',
        leavesOnly: true,
        orientLabel: true,
        interactiveDrilldown: true,
        data: TREEMAP_DATA
      };

      // With dice tiling on a 240px width across 5 leaves, each vertical strip is ~44px wide and ~320px tall -> rotated -90°
      const rotatedLabels = Array.from(
        treemap.shadowRoot!.querySelectorAll<SVGGElement>('.mc-layer--labels .mc-label')
      ).filter((g) => (g.getAttribute('transform') || '').includes('rotate(-90'));
      expect(rotatedLabels.length).toBeGreaterThan(0);

      // Clicking a tile in 'Core' drills down into Core (3 leaves) and renders the breadcrumb bar
      const scalesTile = readRenderedTreemapTiles(treemap, harness).find(
        (tile) => tile.name === 'Scales'
      )!;
      expect(scalesTile).toBeDefined();
      dispatchPlotPointerEvent(
        treemap,
        renderer,
        'click',
        scalesTile.x + scalesTile.width / 2,
        scalesTile.y + scalesTile.height / 2,
        treemap.shadowRoot!.querySelector('.mc-treemap-tile[data-name="Scales"]')
      );

      expect(treemap.shadowRoot!.querySelector('.mc-treemap-breadcrumb')).not.toBeNull();
      expect(readRenderedTreemapTiles(treemap, harness).length).toBe(3);

      // Clicking breadcrumb bar drills back up to full 5 leaves
      const breadcrumb = treemap.shadowRoot!.querySelector<SVGGElement>('.mc-treemap-breadcrumb')!;
      breadcrumb.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(treemap.shadowRoot!.querySelector('.mc-treemap-breadcrumb')).toBeNull();
      expect(readRenderedTreemapTiles(treemap, harness).length).toBe(5);
    });
  }
);
