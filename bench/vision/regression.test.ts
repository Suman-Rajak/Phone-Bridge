import { expect, test } from "vitest";
import { checkVisionScore } from "./regression.ts";

const reference = {
  dataset: "sample",
  mode: "preview",
  frames: 9,
  meanIoU: 0.8,
};

test("accepts an improvement and the exact tolerance; rejects a greater drop", () => {
  for (const meanIoU of [0.9, 0.8, 0.78])
    expect(() =>
      checkVisionScore({ ...reference, meanIoU }, reference),
    ).not.toThrow();
  expect(() =>
    checkVisionScore({ ...reference, meanIoU: 0.7799 }, reference),
  ).toThrow("fell more than 0.02");
});

test("rejects incompatible samples and invalid scores", () => {
  for (const change of [
    { dataset: "other" },
    { mode: "refine" },
    { frames: 8 },
    { meanIoU: NaN },
    { meanIoU: 2 },
  ])
    expect(() =>
      checkVisionScore(reference, { ...reference, ...change }),
    ).toThrow();
});
