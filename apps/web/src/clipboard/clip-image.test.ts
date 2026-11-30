import { expect, test } from "vitest";
import { acceptClipImage, clipImageName } from "./clip-image";

test("accepts only decodable image types", () => {
  expect(acceptClipImage("image/png")).toBe(true);
  expect(acceptClipImage("IMAGE/JPEG")).toBe(true);
  expect(acceptClipImage("image/svg+xml")).toBe(false);
  expect(acceptClipImage("text/html")).toBe(false);
  expect(acceptClipImage("")).toBe(false);
});

test("names received images without using the sender's file name", () => {
  expect(clipImageName("image/jpeg")).toBe("clipboard-image.jpg");
  expect(clipImageName("image/webp")).toBe("clipboard-image.webp");
  expect(clipImageName("application/x-unknown")).toBe("clipboard-image.png");
});
