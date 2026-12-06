import { expect, test } from "vitest";
import { pageSignature } from "./page-signature";

test("the page signature samples the paper interior in reading order", () => {
  const data = new Uint8ClampedArray(200 * 200 * 4);
  for (let y = 50; y < 150; y++) {
    for (let x = 50; x < 150; x++) {
      const offset = (y * 200 + x) * 4;
      data.fill((y < 100 ? 50 : 150) + (x < 100 ? 0 : 40), offset, offset + 3);
    }
  }
  const cells = pageSignature({ width: 200, height: 200, data }, [
    { x: 50, y: 50 },
    { x: 150, y: 50 },
    { x: 150, y: 150 },
    { x: 50, y: 150 },
  ]);
  expect(cells).toHaveLength(256);
  expect([cells[0], cells[15], cells[240], cells[255]]).toEqual([
    50, 90, 150, 190,
  ]);
});
