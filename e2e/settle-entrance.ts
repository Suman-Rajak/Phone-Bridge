import type { Page } from "@playwright/test";

/** Measure the final text contrast while continuous status indicators keep running. */
export async function settleEntrance(page: Page) {
  await page.evaluate(async () => {
    const animations = document
      .getAnimations()
      .filter(
        (animation) =>
          animation.effect?.getComputedTiming().endTime !== Infinity,
      );
    await Promise.allSettled(animations.map((animation) => animation.finished));
  });
}
