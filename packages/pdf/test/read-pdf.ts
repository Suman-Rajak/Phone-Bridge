import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

/** Read each exported PDF page’s width and height in points for assertions. */
export async function readPdfPageSizes(
  bytes: Uint8Array,
): Promise<[number, number][]> {
  const task = getDocument({
    data: Uint8Array.from(bytes),
    stopAtErrors: true,
  });
  try {
    const document = await task.promise;
    const result: [number, number][] = [];
    for (let index = 1; index <= document.numPages; index++) {
      const { view } = await document.getPage(index);
      result.push([view[2] - view[0], view[3] - view[1]]);
    }
    return result;
  } finally {
    await task.destroy();
  }
}

/**
 * List every image drawn on each page as the matrix that maps the image's
 * unit square into PDF user space: [a, b, c, d, e, f].
 */
export async function readPdfImages(bytes: Uint8Array): Promise<number[][][]> {
  const { OPS } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = getDocument({
    data: Uint8Array.from(bytes),
    stopAtErrors: true,
  });
  try {
    const document = await task.promise;
    const result: number[][][] = [];
    for (let index = 1; index <= document.numPages; index++) {
      const page = await document.getPage(index);
      const { fnArray, argsArray } = await page.getOperatorList();
      const stack: number[][] = [];
      let ctm = [1, 0, 0, 1, 0, 0];
      const images: number[][] = [];
      fnArray.forEach((fn, i) => {
        if (fn === OPS.save) stack.push(ctm);
        else if (fn === OPS.restore) ctm = stack.pop() ?? [1, 0, 0, 1, 0, 0];
        else if (fn === OPS.transform) {
          const [a, b, c, d, e, f] = argsArray[i] as number[];
          const [A, B, C, D, E, F] = ctm;
          ctm = [
            a * A + b * C,
            a * B + b * D,
            c * A + d * C,
            c * B + d * D,
            e * A + f * C + E,
            e * B + f * D + F,
          ];
        } else if (fn === OPS.paintImageXObject) images.push(ctm);
      });
      result.push(images);
    }
    return result;
  } finally {
    await task.destroy();
  }
}
