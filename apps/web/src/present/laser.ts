export type TrailPoint = { x: number; y: number; t: number };

/** Dot radius in CSS pixels. */
export const laserRadius = 10;
/** How long the fading trail lingers behind the dot. */
export const laserTrailMs = 150;

/** Keep only the points still visible in the trail. */
export function trimTrail(
  points: readonly TrailPoint[],
  now: number,
  maxAgeMs = laserTrailMs,
): TrailPoint[] {
  return points.filter((p) => now - p.t <= maxAgeMs && p.t <= now);
}

/** Draw the glowing dot at the newest point with a trail that fades over 150 ms. */
export function drawLaser(
  context: CanvasRenderingContext2D,
  trail: readonly TrailPoint[],
  now: number,
  color: string,
): void {
  context.lineCap = "round";
  context.strokeStyle = color;
  for (let i = 1; i < trail.length; i++) {
    const fade = 1 - (now - trail[i].t) / laserTrailMs;
    if (fade <= 0) continue;
    context.globalAlpha = 0.55 * fade;
    context.lineWidth = laserRadius * 1.4 * fade;
    context.beginPath();
    context.moveTo(trail[i - 1].x, trail[i - 1].y);
    context.lineTo(trail[i].x, trail[i].y);
    context.stroke();
  }
  const head = trail.at(-1);
  if (!head) return;
  context.globalAlpha = 1;
  context.shadowColor = color;
  context.shadowBlur = laserRadius * 2;
  context.fillStyle = color;
  context.beginPath();
  context.arc(head.x, head.y, laserRadius, 0, Math.PI * 2);
  context.fill();
  context.shadowBlur = 0;
  // A light core keeps the dot visible on red or dark slides.
  context.fillStyle = "rgb(255 255 255 / 0.85)";
  context.beginPath();
  context.arc(head.x, head.y, laserRadius * 0.35, 0, Math.PI * 2);
  context.fill();
}
