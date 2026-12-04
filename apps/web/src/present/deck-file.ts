import type { TransferOptions } from "../files/file-transfers";

export const deckLimit = 50_000_000;
export const deckMime = "application/pdf";

export async function isDeck(file: Blob): Promise<boolean> {
  if (file.size < 5 || file.size > deckLimit) return false;
  const bytes = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  return String.fromCharCode(...bytes) === "%PDF-";
}

export const deckOptions: TransferOptions = {
  kind: "deck",
  maxBytes: deckLimit,
  acceptMime: (mime) => mime === deckMime,
  validateReceived: isDeck,
};
