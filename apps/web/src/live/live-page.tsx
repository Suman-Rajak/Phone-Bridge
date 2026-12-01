import { useEffect, useRef, useState } from "react";
import { pageHomography } from "@phonebridge/vision/homography";
import {
  choosePageCorners,
  rectifiedPageSize,
} from "@phonebridge/vision/rectify";
import { trackPage } from "./page-tracker";
import { openPageWindow } from "./page-popout";
import type { Corners } from "@phonebridge/vision";
import { Button, Card } from "../ui/primitives";
import { createWarpRenderer } from "./warp-renderer";
import { clampSplit, compareIntroMs, drawPageOutline } from "./page-outline";

export default function LivePage({
  stream,
  locked,
}: {
  stream: MediaStream;
  locked: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false),
    [status, setStatus] = useState("");
  const [retry, setRetry] = useState(0);
  const [contrast, setContrast] = useState(1),
    [brightness, setBrightness] = useState(0);
  const lock = useRef(locked);
  const [fps, setFps] = useState(0);
  const [popError, setPopError] = useState("");
  const [opening, setOpening] = useState(false);
  const [popped, setPopped] = useState(false);
  const closePop = useRef<(() => void) | null>(null);
  const generation = useRef(0);
  const renderWindow = useRef<Window>(window);
  const restartLoop = useRef<(() => void) | null>(null);
  const outline = useRef<HTMLCanvasElement>(null);
  const tracked = useRef<Corners | null>(null);
  const [compare, setCompare] = useState(true);
  // Until a page is found the "flattened" view is just the raw frame, so a
  // before/after split would show the same picture twice.
  const [found, setFound] = useState(false);
  const [split, setSplit] = useState(50);
  const chosen = useRef(false);
  const intro = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    lock.current = locked;
  }, [locked]);
  // Each session opens on the before/after view, timed from the first flatten.
  useEffect(() => {
    chosen.current = false;
    tracked.current = null;
    setCompare(true);
    return () => {
      clearTimeout(intro.current);
      intro.current = undefined;
    };
  }, [stream]);
  const showCompare = compare && !fallback && found;
  useEffect(() => {
    const overlay = outline.current;
    if (!overlay || !showCompare) return;
    drawPageOutline(overlay, tracked.current);
    if (typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(() =>
      drawPageOutline(overlay, tracked.current),
    );
    observer.observe(overlay);
    return () => observer.disconnect();
  }, [showCompare, split]);
  useEffect(
    () => () => {
      generation.current++;
      closePop.current?.();
    },
    [stream, fallback],
  );
  async function pop() {
    if (!canvas.current || opening) return;
    if (popped) {
      closePop.current?.();
      return;
    }
    setOpening(true);
    setPopError("");
    const current = generation.current;
    try {
      const close = await openPageWindow(
        canvas.current,
        fallback ? stream : null,
        (win, release) => {
          if (current !== generation.current && win) {
            release?.();
            return;
          }
          closePop.current = release ?? null;
          renderWindow.current = win ?? window;
          restartLoop.current?.();
          setPopped(Boolean(win));
        },
      );
      if (current !== generation.current) close();
      else closePop.current = close;
    } catch (error) {
      if (current === generation.current)
        setPopError(
          error instanceof Error
            ? error.message
            : "Allow pop-ups and try again.",
        );
    } finally {
      setOpening(false);
    }
  }
  const tone = useRef({ contrast, brightness });
  useEffect(() => {
    tone.current = { contrast, brightness };
  }, [contrast, brightness]);
  useEffect(() => {
    const player = video.current,
      output = canvas.current;
    if (!player || !output) return;
    player.srcObject = stream;
    setStatus("Finding page…");
    setFallback(false);
    setFound(false);
    let renderer: ReturnType<typeof createWarpRenderer> | undefined;
    let stopTracking: (() => void) | undefined;
    let raf = 0,
      owner = renderWindow.current,
      disposed = false,
      failed = false;
    let matrix = pageHomography(
      choosePageCorners(undefined, null, { width: 1, height: 1 }),
    );
    let measured = false,
      lastFrame = -1,
      frames = 0,
      started = performance.now();
    function raw() {
      failed = true;
      owner.cancelAnimationFrame(raf);
      stopTracking?.();
      setFallback(true);
      setStatus(
        "Page flattening is unavailable. Use the live camera view below.",
      );
    }
    function paint() {
      if (disposed || failed || !player || !output || !renderer) return;
      const frame =
        typeof player.getVideoPlaybackQuality === "function"
          ? player.getVideoPlaybackQuality().totalVideoFrames
          : player.currentTime;
      if (player.readyState >= 2 && player.videoWidth && lastFrame !== frame) {
        if (!measured) {
          measured = true;
          output.width = player.videoWidth;
          output.height = player.videoHeight;
          try {
            stopTracking = trackPage(
              player,
              () => lock.current,
              (corners) => {
                matrix = pageHomography(corners);
                const size = rectifiedPageSize(
                  corners.map((p) => ({
                    x: p.x * player.videoWidth,
                    y: p.y * player.videoHeight,
                  })) as Corners,
                );
                if (output.width !== size.width) output.width = size.width;
                if (output.height !== size.height) output.height = size.height;
                setStatus("Page flattened");
                setFound(true);
                tracked.current = corners;
                if (outline.current) drawPageOutline(outline.current, corners);
                intro.current ??= setTimeout(() => {
                  if (!chosen.current) setCompare(false);
                }, compareIntroMs);
              },
              (error) =>
                setStatus(
                  error
                    ? "Page detection is unavailable. Try finding the page again."
                    : "Frame all four corners to flatten the page.",
                ),
            );
          } catch {
            setStatus(
              "Page detection is unavailable. Try finding the page again.",
            );
          }
        }
        lastFrame = frame;
        try {
          renderer.draw(
            player,
            matrix,
            tone.current.contrast,
            tone.current.brightness,
          );
        } catch {
          raw();
          return;
        }
        frames++;
      }
      const now = performance.now();
      if (now - started >= 1000) {
        setFps(Math.round((frames * 1000) / (now - started)));
        started = now;
        frames = 0;
      }
      owner = renderWindow.current;
      raf = owner.requestAnimationFrame(paint);
    }
    restartLoop.current = () => {
      owner.cancelAnimationFrame(raf);
      paint();
    };
    const lost = (event: Event) => {
      event.preventDefault();
      raw();
    };
    const restored = () => setRetry((n) => n + 1);
    output.addEventListener("webglcontextlost", lost);
    output.addEventListener("webglcontextrestored", restored);
    try {
      renderer = createWarpRenderer(output);
      paint();
    } catch {
      raw();
    }
    return () => {
      disposed = true;
      restartLoop.current = null;
      owner.cancelAnimationFrame(raf);
      stopTracking?.();
      output.removeEventListener("webglcontextlost", lost);
      output.removeEventListener("webglcontextrestored", restored);
      renderer?.dispose();
      player.srcObject = null;
    };
  }, [stream, retry]);
  return (
    <Card className="scan-inbox live-page">
      <div className="live-heading">
        <p role="status">{locked && !fallback ? "Page locked" : status}</p>
        {!fallback && (
          <span className="muted" aria-label="Render frame rate">
            {fps} fps
          </span>
        )}
        {!fallback && found && (
          <Button
            variant="secondary"
            aria-pressed={compare}
            onClick={() => {
              chosen.current = true;
              setCompare(!compare);
            }}
          >
            Before and after
          </Button>
        )}
        <Button
          variant="secondary"
          disabled={opening}
          onClick={() => void pop()}
        >
          {popped ? "Close pop-out" : "Pop out"}
        </Button>
      </div>
      {popError && <p role="alert">{popError}</p>}
      <div
        className="live-feed"
        data-compare={showCompare}
        style={
          showCompare
            ? { gridTemplateColumns: `${split}fr ${100 - split}fr` }
            : undefined
        }
      >
        <div className="live-raw">
          <video
            ref={video}
            autoPlay
            playsInline
            muted
            aria-hidden={!fallback && found && !showCompare}
            aria-label="Live camera view"
          />
          {!fallback && !found && (
            <p className="live-hint">
              Show the whole page, with all four corners in view
            </p>
          )}
          {showCompare && (
            <>
              <canvas
                ref={outline}
                className="live-outline"
                aria-hidden="true"
              />
              <span className="live-tag">Camera</span>
            </>
          )}
        </div>
        <div className="live-flat" hidden={fallback || !found}>
          <canvas ref={canvas} aria-label="Flattened live page" role="img" />
          {showCompare && <span className="live-tag">Flattened</span>}
        </div>
      </div>
      {showCompare && (
        <label className="live-split">
          Before and after split
          <input
            type="range"
            min="20"
            max="80"
            value={split}
            onChange={(event) => {
              chosen.current = true;
              setSplit(clampSplit(+event.target.value));
            }}
          />
        </label>
      )}
      {!fallback && (
        <div className="live-controls">
          <label>
            Contrast
            <input
              type="range"
              min=".5"
              max="2"
              step=".05"
              value={contrast}
              onChange={(e) => setContrast(+e.target.value)}
            />
          </label>
          <label>
            Brightness
            <input
              type="range"
              min="-.4"
              max=".4"
              step=".02"
              value={brightness}
              onChange={(e) => setBrightness(+e.target.value)}
            />
          </label>
          <Button
            variant="secondary"
            disabled={locked}
            onClick={() => setRetry((n) => n + 1)}
          >
            Find page again
          </Button>
        </div>
      )}
    </Card>
  );
}
