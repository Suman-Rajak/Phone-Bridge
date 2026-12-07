import { drawStrokes } from "@phonebridge/ink";
import type { Stroke } from "@phonebridge/ink";

/** A captured signature, held in memory for this tab only. */
export type Signature = {
  png: Uint8Array;
  /** Object URL for on-screen previews; revoke when replaced. */
  url: string;
  /** Width ÷ height of the trimmed image. */
  aspect: number;
};

/** The phone's signature pad shape. */
export const signatureAspect = 3;
const renderSize = { width: 1200, height: 400 };
const padding = 12;

/**
 * Draw signature strokes on a transparent canvas, trim to the ink plus a
 * small margin, and encode a PNG. Returns null when nothing was drawn.
 */
export async function renderSignature(
  strokes: readonly Stroke[],
): Promise<Signature | null> {
  const canvas = document.createElement("canvas");
  canvas.width = renderSize.width;
  canvas.height = renderSize.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  drawStrokes(context, strokes, renderSize);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  let left = canvas.width,
    right = -1,
    top = canvas.height,
    bottom = -1;
  for (let y = 0; y < canvas.height; y++)
    for (let x = 0; x < canvas.width; x++)
      if (data[(y * canvas.width + x) * 4 + 3]) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
  if (right < 0) return null;
  left = Math.max(0, left - padding);
  top = Math.max(0, top - padding);
  right = Math.min(canvas.width - 1, right + padding);
  bottom = Math.min(canvas.height - 1, bottom + padding);
  const trimmed = document.createElement("canvas");
  trimmed.width = right - left + 1;
  trimmed.height = bottom - top + 1;
  trimmed
    .getContext("2d")
    ?.drawImage(
      canvas,
      left,
      top,
      trimmed.width,
      trimmed.height,
      0,
      0,
      trimmed.width,
      trimmed.height,
    );
  const blob = await new Promise<Blob | null>((resolve) =>
    trimmed.toBlob(resolve, "image/png"),
  );
  if (!blob) return null;
  return {
    png: new Uint8Array(await blob.arrayBuffer()),
    url: URL.createObjectURL(blob),
    aspect: trimmed.width / trimmed.height,
  };
}
