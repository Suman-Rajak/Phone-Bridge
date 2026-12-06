import type { OpenCvRuntime } from "./opencv.ts";
import type { Point } from "./types.ts";

type Mat = InstanceType<OpenCvRuntime["Mat"]>;

/** Paper is nearly colourless: HSV saturation (0–255) below this. */
const maxPaperSaturation = 45;
/** Paper is at least this bright relative to the frame's bright pixels. */
const minPaperBrightness = 0.6;
/** Opening size as a share of the shorter side; cuts thin bridges to clutter. */
const openingShare = 0.08;
/** A rectified column or row with less paper than this ends the page. */
const minLineFill = 0.6;
/** Trimming may remove at most this share of the quad from each side. */
const maxTrim = 0.35;
/**
 * The mask works at this longest side whatever the input size: handwriting
 * blurs into pale grey that still counts as paper, while a binding stays dark.
 */
const workingSide = 320;
/** Side of the square the paper mask is rectified into for trimming. */
const rectifiedSide = 256;

/**
 * Find a page as the largest bright, colourless region when edge detection
 * fails, for example on a patterned tablecloth whose edges merge with the
 * page border. The quad is then trimmed back to where the region is solid
 * paper, which drops a notebook's spiral binding and the facing page.
 * Returns four points in the given image's pixels, or null.
 */
export function detectPaperQuad(cv: OpenCvRuntime, rgba: Mat): Point[] | null {
  const scale = Math.min(1, workingSide / Math.max(rgba.cols, rgba.rows));
  if (scale === 1) return detectAtWorkingSize(cv, rgba);
  const small = new cv.Mat();
  try {
    cv.resize(
      rgba,
      small,
      new cv.Size(
        Math.max(1, Math.round(rgba.cols * scale)),
        Math.max(1, Math.round(rgba.rows * scale)),
      ),
      0,
      0,
      cv.INTER_AREA,
    );
    const points = detectAtWorkingSize(cv, small);
    return (
      points?.map(({ x, y }) => ({
        x: (x * rgba.cols) / small.cols,
        y: (y * rgba.rows) / small.rows,
      })) ?? null
    );
  } finally {
    small.delete();
  }
}

function detectAtWorkingSize(cv: OpenCvRuntime, rgba: Mat): Point[] | null {
  const width = rgba.cols;
  const height = rgba.rows;
  const rgb = new cv.Mat();
  const hsv = new cv.Mat();
  const channels = new cv.MatVector();
  const mask = new cv.Mat(height, width, cv.CV_8U);
  const side =
    Math.max(3, Math.round(openingShare * Math.min(width, height))) | 1;
  const opener = cv.getStructuringElement(
    cv.MORPH_ELLIPSE,
    new cv.Size(side, side),
  );
  const contours = new cv.MatVector();
  const hierarchy = new cv.Mat();
  const hull = new cv.Mat();
  const approximation = new cv.Mat();
  try {
    cv.cvtColor(rgba, rgb, cv.COLOR_RGBA2RGB);
    cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);
    cv.GaussianBlur(hsv, hsv, new cv.Size(5, 5), 0);
    cv.split(hsv, channels);
    const saturation = channels.get(1);
    const value = channels.get(2);
    try {
      const brightness = value.data;
      const histogram = new Uint32Array(256);
      for (const level of brightness) histogram[level]++;
      let seen = 0;
      let bright = 255;
      for (let level = 0; level < 256; level++) {
        seen += histogram[level];
        if (seen >= 0.9 * brightness.length) {
          bright = level;
          break;
        }
      }
      const floor = bright * minPaperBrightness;
      let paper = 0;
      for (let i = 0; i < brightness.length; i++) {
        const on =
          saturation.data[i] < maxPaperSaturation && brightness[i] > floor;
        mask.data[i] = on ? 255 : 0;
        if (on) paper++;
      }
      // Nothing to separate: an empty frame, or a close-up that is all paper.
      const share = paper / brightness.length;
      if (share < 0.2 || share > 0.95) return null;
    } finally {
      saturation.delete();
      value.delete();
    }

    // Opening only removes white: a binding's narrow dark band survives it,
    // which is what lets the trim below find the page edge.
    cv.morphologyEx(mask, mask, cv.MORPH_OPEN, opener);
    cv.findContours(
      mask,
      contours,
      hierarchy,
      cv.RETR_EXTERNAL,
      cv.CHAIN_APPROX_SIMPLE,
    );
    let largest = -1;
    let largestArea = 0;
    for (let index = 0; index < contours.size(); index++) {
      const contour = contours.get(index);
      const area = cv.contourArea(contour);
      contour.delete();
      if (area > largestArea) {
        largestArea = area;
        largest = index;
      }
    }
    if (largest < 0 || largestArea < 0.2 * width * height) return null;

    const contour = contours.get(largest);
    try {
      cv.convexHull(contour, hull);
    } finally {
      contour.delete();
    }
    let quad: Point[] | null = null;
    for (const share of [0.02, 0.03, 0.04, 0.06, 0.08]) {
      cv.approxPolyDP(
        hull,
        approximation,
        share * cv.arcLength(hull, true),
        true,
      );
      if (approximation.rows === 4) {
        const points = approximation.data32S;
        quad = [0, 2, 4, 6].map((offset) => ({
          x: points[offset],
          y: points[offset + 1],
        }));
        break;
      }
    }
    if (!quad) quad = cv.RotatedRect.points(cv.minAreaRect(hull));
    // A second pass rectifies with the trimmed quad, so its columns line up
    // with the page and the cut lands on the binding rather than across it.
    const first = trimToPaper(cv, mask, orderClockwise(quad));
    return trimToPaper(cv, mask, orderClockwise(first));
  } finally {
    approximation.delete();
    hull.delete();
    hierarchy.delete();
    contours.delete();
    opener.delete();
    mask.delete();
    channels.delete();
    hsv.delete();
    rgb.delete();
  }
}

