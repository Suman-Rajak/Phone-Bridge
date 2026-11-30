import { describe, expect, it } from "vitest";
import {
  completeStep,
  demoSteps,
  nextStep,
  noDemoProgress,
  stepForTransfer,
} from "./demo-guide";

describe("demo guide", () => {
  it("lists each step once, starting with pairing", () => {
    const ids = demoSteps.map(({ id }) => id);
    expect(ids[0]).toBe("pair");
    expect(new Set(ids).size).toBe(ids.length);
    expect(Object.keys(noDemoProgress).sort()).toEqual([...ids].sort());
  });

  it("points at the first unfinished step, in order", () => {
    expect(nextStep(noDemoProgress)).toBe("pair");
    let progress = completeStep(noDemoProgress, "pair");
    expect(nextStep(progress)).toBe("scan");
    // Steps done out of order still leave the earliest open step next.
    progress = completeStep(progress, "present");
    expect(nextStep(progress)).toBe("scan");
  });

  it("finishes once every step is done", () => {
    const done = demoSteps.reduce(
      (progress, { id }) => completeStep(progress, id),
      noDemoProgress,
    );
    expect(nextStep(done)).toBeNull();
  });

  it("keeps the same object when a step is already complete", () => {
    const progress = completeStep(noDemoProgress, "scan");
    expect(completeStep(progress, "scan")).toBe(progress);
    expect(noDemoProgress.scan).toBe(false);
  });

  it("maps received transfers to steps", () => {
    expect(stepForTransfer({ type: "scan.meta" })).toBe("scan");
    expect(stepForTransfer({ type: "clip.text" })).toBe("clipboard");
    expect(stepForTransfer({ type: "file.offer", kind: "clip-image" })).toBe(
      "clipboard",
    );
    expect(stepForTransfer({ type: "file.offer", kind: "file" })).toBeNull();
    expect(stepForTransfer({ type: "file.done" })).toBeNull();
  });
});
