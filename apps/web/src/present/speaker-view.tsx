import { useEffect, useRef, useState } from "react";
import { useImagePolicy } from "../clipboard/use-image-policy";
import { useBlobUrl } from "../scanner/use-blob-url";
import type { SpeakerState } from "./speaker-receiver";
import { timerReading, crossedReminder } from "./speaker-time";

function pulse() {
  if (typeof navigator.vibrate === "function") navigator.vibrate(35);
}

function useScreenLock() {
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    let active = true;
    let lock: WakeLockSentinel | undefined;
    let pending = false;
    async function request() {
      if (
        document.visibilityState !== "visible" ||
        pending ||
        (lock && !lock.released)
      )
        return;
      if (typeof navigator.wakeLock?.request !== "function") {
        setUnavailable(true);
        return;
      }
      pending = true;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (!active || document.visibilityState !== "visible")
          await next.release();
        else {
          lock = next;
          setUnavailable(false);
          next.addEventListener(
            "release",
            () => {
              if (active && lock === next) setUnavailable(true);
            },
            { once: true },
          );
        }
      } catch {
        if (active) setUnavailable(true);
      } finally {
        pending = false;
      }
    }
    void request();
    document.addEventListener("visibilitychange", request);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", request);
      if (lock && !lock.released)
        void lock.release().catch(() => {
          // A closing document can release the lock before the request finishes.
        });
    };
  }, []);
  return unavailable;
}

function Preview({
  image,
  label,
  last = false,
}: {
  image?: Blob;
  label: string;
  last?: boolean;
}) {
  const policy = useImagePolicy(image ?? null);
  const url = useBlobUrl(policy === "preview" ? image : undefined);
  return (
    <figure>
      <figcaption>{label}</figcaption>
      <div>
        {last ? (
          "End of deck"
        ) : url ? (
          <img src={url} alt={label + " slide"} />
        ) : image && policy && policy !== "preview" ? (
          "Preview unavailable"
        ) : (
          "…"
        )}
      </div>
    </figure>
  );
}

export function SpeakerView({ state }: { state: SpeakerState }) {
  const { page, count, started, images } = state;
  const [minutes, setMinutes] = useState(0);
  const [now, setNow] = useState(() => performance.now());
  const previousPage = useRef(page);
  const previous = useRef({ minutes, seconds: 0 });
  const unavailable = useScreenLock();
  useEffect(() => {
    if (previousPage.current !== page) pulse();
    previousPage.current = page;
  }, [page]);
  useEffect(() => {
    if (started === null) return;
    setNow(performance.now());
    const timer = setInterval(() => setNow(performance.now()), 500);
    return () => clearInterval(timer);
  }, [started]);
  const reading = timerReading(started, now, minutes);
  useEffect(() => {
    if (
      minutes &&
      minutes === previous.current.minutes &&
      crossedReminder(previous.current.seconds, reading.seconds)
    )
      pulse();
    previous.current = { minutes, seconds: reading.seconds };
  }, [minutes, reading.seconds]);
  return (
    <section aria-label="Speaker view" className="speaker-view">
      <div className="speaker-previews">
        <Preview label="Current" image={images.get(page)} />
        <Preview
          label="Next"
          image={images.get(page + 1)}
          last={page === count}
        />
      </div>
      <div className="speaker-controls">
        <strong aria-live="polite">
          {page} / {count}
        </strong>
        <span role="timer" data-tone={reading.tone}>
          {reading.text}
        </span>
        <select
          aria-label="Presentation timer"
          value={minutes}
          onChange={(event) => setMinutes(Number(event.target.value))}
        >
          <option value="0">Elapsed</option>
          {[5, 10, 15, 20].map((value) => (
            <option key={value} value={value}>
              {value} min
            </option>
          ))}
        </select>
      </div>
      {unavailable && (
        <p className="muted">Tap occasionally to keep your screen awake.</p>
      )}
    </section>
  );
}
