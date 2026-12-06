import { beforeAll, expect, test } from "vitest";
import { loadOpenCv } from "./opencv.ts";
import type { OpenCvRuntime } from "./opencv.ts";
import { detectPaperQuad } from "./paper-mask.ts";
import type { Point } from "./types.ts";

let cv: OpenCvRuntime;
beforeAll(async () => {
  cv = await loadOpenCv();
});

const width = 320;
const height = 240;
const page = { left: 40, top: 30, right: 210, bottom: 215 };

/**
 * A notebook page on a patterned tablecloth: saturated colour blocks with
 * pale motifs, a page with lines of writing, a dark spiral binding that stops
 * short of the page's top and bottom, and the facing page beyond it.
 */
function notebookPhoto() {
  const data = new Uint8ClampedArray(width * height * 4);
  const cloth = [
    [30, 140, 90],
    [220, 120, 40],
    [40, 90, 200],
  ];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      let rgb = cloth[(Math.floor(x / 40) + Math.floor(y / 40)) % 3];
      // Pale cloth motifs, small enough for the opening to remove.
      if (
        (x % 40) - 20 < 4 &&
        (x % 40) - 20 > -4 &&
        (y % 40) - 20 < 4 &&
        (y % 40) - 20 > -4
      )
        rgb = [235, 235, 230];
      const onPage =
        x >= page.left && x < page.right && y >= page.top && y < page.bottom;
      const binding =
        x >= page.right && x < page.right + 8 && y >= 45 && y < 200;
      const facing =
        x >= page.right && x < 300 && y >= page.top && y < page.bottom;
      if (binding) rgb = [45, 45, 50];
      else if (onPage || facing)
        rgb =
          (y - page.top) % 14 < 2 && x > page.left + 12
            ? [70, 70, 90]
            : [236, 236, 232];
      data[i] = rgb[0];
      data[i + 1] = rgb[1];
      data[i + 2] = rgb[2];
      data[i + 3] = 255;
    }
  const rgba = new cv.Mat(height, width, cv.CV_8UC4);
  rgba.data.set(data);
  return rgba;
}

function near(point: Point, x: number, y: number) {
  return Math.hypot(point.x - x, point.y - y);
}

test("finds a notebook page on a patterned cloth and stops at the binding", () => {
  const rgba = notebookPhoto();
  try {
    const quad = detectPaperQuad(cv, rgba);
    expect(quad).not.toBeNull();
    const [tl, tr, br, bl] = quad!;
    const tolerance = 0.05 * width;
    expect(near(tl, page.left, page.top)).toBeLessThan(tolerance);
    expect(near(tr, page.right, page.top)).toBeLessThan(tolerance);
    expect(near(br, page.right, page.bottom)).toBeLessThan(tolerance);
    expect(near(bl, page.left, page.bottom)).toBeLessThan(tolerance);
  } finally {
    rgba.delete();
  }
});

test("gives up on frames with no separable paper", () => {
  for (const level of [0, 128]) {
    const rgba = new cv.Mat(height, width, cv.CV_8UC4);
    rgba.data.set(new Uint8ClampedArray(width * height * 4).fill(level));
    try {
      expect(detectPaperQuad(cv, rgba)).toBeNull();
    } finally {
      rgba.delete();
    }
  }
});
