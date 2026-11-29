import { describe, expect, test } from "vitest";
import {
  aimOffset,
  approach,
  eulerToAim,
  mapPointer,
  OneEuroFilter,
  PointerTracker,
  quaternionToAim,
  wrapDegrees,
} from "./index.ts";
import { restTrace } from "../test/rest-trace.ts";

const hz = 60;
const frame = 1000 / hz;

function rms(values: readonly number[], about = 0) {
  return Math.sqrt(
    values.reduce((sum, v) => sum + (v - about) ** 2, 0) / values.length,
  );
}

describe("OneEuroFilter", () => {
  test("a constant input stays exactly constant", () => {
    const filter = new OneEuroFilter();
    for (let i = 0; i < 600; i++)
      expect(filter.filter(4.25, i * frame)).toBe(4.25);
  });

  test("a step converges to the new value without overshoot", () => {
    const filter = new OneEuroFilter();
    let out = 0;
    for (let i = 0; i < 60; i++) out = filter.filter(0, i * frame);
    const seen: number[] = [];
    for (let i = 60; i < 240; i++)
      seen.push((out = filter.filter(10, i * frame)));
    expect(Math.max(...seen)).toBeLessThanOrEqual(10);
    expect(seen.every((v, i) => i === 0 || v >= seen[i - 1])).toBe(true);
    expect(Math.abs(out - 10)).toBeLessThan(0.05);
  });

  test("cuts jitter on a noisy at-rest trace by at least 70%", () => {
    const filter = new OneEuroFilter();
    const filtered = restTrace.map((v, i) => filter.filter(v, i * frame));
    // Ignore the first second while the filter settles.
    const raw = rms(restTrace.slice(hz));
    const smooth = rms(filtered.slice(hz));
    expect(1 - smooth / raw).toBeGreaterThanOrEqual(0.7);
  });

  test("handles repeated timestamps without producing NaN", () => {
    const filter = new OneEuroFilter();
    filter.filter(1, 100);
    expect(Number.isFinite(filter.filter(2, 100))).toBe(true);
  });
});

describe("angles", () => {
  test("wraps across 0/360", () => {
    expect(wrapDegrees(359 - 1)).toBe(-2);
    expect(wrapDegrees(1 - 359)).toBe(2);
    expect(wrapDegrees(180)).toBe(-180);
    expect(aimOffset(eulerToAim(358, 0), eulerToAim(2, 0)).dx).toBeCloseTo(4);
  });

  test("a quaternion and the matching Euler angles give the same aim", () => {
    // Build R = Rz(alpha)·Rx(beta) as a quaternion, as DeviceOrientation defines it.
    const alpha = (30 * Math.PI) / 180,
      beta = (12 * Math.PI) / 180;
    const qz = [0, 0, Math.sin(alpha / 2), Math.cos(alpha / 2)];
    const qx = [Math.sin(beta / 2), 0, 0, Math.cos(beta / 2)];
    const [x1, y1, z1, w1] = qz,
      [x2, y2, z2, w2] = qx;
    const q = [
      w1 * x2 + x1 * w2 + y1 * z2 - z1 * y2,
      w1 * y2 - x1 * z2 + y1 * w2 + z1 * x2,
      w1 * z2 + x1 * y2 - y1 * x2 + z1 * w2,
      w1 * w2 - x1 * x2 - y1 * y2 - z1 * z2,
    ];
    const fromQuaternion = quaternionToAim(q);
    const fromEuler = eulerToAim(30, 12);
    expect(fromQuaternion.yaw).toBeCloseTo(fromEuler.yaw);
    expect(fromQuaternion.pitch).toBeCloseTo(fromEuler.pitch);
    expect(fromEuler).toEqual({ yaw: -30, pitch: 12 });
  });
});

describe("pointer mapping", () => {
  test("30° spans the width, up is up, and the result is clamped", () => {
    expect(mapPointer(0, 0, 1200, 800)).toEqual({ x: 600, y: 400 });
    expect(mapPointer(7.5, 0, 1200, 800).x).toBe(900);
    expect(mapPointer(0, 5, 1200, 800).y).toBe(200);
    expect(mapPointer(40, -40, 1200, 800)).toEqual({ x: 1200, y: 800 });
  });

  test("interpolation moves toward the target and reaches it", () => {
    let p = { x: 0, y: 0 };
    p = approach(p, { x: 100, y: 50 }, 12);
    expect(p.x).toBeCloseTo(50);
    for (let i = 0; i < 20; i++) p = approach(p, { x: 100, y: 50 }, frame);
    expect(p.x).toBeCloseTo(100, 1);
  });
});

describe("PointerTracker", () => {
  test("offsets are relative to the aim at recenter", () => {
    const tracker = new PointerTracker();
    expect(tracker.update({ yaw: 50, pitch: 3 }, 0)).toEqual({ dx: 0, dy: 0 });
    tracker.recenter();
    expect(tracker.update({ yaw: -20, pitch: 10 }, 20)).toEqual({
      dx: 0,
      dy: 0,
    });
    const { dx } = tracker.update({ yaw: -10, pitch: 10 }, 20 + 2000);
    expect(dx).toBeGreaterThan(0);
  });
});
