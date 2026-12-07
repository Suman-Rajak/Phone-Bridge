import { crc32, deflateSync, inflateSync } from "node:zlib";
import { strokeGeometry } from "../src/stroke.ts";
import type { Size, Stroke } from "../src/stroke.ts";

/**
 * A small, deterministic software rasterizer for golden images: it stamps
 * anti-aliased discs along each Bézier piece using only arithmetic and
 * square roots, so the bytes match on every machine. Browsers draw the same
 * geometry with the canvas; this checks the geometry the canvas receives.
 */
export function rasterize(strokes: readonly Stroke[], size: Size) {
  const { width, height } = size;
  const rgba = new Uint8ClampedArray(width * height * 4).fill(255);
  for (const stroke of strokes) {
    const coverage = new Float32Array(width * height);
    const stamp = (cx: number, cy: number, radius: number) => {
      const r = Math.max(radius, 0.5);
      const x0 = Math.max(0, Math.floor(cx - r - 1));
      const x1 = Math.min(width - 1, Math.ceil(cx + r + 1));
      const y0 = Math.max(0, Math.floor(cy - r - 1));
      const y1 = Math.min(height - 1, Math.ceil(cy + r + 1));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const d = Math.sqrt((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2);
          const c = Math.min(1, Math.max(0, r + 0.5 - d));
          const i = y * width + x;
          if (c > coverage[i]) coverage[i] = c;
        }
    };
    const { segments, dots } = strokeGeometry(stroke, size);
    for (const dot of dots) stamp(dot.x, dot.y, dot.radius);
    for (const { from, c1, c2, to, width: w } of segments) {
      const length =
        Math.hypot(c1.x - from.x, c1.y - from.y) +
        Math.hypot(c2.x - c1.x, c2.y - c1.y) +
        Math.hypot(to.x - c2.x, to.y - c2.y);
      const steps = Math.max(1, Math.ceil(length / 0.5));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const u = 1 - t;
        const a = u * u * u,
          b = 3 * u * u * t,
          c = 3 * u * t * t,
          d = t * t * t;
        stamp(
          a * from.x + b * c1.x + c * c2.x + d * to.x,
          a * from.y + b * c1.y + c * c2.y + d * to.y,
          w / 2,
        );
      }
    }
    const colour = [1, 3, 5].map((at) =>
      parseInt(stroke.color.slice(at, at + 2), 16),
    );
    for (let i = 0; i < coverage.length; i++) {
      const c = coverage[i];
      if (!c) continue;
      for (let k = 0; k < 3; k++)
        rgba[i * 4 + k] = Math.round(rgba[i * 4 + k] * (1 - c) + colour[k] * c);
    }
  }
  return { width, height, data: rgba };
}

function chunk(type: string, data: Buffer): Buffer {
  const size = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const check = Buffer.alloc(4);
  check.writeUInt32BE(crc32(body));
  return Buffer.concat([size, body, check]);
}

/** Encode RGBA pixels as PNG bytes. */
export function png(image: {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}): Buffer {
  const format = Buffer.alloc(13);
  format.writeUInt32BE(image.width);
  format.writeUInt32BE(image.height, 4);
  format[8] = 8;
  format[9] = 6;
  const rowSize = image.width * 4;
  const rows = Buffer.alloc(image.height * (rowSize + 1));
  for (let row = 0; row < image.height; row++)
    rows.set(
      image.data.subarray(row * rowSize, (row + 1) * rowSize),
      row * (rowSize + 1) + 1,
    );
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", format),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/**
 * Read back pixels from a PNG written by `png` (one IDAT, no filters).
 * Comparing pixels, not bytes, keeps the test independent of zlib versions.
 */
export function pixels(file: Buffer): Uint8ClampedArray {
  const width = file.readUInt32BE(16);
  const height = file.readUInt32BE(20);
  const start = 33;
  const length = file.readUInt32BE(start);
  const rows = inflateSync(file.subarray(start + 8, start + 8 + length));
  const rowSize = width * 4;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let row = 0; row < height; row++)
    data.set(
      rows.subarray(row * (rowSize + 1) + 1, (row + 1) * (rowSize + 1)),
      row * rowSize,
    );
  return data;
}
