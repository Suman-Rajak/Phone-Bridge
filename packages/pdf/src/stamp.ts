import { degrees, PDFDocument } from "pdf-lib";
import type { PDFImage, PDFPage } from "pdf-lib";
import type { PageStamp, PdfStamp } from "./placement.ts";

export type { PageStamp, PdfStamp } from "./placement.ts";

type Box = { x: number; y: number; width: number; height: number };

/**
 * Turn a stamp in reader coordinates into pdf-lib drawing options for a page
 * whose visible box is `box` (PDF user space, origin bottom left) and that is
 * shown turned clockwise by `rotation` degrees. The image is drawn turned the
 * other way so the reader sees it upright.
 */
export function stampDrawing(
  stamp: Omit<PdfStamp, "png">,
  box: Box,
  rotation: number,
): { x: number; y: number; width: number; height: number; rotate: number } {
  const turn = (((Math.round(rotation / 90) * 90) % 360) + 360) % 360;
  const { x: x0, y: y0, width: W, height: H } = box;
  // The reader's lower-left corner of the stamp is the image origin.
  const u = stamp.x;
  const v = stamp.y + stamp.height;
  const sideways = turn === 90 || turn === 270;
  const width = stamp.width * (sideways ? H : W);
  const height = stamp.height * (sideways ? W : H);
  switch (turn) {
    case 90:
      return { x: x0 + v * W, y: y0 + u * H, width, height, rotate: 90 };
    case 180:
      return {
        x: x0 + (1 - u) * W,
        y: y0 + v * H,
        width,
        height,
        rotate: 180,
      };
    case 270:
      return {
        x: x0 + (1 - v) * W,
        y: y0 + (1 - u) * H,
        width,
        height,
        rotate: 270,
      };
    default:
      return { x: x0 + u * W, y: y0 + (1 - v) * H, width, height, rotate: 0 };
  }
}

/** Draw stamps on a page, embedding each distinct image once per document. */
export async function drawStamps(
  document: PDFDocument,
  page: PDFPage,
  stamps: readonly PdfStamp[],
  images: Map<Uint8Array, PDFImage>,
): Promise<void> {
  const box = page.getCropBox();
  const rotation = page.getRotation().angle;
  for (const stamp of stamps) {
    let image = images.get(stamp.png);
    if (!image) {
      image = await document.embedPng(stamp.png);
      images.set(stamp.png, image);
    }
    const { rotate, ...place } = stampDrawing(stamp, box, rotation);
    page.drawImage(image, { ...place, rotate: degrees(rotate) });
  }
}

export class StampError extends Error {
  constructor(
    readonly code: "pdf_unreadable" | "no_stamps",
    message: string,
  ) {
    super(message);
  }
}

/** Add signatures to an existing PDF and return the new file's bytes. */
export async function stampPdf(
  bytes: Uint8Array,
  stamps: readonly PageStamp[],
): Promise<Uint8Array> {
  if (!stamps.length)
    throw new StampError("no_stamps", "Place your signature on a page first.");
  let document: PDFDocument;
  try {
    document = await PDFDocument.load(bytes, { updateMetadata: false });
  } catch {
    throw new StampError(
      "pdf_unreadable",
      "This PDF is protected or damaged, so it can’t be signed here.",
    );
  }
  const pages = document.getPages();
  const images = new Map<Uint8Array, PDFImage>();
  for (let index = 0; index < pages.length; index++) {
    const onPage = stamps.filter((stamp) => stamp.page === index);
    if (onPage.length) await drawStamps(document, pages[index], onPage, images);
  }
  return document.save();
}
