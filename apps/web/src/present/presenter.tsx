import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Circle,
  Maximize,
  Minimize,
  PenLine,
  Presentation,
  X,
} from "lucide-react";
import type { PairingSession } from "@phonebridge/rtc";
import { approach, mapPointer } from "@phonebridge/sensors";
import { Button, Card, ErrorState, Spinner } from "../ui/primitives";
import { useSlidePublisher } from "./use-slide-publisher";
import { drawLaser, trimTrail } from "./laser";
import type { TrailPoint } from "./laser";
import { clampPage, openDeck, renderPage } from "./pdf-deck";
import type { Deck } from "./pdf-deck";
import { downloadTrace, traceMs } from "./pointer-trace";
import type { TraceSample } from "./pointer-trace";
import { InkCanvas } from "./ink-canvas";
import type { LaptopInk } from "./ink-state";
import { BoardSurface, SaveBoardButton } from "./whiteboard";

// Each opened deck gets fresh ink surfaces.
let deckSerial = 0;

const nextKeys = new Set(["ArrowRight", "ArrowDown", "PageDown", " "]);
const previousKeys = new Set(["ArrowLeft", "ArrowUp", "PageUp"]);

function typingInto(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

export default function Presenter({
  session,
  file,
  close,
  ink,
  board,
  setBoard,
}: {
  session: PairingSession | null;
  file: File;
  close: () => void;
  ink: LaptopInk;
  /** Show the whiteboard in place of the slides. */
  board: boolean;
  setBoard: (board: boolean) => void;
}) {
  const stage = useRef<HTMLDivElement>(null),
    slide = useRef<HTMLCanvasElement>(null),
    laser = useRef<HTMLCanvasElement>(null);
  const [deck, setDeck] = useState<Deck | null>(null);
  const [failure, setFailure] = useState("");
  const [page, setPage] = useState(1);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const [fullscreen, setFullscreen] = useState(false);
  const [laserOn, setLaserOn] = useState(false);
  const [recording, setRecording] = useState(false);
  const target = useRef<{ x: number; y: number } | null>(null);
  const frameSize = useRef(frame);
  const trace = useRef<TraceSample[] | null>(null);
  const count = deck?.numPages ?? 0;
  const deckId = useMemo(() => {
    void file;
    return ++deckSerial;
  }, [file]);
  const slideSurface = "d" + deckId + "-p" + page;
  const boardRef = useRef(board);
  boardRef.current = board;
  const { store: inkStore, setSurface } = ink;
  useSlidePublisher(session, deck, page);
  const debug = new URLSearchParams(window.location.search).has("debug");
  const canFullscreen =
    typeof document.documentElement.requestFullscreen === "function";

  useEffect(() => {
    frameSize.current = frame;
  }, [frame]);

  useEffect(
    () => () => inkStore.forget("d" + deckId + "-"),
    [inkStore, deckId],
  );

  useEffect(() => {
    if (!deck || board || frame.width < 1 || frame.height < 1) return;
    setSurface({
      id: slideSurface,
      kind: "slide",
      aspect: frame.width / frame.height,
    });
    return () => setSurface(null);
  }, [deck, board, frame, slideSurface, setSurface]);

  useEffect(() => {
    let active = true,
      release: (() => Promise<void>) | undefined;
    setDeck(null);
    setFailure("");
    setPage(1);
    openDeck(file).then(
      (loaded) => {
        release = loaded.destroy;
        if (active) setDeck(loaded.deck);
        else void loaded.destroy();
      },
      () => {
        if (active)
          setFailure("This PDF couldn’t be opened. Choose another file.");
      },
    );
    return () => {
      active = false;
      void release?.();
    };
  }, [file]);

  useEffect(() => {
    const element = stage.current;
    if (!element || typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setBox({ width: Math.floor(width), height: Math.floor(height) });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [deck]);

  useEffect(() => {
    const canvas = slide.current;
    if (!deck || !canvas || box.width < 10 || box.height < 10) return;
    let cancelled = false;
    let task: Awaited<ReturnType<typeof renderPage>>["task"] | undefined;
    renderPage(deck, page, canvas, box)
      .then((result) => {
        if (cancelled) {
          result.task.cancel();
          return;
        }
        task = result.task;
        setFrame({ width: result.width, height: result.height });
        return result.task.promise;
      })
      .catch((error: unknown) => {
        if (
          !cancelled &&
          !(
            error instanceof Error &&
            error.name === "RenderingCancelledException"
          )
        )
          setFailure("This slide couldn’t be shown. Try the next one.");
      });
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [deck, page, box]);

  // Changing slides from either device brings the slides back.
  const go = useCallback(
    (to: number) => {
      if (boardRef.current) setBoard(false);
      setPage((current) => clampPage(to, count || current));
    },
    [count, setBoard],
  );
  const step = useCallback(
    (delta: number) => {
      if (boardRef.current) setBoard(false);
      setPage((current) => clampPage(current + delta, count || current));
    },
    [count, setBoard],
  );

  useEffect(() => {
    if (!deck) return;
    const onKey = (event: KeyboardEvent) => {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        typingInto(event.target)
      )
        return;
      if (nextKeys.has(event.key)) step(1);
      else if (previousKeys.has(event.key)) step(-1);
      else if (event.key === "Home") go(1);
      else if (event.key === "End") go(count);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [deck, step, go, count]);

  useEffect(() => {
    const onChange = () =>
      setFullscreen(
        Boolean(stage.current) && document.fullscreenElement === stage.current,
      );
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(
    () =>
      session?.observePresenter({
        control(message) {
          switch (message.type) {
            case "slide.next":
              step(1);
              break;
            case "slide.prev":
              step(-1);
              break;
            case "slide.goto":
              go(message.page);
              break;
            case "laser.set":
              setLaserOn(message.on);
              if (!message.on) target.current = null;
              break;
            case "pointer.recenter": {
              const { width, height } = frameSize.current;
              target.current = { x: width / 2, y: height / 2 };
              break;
            }
          }
        },
        sample(message, latencyMs) {
          const { width, height } = frameSize.current;
          target.current = mapPointer(message.dx, message.dy, width, height);
          trace.current?.push({
            t: performance.now(),
            x: target.current.x,
            y: target.current.y,
            latencyMs,
          });
        },
      }),
    [session, step, go],
  );

  // Draw the laser per animation frame, easing toward the newest sample.
  useEffect(() => {
    const canvas = laser.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || frame.width === 0) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.floor(frame.width * ratio);
    canvas.height = Math.floor(frame.height * ratio);
    // Resizing cleared the canvas; animate only while the laser is held.
    if (!laserOn) return;
    const color =
      getComputedStyle(canvas).getPropertyValue("--pb-laser").trim() ||
      "#ff2d2d";
    let raf = 0,
      last = performance.now(),
      position: { x: number; y: number } | null = null,
      trail: TrailPoint[] = [];
    const paint = (now: number) => {
      const goal = target.current;
      if (goal) {
        position = position ? approach(position, goal, now - last) : goal;
        trail.push({ ...position, t: now });
      } else position = null;
      last = now;
      trail = trimTrail(trail, now);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, frame.width, frame.height);
      drawLaser(context, goal ? trail : [], now, color);
      raf = requestAnimationFrame(paint);
    };
    raf = requestAnimationFrame(paint);
    return () => {
      cancelAnimationFrame(raf);
      context.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [laserOn, frame]);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stage.current?.requestFullscreen();
    } catch {
      setFailure("Full screen isn’t available here. Press F11 instead.");
    }
  }

  function record() {
    trace.current = [];
    setRecording(true);
    setTimeout(() => {
      const samples = trace.current ?? [];
      trace.current = null;
      setRecording(false);
      downloadTrace(samples, frameSize.current);
    }, traceMs);
  }

  return (
    <Card className="scan-inbox presenter-panel">
      <div className="presenter-heading">
        <p className="muted" aria-live="polite">
          {deck
            ? `Slide ${page} of ${count}`
            : failure
              ? ""
              : "Opening presentation…"}
        </p>
        <Button variant="ghost" onClick={close} aria-label="Close presentation">
          <X aria-hidden="true" />
        </Button>
      </div>
      {failure && !deck ? (
        <ErrorState
          title="Presentation unavailable"
          description={failure}
          action={<Button onClick={close}>Choose another PDF</Button>}
        />
      ) : (
        <>
          <div
            ref={stage}
            className="presenter-stage"
            data-laser={laserOn ? "on" : "off"}
          >
            {!deck && <Spinner label="Loading slides" />}
            {board && <BoardSurface ink={ink} />}
            <div className="slide-frame" hidden={!deck || board}>
              <canvas
                ref={slide}
                role="img"
                aria-label={deck ? `Slide ${page} of ${count}` : "Slide"}
              />
              <InkCanvas
                store={inkStore}
                surface={slideSurface}
                width={frame.width}
                height={frame.height}
              />
              <canvas ref={laser} className="laser-layer" aria-hidden="true" />
            </div>
            {fullscreen && (
              <Button
                variant="secondary"
                className="exit-fullscreen"
                onClick={() => void toggleFullscreen()}
              >
                <Minimize aria-hidden="true" />
                Exit full screen
              </Button>
            )}
          </div>
          {failure && deck && <p role="alert">{failure}</p>}
          <div className="presenter-controls">
            {board ? (
              <>
                <Button variant="secondary" onClick={() => setBoard(false)}>
                  <Presentation aria-hidden="true" />
                  Back to slides
                </Button>
                <SaveBoardButton store={inkStore} />
              </>
            ) : (
              <>
                <Button
                  variant="secondary"
                  disabled={!deck || page <= 1}
                  onClick={() => step(-1)}
                >
                  <ChevronLeft aria-hidden="true" />
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  disabled={!deck || page >= count}
                  onClick={() => step(1)}
                >
                  Next
                  <ChevronRight aria-hidden="true" />
                </Button>
                <Button
                  variant="secondary"
                  disabled={!deck}
                  onClick={() => setBoard(true)}
                >
                  <PenLine aria-hidden="true" />
                  Whiteboard
                </Button>
              </>
            )}
            {canFullscreen && !fullscreen && (
              <Button
                variant="secondary"
                disabled={!deck}
                onClick={() => void toggleFullscreen()}
              >
                <Maximize aria-hidden="true" />
                Full screen
              </Button>
            )}
            {debug && (
              <Button variant="ghost" disabled={recording} onClick={record}>
                <Circle aria-hidden="true" />
                {recording ? "Recording pointer…" : "Record pointer trace"}
              </Button>
            )}
          </div>
          <p className="muted presenter-hint">
            Use the arrow keys or your phone’s Present tab to change slides.
            Draw over a slide or the whiteboard from the Draw tab.
          </p>
        </>
      )}
    </Card>
  );
}
