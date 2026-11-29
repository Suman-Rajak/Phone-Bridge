import { aimOffset } from "./angles.ts";
import type { Aim } from "./angles.ts";
import { OneEuroFilter, pointerFilter } from "./one-euro.ts";
import type { OneEuroOptions } from "./one-euro.ts";

/** Turn raw aims into filtered offsets from the aim held at recenter. */
export class PointerTracker {
  private center: Aim | undefined;
  private readonly x: OneEuroFilter;
  private readonly y: OneEuroFilter;

  constructor(options: OneEuroOptions = pointerFilter) {
    this.x = new OneEuroFilter(options);
    this.y = new OneEuroFilter(options);
  }

  /** The next aim becomes the centre of the screen. */
  recenter(): void {
    this.center = undefined;
    this.x.reset();
    this.y.reset();
  }

  update(aim: Aim, timeMs: number): { dx: number; dy: number } {
    this.center ??= aim;
    const { dx, dy } = aimOffset(aim, this.center);
    return { dx: this.x.filter(dx, timeMs), dy: this.y.filter(dy, timeMs) };
  }
}
