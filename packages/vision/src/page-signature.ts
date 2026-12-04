import type { Frame, Corners } from "./types.ts";

/** Sample the page interior in document coordinates so the table and minor drift have little effect. */
export function pageSignature(
  frame: Frame,
  [tl, tr, br, bl]: Corners,
): Uint8Array {
  const cells = 16;
  const samples = 6;
  const side = cells * samples;
  const sums = new Uint32Array(cells * cells);
  for (let row = 0; row < side; row++) {
    const v = 0.05 + (0.9 * (row + 0.5)) / side;
    const lx = tl.x + (bl.x - tl.x) * v,
      ly = tl.y + (bl.y - tl.y) * v;
    const rx = tr.x + (br.x - tr.x) * v,
      ry = tr.y + (br.y - tr.y) * v;
    for (let col = 0; col < side; col++) {
      const u = 0.05 + (0.9 * (col + 0.5)) / side;
      const x = Math.min(
        frame.width - 1,
        Math.max(0, Math.floor(lx + (rx - lx) * u)),
      );
      const y = Math.min(
        frame.height - 1,
        Math.max(0, Math.floor(ly + (ry - ly) * u)),
      );
      const i = 4 * (y * frame.width + x);
      sums[Math.floor(row / samples) * cells + Math.floor(col / samples)] +=
        frame.data[i] + 2 * frame.data[i + 1] + frame.data[i + 2];
    }
  }
  return Uint8Array.from(sums, (value) =>
    Math.round(value / (4 * samples * samples)),
  );
}
