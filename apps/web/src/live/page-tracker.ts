import type { Corners } from "@phonebridge/vision";
import { validPageCorners } from "@phonebridge/vision/rectify";
import { createVisionWorker } from "@phonebridge/vision/worker";
import type { VisionRequest, VisionResponse } from "@phonebridge/vision/worker";
import { createPageStabilizer } from "./page-stabilizer";

export function trackPage(
  video: HTMLVideoElement,
  locked: () => boolean,
  found: (corners: Corners) => void,
  missing: (error: boolean) => void,
) {
  const surface =
    typeof OffscreenCanvas === "function"
      ? new OffscreenCanvas(480, 1)
      : document.createElement("canvas");
  const context = surface.getContext("2d", { willReadFrequently: true }) as
    CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!context) throw new Error("Frame reader unavailable");
  const worker = createVisionWorker();
  const stabilizer = createPageStabilizer();
  let previous: Corners | undefined,
    pending = false,
    stopped = false,
    failed = false,
    lastTime = -1;
  function fail() {
    failed = true;
    worker.terminate();
    missing(true);
  }
  worker.onerror = fail;
  worker.onmessageerror = fail;
  worker.onmessage = ({ data }: MessageEvent<VisionResponse>) => {
    pending = false;
    if (stopped || locked()) return;
    if ("error" in data) {
      fail();
      return;
    }
    const detection =
      "detection" in data && data.detection && !data.detection.fallback
        ? (data.detection.corners.map((p) => ({
            x: p.x / surface.width,
            y: p.y / surface.height,
          })) as Corners)
        : null;
    const shown = stabilizer.push(
      detection && validPageCorners(detection) ? detection : null,
    );
    if (!shown) {
      missing(false);
      return;
    }
    // Only redraw when the steady corners actually moved.
    if (shown !== previous) {
      previous = shown;
      found(shown);
    }
  };
  function sample() {
    if (
      failed ||
      pending ||
      locked() ||
      video.readyState < 2 ||
      !video.videoWidth ||
      lastTime === video.currentTime
    )
      return;
    lastTime = video.currentTime;
    try {
      const width = Math.min(480, video.videoWidth),
        height = Math.max(
          1,
          Math.round((width * video.videoHeight) / video.videoWidth),
        );
      if (surface.width !== width) surface.width = width;
      if (surface.height !== height) surface.height = height;
      context!.drawImage(video, 0, 0, width, height);
      const { data } = context!.getImageData(0, 0, width, height);
      pending = true;
      worker.postMessage(
        {
          id: 1,
          mode: "preview",
          frame: { width, height, data },
        } satisfies VisionRequest,
        [data.buffer],
      );
    } catch {
      fail();
    }
  }
  const timer = setInterval(sample, 120);
  sample();
  return () => {
    stopped = true;
    clearInterval(timer);
    worker.terminate();
  };
}
