import { expect, test } from "vitest";
import type { Corners } from "@phonebridge/vision";
import { cornerDistance, createPageStabilizer } from "./page-stabilizer";

const page: Corners = [
  { x: 0.2, y: 0.15 },
  { x: 0.75, y: 0.18 },
  { x: 0.78, y: 0.85 },
  { x: 0.18, y: 0.82 },
];

function shift(corners: Corners, dx: number, dy = 0): Corners {
  return corners.map((p) => ({ x: p.x + dx, y: p.y + dy })) as Corners;
}

/** Deterministic noise in [-amount, amount] per coordinate. */
function noisy(corners: Corners, seed: number, amount: number): Corners {
  let state = seed;
  const next = () =>
    ((state = (state * 16807) % 2147483647) / 2147483647) * 2 - 1;
  return corners.map((p) => ({
    x: p.x + next() * amount,
    y: p.y + next() * amount,
  })) as Corners;
}

test("shows the first page only once two detections agree", () => {
  const stabilizer = createPageStabilizer();
  expect(stabilizer.push(page)).toBeUndefined();
  expect(stabilizer.push(page)).toEqual(page);
});

test("holds a still page steady through detector noise", () => {
  const stabilizer = createPageStabilizer();
  stabilizer.push(page);
  const start = stabilizer.push(page)!;
  let worst = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const shown = stabilizer.push(noisy(page, seed, 0.004))!;
    worst = Math.max(worst, cornerDistance(shown, start));
  }
  // Roadmap target: still-page jitter under 1% of the diagonal.
  expect(worst).toBeLessThan(0.01);
});

test("ignores a single wrong detection and keeps the page when one is missed", () => {
  const stabilizer = createPageStabilizer();
  stabilizer.push(page);
  stabilizer.push(page);
  const wrong = shift(page, 0.3, 0.2);
  expect(stabilizer.push(wrong)).toEqual(page);
  expect(stabilizer.push(null)).toEqual(page);
  expect(stabilizer.push(page)).toEqual(page);
});

test("accepts a real jump after three agreeing detections", () => {
  const stabilizer = createPageStabilizer();
  stabilizer.push(page);
  stabilizer.push(page);
  const moved = shift(page, 0.25);
  expect(stabilizer.push(moved)).toEqual(page);
  expect(stabilizer.push(moved)).toEqual(page);
  expect(stabilizer.push(moved)).toEqual(moved);
});

test("follows normal movement and catches up", () => {
  const stabilizer = createPageStabilizer();
  stabilizer.push(page);
  stabilizer.push(page);
  const target = shift(page, 0.06);
  let shown = page;
  for (let i = 0; i < 6; i++) shown = stabilizer.push(target)!;
  expect(cornerDistance(shown, target)).toBeLessThan(0.006);
});
