import type { ComputedScatterNodeModel } from '../models/scatter.model';
import { createPointHitTest } from './point-hit';

export function createScatterSpatialIndex(
  nodes: readonly ComputedScatterNodeModel[],
  clip: boolean,
  innerWidth: number,
  innerHeight: number
) {
  const strokeWidth = 1.8;
  const hitRadius = (radius: number) => radius * 1.12 + strokeWidth * 2;
  const hitsSymbol = createPointHitTest();
  let maxRadius = 6;
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i].radius > maxRadius) maxRadius = nodes[i].radius;
  }
  const cellSize = Math.max(18, Math.ceil(hitRadius(maxRadius) * 2));
  const grid = new Map<number, number[]>();
  const keyOf = (gx: number, gy: number) => (gx + 32768) * 65536 + (gy + 32768);

  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (!Number.isFinite(n.px) || !Number.isFinite(n.py)) continue;
    const key = keyOf(Math.floor(n.px / cellSize), Math.floor(n.py / cellSize));
    let bucket = grid.get(key);
    if (!bucket) {
      bucket = [];
      grid.set(key, bucket);
    }
    bucket.push(i);
  }

  const emptyBucket: readonly number[] = [];
  const bucketAt = (x: number, y: number) => grid.get(keyOf(x, y)) ?? emptyBucket;

  const topmostInBucket = (bucket: readonly number[], lx: number, ly: number, top: number): number => {
    for (let i = bucket.length - 1; i >= 0 && bucket[i] > top; i--) {
      const node = nodes[bucket[i]];
      const x = lx - node.px;
      const y = ly - node.py;
      const extent = hitRadius(node.radius);
      if (Math.abs(x) > extent || Math.abs(y) > extent) continue;
      if (hitsSymbol(node.symbol, node.radius, strokeWidth, x, y, node.symbolRotate)) return bucket[i];
    }
    return top;
  };

  const pickTopmost = (lx: number, ly: number, gx: number, gy: number) => {
    let top = -1;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        top = topmostInBucket(bucketAt(gx + dx, gy + dy), lx, ly, top);
      }
    }
    return top >= 0 ? nodes[top] : null;
  };

  const pickNearest = (lx: number, ly: number, gx: number, gy: number) => {
    let bestIdx = -1;
    let bestDistSq = Infinity;
    const considerNode = (idx: number) => {
      const { px, py } = nodes[idx];
      const x = px - lx;
      const y = py - ly;
      const distanceSq = x * x + y * y;
      if (distanceSq < bestDistSq || (distanceSq === bestDistSq && idx < bestIdx)) {
        bestDistSq = distanceSq;
        bestIdx = idx;
      }
    };

    for (let ring = 0; ring <= 24; ring++) {
      for (let dx = -ring; dx <= ring; dx++) {
        for (let dy = -ring; dy <= ring; dy++) {
          if (Math.abs(dx) !== ring && Math.abs(dy) !== ring) continue;
          bucketAt(gx + dx, gy + dy).forEach(considerNode);
        }
      }
      const minOutside = Math.min(
        lx - (gx - ring) * cellSize,
        (gx + ring + 1) * cellSize - lx,
        ly - (gy - ring) * cellSize,
        (gy + ring + 1) * cellSize - ly
      );
      if (bestDistSq < minOutside * minOutside) return nodes[bestIdx];
    }
    // Sparse data can fall outside the bounded grid search.
    nodes.forEach((_, index) => considerNode(index));
    return bestIdx >= 0 ? nodes[bestIdx] : null;
  };

  return (lx: number, ly: number, useMesh: boolean): ComputedScatterNodeModel | null => {
    if (clip && (lx < 0 || lx > innerWidth || ly < 0 || ly > innerHeight)) return null;
    const gx = Math.floor(lx / cellSize);
    const gy = Math.floor(ly / cellSize);

    // Painted marks are above the SVG mesh, with the last painted mark on top.
    const mark = pickTopmost(lx, ly, gx, gy);
    return mark ?? (useMesh ? pickNearest(lx, ly, gx, gy) : null);
  };
}
