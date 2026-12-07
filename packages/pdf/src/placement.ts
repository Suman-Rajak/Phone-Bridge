/**
 * A signature image placed on a page. `x`, `y`, `width` and `height` are
 * fractions of the page as the reader sees it, measured from the top left.
 */
export type PdfStamp = {
  png: Uint8Array;
  x: number;
  y: number;
  width: number;
  height: number;
};

/** A stamp on one page of an existing PDF; `page` counts from 0. */
export type PageStamp = PdfStamp & { page: number };

/** Where a stamp sits before sizing: top-left corner and width, as fractions. */
export type StampPlacement = { x: number; y: number; width: number };

export const stampLimits = { minWidth: 0.08, maxWidth: 0.9 };

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

/**
 * Keep a signature box on the page and in proportion. `pageAspect` and
 * `imageAspect` are width ÷ height; the box height follows from both.
 */
export function fitStamp(
  placement: StampPlacement,
  pageAspect: number,
  imageAspect: number,
): { x: number; y: number; width: number; height: number } {
  // The height can never exceed the page, which caps the width too.
  const widestFit = imageAspect / pageAspect;
  const width = clamp(
    placement.width,
    Math.min(stampLimits.minWidth, widestFit),
    Math.min(stampLimits.maxWidth, widestFit),
  );
  const height = (width * pageAspect) / imageAspect;
  return {
    x: clamp(placement.x, 0, 1 - width),
    y: clamp(placement.y, 0, 1 - height),
    width,
    height,
  };
}

/** The default spot: lower right, a third of the page wide, clear of the edges. */
export function defaultPlacement(
  pageAspect: number,
  imageAspect: number,
): ReturnType<typeof fitStamp> {
  const width = 0.32;
  const height = (width * pageAspect) / imageAspect;
  return fitStamp(
    { x: 1 - width - 0.06, y: 1 - height - 0.08, width },
    pageAspect,
    imageAspect,
  );
}
