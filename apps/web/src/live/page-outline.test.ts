import { expect, test } from "vitest";
import { clampSplit, compareIntroMs } from "./page-outline";

test("the split stays between 20% and 80%", () => {
  expect(clampSplit(5)).toBe(20);
  expect(clampSplit(50.4)).toBe(50);
  expect(clampSplit(95)).toBe(80);
});

test("sessions open on the comparison for ten seconds", () => {
  expect(compareIntroMs).toBe(10_000);
});
