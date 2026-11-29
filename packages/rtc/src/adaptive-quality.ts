/** Resolution divisors applied to the shared camera, from full quality down. */
export const qualityScales = [1, 1.5, 2] as const;
export const qualityIntervalMs = 2_000;
export const qualityRecoveryMs = 10_000;
export const qualityLossLimit = 0.05;
/**
 * Bandwidth estimation reports a limit for many seconds while it ramps up after
 * the track starts. Ignore that flag until the encoder first runs unlimited or
 * this much time passes (tune). Loss still counts during the ramp.
 */
export const qualityRampMs = 30_000;

export type QualityState = { step: number; goodMs: number };
export type QualitySample = {
  limitedByBandwidth: boolean;
  lossFraction: number | null;
};
export type QualityCounters = { sent: number; lost: number };

type StatsRow = { id: string; type: string } & Record<string, unknown>;

export const initialQuality: QualityState = { step: 0, goodMs: 0 };

/** Step down one level per poor sample; step up only after sustained good samples. */
export function nextQuality(
  state: QualityState,
  sample: QualitySample,
  elapsedMs = qualityIntervalMs,
): QualityState {
  const poor =
    sample.limitedByBandwidth ||
    (sample.lossFraction !== null && sample.lossFraction > qualityLossLimit);
  if (poor)
    return {
      step: Math.min(state.step + 1, qualityScales.length - 1),
      goodMs: 0,
    };
  const goodMs = state.goodMs + elapsedMs;
  if (state.step > 0 && goodMs >= qualityRecoveryMs)
    return { step: state.step - 1, goodMs: 0 };
  return { step: state.step, goodMs: state.step > 0 ? goodMs : 0 };
}

const count = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;

/**
 * Read the video sender's limitation and the loss since the previous poll.
 * Loss comes from the receiver's RTCP report, so it is null until packets flow.
 */
export function readQuality(
  rows: readonly StatsRow[],
  previous: QualityCounters | null,
): { sample: QualitySample; counters: QualityCounters } {
  const outbound = rows.find(
    (row) => row.type === "outbound-rtp" && row.kind === "video",
  );
  const remote = rows.find(
    (row) => row.type === "remote-inbound-rtp" && row.kind === "video",
  );
  const counters = {
    sent: count(outbound?.packetsSent),
    lost: count(remote?.packetsLost),
  };
  const sent = previous ? counters.sent - previous.sent : 0;
  const lost = previous ? counters.lost - previous.lost : 0;
  return {
    sample: {
      limitedByBandwidth: outbound?.qualityLimitationReason === "bandwidth",
      lossFraction: sent > 0 && lost >= 0 ? lost / (sent + lost) : null,
    },
    counters,
  };
}

/** Hide the start-up bandwidth limit until the encoder first runs unlimited. */
export function afterRamp(
  rampedUp: boolean,
  sample: QualitySample,
  elapsedMs: number,
): { rampedUp: boolean; sample: QualitySample } {
  const done =
    rampedUp || !sample.limitedByBandwidth || elapsedMs >= qualityRampMs;
  return {
    rampedUp: done,
    sample: done ? sample : { ...sample, limitedByBandwidth: false },
  };
}

/** Apply a resolution divisor to every encoding of a sender. */
export async function applyQualityScale(
  sender: RTCRtpSender,
  scale: number,
): Promise<boolean> {
  const parameters = sender.getParameters();
  if (!parameters.encodings?.length) return false;
  for (const encoding of parameters.encodings)
    encoding.scaleResolutionDownBy = scale;
  await sender.setParameters(parameters);
  return true;
}

/** Poll a video sender and adapt its resolution until the returned stop is called. */
export function adaptSenderQuality(
  sender: RTCRtpSender,
  onScale?: (scale: number) => void,
): () => void {
  if (
    typeof sender.getStats !== "function" ||
    typeof sender.getParameters !== "function" ||
    typeof sender.setParameters !== "function"
  )
    return () => {};
  let state = initialQuality,
    counters: QualityCounters | null = null,
    busy = false,
    stopped = false,
    rampedUp = false;
  const started = performance.now();
  const timer = setInterval(() => {
    if (busy) return;
    busy = true;
    void (async () => {
      const report = await sender.getStats();
      const rows: StatsRow[] = [];
      report.forEach((row: StatsRow) => rows.push(row));
      const reading = readQuality(rows, counters);
      counters = reading.counters;
      const ramp = afterRamp(
        rampedUp,
        reading.sample,
        performance.now() - started,
      );
      rampedUp = ramp.rampedUp;
      const next = nextQuality(state, ramp.sample);
      if (next.step !== state.step && !stopped) {
        const scale = qualityScales[next.step];
        // Keep the previous level when the browser rejects the change.
        if (!(await applyQualityScale(sender, scale))) return;
        if (stopped) return;
        onScale?.(scale);
      }
      state = next;
    })()
      .catch(() => {
        // A failed poll leaves the current level in place until the next one.
      })
      .finally(() => {
        busy = false;
      });
  }, qualityIntervalMs);
  return () => {
    stopped = true;
    clearInterval(timer);
  };
}
