/** Horizontal sweep, in degrees, that spans the full presentation width. */
export const pointerSweepDegrees = 30;

/**
 * Place the laser for an angular offset: x = centre + gain·dx and
 * y = centre − gain·dy with gain = width ÷ 30°, clamped to the surface.
 */
export function mapPointer(
  dx: number,
  dy: number,
  width: number,
  height: number,
): { x: number; y: number } {
  const gain = width / pointerSweepDegrees;
  return {
    x: Math.min(width, Math.max(0, width / 2 + gain * dx)),
    y: Math.min(height, Math.max(0, height / 2 - gain * dy)),
  };
}

/**
 * Move part of the way toward the latest target each animation frame so
 * 60 Hz samples render smoothly at any display rate.
 */
export function approach(
  current: { x: number; y: number },
  target: { x: number; y: number },
  frameMs: number,
  halfLifeMs = 12,
): { x: number; y: number } {
  const keep = Math.pow(0.5, Math.max(0, frameMs) / halfLifeMs);
  return {
    x: target.x + (current.x - target.x) * keep,
    y: target.y + (current.y - target.y) * keep,
  };
}
