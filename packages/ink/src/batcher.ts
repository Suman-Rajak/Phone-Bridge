import type { InkPoint } from "./stroke.ts";

/** Batch interval from the roadmap: one message per display frame. */
export const inkBatchMs = 16;
/** The protocol's largest `ink.points` batch. */
export const inkBatchMax = 256;

/**
 * Collects samples and sends them at most every 16 ms, in batches the
 * protocol accepts, so a fast stylus never floods the control channel.
 */
export class PointBatcher {
  private buffer: InkPoint[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly send: (points: InkPoint[]) => void) {}

  push(point: InkPoint): void {
    this.buffer.push(point);
    this.timer ??= setTimeout(() => this.flush(), inkBatchMs);
  }

  /** Send everything now, for example when the stroke ends. */
  flush(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    while (this.buffer.length) this.send(this.buffer.splice(0, inkBatchMax));
  }

  /** Drop pending samples without sending them. */
  cancel(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    this.buffer = [];
  }
}
