import { expect, test } from "vitest";
import type { Corners } from "./types.ts";
import { refineCorners } from "./refine-corners.ts";
const seed: Corners = [
  { x: 12, y: 13 },
  { x: 83, y: 12 },
  { x: 84, y: 83 },
  { x: 13, y: 84 },
];
test("flat pixels and isolated gradients cannot move the quad", () => {
  const pixels = new Uint8Array(10000).fill(80);
  expect(refineCorners(pixels, 100, 100, seed)).toEqual(seed);
  pixels.fill(200, 1600, 1606);
  expect(refineCorners(pixels, 100, 100, seed)).toEqual(seed);
});
test("recovers the boundary despite a short band of clutter", () => {
  const pixels = new Uint8Array(10000).fill(40);
  for (let y = 16; y < 80; y++)
    for (let x = 16; x < 80; x++) pixels[y * 100 + x] = 190;
  for (let y = 12; y < 18; y++)
    for (let x = 45; x < 58; x++) pixels[y * 100 + x] = 240;
  const expected = [
    [15.5, 15.5],
    [79.5, 15.5],
    [79.5, 79.5],
    [15.5, 79.5],
  ];
  const result = refineCorners(pixels, 100, 100, seed);
  for (const [i, { x, y }] of result.entries())
    expect(Math.hypot(x - expected[i][0], y - expected[i][1])).toBeLessThan(
      2.5,
    );
});
test("rejects degenerate seeds and handles a page extending outside the frame", () => {
  const pixels = new Uint8Array(10000).fill(50);
  const degenerate: Corners = [seed[0], seed[0], seed[2], seed[3]];
  expect(refineCorners(pixels, 100, 100, degenerate)).toEqual(degenerate);
  const clipped: Corners = [{ x: -3, y: -4 }, seed[1], seed[2], seed[3]];
  expect(refineCorners(pixels, 100, 100, clipped)).toEqual(clipped);
});
