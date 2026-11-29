export type TraceSample = {
  t: number;
  x: number;
  y: number;
  latencyMs: number | null;
};
export type PointerTrace = {
  version: 1;
  surface: { width: number; height: number };
  samples: TraceSample[];
};

/** RMS distance, in pixels, of each pointer position from the mean position. */
export function jitterRms(samples: readonly TraceSample[]): number | null {
  if (samples.length < 2) return null;
  const mx = samples.reduce((s, p) => s + p.x, 0) / samples.length;
  const my = samples.reduce((s, p) => s + p.y, 0) / samples.length;
  return Math.sqrt(
    samples.reduce((s, p) => s + (p.x - mx) ** 2 + (p.y - my) ** 2, 0) /
      samples.length,
  );
}

/** Nearest-rank percentile; `p` from 0 to 100. */
export function percentile(
  values: readonly number[],
  p: number,
): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(sorted.length, Math.max(1, rank)) - 1];
}

/** Summarise a trace recorded with the presenter's debug recorder. */
export function summarise(trace: PointerTrace) {
  const { samples } = trace;
  const latencies = samples
    .map((s) => s.latencyMs)
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  const duration = samples.length
    ? samples[samples.length - 1].t - samples[0].t
    : 0;
  return {
    samples: samples.length,
    durationMs: Math.round(duration),
    rateHz: duration > 0 ? (samples.length - 1) / (duration / 1000) : null,
    jitterRmsPx: jitterRms(samples),
    latencyP50Ms: percentile(latencies, 50),
    latencyP95Ms: percentile(latencies, 95),
    surface: trace.surface,
  };
}

/** Reject files that are not pointer traces before reporting numbers. */
export function parseTrace(value: unknown): PointerTrace {
  const trace = value as Partial<PointerTrace>;
  if (
    trace?.version !== 1 ||
    !Array.isArray(trace.samples) ||
    typeof trace.surface?.width !== "number" ||
    !trace.samples.every(
      (s) =>
        Number.isFinite(s?.t) &&
        Number.isFinite(s?.x) &&
        Number.isFinite(s?.y) &&
        (s.latencyMs === null || Number.isFinite(s.latencyMs)),
    )
  )
    throw new Error("This file is not a PhoneBridge pointer trace.");
  return trace as PointerTrace;
}
