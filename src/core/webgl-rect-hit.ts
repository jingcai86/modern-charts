function pointHitsBox(
  x0: number,
  y0: number,
  width: number,
  height: number,
  lx: number,
  ly: number
): boolean {
  return lx >= x0 && lx <= x0 + width && ly >= y0 && ly <= y0 + height;
}

export function pointHitsRoundedRect(
  x: number, y: number, width: number, height: number, rx: number, lx: number, ly: number
): boolean {
  if (!pointHitsBox(x, y, width, height, lx, ly)) return false;

  const halfSide = Math.min(width, height) / 2;
  const radius = Math.max(0, Math.min(rx, halfSide));
  // Small GPU rectangles are rendered without corner rounding.
  if (radius === 0 || halfSide < 3) return true;

  const dx = Math.max(x + radius - lx, lx - (x + width - radius), 0);
  const dy = Math.max(y + radius - ly, ly - (y + height - radius), 0);
  return dx * dx + dy * dy <= radius * radius;
}
