export type PreviewPolicy = "preview" | "oversize" | "unknown";

const maxPixels = 16_000_000;

function dimensions(width: number, height: number): PreviewPolicy {
  if (!width || !height) return "unknown";
  return width > Math.floor(maxPixels / height) ? "oversize" : "preview";
}

/** Inspect container headers in the worker, before an image decoder sees the blob. */
export function imagePreviewPolicy(
  bytes: Uint8Array,
  mime: string,
): PreviewPolicy {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (offset: number, length: number) =>
    String.fromCharCode(...bytes.subarray(offset, offset + length));
  const little16 = (offset: number) => view.getUint16(offset, true);
  const little24 = (offset: number) =>
    little16(offset) + bytes[offset + 2] * 65536;
  const n = bytes.length;
  if (n < 12) return "unknown";
  switch (mime.toLowerCase()) {
    case "image/png": {
      if (
        n < 33 ||
        view.getUint32(0) !== 0x89504e47 ||
        view.getUint32(4) !== 0x0d0a1a0a ||
        view.getUint32(8) !== 13 ||
        tag(12, 4) !== "IHDR"
      )
        return "unknown";
      const canvas = dimensions(view.getUint32(16), view.getUint32(20));
      if (canvas !== "preview") return canvas;
      for (let offset = 33; offset + 12 <= n;) {
        const length = view.getUint32(offset),
          kind = tag(offset + 4, 4);
        if (offset + 12 + length > n) return "unknown";
        if (kind === "fcTL") {
          if (length !== 26) return "unknown";
          const frame = dimensions(
            view.getUint32(offset + 12) + view.getUint32(offset + 20),
            view.getUint32(offset + 16) + view.getUint32(offset + 24),
          );
          if (frame !== "preview") return frame;
        }
        if (kind === "IEND") return "preview";
        offset += 12 + length;
      }
      return "unknown";
    }
    case "image/gif": {
      if (n < 13 || !["GIF87a", "GIF89a"].includes(tag(0, 6))) return "unknown";
      let screenWidth = little16(6),
        screenHeight = little16(8);
      const screen = dimensions(screenWidth, screenHeight);
      if (screen !== "preview") return screen;
      // Some decoders expand the logical screen to include a frame's offset.
      const tableBytes = (flags: number) =>
        flags & 128 ? 3 * (2 << (flags & 7)) : 0;
      let offset = 13 + tableBytes(bytes[10]);
      let frames = 0;
      while (offset < n) {
        const kind = bytes[offset++];
        if (kind === 0x3b) return frames ? "preview" : "unknown";
        if (kind === 0x2c && offset + 9 <= n) {
          const width = little16(offset + 4),
            height = little16(offset + 6);
          if (!width || !height) return "unknown";
          screenWidth = Math.max(screenWidth, little16(offset) + width);
          screenHeight = Math.max(screenHeight, little16(offset + 2) + height);
          const frame = dimensions(screenWidth, screenHeight);
          if (frame !== "preview") return frame;
          offset += 10 + tableBytes(bytes[offset + 8]);
          frames++;
        } else if (kind === 0x21)
          offset++; // extension label, then data sub-blocks
        else return "unknown";
        while (offset < n && bytes[offset] !== 0) offset += 1 + bytes[offset];
        offset++;
      }
      return "unknown";
    }
    case "image/jpeg": {
      if (view.getUint16(0) !== 0xffd8) return "unknown";
      let offset = 2;
      while (offset + 4 <= n && bytes[offset] === 0xff) {
        while (bytes[offset] === 0xff) offset++;
        const marker = bytes[offset++];
        if (marker === 0xda || marker === 0xd9 || offset + 2 > n) break;
        const size = view.getUint16(offset);
        if (size < 2 || offset + size > n) break;
        if (
          marker >= 0xc0 &&
          marker <= 0xcf &&
          ![0xc4, 0xc8, 0xcc].includes(marker)
        )
          return size >= 8
            ? dimensions(view.getUint16(offset + 5), view.getUint16(offset + 3))
            : "unknown";
        offset += size;
      }
      return "unknown";
    }
    case "image/webp": {
      if (
        tag(0, 4) !== "RIFF" ||
        tag(8, 4) !== "WEBP" ||
        view.getUint32(4, true) + 8 !== n
      )
        return "unknown";
      function inspectChunks(
        start: number,
        end: number,
        nested: boolean,
      ): PreviewPolicy {
        let seen = false;
        for (let offset = start; offset < end;) {
          if (offset + 8 > end) return "unknown";
          const chunk = tag(offset, 4),
            length = view.getUint32(offset + 4, true);
          const data = offset + 8;
          if (data + length + (length % 2) > end) return "unknown";
          let frame: PreviewPolicy | undefined;
          if (chunk === "VP8X" && !nested && length === 10)
            frame = dimensions(1 + little24(data + 4), 1 + little24(data + 7));
          else if (
            chunk === "VP8 " &&
            length >= 10 &&
            tag(data + 3, 3) === "\x9d\x01\x2a"
          )
            frame = dimensions(
              little16(data + 6) & 0x3fff,
              little16(data + 8) & 0x3fff,
            );
          else if (chunk === "VP8L" && length >= 5 && bytes[data] === 0x2f) {
            const packed = view.getUint32(data + 1, true);
            frame = dimensions(
              1 + (packed & 0x3fff),
              1 + ((packed >>> 14) & 0x3fff),
            );
          } else if (chunk === "ANMF" && !nested && length >= 16) {
            frame = dimensions(
              2 * little24(data) + little24(data + 6) + 1,
              2 * little24(data + 3) + little24(data + 9) + 1,
            );
            if (frame === "preview")
              frame = inspectChunks(data + 16, data + length, true);
          } else if (["VP8X", "VP8 ", "VP8L", "ANMF"].includes(chunk))
            return "unknown";
          if (frame && frame !== "preview") return frame;
          if (frame && chunk !== "VP8X") seen = true;
          offset = data + length + (length % 2);
        }
        return seen ? "preview" : "unknown";
      }
      return inspectChunks(12, n, false);
    }
    default:
      return "unknown";
  }
}
