import { imagePreviewPolicy } from "./image-dimensions";

self.onmessage = async ({ data: image }: MessageEvent<Blob>) => {
  try {
    self.postMessage(
      imagePreviewPolicy(new Uint8Array(await image.arrayBuffer()), image.type),
    );
  } catch {
    self.postMessage("unknown");
  }
};
