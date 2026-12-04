import { Maximize, PictureInPicture2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "../ui/primitives";
import type { ScanPage } from "./use-scan-pages";

type PictureWindow = Window & {
  documentPictureInPicture?: {
    requestWindow(options: { width: number; height: number }): Promise<Window>;
  };
};

// Keep the last decoded page visible while the worker prepares the next one.
function PageImage({ page }: { page?: Blob }) {
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!page || !frame.current) return;
    const container = frame.current;
    const img = container.ownerDocument.createElement("img");
    const url = URL.createObjectURL(page);
    img.alt = "Scanned document";
    img.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;max-height:none;border:none;border-radius:0;object-fit:contain;background:#101522";
    img.onload = () => {
      const previous = container.lastElementChild;
      container.appendChild(img);
      if (
        previous &&
        typeof img.animate === "function" &&
        !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
      ) {
        const fade = img.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 200,
        });
        fade.onfinish = () => previous.remove();
      } else previous?.remove();
    };
    img.src = url;
    return () => {
      img.onload = null;
      URL.revokeObjectURL(url);
    };
  }, [page]);
  return (
    <div
      ref={frame}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
      }}
    />
  );
}

export function PageScreen({
  page,
  pages,
  index,
  select,
  suspended,
}: {
  page?: Blob;
  pages: ScanPage[];
  index: number;
  select: (id: string) => void;
  suspended: boolean;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [popup, setPopup] = useState<Window | null>(null);
  const [error, setError] = useState("");
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (!popup) return;
    const closed = () => setPopup(null);
    popup.addEventListener("pagehide", closed);
    return () => {
      popup.removeEventListener("pagehide", closed);
      popup.close();
    };
  }, [popup]);
  useEffect(() => {
    if (suspended) return;
    const navigate = (event: KeyboardEvent) => {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.defaultPrevented
      )
        return;
      if (
        event.target instanceof HTMLElement &&
        event.target.closest(
          "input, textarea, select, [contenteditable], [role=dialog]",
        )
      )
        return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const next = pages[index + (event.key === "ArrowLeft" ? -1 : 1)];
      if (next) {
        event.preventDefault();
        select(next.id);
      }
    };
    window.addEventListener("keydown", navigate);
    popup?.addEventListener("keydown", navigate);
    return () => {
      window.removeEventListener("keydown", navigate);
      popup?.removeEventListener("keydown", navigate);
    };
  }, [pages, index, select, popup, suspended]);

  async function popOut() {
    setError("");
    if (popup && !popup.closed) {
      popup.focus();
      return;
    }
    let win: Window | null = null;
    try {
      const pip = (window as PictureWindow).documentPictureInPicture;
      if (typeof pip?.requestWindow === "function") {
        try {
          win = await pip.requestWindow({ width: 720, height: 540 });
        } catch {
          /* A declined PiP request can still use a regular pop-up. */
        }
      }
      win ??= window.open("", "_blank", "popup,width=720,height=540");
      if (!win) throw new Error("blocked");
      if (!mounted.current) {
        win.close();
        return;
      }
      win.document.title = "PhoneBridge · Scanned page";
      win.document.body.style.cssText =
        "margin:0;height:100vh;background:#101522";
      setPopup(win);
    } catch {
      win?.close();
      setError("Allow pop-ups for PhoneBridge and try again.");
    }
  }
  async function fullscreen() {
    setError("");
    try {
      if (typeof frame.current?.requestFullscreen !== "function")
        throw new Error("unsupported");
      await frame.current.requestFullscreen();
    } catch {
      setError("Fullscreen is unavailable here. Try Pop out.");
    }
  }
  return (
    <section aria-label="Page display" className="page-screen">
      <div className="screen-actions">
        <span aria-live="polite">
          Page {index + 1} of {pages.length}
        </span>
        <Button
          variant="secondary"
          onClick={() => void fullscreen()}
          disabled={!page}
        >
          <Maximize aria-hidden="true" />
          Fullscreen
        </Button>
        <Button
          variant="secondary"
          onClick={() => void popOut()}
          disabled={!page}
        >
          <PictureInPicture2 aria-hidden="true" />
          Pop out
        </Button>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="screen-frame" ref={frame}>
        <PageImage page={page} />
      </div>
      {popup && createPortal(<PageImage page={page} />, popup.document.body)}
    </section>
  );
}
