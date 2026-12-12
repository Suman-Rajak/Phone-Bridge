import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { detectDocument, loadOpenCv } from "../../packages/vision/src/index.ts";
import type { Frame } from "../../packages/vision/src/types.ts";
import { downloadSmartDoc } from "../../scripts/download-smartdoc.ts";
import { readSmartDocSample } from "./smartdoc.ts";

// Supply the detector from a checkout of the comparison revision. Both
// implementations receive the same decoded frames and OpenCV runtime.
const path = process.argv[2];
if (!path)
  throw new Error("Pass the path to the comparison revision's detect.ts");
const { detectDocument: reference } = (await import(
  pathToFileURL(resolve(path)).href
)) as { detectDocument: typeof detectDocument };
const cv = await loadOpenCv();
const originals: Frame[] = [],
  previews: Frame[] = [];
for await (const { frame } of readSmartDocSample(await downloadSmartDoc())) {
  originals.push(frame);
  const source = new cv.Mat(frame.height, frame.width, cv.CV_8UC4);
  const small = new cv.Mat();
  try {
    source.data.set(frame.data);
    const scale = 320 / Math.max(frame.width, frame.height);
    cv.resize(
      source,
      small,
      new cv.Size(
        Math.round(frame.width * scale),
        Math.round(frame.height * scale),
      ),
      0,
      0,
      cv.INTER_AREA,
    );
    previews.push({
      width: small.cols,
      height: small.rows,
      data: new Uint8ClampedArray(small.data),
    });
  } finally {
    source.delete();
    small.delete();
  }
}
function quantile(values: number[], q: number) {
  const sorted = [...values].sort((a, b) => a - b);
  return Number(sorted[Math.floor((sorted.length - 1) * q)].toFixed(3));
}
for (const [input, frames] of [
  ["camera preview", previews],
  ["decoded source", originals],
] as const) {
  const before: number[] = [],
    after: number[] = [],
    diff: number[] = [];
  function run(detect: typeof detectDocument) {
    const start = performance.now();
    for (const frame of frames) detect(cv, frame, "preview");
    return (performance.now() - start) / frames.length;
  }
  for (let i = 0; i < 36; i++) {
    let a, b;
    if (i % 2) {
      a = run(reference);
      b = run(detectDocument);
    } else {
      b = run(detectDocument);
      a = run(reference);
    }
    if (i >= 6) {
      before.push(a);
      after.push(b);
      diff.push(b - a);
    }
  }
  process.stdout.write(
    JSON.stringify({
      input,
      frames: frames.length,
      pairedRounds: diff.length,
      unit: "ms/frame",
      referenceMedian: quantile(before, 0.5),
      candidateMedian: quantile(after, 0.5),
      pairedDeltaMedian: quantile(diff, 0.5),
      pairedDeltaQ1: quantile(diff, 0.25),
      pairedDeltaQ3: quantile(diff, 0.75),
    }) + "\n",
  );
}
