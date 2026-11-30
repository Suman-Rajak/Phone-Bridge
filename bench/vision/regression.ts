export type VisionScore = {
  dataset: string;
  mode: string;
  frames: number;
  meanIoU: number;
};

/** Compare like-for-like runs of the fixed sample and reject invalid reference data. */
export function checkVisionScore(measured: VisionScore, baseline: VisionScore) {
  if (
    !baseline ||
    measured.dataset !== baseline.dataset ||
    measured.mode !== baseline.mode ||
    measured.frames !== baseline.frames ||
    !Number.isInteger(measured.frames) ||
    measured.frames <= 0
  )
    throw new Error(
      "The baseline and measured run must cover the same dataset, mode and frames.",
    );
  for (const value of [measured.meanIoU, baseline.meanIoU]) {
    if (!Number.isFinite(value) || value < 0 || value > 1)
      throw new Error("Mean IoU must be a finite number between 0 and 1.");
  }
  if (measured.meanIoU + 0.02 + Number.EPSILON < baseline.meanIoU)
    throw new Error(
      `Mean IoU ${measured.meanIoU} fell more than 0.02 below baseline ${baseline.meanIoU}.`,
    );
}
