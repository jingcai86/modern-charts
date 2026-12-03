import { buildScatterSymbolPath } from '../presentation/items/scatter-presentation';
import type { ScatterSymbolType } from './types';

export function createPointHitTest() {
  let context: CanvasRenderingContext2D | null | undefined;
  const paths = new Map<string, Path2D>();

  return (
    symbol: ScatterSymbolType,
    radius: number,
    strokeWidth: number,
    x: number,
    y: number,
    rotation = 0
  ): boolean => {
    const distance = x * x + y * y;
    const circleBound = radius + strokeWidth / 2;
    if (symbol === 'circle' || typeof Path2D === 'undefined') {
      return distance <= circleBound * circleBound;
    }

    if (context === undefined) {
      context = document.createElement('canvas').getContext('2d');
    }
    if (!context) return distance <= circleBound * circleBound;

    const key = `${symbol}:${radius}`;
    let path = paths.get(key);
    if (!path) {
      path = new Path2D(buildScatterSymbolPath(symbol, 0, 0, radius));
      if (paths.size === 256) paths.clear();
      paths.set(key, path);
    }
    if (rotation !== 0) {
      const angle = (-rotation * Math.PI) / 180;
      const cx = Math.cos(angle);
      const cy = Math.sin(angle);
      [x, y] = [x * cx - y * cy, x * cy + y * cx];
    }
    if (context.isPointInPath(path, x, y)) return true;
    if (strokeWidth <= 0) return false;
    context.lineWidth = strokeWidth;
    return context.isPointInStroke(path, x, y);
  };
}
