import { useRef } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { fitStamp } from "@phonebridge/pdf/placement";
import type { Signature } from "./signature-image";

/** A placed signature box, in fractions of the page from the top left. */
export type Placement = { x: number; y: number; width: number; height: number };

type Drag = {
  pointerId: number;
  mode: "move" | "resize";
  startX: number;
  startY: number;
  from: Placement;
};

/**
 * The page with a signature box on it. Drag the box to move it, drag its
 * corner to resize, or use the arrow keys and plus and minus.
 */
export function SignaturePlacer({
  page,
  pageAspect,
  signature,
  placement,
  onChange,
}: {
  page: string;
  pageAspect: number;
  signature: Signature;
  placement: Placement;
  onChange: (placement: Placement) => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const fit = (next: Pick<Placement, "x" | "y" | "width">) =>
    onChange(fitStamp(next, pageAspect, signature.aspect));

  function start(event: PointerEvent<HTMLElement>, mode: Drag["mode"]) {
    if (drag.current) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      pointerId: event.pointerId,
      mode,
      startX: event.clientX,
      startY: event.clientY,
      from: placement,
    };
  }
  function move(event: PointerEvent<HTMLElement>) {
    const active = drag.current;
    const box = frame.current?.getBoundingClientRect();
    if (!active || active.pointerId !== event.pointerId || !box) return;
    const dx = (event.clientX - active.startX) / box.width;
    const dy = (event.clientY - active.startY) / box.height;
    if (active.mode === "move")
      fit({ ...active.from, x: active.from.x + dx, y: active.from.y + dy });
    else fit({ ...active.from, width: active.from.width + dx });
  }
  function end(event: PointerEvent<HTMLElement>) {
    if (drag.current?.pointerId === event.pointerId) drag.current = null;
  }
  function key(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 0.05 : 0.01;
    const moves: Record<string, [number, number, number]> = {
      ArrowLeft: [-step, 0, 0],
      ArrowRight: [step, 0, 0],
      ArrowUp: [0, -step, 0],
      ArrowDown: [0, step, 0],
      "+": [0, 0, step * 2],
      "=": [0, 0, step * 2],
      "-": [0, 0, -step * 2],
    };
    const change = moves[event.key];
    if (!change) return;
    event.preventDefault();
    fit({
      x: placement.x + change[0],
      y: placement.y + change[1],
      width: placement.width + change[2],
    });
  }

  return (
    <div
      ref={frame}
      className="signature-placer"
      style={{
        aspectRatio: String(pageAspect),
        // As large as fits both the dialog width and 60% of the window height.
        width: `min(100%, calc(min(60dvh, 42rem) * ${pageAspect}))`,
      }}
    >
      <img src={page} alt="Page to sign" draggable={false} />
      <div
        className="signature-box"
        role="group"
        tabIndex={0}
        aria-label="Signature. Drag or use the arrow keys to move it, and plus or minus to resize it."
        style={{
          left: `${placement.x * 100}%`,
          top: `${placement.y * 100}%`,
          width: `${placement.width * 100}%`,
          height: `${placement.height * 100}%`,
        }}
        onKeyDown={key}
        onPointerDown={(event) => start(event, "move")}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <img src={signature.url} alt="" draggable={false} />
        <span
          className="signature-resize"
          aria-hidden="true"
          onPointerDown={(event) => start(event, "resize")}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
        />
      </div>
    </div>
  );
}
