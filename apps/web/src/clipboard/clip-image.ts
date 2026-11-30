import type { TransferOptions } from "../files/file-transfers";

/** Image types a receiver will accept and decode for the clipboard. */
export const clipImageMimes = [
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
] as const;
export const clipImageMaxBytes = 20_000_000;

export function acceptClipImage(mime: string): boolean {
  return (clipImageMimes as readonly string[]).includes(mime.toLowerCase());
}

export const clipImageTransfers: TransferOptions = {
  kind: "clip-image",
  maxBytes: clipImageMaxBytes,
  acceptMime: acceptClipImage,
};

const extensions: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
};

/** A neutral file name, so a sender's name never reaches the clipboard UI. */
export function clipImageName(mime: string): string {
  return `clipboard-image.${extensions[mime.toLowerCase()] ?? "png"}`;
}

type ClipboardItemStatic = typeof ClipboardItem & {
  supports?: (type: string) => boolean;
};

/** Whether this browser can put a PNG on the system clipboard. */
export function canWriteImage(): boolean {
  if (
    !window.isSecureContext ||
    typeof ClipboardItem !== "function" ||
    typeof navigator.clipboard?.write !== "function"
  )
    return false;
  const supports = (ClipboardItem as ClipboardItemStatic).supports;
  return typeof supports === "function"
    ? supports.call(ClipboardItem, "image/png")
    : true;
}

/** Browsers reliably accept only PNG images on the clipboard; convert others. */
export async function toPng(image: Blob): Promise<Blob> {
  if (image.type === "image/png") return image;
  const bitmap = await createImageBitmap(image);
  try {
    if (typeof OffscreenCanvas === "function") {
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
      return await canvas.convertToBlob({ type: "image/png" });
    }
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (png) =>
          png ? resolve(png) : reject(new Error("PNG conversion failed")),
        "image/png",
      ),
    );
  } finally {
    bitmap.close();
  }
}

/** Write an image to the clipboard; false when the browser refuses. */
export async function writeImage(image: Blob): Promise<boolean> {
  if (!canWriteImage()) return false;
  try {
    // Passing a promise keeps Safari's user-gesture check satisfied.
    await navigator.clipboard.write([
      new ClipboardItem({ "image/png": toPng(image) }),
    ]);
    return true;
  } catch {
    return false;
  }
}

/** Read the first image or text from the clipboard, if permitted. */
export async function readClipboard(): Promise<
  { image: Blob } | { text: string } | null
> {
  const clipboard = navigator.clipboard;
  if (!window.isSecureContext || !clipboard) return null;
  if (typeof clipboard.read === "function") {
    try {
      for (const item of await clipboard.read()) {
        const type = item.types.find(acceptClipImage);
        if (type) return { image: await item.getType(type) };
        if (item.types.includes("text/plain"))
          return { text: await (await item.getType("text/plain")).text() };
      }
      return null;
    } catch {
      // Fall through to text-only access, which more browsers allow.
    }
  }
  if (typeof clipboard.readText === "function") {
    try {
      return { text: await clipboard.readText() };
    } catch {
      return null;
    }
  }
  return null;
}

/** The first supported image in a paste event. */
export function pastedImage(event: ClipboardEvent): File | null {
  for (const item of event.clipboardData?.items ?? [])
    if (item.kind === "file" && acceptClipImage(item.type))
      return item.getAsFile();
  return null;
}
