import type { Corners } from "@phonebridge/vision";

/** How long every doc-cam session opens on the before/after view. */
export const compareIntroMs = 10_000;

/** Keep the split between the camera and flattened panes usable. */
export function clampSplit(percent: number): number {
  return Math.min(80, Math.max(20, Math.round(percent)));
}

/**
 * Trace the tracked page on an overlay that covers the camera picture.
 * Corners are normalized to the video frame, which the overlay matches.
 */
export function drawPageOutline(
  canvas: HTMLCanvasElement,
  corners: Corners | null,
): void {
  const ratio = window.devicePixelRatio || 1;
  const width = Math.round(canvas.clientWidth * ratio),
    height = Math.round(canvas.clientHeight * ratio);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return;
  context.clearRect(0, 0, width, height);
  if (!corners || !width || !height) return;
  context.strokeStyle = context.fillStyle = getComputedStyle(canvas).color;
  context.lineWidth = 3 * ratio;
  context.lineJoin = "round";
  context.beginPath();
  corners.forEach((p, i) =>
    i
      ? context.lineTo(p.x * width, p.y * height)
      : context.moveTo(p.x * width, p.y * height),
  );
  context.closePath();
  context.stroke();
  for (const p of corners) {
    context.beginPath();
    context.arc(p.x * width, p.y * height, 5 * ratio, 0, Math.PI * 2);
    context.fill();
  }
}
