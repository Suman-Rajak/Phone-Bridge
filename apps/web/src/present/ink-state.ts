import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { InkStore } from "@phonebridge/ink";
import type { PairingSession } from "@phonebridge/rtc";

/** A drawing surface: one per slide of an open deck, plus the whiteboard. */
export type InkSurface = {
  id: string;
  kind: "slide" | "whiteboard" | "signature";
  aspect: number;
};

export const whiteboardSurface: InkSurface = {
  id: "whiteboard",
  kind: "whiteboard",
  aspect: 16 / 9,
};

export type LaptopInk = {
  store: InkStore;
  /** The surface on screen now; incoming strokes land on it. */
  setSurface(surface: InkSurface | null): void;
  /** Temporarily draw on another surface, such as a signature pad. */
  overlay(surface: InkSurface | null): void;
  /** Whether a temporary surface is in use. */
  overlaid(): boolean;
  /** Whether a phone is connected to draw. */
  connected: boolean;
};

/** Laptop: keep every surface's strokes and tell the phone what it draws on. */
export function useLaptopInk(session: PairingSession | null): LaptopInk {
  const store = useMemo(() => new InkStore(), []);
  const current = useRef<InkSurface | null>(null);
  const temporary = useRef<InkSurface | null>(null);
  const pending = useRef(false);
  const target = () => temporary.current ?? current.current;
  // Coalesce: a view swapping surfaces clears one and sets the next in a row.
  const announce = useCallback(() => {
    if (!session || pending.current) return;
    pending.current = true;
    queueMicrotask(() => {
      pending.current = false;
      const surface = temporary.current ?? current.current;
      try {
        session.sendPresenter(
          surface
            ? {
                type: "surface.info",
                aspect: surface.aspect,
                surface: surface.id,
                kind: surface.kind,
              }
            : { type: "surface.info", aspect: 1, kind: "none" },
        );
      } catch {
        /* The phone hears the next change after it reconnects. */
      }
    });
  }, [session]);
  useEffect(() => {
    announce();
    return session?.observePresenter({
      control(message) {
        switch (message.type) {
          case "ink.begin":
          case "ink.points":
          case "ink.end":
          case "ink.undo":
          case "ink.clear":
            store.apply(message, target()?.id ?? null);
        }
      },
    });
  }, [session, store, announce]);
  const setSurface = useCallback(
    (surface: InkSurface | null) => {
      const previous = current.current;
      if (
        previous?.id === surface?.id &&
        previous?.kind === surface?.kind &&
        Math.abs((previous?.aspect ?? 0) - (surface?.aspect ?? 0)) < 0.001
      )
        return;
      current.current = surface;
      if (!temporary.current) announce();
    },
    [announce],
  );
  const overlay = useCallback(
    (surface: InkSurface | null) => {
      temporary.current = surface;
      announce();
    },
    [announce],
  );
  const overlaid = useCallback(() => Boolean(temporary.current), []);
  const connected = Boolean(session);
  return useMemo(
    () => ({ store, setSurface, overlay, overlaid, connected }),
    [store, setSurface, overlay, overlaid, connected],
  );
}

/** `none`: the laptop shows nothing to draw on right now. */
export type PhoneInk = {
  store: InkStore;
  surface: InkSurface | { id: null; kind: "none"; aspect: number };
};

/** The colour and width chosen on the phone, kept while switching tools. */
export type Pen = { color: string; width: number };

// Keep layout sane whatever a peer reports.
const clampAspect = (aspect: number) => Math.min(4, Math.max(0.25, aspect));

/** Phone: mirror the strokes it draws, per surface the laptop names. */
export function usePhoneInk(session: PairingSession | null): PhoneInk {
  const store = useMemo(() => new InkStore(), []);
  const [surface, setSurface] =
    useState<PhoneInk["surface"]>(whiteboardSurface);
  useEffect(
    () =>
      session?.observePresenter({
        control(message) {
          if (message.type !== "surface.info") return;
          if (message.kind === "none") {
            setSurface({ id: null, kind: "none", aspect: 16 / 9 });
            return;
          }
          setSurface({
            id: message.surface ?? whiteboardSurface.id,
            kind: message.kind ?? "whiteboard",
            aspect: clampAspect(message.aspect),
          });
        },
      }),
    [session],
  );
  return useMemo(() => ({ store, surface }), [store, surface]);
}
