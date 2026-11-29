import { describe, expect, test } from "vitest";
import {
  afterRamp,
  initialQuality,
  nextQuality,
  qualityScales,
  readQuality,
} from "./adaptive-quality.ts";
import type { QualitySample, QualityState } from "./adaptive-quality.ts";

const good: QualitySample = { limitedByBandwidth: false, lossFraction: 0 };
const congested: QualitySample = { limitedByBandwidth: true, lossFraction: 0 };
const lossy: QualitySample = { limitedByBandwidth: false, lossFraction: 0.06 };

function run(samples: QualitySample[], state: QualityState = initialQuality) {
  return samples.reduce((s, sample) => nextQuality(s, sample), state);
}

describe("nextQuality", () => {
  test("steps down 1 → 1.5 → 2 on bandwidth limits and stops at 2", () => {
    const scales = [1, 2, 3].map(
      (polls) => qualityScales[run(Array(polls).fill(congested)).step],
    );
    expect(scales).toEqual([1.5, 2, 2]);
  });

  test("treats loss above 5% as poor and exactly 5% as good", () => {
    expect(run([lossy]).step).toBe(1);
    expect(run([{ limitedByBandwidth: false, lossFraction: 0.05 }]).step).toBe(
      0,
    );
    expect(run([{ limitedByBandwidth: false, lossFraction: null }]).step).toBe(
      0,
    );
  });

  test("steps back up one level only after 10 s of good conditions", () => {
    const degraded = run([congested, congested]);
    expect(run(Array(4).fill(good), degraded).step).toBe(2);
    const once = run(Array(5).fill(good), degraded);
    expect(once.step).toBe(1);
    expect(run(Array(5).fill(good), once).step).toBe(0);
  });

  test("a poor sample restarts the recovery timer", () => {
    const degraded = run([congested]);
    const interrupted = run([good, good, good, good, lossy, good], degraded);
    expect(interrupted).toEqual({ step: 2, goodMs: 2000 });
  });

  test("does not accumulate recovery time at full quality", () => {
    expect(run(Array(20).fill(good))).toEqual(initialQuality);
  });
});

describe("afterRamp", () => {
  test("ignores the start-up bandwidth limit but not loss", () => {
    expect(afterRamp(false, congested, 4000)).toEqual({
      rampedUp: false,
      sample: { limitedByBandwidth: false, lossFraction: 0 },
    });
    expect(
      afterRamp(false, { ...congested, lossFraction: 0.2 }, 4000).sample,
    ).toEqual({ limitedByBandwidth: false, lossFraction: 0.2 });
  });

  test("ends at the first unlimited sample or after 30 s", () => {
    const ramped = afterRamp(false, good, 4000);
    expect(ramped.rampedUp).toBe(true);
    expect(afterRamp(ramped.rampedUp, congested, 6000).sample).toBe(congested);
    expect(afterRamp(false, congested, 30_000)).toEqual({
      rampedUp: true,
      sample: congested,
    });
  });
});

describe("readQuality", () => {
  const rows = (sent: number, lost: number, reason = "none") => [
    {
      id: "o",
      type: "outbound-rtp",
      kind: "video",
      packetsSent: sent,
      qualityLimitationReason: reason,
    },
    { id: "r", type: "remote-inbound-rtp", kind: "video", packetsLost: lost },
    { id: "a", type: "outbound-rtp", kind: "audio", packetsSent: 9e9 },
  ];

  test("reports the bandwidth limitation and no loss on the first poll", () => {
    const { sample, counters } = readQuality(rows(100, 3, "bandwidth"), null);
    expect(sample).toEqual({ limitedByBandwidth: true, lossFraction: null });
    expect(counters).toEqual({ sent: 100, lost: 3 });
  });

  test("measures loss between polls from the receiver report", () => {
    const { sample } = readQuality(rows(290, 13), { sent: 100, lost: 3 });
    expect(sample.limitedByBandwidth).toBe(false);
    expect(sample.lossFraction).toBeCloseTo(10 / 200);
  });

  test("ignores counters that went backwards or missing stats", () => {
    expect(readQuality(rows(50, 0), { sent: 100, lost: 3 }).sample).toEqual({
      limitedByBandwidth: false,
      lossFraction: null,
    });
    expect(readQuality([], null).sample).toEqual({
      limitedByBandwidth: false,
      lossFraction: null,
    });
  });
});
