import { expect, test } from "vitest";
import { jitterRms, parseTrace, percentile, summarise } from "./metrics.ts";

test("jitter is the RMS distance from the mean position", () => {
  const samples = [
    { t: 0, x: 9, y: 10, latencyMs: null },
    { t: 1, x: 11, y: 10, latencyMs: null },
  ];
  expect(jitterRms(samples)).toBe(1);
  expect(jitterRms(samples.slice(0, 1))).toBeNull();
});

test("nearest-rank percentiles", () => {
  const values = Array.from({ length: 100 }, (_, i) => i + 1);
  expect(percentile(values, 50)).toBe(50);
  expect(percentile(values, 95)).toBe(95);
  expect(percentile([7], 95)).toBe(7);
  expect(percentile([], 50)).toBeNull();
});

test("summarises rate, jitter and latency and rejects other files", () => {
  const trace = parseTrace({
    version: 1,
    surface: { width: 1200, height: 675 },
    samples: Array.from({ length: 61 }, (_, i) => ({
      t: i * (1000 / 60),
      x: 600,
      y: 300,
      latencyMs: i < 31 ? 20 : 40,
    })),
  });
  const result = summarise(trace);
  expect(result.rateHz).toBeCloseTo(60);
  expect(result.jitterRmsPx).toBe(0);
  expect(result.latencyP50Ms).toBe(20);
  expect(result.latencyP95Ms).toBe(40);
  expect(() => parseTrace({ samples: [] })).toThrow("pointer trace");
});
