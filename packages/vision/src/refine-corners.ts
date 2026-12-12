import type { Corners, Point } from "./types.ts";

type Edge = {
  origin: Point;
  tx: number;
  ty: number;
  length: number;
  slope: number;
  offset: number;
};
type Sample = { along: number; distance: number; strength: number };

function intensity(gray: Uint8Array, width: number, x: number, y: number) {
  const ix = Math.floor(x),
    iy = Math.floor(y),
    fx = x - ix,
    fy = y - iy,
    i = iy * width + ix;
  return (
    (gray[i] * (1 - fx) + gray[i + 1] * fx) * (1 - fy) +
    (gray[i + width] * (1 - fx) + gray[i + width + 1] * fx) * fy
  );
}

function fitSide(
  gray: Uint8Array,
  width: number,
  height: number,
  a: Point,
  b: Point,
  band: number,
): Edge | null {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length < 12) return null;
  const tx = (b.x - a.x) / length,
    ty = (b.y - a.y) / length;
  const line = { origin: a, tx, ty, length, slope: 0, offset: 0 };
  const samples: Sample[] = [];
  const count = 24;
  for (let i = 0; i < count; i++) {
    const along = (0.08 + (0.84 * i) / (count - 1)) * length;
    const x = a.x + along * tx,
      y = a.y + along * ty;
    let best = 7,
      offset = 0;
    for (let k = -band; k <= band; k++) {
      const cx = x - k * ty,
        cy = y + k * tx;
      if (cx < 2 || cy < 2 || cx >= width - 3 || cy >= height - 3) continue;
      const contrast = Math.abs(
        intensity(gray, width, cx - 1.5 * ty, cy + 1.5 * tx) -
          intensity(gray, width, cx + 1.5 * ty, cy - 1.5 * tx),
      );
      if (contrast > best) {
        best = contrast;
        offset = k;
      }
    }
    if (best > 7)
      samples.push({ along, distance: offset, strength: Math.min(64, best) });
  }
  if (samples.length < count / 2) return line;
  // Vote for a line across distant samples. Text strokes and corner clutter
  // cannot dominate just by having a stronger local gradient.
  const support = (slope: number, offset: number) =>
    samples.reduce((score, p) => {
      const residual = Math.abs(p.distance - (slope * p.along + offset));
      return score + p.strength * Math.max(0, 1 - residual / 2);
    }, 0);
  const original = support(0, 0);
  let best = original,
    m = 0,
    c = 0;
  for (let i = 0; i < samples.length; i += 2)
    for (let j = i + 1; j < samples.length; j += 2) {
      const p = samples[i],
        q = samples[j],
        span = q.along - p.along;
      if (span < length * 0.35) continue;
      const slope = (q.distance - p.distance) / span,
        offset = p.distance - slope * p.along;
      if (
        Math.max(Math.abs(offset), Math.abs(offset + slope * length)) >
        band + 2
      )
        continue;
      const score = support(slope, offset);
      if (score > best) {
        best = score;
        m = slope;
        c = offset;
      }
    }
  const inliers = samples.filter(
    (p) => Math.abs(p.distance - m * p.along - c) < 1.5,
  );
  if (inliers.length < count / 2) return line;
  const meanX = inliers.reduce((v, p) => v + p.along, 0) / inliers.length;
  const meanY = inliers.reduce((v, p) => v + p.distance, 0) / inliers.length;
  let xy = 0,
    xx = 0;
  for (const p of inliers) {
    xy += (p.along - meanX) * (p.distance - meanY);
    xx += (p.along - meanX) ** 2;
  }
  if (xx <= 0) return line;
  const slope = xy / xx,
    offset = meanY - slope * meanX;
  return support(slope, offset) > original + 12
    ? { ...line, slope, offset }
    : line;
}

function intersect(a: Edge, b: Edge): Point | null {
  const ax = a.origin.x - a.ty * a.offset,
    ay = a.origin.y + a.tx * a.offset;
  const bx = b.origin.x - b.ty * b.offset,
    by = b.origin.y + b.tx * b.offset;
  const dx = a.tx - a.slope * a.ty,
    dy = a.ty + a.slope * a.tx;
  const ex = b.tx - b.slope * b.ty,
    ey = b.ty + b.slope * b.tx;
  const det = dx * ey - dy * ex;
  if (Math.abs(det) < 0.15) return null;
  const t = ((bx - ax) * ey - (by - ay) * ex) / det;
  return { x: ax + t * dx, y: ay + t * dy };
}

/** Fit supported image edges and intersect them in working-image pixels. */
export function refineCorners(
  gray: Uint8Array,
  width: number,
  height: number,
  quad: Corners,
): Corners {
  const shortest = Math.min(
    ...quad.map((p, i) =>
      Math.hypot(p.x - quad[(i + 1) % 4].x, p.y - quad[(i + 1) % 4].y),
    ),
  );
  const band = Math.max(2, Math.min(14, Math.round(shortest * 0.16)));
  const sides = quad.map((a, i) =>
    fitSide(gray, width, height, a, quad[(i + 1) % 4], band),
  );
  if (sides.some((s) => !s) || sides.every((s) => !s?.slope && !s?.offset))
    return quad;
  const result: Corners = [...quad];
  for (let i = 0; i < 4; i++) {
    const p = intersect(sides[(i + 3) % 4]!, sides[i]!);
    if (!p || Math.hypot(p.x - quad[i].x, p.y - quad[i].y) > 2 * (band + 2))
      return quad;
    result[i] = p;
  }
  for (let i = 0; i < 4; i++) {
    const a = result[i],
      b = result[(i + 1) % 4],
      c = result[(i + 2) % 4];
    if ((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) <= 0) return quad;
  }
  return result;
}
