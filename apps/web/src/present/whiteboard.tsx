import { useEffect, useRef, useState } from "react";
import { ImageDown, X } from "lucide-react";
import { drawStrokes } from "@phonebridge/ink";
import type { InkStore } from "@phonebridge/ink";
import { Button, Card } from "../ui/primitives";
import { InkCanvas } from "./ink-canvas";
import { whiteboardSurface } from "./ink-state";
import type { LaptopInk } from "./ink-state";

const saveSize = { width: 1920, height: 1080 };

/** Render the whiteboard on white at 1080p and download it as a PNG. */
export async function saveWhiteboard(store: InkStore): Promise<void> {
  const canvas = document.createElement("canvas");
  canvas.width = saveSize.width;
  canvas.height = saveSize.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  drawStrokes(context, store.strokes(whiteboardSurface.id), saveSize);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw new Error("PNG encoding failed");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "whiteboard.png";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The white 16:9 board with live ink; while shown, new strokes land on it. */
export function BoardSurface({ ink }: { ink: LaptopInk }) {
  const board = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { store, setSurface } = ink;
  useEffect(() => {
    setSurface(whiteboardSurface);
    return () => setSurface(null);
  }, [setSurface]);
  useEffect(() => {
    const element = board.current;
    if (!element || typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width: Math.floor(width), height: Math.floor(height) });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={board}
      className="whiteboard"
      role="img"
      aria-label="Whiteboard. Draw on it from your phone’s Draw tab."
    >
      <InkCanvas
        store={store}
        surface={whiteboardSurface.id}
        width={size.width}
        height={size.height}
      />
    </div>
  );
}

/** Save button with its own failure message. */
export function SaveBoardButton({ store }: { store: InkStore }) {
  const [failed, setFailed] = useState(false);
  return (
    <>
      <Button
        variant="secondary"
        onClick={() => {
          setFailed(false);
          saveWhiteboard(store).catch(() => setFailed(true));
        }}
      >
        <ImageDown aria-hidden="true" />
        Save as image
      </Button>
      {failed && <p role="alert">The image couldn’t be saved. Try again.</p>}
    </>
  );
}

/** Laptop whiteboard when no slides are open. */
export default function Whiteboard({
  ink,
  close,
}: {
  ink: LaptopInk;
  close: () => void;
}) {
  return (
    <Card className="scan-inbox presenter-panel">
      <div className="presenter-heading">
        <p className="muted">Whiteboard</p>
        <Button variant="ghost" onClick={close} aria-label="Close whiteboard">
          <X aria-hidden="true" />
        </Button>
      </div>
      <div className="presenter-stage board-stage">
        <BoardSurface ink={ink} />
      </div>
      <div className="presenter-controls">
        <SaveBoardButton store={ink.store} />
      </div>
      <p className="muted presenter-hint">
        Open the Draw tab on your phone and draw with your finger or a stylus.
      </p>
    </Card>
  );
}
