import { readFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";
import { degrees, PDFDocument } from "pdf-lib";
import { expect, test } from "vitest";
import { readPdfImages, readPdfPageSizes } from "../test/read-pdf.ts";
import { createPdf, pdfPageSize } from "./create-pdf.ts";
import type { PdfPage } from "./create-pdf.ts";
import { defaultPlacement, fitStamp, stampLimits } from "./placement.ts";
import { stampDrawing, StampError, stampPdf } from "./stamp.ts";

const jpeg = readFileSync(new URL("../test/blank.jpg", import.meta.url));

/** A tiny opaque PNG, enough for pdf-lib to embed. */
function png(width = 6, height = 2): Uint8Array {
  const chunk = (type: string, data: Buffer) => {
    const size = Buffer.alloc(4);
    size.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const check = Buffer.alloc(4);
    check.writeUInt32BE(crc32(body));
    return Buffer.concat([size, body, check]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  const rows = Buffer.alloc(height * (width * 4 + 1));
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

test("keeps a signature box on the page, in proportion and within size limits", () => {
  // A 3:1 signature on a portrait page (aspect 0.7) is 0.7/3 as tall as wide.
  expect(fitStamp({ x: 0.5, y: 0.5, width: 0.3 }, 0.7, 3)).toEqual({
    x: 0.5,
    y: 0.5,
    width: 0.3,
    height: (0.3 * 0.7) / 3,
  });
  const pushed = fitStamp({ x: 0.95, y: 1.2, width: 0.3 }, 0.7, 3);
  expect(pushed.x + pushed.width).toBeCloseTo(1);
  expect(pushed.y + pushed.height).toBeCloseTo(1);
  expect(fitStamp({ x: -1, y: -1, width: 0.01 }, 1, 3)).toMatchObject({
    x: 0,
    y: 0,
    width: stampLimits.minWidth,
  });
  expect(fitStamp({ x: 0, y: 0, width: 5 }, 1, 3).width).toBe(
    stampLimits.maxWidth,
  );
  // A tall image on a wide page is capped by the page height instead.
  const tall = fitStamp({ x: 0, y: 0, width: 0.9 }, 3, 1);
  expect(tall.height).toBeCloseTo(1);
  const corner = defaultPlacement(0.7, 3);
  expect(corner.x).toBeGreaterThan(0.5);
  expect(corner.y + corner.height).toBeLessThan(1);
});

/** Where a user-space point appears to the reader, as fractions from the top left. */
function seen(
  [X, Y]: [number, number],
  box: { x: number; y: number; width: number; height: number },
  rotation: number,
) {
  const s = (X - box.x) / box.width;
  const t = 1 - (Y - box.y) / box.height;
  return rotation === 90
    ? [1 - t, s]
    : rotation === 180
      ? [1 - s, 1 - t]
      : rotation === 270
        ? [t, 1 - s]
        : [s, t];
}

test.each([0, 90, 180, 270])(
  "draws a stamp upright where the reader placed it on a page turned %i°",
  (rotation) => {
    const box = { x: 10, y: 20, width: 600, height: 800 };
    const stamp = { x: 0.1, y: 0.2, width: 0.3, height: 0.1 };
    const draw = stampDrawing(stamp, box, rotation);
    const angle = (draw.rotate * Math.PI) / 180;
    const cos = Math.round(Math.cos(angle)),
      sin = Math.round(Math.sin(angle));
    // pdf-lib draws the unit square through translate · rotate · scale.
    const corner = (i: number, j: number): [number, number] => [
      draw.x + cos * i * draw.width - sin * j * draw.height,
      draw.y + sin * i * draw.width + cos * j * draw.height,
    ];
    const close = (actual: number[], expected: number[]) =>
      actual.forEach((value, k) => expect(value).toBeCloseTo(expected[k], 9));
    // Image origin is the reader's lower left; +x is reader right; +y is reader up.
    close(seen(corner(0, 0), box, rotation), [0.1, 0.3]);
    close(seen(corner(1, 0), box, rotation), [0.4, 0.3]);
    close(seen(corner(0, 1), box, rotation), [0.1, 0.2]);
    close(seen(corner(1, 1), box, rotation), [0.4, 0.2]);
  },
);

test("puts a signature on a scanned page at the chosen spot and inside the size target", async () => {
  const signature = png();
  const page: PdfPage = {
    jpeg: new Blob([jpeg], { type: "image/jpeg" }),
    width: 720,
    height: 1000,
    a4: false,
    stamps: [{ png: signature, x: 0.5, y: 0.75, width: 0.3, height: 0.072 }],
  };
  const bytes = await createPdf([page, { ...page }], 200_000, async () => ({
    encode: async () => new Uint8Array(jpeg),
    close() {},
  }));
  expect(bytes.byteLength).toBeLessThanOrEqual(200_000);
  const [width, height] = pdfPageSize(page);
  const [first] = await readPdfImages(bytes);
  // The scan fills the page; the signature follows it.
  expect(first).toHaveLength(2);
  const [a, , , d, e, f] = first[1];
  expect(a).toBeCloseTo(0.3 * width, 3);
  expect(d).toBeCloseTo(0.072 * height, 3);
  expect(e).toBeCloseTo(0.5 * width, 3);
  expect(f).toBeCloseTo((1 - 0.75 - 0.072) * height, 3);
  // Two scans, then one signature (stored as an image plus its alpha mask)
  // shared by both pages rather than one copy per page.
  const document = await PDFDocument.load(bytes);
  const xobjects = document.context
    .enumerateIndirectObjects()
    .filter(([, object]) => String(object).includes("/Subtype /Image"));
  expect(xobjects).toHaveLength(4);
});

test("signs a page of an existing PDF, including a page shown sideways", async () => {
  const source = await PDFDocument.create();
  source.addPage([600, 800]);
  source.addPage([600, 800]).setRotation(degrees(90));
  const original = await source.save();
  const stamp = { png: png(), x: 0.2, y: 0.6, width: 0.4, height: 0.1 };
  const signed = await stampPdf(original, [
    { ...stamp, page: 0 },
    { ...stamp, page: 1 },
  ]);
  expect(await readPdfPageSizes(signed)).toEqual([
    [600, 800],
    [600, 800],
  ]);
  const [first, second] = await readPdfImages(signed);
  expect(first[0][4]).toBeCloseTo(0.2 * 600, 3);
  expect(first[0][5]).toBeCloseTo((1 - 0.7) * 800, 3);
  // On the sideways page the image is turned a quarter to read upright.
  expect(second[0][0]).toBeCloseTo(0, 6);
  expect(second[0][1]).toBeCloseTo(0.4 * 800, 3);
});

test("refuses unreadable PDFs and empty requests with a plain message", async () => {
  await expect(stampPdf(new Uint8Array([1, 2, 3]), [])).rejects.toThrow(
    StampError,
  );
  await expect(
    stampPdf(new Uint8Array([1, 2, 3]), [
      { png: png(), page: 0, x: 0, y: 0, width: 0.2, height: 0.1 },
    ]),
  ).rejects.toThrow("can’t be signed here");
});
