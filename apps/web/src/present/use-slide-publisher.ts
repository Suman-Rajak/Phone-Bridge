import { useEffect } from "react";
import type { PairingSession } from "@phonebridge/rtc";
import { FileTransfers } from "../files/file-transfers";
import type { Deck } from "./pdf-deck";
import { fitScale } from "./pdf-deck";
import { previewOptions } from "./slide-preview";

async function thumbnail(deck: Deck, number: number, signal: AbortSignal) {
  const pdfPage = await deck.getPage(number);
  signal.throwIfAborted();
  const base = pdfPage.getViewport({ scale: 1 });
  const viewport = pdfPage.getViewport({
    scale: fitScale(base.width, base.height, 320, 200),
  });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const task = pdfPage.render({ canvas, viewport });
  const cancel = () => task.cancel();
  signal.addEventListener("abort", cancel, { once: true });
  task.onContinue = (resume: () => void) =>
    requestAnimationFrame(() => {
      if (!signal.aborted) resume();
    });
  try {
    await task.promise;
    for (const quality of [0.76, 0.5, 0.28]) {
      signal.throwIfAborted();
      const jpeg = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", quality),
      );
      if (jpeg?.type === "image/jpeg" && jpeg.size <= previewOptions.maxBytes)
        return new File([jpeg], number + ".jpg", { type: jpeg.type });
    }
    return null;
  } finally {
    signal.removeEventListener("abort", cancel);
  }
}

export function useSlidePublisher(
  session: PairingSession | null,
  deck: Deck | null,
  page: number,
) {
  useEffect(() => {
    if (!session || !deck) return;
    return () => {
      try {
        session.sendPresenter({ type: "slide.state", page: 0, count: 0 });
      } catch {
        /* A disconnected phone clears its own view. */
      }
    };
  }, [session, deck]);

  useEffect(() => {
    if (!session || !deck || page > deck.numPages) return;
    const stop = new AbortController();
    const sender = new FileTransfers(
      session,
      {
        status: () => {},
        notice: () => {},
        received: () => {},
      },
      previewOptions,
    );
    async function publish(active: PairingSession, pdf: Deck) {
      active.sendPresenter({ type: "slide.state", page, count: pdf.numPages });
      for (let n = page; n <= Math.min(page + 1, pdf.numPages); n++) {
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => resolve()),
        );
        stop.signal.throwIfAborted();
        const file = await thumbnail(pdf, n, stop.signal);
        if (file && !stop.signal.aborted) sender.send([file]);
      }
    }
    void publish(session, deck).catch(() => {
      // Navigation stays available if the preview renderer or connection stops.
      sender.close();
    });
    return () => {
      stop.abort();
      sender.cancel("outgoing");
      sender.close();
    };
  }, [session, deck, page]);
}
