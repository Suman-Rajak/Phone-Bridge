import type { Corners } from "@phonebridge/vision";

/** Mean corner distance in normalized frame units (0–1). */
export function cornerDistance(a: Corners, b: Corners): number {
  return (
    a.reduce((sum, p, i) => sum + Math.hypot(p.x - b[i].x, p.y - b[i].y), 0) / 4
  );
}

/** Changes smaller than this are detector noise; the page holds still. */
const deadZone = 0.006;
/** A change larger than this is a jump: a misdetection or the page moved. */
const jumpDistance = 0.12;
/** A jump is believed only after this many consecutive agreeing detections. */
const jumpConfirmations = 3;
/** How close repeated jump candidates must be to count as agreeing. */
const candidateAgreement = 0.04;
/** Base smoothing for normal motion (roadmap EMA α = 0.3, *tune*). */
const baseAlpha = 0.3;
/** Fast motion catches up with at most this much of the gap per detection. */
const maxAlpha = 0.8;
/** Detections remembered for the per-coordinate median. */
const historySize = 3;
/** The first page is shown after this many consecutive agreeing detections. */
const firstConfirmations = 2;

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function medianCorners(history: Corners[]): Corners {
  return history[0].map((_, i) => ({
    x: median(history.map((corners) => corners[i].x)),
    y: median(history.map((corners) => corners[i].y)),
  })) as Corners;
}

/**
 * Turn a stream of noisy page detections into steady corners for the live
 * warp: tiny changes are ignored, single-frame outliers are filtered by a
 * median, and a large jump is only accepted once several detections agree.
 * A missed detection keeps the last page.
 */
export function createPageStabilizer() {
  let shown: Corners | undefined;
  let candidate: { corners: Corners; count: number } | undefined;
  let history: Corners[] = [];

  function agree(next: Corners, needed: number): boolean {
    if (
      candidate &&
      cornerDistance(candidate.corners, next) < candidateAgreement
    )
      candidate = { corners: next, count: candidate.count + 1 };
    else candidate = { corners: next, count: 1 };
    return candidate.count >= needed;
  }

  return {
    /** Feed one detection (null when none was found); returns corners to show. */
    push(next: Corners | null): Corners | undefined {
      if (!next) return shown;
      if (!shown) {
        if (agree(next, firstConfirmations)) {
          shown = next;
          history = [next];
          candidate = undefined;
        }
        return shown;
      }
      const distance = cornerDistance(shown, next);
      if (distance > jumpDistance) {
        if (agree(next, jumpConfirmations)) {
          shown = next;
          history = [next];
          candidate = undefined;
        }
        return shown;
      }
      candidate = undefined;
      history = [...history, next].slice(-historySize);
      const target = medianCorners(history);
      const gap = cornerDistance(shown, target);
      if (gap < deadZone) return shown;
      const alpha = Math.min(maxAlpha, Math.max(baseAlpha, gap / 0.05));
      shown = shown.map((p, i) => ({
        x: p.x + alpha * (target[i].x - p.x),
        y: p.y + alpha * (target[i].y - p.y),
      })) as Corners;
      return shown;
    },
    reset() {
      shown = undefined;
      candidate = undefined;
      history = [];
    },
  };
}
