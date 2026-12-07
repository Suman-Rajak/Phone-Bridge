import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { PenLine, Trash2, Undo2 } from "lucide-react";
import {
  defaultPressure,
  inkColors,
  inkWidths,
  PointBatcher,
} from "@phonebridge/ink";
import type { InkPoint } from "@phonebridge/ink";
import type { PairingSession } from "@phonebridge/rtc";
import { Button, EmptyState } from "../ui/primitives";
import { SegmentedControl } from "../ui/selection";
import { InkCanvas } from "./ink-canvas";
import type { Pen, PhoneInk } from "./ink-state";
import type { SpeakerState } from "./speaker-receiver";

type Drawing = {
  id: string;
  start: number;
  pointerId: number;
  batcher: PointBatcher;
};

const unit = (value: number) => Math.min(1, Math.max(0, value));
const round = (value: number, places: number) =>
  Math.round(value * 10 ** places) / 10 ** places;
const widthOptions = inkWidths.map(({ name, value }) => ({
  label: name,
  value: String(value),
}));

/** The slide number in a surface key such as `d2-p5`. */
function slideNumber(surface: string) {
  const match = /-p(\d+)$/.exec(surface);
  return match ? Number(match[1]) : null;
}

/** Phone: draw with a finger or stylus; ink appears on the laptop surface. */
export default function DrawPad({
  session,
  ink,
  speaker,
  pen,
  setPen,
}: {
  session: PairingSession;
  ink: PhoneInk;
  speaker: SpeakerState | null;
  pen: Pen;
  setPen: (pen: Pen) => void;
}) {
  const { store, surface } = ink;
  // Strokes made while the laptop shows nothing land nowhere.
  const surfaceId = surface.id ?? "";
  const signing = surface.kind === "signature";
  const { color, width } = pen;
  const setColor = (value: string) => setPen({ ...pen, color: value });
  const setWidth = (value: number) => setPen({ ...pen, width: value });
  const [notice, setNotice] = useState("");
  const [available, setAvailable] = useState(0);
  const area = useRef<HTMLDivElement>(null);
  const pad = useRef<HTMLDivElement>(null);
  const drawing = useRef<Drawing | null>(null);
  const subscribe = useCallback(
    (listener: () => void) => store.subscribe(listener),
    [store],
  );
  useSyncExternalStore(subscribe, () => store.version);
  const hasInk = store.strokes(surfaceId).length > 0;

  // The pad is absent while the laptop has nothing to draw on; observe it
  // again once it appears.
  const padShown = surface.kind !== "none";
  useEffect(() => {
    const element = area.current;
    if (!element || typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(([entry]) =>
      setAvailable(Math.floor(entry.contentRect.width)),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [padShown]);
  // Fit the laptop's shape: full width unless that would be too tall.
  const maxHeight = Math.max(160, Math.floor(window.innerHeight * 0.48));
  const padWidth = Math.floor(Math.min(available, maxHeight * surface.aspect));
  const padHeight = Math.floor(padWidth / surface.aspect);

  const page = slideNumber(surfaceId);
  const slide =
    surface.kind === "slide" && speaker && page === speaker.page
      ? speaker.images.get(page)
      : undefined;
  const [background, setBackground] = useState("");
  useEffect(() => {
    if (!slide) {
      setBackground("");
      return;
    }
    const url = URL.createObjectURL(slide);
    setBackground(url);
    return () => URL.revokeObjectURL(url);
  }, [slide]);

  const send = useCallback(
    (payload: Parameters<PairingSession["sendPresenter"]>[0]) => {
      try {
        session.sendPresenter(payload);
        return true;
      } catch {
        setNotice("Reconnect both devices to keep drawing.");
        return false;
      }
    },
    [session],
  );

  function addPoints(event: ReactPointerEvent<HTMLDivElement>) {
    const stroke = drawing.current;
    const element = pad.current;
    if (!stroke || !element) return;
    const box = element.getBoundingClientRect();
    if (box.width < 1 || box.height < 1) return;
    const native = event.nativeEvent;
    const coalesced =
      typeof native.getCoalescedEvents === "function"
        ? native.getCoalescedEvents()
        : [];
    const points: InkPoint[] = (coalesced.length ? coalesced : [native]).map(
      (sample) => [
        round(unit((sample.clientX - box.left) / box.width), 4),
        round(unit((sample.clientY - box.top) / box.height), 4),
        round(Math.max(0, sample.timeStamp - stroke.start), 1),
        sample.pointerType === "pen"
          ? round(unit(sample.pressure), 3)
          : defaultPressure,
      ],
    );
    store.apply(
      { type: "ink.points", strokeId: stroke.id, pts: points },
      surfaceId,
    );
    for (const point of points) stroke.batcher.push(point);
  }

  const finish = useCallback(() => {
    const stroke = drawing.current;
    if (!stroke) return;
    drawing.current = null;
    stroke.batcher.flush();
    send({ type: "ink.end", strokeId: stroke.id });
    store.apply({ type: "ink.end", strokeId: stroke.id }, null);
  }, [send, store]);
  useEffect(() => finish, [finish]);

  function begin(event: ReactPointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || drawing.current) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const strokeId = crypto.randomUUID();
    const start = {
      type: "ink.begin",
      strokeId,
      color,
      baseWidth: width,
    } as const;
    if (!send(start)) return;
    setNotice("");
    store.apply(start, surfaceId);
    drawing.current = {
      id: strokeId,
      start: event.timeStamp,
      pointerId: event.pointerId,
      batcher: new PointBatcher((pts) =>
        send({ type: "ink.points", strokeId, pts }),
      ),
    };
    addPoints(event);
  }

  function command(type: "ink.undo" | "ink.clear") {
    finish();
    if (send({ type })) store.apply({ type }, surfaceId);
  }

  if (surface.kind === "none")
    return (
      <EmptyState
        icon={<PenLine />}
        title="Nothing to draw on yet"
        description="Open slides or the whiteboard on your laptop, then draw here."
      />
    );

  return (
    <section className="draw-pad">
      <div ref={area} className="draw-area">
        <div
          ref={pad}
          className="draw-surface"
          data-kind={surface.kind}
          style={{ width: padWidth, height: padHeight }}
          role="img"
          aria-label={
            signing
              ? "Signature pad"
              : page
                ? `Drawing pad for slide ${page}`
                : "Drawing pad for the whiteboard"
          }
          onPointerDown={begin}
          onPointerMove={(event) => {
            if (drawing.current?.pointerId === event.pointerId)
              addPoints(event);
          }}
          onPointerUp={finish}
          onPointerCancel={finish}
          onLostPointerCapture={finish}
          onContextMenu={(event) => event.preventDefault()}
        >
          {background && <img src={background} alt="" />}
          <InkCanvas
            store={store}
            surface={surfaceId}
            width={padWidth}
            height={padHeight}
          />
        </div>
      </div>
      <fieldset className="ink-colours">
        <legend className="sr-only">Ink colour</legend>
        {inkColors.map(({ name, value }) => (
          <label key={value} title={name}>
            <input
              className="sr-only"
              type="radio"
              name="ink-colour"
              value={value}
              checked={color === value}
              onChange={() => setColor(value)}
              aria-label={name}
            />
            <span style={{ background: value }} aria-hidden="true" />
          </label>
        ))}
      </fieldset>
      <div className="draw-tools">
        <SegmentedControl
          label="Pen width"
          options={widthOptions}
          value={String(width)}
          onChange={(value) => setWidth(Number(value))}
        />
        <Button
          variant="secondary"
          disabled={!hasInk}
          onClick={() => command("ink.undo")}
        >
          <Undo2 aria-hidden="true" />
          Undo
        </Button>
        <Button
          variant="secondary"
          disabled={!hasInk}
          onClick={() => command("ink.clear")}
        >
          <Trash2 aria-hidden="true" />
          Clear
        </Button>
      </div>
      <p className="muted" role="status">
        {notice ||
          (signing
            ? "Sign with your finger. Your laptop places the signature on the page."
            : page
              ? `Drawing on slide ${page}. It shows on your laptop as you draw.`
              : "Drawing on the whiteboard. It shows on your laptop as you draw.")}
      </p>
    </section>
  );
}
