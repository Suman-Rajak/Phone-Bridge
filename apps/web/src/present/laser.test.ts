import { expect, test } from "vitest";
import { laserTrailMs, trimTrail } from "./laser";

test("keeps trail points for 150 ms and drops older or future points", () => {
  const now = 1000;
  const points = [
    { x: 0, y: 0, t: now - laserTrailMs - 1 },
    { x: 1, y: 1, t: now - laserTrailMs },
    { x: 2, y: 2, t: now - 10 },
    { x: 3, y: 3, t: now + 5 },
  ];
  expect(trimTrail(points, now).map((p) => p.x)).toEqual([1, 2]);
});
