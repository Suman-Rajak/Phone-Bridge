import { useEffect, useRef } from "react";
import { drawStrokes } from "@phonebridge/ink";
import type { InkStore, Stroke } from "@phonebridge/ink";

/**
 * Draws one surface's strokes. Finished strokes are kept in a cached bitmap
 * and only the stroke being drawn is repainted each frame, so long sessions
 * stay smooth; undo or clear rebuilds the cache from the stroke list.
 */
export function InkCanvas({
  store,
  surface,
  width,
  height,
  className = "ink-layer",
}: {
  store: InkStore;
  surface: string | null;
  /** CSS pixels. */
  width: number;
  height: number;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context || width < 1 || height < 1) return;
    const ratio = window.devicePixelRatio || 1;
    element.width = Math.round(width * ratio);
    element.height = Math.round(height * ratio);
    const cache = document.createElement("canvas");
    cache.width = element.width;
    cache.height = element.height;
    const cached = cache.getContext("2d");
    if (!cached) return;
    const size = { width, height };
    let cachedStrokes: Stroke[] = [];
    let frame = 0;

    const paint = () => {
      frame = 0;
      const strokes = store.strokes(surface);
      let done = 0;
      while (done < strokes.length && !store.isActive(strokes[done].id)) done++;
      const stillCached =
        cachedStrokes.length <= done &&
        cachedStrokes.every((stroke, i) => strokes[i] === stroke);
      if (!stillCached) {
        cached.setTransform(1, 0, 0, 1, 0, 0);
        cached.clearRect(0, 0, cache.width, cache.height);
        cachedStrokes = [];
      }
      cached.setTransform(ratio, 0, 0, ratio, 0, 0);
      drawStrokes(cached, strokes.slice(cachedStrokes.length, done), size);
      cachedStrokes = strokes.slice(0, done);
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, element.width, element.height);
      context.drawImage(cache, 0, 0);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      drawStrokes(context, strokes.slice(done), size);
    };
    paint();
    const unsubscribe = store.subscribe(() => {
      frame ||= requestAnimationFrame(paint);
    });
    return () => {
      unsubscribe();
      cancelAnimationFrame(frame);
    };
  }, [store, surface, width, height]);
  return (
    <canvas
      ref={canvas}
      className={className}
      aria-hidden="true"
      data-surface={surface ?? ""}
    />
  );
}
