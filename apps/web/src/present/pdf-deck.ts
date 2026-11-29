import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

// PDF parsing runs in pdf.js's own worker so large decks never block input.
GlobalWorkerOptions.workerSrc = workerUrl;

export type Deck = PDFDocumentProxy;

/**
 * Open a local PDF. XFA forms stay disabled; slides need only page content.
 * Call `destroy` to release the document and its worker.
 */
export async function openDeck(
  file: Blob,
): Promise<{ deck: Deck; destroy: () => Promise<void> }> {
  const data = new Uint8Array(await file.arrayBuffer());
  const task = getDocument({ data, enableXfa: false });
  try {
    return { deck: await task.promise, destroy: () => task.destroy() };
  } catch (error) {
    void task.destroy();
    throw error;
  }
}

/** Largest scale that fits a page inside a box without cropping. */
export function fitScale(
  pageWidth: number,
  pageHeight: number,
  boxWidth: number,
  boxHeight: number,
): number {
  if (pageWidth <= 0 || pageHeight <= 0) return 1;
  return Math.max(0.01, Math.min(boxWidth / pageWidth, boxHeight / pageHeight));
}

/** Keep a one-based page number inside the deck. */
export function clampPage(page: number, count: number): number {
  return Math.min(Math.max(1, Math.round(page)), Math.max(1, count));
}

/**
 * Render one page to fill a box at device resolution. The returned task can be
 * cancelled when the slide changes before rendering finishes.
 */
export async function renderPage(
  deck: Deck,
  pageNumber: number,
  canvas: HTMLCanvasElement,
  box: { width: number; height: number },
): Promise<{ task: RenderTask; width: number; height: number }> {
  const page = await deck.getPage(pageNumber);
  const base = page.getViewport({ scale: 1 });
  const scale = fitScale(base.width, base.height, box.width, box.height);
  const ratio = window.devicePixelRatio || 1;
  const viewport = page.getViewport({ scale: scale * ratio });
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  const width = Math.floor(base.width * scale),
    height = Math.floor(base.height * scale);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  return { task: page.render({ canvas, viewport }), width, height };
}
