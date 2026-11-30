/** One Euro filter settings: cutoffs in hertz, beta per unit of speed. */
export type OneEuroOptions = {
  minCutoff: number;
  beta: number;
  dCutoff: number;
};

/** Tuned for orientation angles in degrees (tune with `bench/rt`). */
export const pointerFilter: OneEuroOptions = {
  minCutoff: 1.0,
  beta: 0.007,
  dCutoff: 1.0,
};

function smoothing(cutoffHz: number, dtSeconds: number): number {
  const tau = 1 / (2 * Math.PI * cutoffHz);
  return 1 / (1 + tau / dtSeconds);
}

/**
 * Speed-adaptive low-pass filter (Casiez, Roussel and Vogel, CHI 2012):
 * heavy smoothing while still, little lag while moving fast.
 */
export class OneEuroFilter {
  private value: number | undefined;
  private speed = 0;
  private time = 0;

  constructor(private readonly options: OneEuroOptions = pointerFilter) {}

  /** Filter one sample taken at `timeMs` (monotonic milliseconds). */
  filter(sample: number, timeMs: number): number {
    if (this.value === undefined || !Number.isFinite(this.value)) {
      this.value = sample;
      this.time = timeMs;
      this.speed = 0;
      return sample;
    }
    // Duplicate or reordered timestamps would divide by zero; assume 60 Hz.
    const dt = timeMs > this.time ? (timeMs - this.time) / 1000 : 1 / 60;
    this.time = Math.max(this.time, timeMs);
    const rawSpeed = (sample - this.value) / dt;
    this.speed += smoothing(this.options.dCutoff, dt) * (rawSpeed - this.speed);
    const cutoff =
      this.options.minCutoff + this.options.beta * Math.abs(this.speed);
    this.value += smoothing(cutoff, dt) * (sample - this.value);
    return this.value;
  }

  /** Forget history so the next sample starts fresh. */
  reset(): void {
    this.value = undefined;
    this.speed = 0;
  }
}
