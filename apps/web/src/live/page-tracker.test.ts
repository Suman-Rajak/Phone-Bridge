import { expect, test } from "vitest";
import type { Corners } from "@phonebridge/vision";
import { smoothCorners } from "./page-tracker";

test("initializes from the first page and applies a 0.3 EMA to each corner", () => {
  const first: Corners = [
    { x: 0.1, y: 0.2 },
    { x: 0.7, y: 0.1 },
    { x: 0.8, y: 0.6 },
    { x: 0.2, y: 0.8 },
  ];
  const next = first.map((p) => ({ x: p.x + 0.1, y: p.y - 0.1 })) as Corners;
  expect(smoothCorners(undefined, first)).toEqual(first);
  const result = smoothCorners(first, next);
  first.forEach((p, i) => {
    expect(result[i].x).toBeCloseTo(p.x + 0.03);
    expect(result[i].y).toBeCloseTo(p.y - 0.03);
  });
});
