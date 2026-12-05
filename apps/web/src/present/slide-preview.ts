import type { TransferOptions } from "../files/file-transfers";
export const previewOptions: TransferOptions = {
  kind: "slide-preview",
  maxBytes: 40_000,
  acceptMime: (mime) => mime === "image/jpeg",
};
