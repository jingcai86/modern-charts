import type { SunburstArcGeometry } from '../models/sunburst.model';

export const SUNBURST_FULL_CIRCLE = -1;
// Six circles describe the rounded sector. D3 can split either near-full
// ring arc in two if its endpoints round to the same coordinate.
export const SUNBURST_BOUNDARY_STRIDE = 40;
const SEGMENT_SIZE = 5;
const TWO_PI = Math.PI * 2;
const EPSILON = 1e-12;

function positiveAngle(angle: number): number {
  const remainder = angle % TWO_PI;
  return remainder < 0 ? remainder + TWO_PI : remainder;
}

function packCircularSegment(
  buffer: Float32Array,
  offset: number,
  x: number,
  y: number,
  params: number[]
): boolean {
  const [radius, , , largeArc, clockwise, endX, endY] = params;
  const dx = (x - endX) / 2;
  const dy = (y - endY) / 2;
  const halfChord = Math.hypot(dx, dy);
  if (halfChord <= EPSILON || radius <= 0) return false;

  // SVG expands a circle when coordinate rounding makes its chord too wide.
  const r = Math.max(radius, halfChord);
  const sign = largeArc === clockwise ? -1 : 1;
  const perpendicular = sign * Math.sqrt((r / halfChord) ** 2 - 1);
  const cx = (x + endX) / 2 + perpendicular * dy;
  const cy = (y + endY) / 2 - perpendicular * dx;
  const start = Math.atan2(y - cy, x - cx);
  const end = Math.atan2(endY - cy, endX - cx);
  const direction = clockwise ? 1 : -1;
  buffer[offset] = cx;
  buffer[offset + 1] = cy;
  buffer[offset + 2] = r;
  buffer[offset + 3] = start;
  buffer[offset + 4] = direction * positiveAngle(direction * (end - start));
  return true;
}

export function packSunburstBoundary(
  geometry: SunburstArcGeometry,
  pathD: string,
  buffer: Float32Array,
  offset: number
): number {
  if (Math.abs(geometry.outerRadius - geometry.innerRadius) <= EPSILON) return 0;
  if (Math.abs(geometry.endAngle - geometry.startAngle) > TWO_PI - EPSILON) {
    return SUNBURST_FULL_CIRCLE;
  }

  // D3's arc generator emits only absolute moves, lines, circular arcs, and a
  // close command here. Decode the same rounded coordinates already used by SVG.
  let segments = 0;
  let x = 0;
  let y = 0;
  let hasTrailingLine = false;
  for (const [, command, raw] of pathD.matchAll(/([MLA])([^MLAZ]+)/g)) {
    const coordinates = raw.split(',').map(Number);
    if (command === 'A') {
      if (segments * SEGMENT_SIZE === SUNBURST_BOUNDARY_STRIDE) return 0;
      if (packCircularSegment(buffer, offset + segments * SEGMENT_SIZE, x, y, coordinates)) {
        segments++;
      }
      x = coordinates[5];
      y = coordinates[6];
      hasTrailingLine = false;
    } else {
      [x, y] = coordinates;
      hasTrailingLine = command === 'L';
    }
  }
  if (segments > 0 && hasTrailingLine) {
    if (segments * SEGMENT_SIZE === SUNBURST_BOUNDARY_STRIDE) return 0;
    // A sector with no inner circle terminates in a straight line at its tip.
    buffer[offset + segments * SEGMENT_SIZE] = x;
    buffer[offset + segments * SEGMENT_SIZE + 1] = y;
    segments++;
  }
  return segments;
}

function lineCrosses(x: number, y: number, ax: number, ay: number, bx: number, by: number): boolean {
  return (ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay);
}

function arcCrossings(
  x: number, y: number, cx: number, cy: number, radius: number, start: number, sweep: number
): number {
  const dy = y - cy;
  if (Math.abs(dy) >= radius) return 0;
  const dx = Math.sqrt((radius + dy) * (radius - dy));
  const direction = Math.sign(sweep);
  const length = Math.abs(sweep);
  const crosses = (arcX: number) => {
    const advance = positiveAngle(direction * (Math.atan2(dy, arcX) - start));
    return x < cx + arcX && advance < length;
  };
  return direction * (Number(crosses(dx)) - Number(crosses(-dx)));
}

export function pointInSunburstBoundary(
  x: number, y: number, buffer: Float32Array, offset: number, size: number
): boolean {
  let winding = 0;
  const last = offset + (size - 1) * SEGMENT_SIZE;
  const lastAngle = buffer[last + 3] + buffer[last + 4];
  let px = buffer[last] + buffer[last + 2] * Math.cos(lastAngle);
  let py = buffer[last + 1] + buffer[last + 2] * Math.sin(lastAngle);
  for (let i = offset; i <= last; i += SEGMENT_SIZE) {
    const cx = buffer[i];
    const cy = buffer[i + 1];
    const radius = buffer[i + 2];
    const start = buffer[i + 3];
    const sweep = buffer[i + 4];
    const sx = cx + radius * Math.cos(start);
    const sy = cy + radius * Math.sin(start);
    if (lineCrosses(x, y, px, py, sx, sy)) winding += Math.sign(sy - py);
    winding += arcCrossings(x, y, cx, cy, radius, start, sweep);
    px = cx + radius * Math.cos(start + sweep);
    py = cy + radius * Math.sin(start + sweep);
  }
  return winding !== 0;
}
