import { expect, test } from "vitest";
import { deckLimit, deckOptions, isDeck } from "./deck-file";

test("requires the PDF signature at byte zero regardless of the reported type", async () => {
  expect(await isDeck(new Blob(["%PDF-1.7"]))).toBe(true);
  for (const body of ["", "%PDF", " %PDF-", "hello", "%pdf-1.4"]) {
    expect(await isDeck(new Blob([body], { type: "application/pdf" }))).toBe(
      false,
    );
  }
});

test("checks both sides of the decimal 50 MB limit", async () => {
  const header = new Blob(["%PDF-"]);
  const file = (size: number) => ({ size, slice: () => header }) as Blob;
  expect(await isDeck(file(deckLimit))).toBe(true);
  expect(await isDeck(file(deckLimit + 1))).toBe(false);
  expect(deckOptions.acceptMime("text/plain")).toBe(false);
  expect(deckOptions.maxBytes).toBe(deckLimit);
});
