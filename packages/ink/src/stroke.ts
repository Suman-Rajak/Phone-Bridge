/** One sample: x and y from 0 to 1 across the surface, ms since the stroke began, pressure 0–1. */
export type InkPoint = [x: number, y: number, t: number, pressure: number];

export type Stroke = {
  id: string;
  color: string;
  /** Line width as a fraction of the surface width, before speed and pressure. */
  baseWidth: number;
  points: InkPoint[];
};

export type Size = { width: number; height: number };
type Vec = { x: number; y: number };

/** A cubic Bézier piece with one width, drawn with round caps. */
export type InkSegment = {
  from: Vec;
  c1: Vec;
  c2: Vec;
  to: Vec;
  width: number;
};
/** A tap with no movement becomes a dot. */
export type InkDot = { x: number; y: number; radius: number };

/** The four marker colours offered on the phone. */
export const inkColors = [
  { name: "Black", value: "#111111" },
  { name: "Blue", value: "#2450f0" },
  { name: "Red", value: "#e5484d" },
  { name: "Green", value: "#18a058" },
] as const;

/** The two pen widths offered on the phone, as fractions of the surface width (tune). */
export const inkWidths = [
  { name: "Fine", value: 0.004 },
  { name: "Bold", value: 0.012 },
] as const;

/** Phones without pressure sensing report this, which leaves the width unchanged. */
export const defaultPressure = 0.5;

// Smooths the width between samples so it never jumps (tune).
const widthEase = 0.3;
// Speed is measured over at least this much time: touch screens deliver
// samples with uneven timing, and neighbour-to-neighbour speed flickers (tune).
const speedWindowMs = 24;
// Points closer than this (in pixels) add nothing but noise.
const minStep = 0.01;

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

/**
 * Faster strokes draw thinner, like a real marker. `speed` is in surface
 * widths per second; the curve is the roadmap's clamp(1.4 − speed ÷ 2).
 */
export function speedFactor(speed: number): number {
  return clamp(1.4 - speed / 2, 0.5, 1.4);
}

/** Pen pressure scales the width; the default pressure keeps it at 1. */
export function pressureFactor(pressure: number): number {
  return 0.5 + clamp(pressure, 0, 1);
}

/**
 * Turn a stroke's samples into drawable geometry in pixels: Catmull-Rom
 * through the points as cubic Béziers, each piece with its own width.
 */
export function strokeGeometry(
  stroke: Pick<Stroke, "baseWidth" | "points">,
  size: Size,
): { segments: InkSegment[]; dots: InkDot[] } {
  const points: { x: number; y: number; t: number; p: number }[] = [];
  for (const [x, y, t, p] of stroke.points) {
    const next = { x: x * size.width, y: y * size.height, t, p };
    const last = points.at(-1);
    if (
      last &&
      Math.abs(last.x - next.x) < minStep &&
      Math.abs(last.y - next.y) < minStep
    )
      continue;
    points.push(next);
  }
  if (!points.length || size.width <= 0) return { segments: [], dots: [] };

  const base = stroke.baseWidth * size.width;
  const widths: number[] = [];
  const travelled = [0];
  for (let i = 1; i < points.length; i++)
    travelled.push(
      travelled[i - 1] +
        Math.hypot(
          points[i].x - points[i - 1].x,
          points[i].y - points[i - 1].y,
        ),
    );
  let speed = 0;
  let from = 0;
  for (let i = 0; i < points.length; i++) {
    const point = points[i];
    while (from < i - 1 && point.t - points[from + 1].t >= speedWindowMs)
      from++;
    const dt = point.t - points[from].t;
    if (i > 0 && dt > 0)
      speed = (travelled[i] - travelled[from]) / size.width / (dt / 1000);
    const target = base * speedFactor(speed) * pressureFactor(point.p);
    widths.push(
      i ? widths[i - 1] + widthEase * (target - widths[i - 1]) : target,
    );
  }

  if (points.length === 1)
    return {
      segments: [],
      dots: [{ x: points[0].x, y: points[0].y, radius: widths[0] / 2 }],
    };

  const segments: InkSegment[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    segments.push({
      from: { x: p1.x, y: p1.y },
      c1: { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 },
      c2: { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 },
      to: { x: p2.x, y: p2.y },
      width: (widths[i] + widths[i + 1]) / 2,
    });
  }
  return { segments, dots: [] };
}
