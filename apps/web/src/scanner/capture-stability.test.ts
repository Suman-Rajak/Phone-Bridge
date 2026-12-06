import { expect, test } from "vitest";
import type { Corners } from "@phonebridge/vision";
import { CaptureStability } from "./capture-stability";

const size = { width: 320, height: 240 };
const quad: Corners = [
  { x: 0.2, y: 0.2 },
  { x: 0.8, y: 0.2 },
  { x: 0.8, y: 0.8 },
  { x: 0.2, y: 0.8 },
];
const slide = (dx: number): Corners =>
  quad.map(({ x, y }) => ({ x: x + dx / size.width, y })) as Corners;

test("requires sharp corners within 1.5 percent of the diagonal for 500 ms", () => {
  const stability = new CaptureStability();
  expect(stability.sample(quad, 100, 0, size)).toBe(false);
  expect(stability.sample(slide(5), 100, 499, size)).toBe(false);
  expect(stability.sample(slide(5), 100, 500, size)).toBe(true);
  expect(stability.sample(slide(7), 100, 510, size)).toBe(false);
  expect(stability.sample(slide(7), 99, 800, size)).toBe(false);
  expect(stability.sample(slide(7), 100, 1_000, size)).toBe(false);
  expect(stability.sample(slide(7), 100, 1_500, size)).toBe(true);
});

test("rearms only after the captured page moves or leaves the camera", () => {
  const stability = new CaptureStability();
  stability.markCaptured(quad);
  expect(stability.sample(quad, 120, 1_000, size)).toBe(false);
  expect(stability.sample(null, 0, 1_100, size)).toBe(false);
  expect(stability.sample(quad, 120, 1_200, size)).toBe(false);
  expect(stability.sample(quad, 120, 1_700, size)).toBe(true);
});

test("book mode waits for new content even when the outline is lost or shifts", () => {
  const stability = new CaptureStability();
  const first = new Uint8Array(256).fill(190);
  const second = first.slice();
  second.fill(30, 30, 80);
  stability.markCaptured(quad, first);
  const sample = (at: number, content: Uint8Array) =>
    stability.sample(slide(8), 130, at, size, content, true);
  expect(stability.sample(null, 0, 500, size, undefined, true)).toBe(false);
  expect(sample(1000, first)).toBe(false);
  expect(sample(11000, new Uint8Array(256).fill(205))).toBe(false);
  expect(sample(11200, second)).toBe(false);
  expect(sample(11500, first)).toBe(false);
  expect(sample(11800, second)).toBe(false);
  stability.interruptHold();
  expect(sample(12300, second)).toBe(false);
  expect(sample(12800, second)).toBe(true);
  stability.markCaptured(quad, second);
  expect(sample(25000, second)).toBe(false);
});
