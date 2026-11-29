import { expect, test, vi } from "vitest";

vi.mock("pdfjs-dist", () => ({
  getDocument: vi.fn(),
  GlobalWorkerOptions: {},
}));
vi.mock("pdfjs-dist/build/pdf.worker.min.mjs?url", () => ({ default: "" }));
const { clampPage, fitScale } = await import("./pdf-deck");

test("fits landscape and portrait pages inside the stage", () => {
  expect(fitScale(1600, 900, 800, 800)).toBe(0.5);
  expect(fitScale(600, 800, 1200, 400)).toBe(0.5);
  expect(fitScale(0, 800, 1200, 400)).toBe(1);
});

test("keeps page numbers inside the deck", () => {
  expect(clampPage(0, 5)).toBe(1);
  expect(clampPage(6, 5)).toBe(5);
  expect(clampPage(3, 5)).toBe(3);
  expect(clampPage(2, 0)).toBe(1);
});
