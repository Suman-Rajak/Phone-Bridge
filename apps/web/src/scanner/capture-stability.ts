import type { Corners } from "@phonebridge/vision";

type FrameSize = { width: number; height: number };
type Anchor = { corners: Corners; since: number; signature?: Uint8Array };

const sharpnessThreshold = 100;
const holdMs = 500;
const movementLimit = 0.015;

/** Track a stable document against the first sample, including slow cumulative drift. */
export class CaptureStability {
  private anchor: Anchor | undefined;
  private lastPage?: Uint8Array;
  private captured: Corners | undefined;

  interruptHold(): void {
    this.anchor = undefined;
  }

  reset(): void {
    this.anchor = undefined;
    this.captured = undefined;
    this.lastPage = undefined;
  }

  markCaptured(corners?: Corners, signature?: Uint8Array): void {
    this.anchor = undefined;
    this.captured = corners;
    this.lastPage = signature;
  }

  sample(
    corners: Corners | null,
    sharpness: number,
    at: number,
    size: FrameSize,
    signature?: Uint8Array,
    book = false,
  ): boolean {
    if (
      book &&
      (!corners ||
        !signature ||
        (this.lastPage && samePage(this.lastPage, signature)))
    ) {
      this.anchor = undefined;
      return false;
    }
    if (!corners) {
      this.reset();
      return false;
    }
    if (!book && this.captured) {
      if (withinDistance(this.captured, corners, size)) return false;
      this.reset();
    }
    if (sharpness < sharpnessThreshold) {
      this.anchor = undefined;
      return false;
    }
    if (
      !this.anchor ||
      !withinDistance(this.anchor.corners, corners, size) ||
      (book &&
        signature &&
        this.anchor.signature &&
        !samePage(this.anchor.signature, signature))
    ) {
      this.anchor = { corners, since: at, signature };
      return false;
    }
    return at - this.anchor.since >= holdMs;
  }
}

function withinDistance(
  from: Corners,
  to: Corners,
  { width, height }: FrameSize,
): boolean {
  const limit = movementLimit * Math.hypot(width, height);
  return from.every((point, index) => {
    const difference = to[index];
    return (
      Math.hypot(
        (point.x - difference.x) * width,
        (point.y - difference.y) * height,
      ) <= limit
    );
  });
}

// Ignore changes in overall exposure. A changed region must cover several cells.
function samePage(previous: Uint8Array, current: Uint8Array): boolean {
  const shift =
    current.reduce((sum, value, i) => sum + value - previous[i], 0) /
    current.length;
  let changed = 0;
  for (let i = 0; i < current.length; i++) {
    if (Math.abs(current[i] - previous[i] - shift) > 20) changed++;
  }
  return changed < current.length * 0.04;
}
