export function normalizeUprightAngle(deg: number): number {
  let a = ((deg % 360) + 360) % 360;
  if (a > 180) a -= 360;
  if (a > 90) a -= 180;
  if (a < -90) a += 180;
  return Number(a.toFixed(2));
}
