/** One received pointer sample, mapped to slide pixels. */
export type TraceSample = {
  t: number;
  x: number;
  y: number;
  latencyMs: number | null;
};

/** `bench/rt` reads ten seconds of samples, as the roadmap's jitter test needs. */
export const traceMs = 10_000;

/** Save a pointer trace for `pnpm bench:rt` (debug mode only). */
export function downloadTrace(
  samples: readonly TraceSample[],
  surface: { width: number; height: number },
): void {
  const body = JSON.stringify({ version: 1, surface, samples });
  const url = URL.createObjectURL(
    new Blob([body], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "pointer-trace.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
