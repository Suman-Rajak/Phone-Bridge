import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Crosshair } from "lucide-react";
import type { PairingSession } from "@phonebridge/rtc";
import {
  needsOrientationPermission,
  PointerTracker,
  requestOrientationPermission,
  startAimSource,
} from "@phonebridge/sensors";
import type { AimSource, TestSensor } from "@phonebridge/sensors";
import { SpeakerView } from "./speaker-view";
import type { SpeakerState } from "./speaker-receiver";
import { PhoneDeck } from "./deck-transfer";
import { Button } from "../ui/primitives";

const minSampleMs = 1000 / 60 - 1;

/** Dev builds only: browser tests steer the aim without a real gyroscope. */
function testSensor(): TestSensor | undefined {
  return import.meta.env.DEV
    ? (window as Window & { __pbTestSensor?: TestSensor }).__pbTestSensor
    : undefined;
}

export default function Clicker({
  session,
  speaker,
}: {
  session: PairingSession;
  speaker: SpeakerState | null;
}) {
  const [holding, setHolding] = useState(false);
  const [needsPermission, setNeedsPermission] = useState(
    needsOrientationPermission,
  );
  const [notice, setNotice] = useState("");
  const source = useRef<AimSource | null>(null);
  const tracker = useRef(new PointerTracker());
  const seq = useRef(0);
  const held = useRef(false);
  const releaseRef = useRef(() => {});

  function send(action: () => void) {
    try {
      action();
      return true;
    } catch {
      setNotice("Reconnect both devices to keep presenting.");
      return false;
    }
  }

  function release() {
    source.current?.stop();
    source.current = null;
    if (!held.current) return;
    held.current = false;
    setHolding(false);
    send(() => session.sendPresenter({ type: "laser.set", on: false }));
  }

  function hold() {
    if (held.current) return;
    const started = send(() => {
      session.sendPresenter({ type: "pointer.recenter" });
      session.sendPresenter({ type: "laser.set", on: true });
    });
    if (!started) return;
    held.current = true;
    setHolding(true);
    tracker.current.recenter();
    let lastSent = -Infinity;
    source.current = startAimSource(
      (aim, time) => {
        const { dx, dy } = tracker.current.update(aim, time);
        const now = performance.now();
        if (now - lastSent < minSampleMs) return;
        lastSent = now;
        seq.current = (seq.current + 1) >>> 0;
        session.sendPointerSample({
          type: "pointer.sample",
          seq: seq.current,
          dx,
          dy,
        });
      },
      () =>
        setNotice(
          "Your phone isn’t sharing motion, so the dot stays in the middle.",
        ),
      testSensor(),
    );
  }

  useEffect(() => {
    releaseRef.current = release;
  });
  // Never leave the laser on if the tab hides or the tool closes.
  useEffect(() => {
    const hidden = () => {
      if (document.visibilityState === "hidden") releaseRef.current();
    };
    document.addEventListener("visibilitychange", hidden);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      releaseRef.current();
    };
  }, []);

  return (
    <section className="clicker">
      {speaker && <SpeakerView state={speaker} />}
      <PhoneDeck session={session} />
      <div className="clicker-slides">
        <Button
          variant="secondary"
          size="large"
          onClick={() =>
            send(() => session.sendPresenter({ type: "slide.prev" }))
          }
        >
          <ChevronLeft aria-hidden="true" />
          Previous
        </Button>
        <Button
          size="large"
          onClick={() =>
            send(() => session.sendPresenter({ type: "slide.next" }))
          }
        >
          Next
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
      {needsPermission ? (
        <Button
          variant="secondary"
          size="large"
          className="laser-button"
          onClick={() =>
            void requestOrientationPermission().then((granted) => {
              setNeedsPermission(false);
              if (!granted)
                setNotice(
                  "Allow Motion & Orientation Access in Safari settings to move the dot.",
                );
            })
          }
        >
          <Crosshair aria-hidden="true" />
          Turn on laser pointer
        </Button>
      ) : (
        <button
          type="button"
          className="ui-button laser-button"
          data-variant="secondary"
          data-size="large"
          aria-pressed={holding}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            hold();
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onLostPointerCapture={release}
          onKeyDown={(event) => {
            if ((event.key === " " || event.key === "Enter") && !event.repeat)
              hold();
          }}
          onKeyUp={(event) => {
            if (event.key === " " || event.key === "Enter") release();
          }}
          onContextMenu={(event) => event.preventDefault()}
        >
          <Crosshair aria-hidden="true" />
          {holding ? "Pointing…" : "Hold for laser"}
        </button>
      )}
      <p className="muted" role="status">
        {notice ||
          (holding
            ? "Aim your phone at the screen. Let go to hide the dot."
            : "Hold the button and aim your phone to point.")}
      </p>
    </section>
  );
}