/** Order four points clockwise from the top-left (smallest x + y). */
function orderClockwise(points: Point[]): Point[] {
  const cx = points.reduce((sum, p) => sum + p.x, 0) / points.length;
  const cy = points.reduce((sum, p) => sum + p.y, 0) / points.length;
  const sorted = [...points].sort(
    (a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx),
  );
  const start = sorted.reduce(
    (best, p, index) =>
      p.x + p.y < sorted[best].x + sorted[best].y ? index : best,
    0,
  );
  return sorted.map((_, index) => sorted[(start + index) % 4]);
}

/** The longest run of well-filled lines that contains the middle line. */
function solidRun(fill: Float64Array): [number, number] {
  const middle = Math.floor(fill.length / 2);
  let start = middle;
  let end = middle;
  while (start > 0 && fill[start - 1] >= minLineFill) start--;
  while (end < fill.length - 1 && fill[end + 1] >= minLineFill) end++;
  const limit = Math.floor(maxTrim * fill.length);
  return [Math.min(start, limit), Math.max(end, fill.length - 1 - limit)];
}

/**
 * Rectify the mask inside the quad, find the solid run of columns and rows
 * through its middle, and map that rectangle back to image pixels.
 */
function trimToPaper(cv: OpenCvRuntime, mask: Mat, quad: Point[]): Point[] {
  const last = rectifiedSide - 1;
  const source = cv.matFromArray(
    4,
    1,
    cv.CV_32FC2,
    quad.flatMap(({ x, y }) => [x, y]),
  );
  const target = cv.matFromArray(4, 1, cv.CV_32FC2, [
    0,
    0,
    last,
    0,
    last,
    last,
    0,
    last,
  ]);
  const forward = cv.getPerspectiveTransform(source, target);
  const backward = cv.getPerspectiveTransform(target, source);
  const flat = new cv.Mat();
  try {
    cv.warpPerspective(
      mask,
      flat,
      forward,
      new cv.Size(rectifiedSide, rectifiedSide),
      cv.INTER_NEAREST,
    );
    const columns = new Float64Array(rectifiedSide);
    const rows = new Float64Array(rectifiedSide);
    for (let y = 0; y < rectifiedSide; y++)
      for (let x = 0; x < rectifiedSide; x++)
        if (flat.data[y * rectifiedSide + x]) {
          columns[x]++;
          rows[y]++;
        }
    for (let i = 0; i < rectifiedSide; i++) {
      columns[i] /= rectifiedSide;
      rows[i] /= rectifiedSide;
    }
    const [left, right] = solidRun(columns);
    const [top, bottom] = solidRun(rows);
    const m = backward.data64F;
    return [
      [left, top],
      [right, top],
      [right, bottom],
      [left, bottom],
    ].map(([u, v]) => {
      const z = m[6] * u + m[7] * v + m[8];
      return {
        x: (m[0] * u + m[1] * v + m[2]) / z,
        y: (m[3] * u + m[4] * v + m[5]) / z,
      };
    });
  } finally {
    flat.delete();
    backward.delete();
    forward.delete();
    target.delete();
    source.delete();
  }
}
