import { strokeGeometry } from "./stroke.ts";
import type { Size, Stroke } from "./stroke.ts";

/** The part of a 2D canvas context that ink drawing uses. */
export interface InkContext {
  lineWidth: number;
  lineCap: CanvasLineCap;
  lineJoin: CanvasLineJoin;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  fillStyle: string | CanvasGradient | CanvasPattern;
  beginPath(): void;
  moveTo(x: number, y: number): void;
  bezierCurveTo(
    cp1x: number,
    cp1y: number,
    cp2x: number,
    cp2y: number,
    x: number,
    y: number,
  ): void;
  arc(x: number, y: number, radius: number, start: number, end: number): void;
  fill(): void;
  stroke(): void;
}

/** Draw one stroke in surface pixels. */
export function drawStroke(context: InkContext, stroke: Stroke, size: Size) {
  const { segments, dots } = strokeGeometry(stroke, size);
  context.lineCap = "round";
  context.lineJoin = "round";
  context.strokeStyle = stroke.color;
  context.fillStyle = stroke.color;
  for (const dot of dots) {
    context.beginPath();
    context.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
    context.fill();
  }
  // Pieces of nearly the same width share one path: stroking each piece alone
  // overlaps anti-aliased caps at every joint and leaves visible beads. A new
  // path starts only where the width has drifted noticeably (tune).
  let runWidth = -1;
  for (const { from, c1, c2, to, width } of segments) {
    if (Math.abs(width - runWidth) > Math.max(0.35, runWidth * 0.08)) {
      if (runWidth >= 0) context.stroke();
      context.beginPath();
      context.lineWidth = width;
      context.moveTo(from.x, from.y);
      runWidth = width;
    }
    context.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, to.x, to.y);
  }
  if (runWidth >= 0) context.stroke();
}

/** Draw strokes in order, oldest first. */
export function drawStrokes(
  context: InkContext,
  strokes: readonly Stroke[],
  size: Size,
) {
  for (const stroke of strokes) drawStroke(context, stroke, size);
}
