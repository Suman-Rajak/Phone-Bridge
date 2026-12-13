import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { buildResults } from "./results.ts";

test("every published measurement has a finite value and a checked-in source", () => {
  const results = buildResults(process.cwd());
  expect(results.length).toBeGreaterThan(0);
  for (const row of results) {
    expect(existsSync(row.source), row.source).toBe(true);
    expect(Number.isFinite(row.value)).toBe(true);
  }
});
test("a missing source stops generation", () => {
  expect(() => buildResults("missing-results-directory")).toThrow(/ENOENT/);
});
