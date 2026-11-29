/**
 * Ten seconds of a phone held still at 60 Hz, in degrees: white sensor noise
 * (σ 0.2°) plus a 9 Hz physiological tremor (0.08°). It is synthesized with a
 * fixed seed so the test is deterministic; replace it with a real recording
 * from `bench/rt` once device runs exist (T21).
 */
function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return (state + 0.5) / 2 ** 32;
  };
}

const random = seeded(20261128);
function gaussian() {
  return Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
}

export const restTrace: readonly number[] = Array.from(
  { length: 600 },
  (_, i) => 0.2 * gaussian() + 0.08 * Math.sin((2 * Math.PI * 9 * i) / 60),
);
