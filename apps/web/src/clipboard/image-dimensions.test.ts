import { expect, test } from "vitest";
import { imagePreviewPolicy } from "./image-dimensions";

// Only the container fields are needed. These unit tests never create bitmaps.
const ascii = (s: string) => [...new TextEncoder().encode(s)];
const le16 = (n: number) => [n & 255, n >>> 8];
const be16 = (n: number) => le16(n).reverse();
const le32 = (n: number) => [
  n & 255,
  (n >>> 8) & 255,
  (n >>> 16) & 255,
  n >>> 24,
];
const be32 = (n: number) => le32(n).reverse();
const chunk = (id: string, data: number[]) => [
  ...ascii(id),
  ...le32(data.length),
  ...data,
  ...(data.length % 2 ? [0] : []),
];
const webp = (chunks: number[]) => [
  ...ascii("RIFF"),
  ...le32(chunks.length + 4),
  ...ascii("WEBP"),
  ...chunks,
];

const formats: [string, (w: number, h: number) => number[]][] = [
  [
    "png",
    (w, h) => [
      137,
      80,
      78,
      71,
      13,
      10,
      26,
      10,
      ...be32(13),
      ...ascii("IHDR"),
      ...be32(w),
      ...be32(h),
      8,
      2,
      0,
      0,
      0,
      ...be32(0),
      ...be32(0),
      ...ascii("IEND"),
      ...be32(0),
    ],
  ],
  [
    "jpeg",
    (w, h) => [
      255,
      216,
      255,
      224,
      0,
      4,
      0,
      0,
      255,
      192,
      0,
      8,
      8,
      ...be16(h),
      ...be16(w),
      1,
    ],
  ],
  [
    "gif",
    (w, h) => [
      ...ascii("GIF89a"),
      ...le16(w),
      ...le16(h),
      0,
      0,
      0,
      44,
      0,
      0,
      0,
      0,
      ...le16(w),
      ...le16(h),
      0,
      2,
      0,
      59,
    ],
  ],
  [
    "webp",
    (w, h) => webp(chunk("VP8L", [47, ...le32((w - 1) | ((h - 1) << 14))])),
  ],
  [
    "webp",
    (w, h) =>
      webp(chunk("VP8 ", [0, 0, 0, 157, 1, 42, ...le16(w), ...le16(h)])),
  ],
];
for (const [mime, header] of formats) {
  test(`checks the 16 MP boundary before decoding ${mime}`, () => {
    expect(
      imagePreviewPolicy(Uint8Array.from(header(4000, 4000)), "image/" + mime),
    ).toBe("preview");
    expect(
      imagePreviewPolicy(Uint8Array.from(header(4001, 4000)), "image/" + mime),
    ).toBe("oversize");
    expect(
      imagePreviewPolicy(
        Uint8Array.from(header(4000, 4000).slice(0, 11)),
        "image/" + mime,
      ),
    ).toBe("unknown");
  });
}

test("checks both the extended WebP canvas and each animated frame", () => {
  const frame = chunk("VP8L", [47, ...le32(4000 | (3999 << 14))]);
  const canvas = chunk("VP8X", [2, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const animation = chunk("ANMF", [...new Array<number>(16).fill(0), ...frame]);
  expect(
    imagePreviewPolicy(
      Uint8Array.from(webp([...canvas, ...animation])),
      "image/webp",
    ),
  ).toBe("oversize");
});
