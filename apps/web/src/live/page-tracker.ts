import type { Corners } from "@phonebridge/vision";
import { validPageCorners } from "@phonebridge/vision/rectify";
import { createVisionWorker } from "@phonebridge/vision/worker";
import type { VisionRequest, VisionResponse } from "@phonebridge/vision/worker";

/** Follow page motion while filtering small detector variations. */
export function smoothCorners(
  previous: Corners | undefined,
  next: Corners,
): Corners {
  if (!previous) return next;
  return next.map((p, i) => ({
    x: previous[i].x + 0.3 * (p.x - previous[i].x),
    y: previous[i].y + 0.3 * (p.y - previous[i].y),
  })) as Corners;
}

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
    if (!("detection" in data) || !data.detection || data.detection.fallback) {
      if (!previous) missing(false);
      return;
    }
    const next = data.detection.corners.map((p) => ({
      x: p.x / surface.width,
      y: p.y / surface.height,
    })) as Corners;
    if (!validPageCorners(next)) return;
    previous = smoothCorners(previous, next);
    found(previous);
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
  const timer = setInterval(sample, 200);
  sample();
  return () => {
    stopped = true;
    clearInterval(timer);
    worker.terminate();
  };
}
