import { eulerToAim, quaternionToAim } from "./angles.ts";
import type { Aim } from "./angles.ts";

/** A mutable aim the browser tests write to instead of moving a phone. */
export type TestSensor = { yaw: number; pitch: number };
export type AimSourceKind = "sensor" | "orientation" | "test";
export type AimSource = { kind: AimSourceKind; stop(): void };
export type AimError = {
  code: "sensor_unavailable" | "no_readings";
  message: string;
};

// The Generic Sensor API is Chromium-only and absent from the DOM typings.
type OrientationSensor = EventTarget & {
  quaternion: number[] | null;
  timestamp?: number;
  start(): void;
  stop(): void;
};
type OrientationSensorConstructor = new (options: {
  frequency: number;
  referenceFrame: "screen" | "device";
}) => OrientationSensor;
type PermissionedOrientation = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

const testHz = 60;
const silenceMs = 1500;

/** iOS Safari blocks orientation events until a tap grants permission. */
export function needsOrientationPermission(): boolean {
  return (
    typeof DeviceOrientationEvent === "function" &&
    typeof (DeviceOrientationEvent as PermissionedOrientation)
      .requestPermission === "function"
  );
}

/** Ask for orientation access. Call only from a click or tap handler. */
export async function requestOrientationPermission(): Promise<boolean> {
  const request = (DeviceOrientationEvent as PermissionedOrientation)
    .requestPermission;
  if (typeof request !== "function") return true;
  try {
    return (await request.call(DeviceOrientationEvent)) === "granted";
  } catch {
    // Safari rejects when the call is not inside a user gesture.
    return false;
  }
}

/**
 * Stream aims from the best available source: the injected test sensor,
 * `RelativeOrientationSensor` at 60 Hz, then `deviceorientation`.
 */
export function startAimSource(
  onAim: (aim: Aim, timeMs: number) => void,
  onError: (error: AimError) => void,
  test?: TestSensor,
): AimSource {
  if (test) {
    const timer = setInterval(
      () => onAim({ yaw: test.yaw, pitch: test.pitch }, performance.now()),
      1000 / testHz,
    );
    return { kind: "test", stop: () => clearInterval(timer) };
  }
  let stopCurrent = () => {};
  let stopped = false;
  const source: AimSource = {
    kind: "orientation",
    stop() {
      stopped = true;
      stopCurrent();
    },
  };

  function orientation() {
    if (typeof DeviceOrientationEvent !== "function") {
      onError({
        code: "sensor_unavailable",
        message:
          "This phone doesn’t share its motion sensors with the browser.",
      });
      return;
    }
    source.kind = "orientation";
    let heard = false;
    const listener = (event: DeviceOrientationEvent) => {
      if (event.alpha === null || event.beta === null) return;
      heard = true;
      onAim(eulerToAim(event.alpha, event.beta), event.timeStamp);
    };
    window.addEventListener("deviceorientation", listener);
    // Desktop browsers expose the event but never fire it.
    const silence = setTimeout(() => {
      if (!heard && !stopped)
        onError({
          code: "no_readings",
          message: "Your phone isn’t sending motion readings.",
        });
    }, silenceMs);
    stopCurrent = () => {
      clearTimeout(silence);
      window.removeEventListener("deviceorientation", listener);
    };
  }

  const Sensor = (
    globalThis as { RelativeOrientationSensor?: OrientationSensorConstructor }
  ).RelativeOrientationSensor;
  if (typeof Sensor !== "function") {
    orientation();
    return source;
  }
  try {
    const sensor = new Sensor({ frequency: 60, referenceFrame: "screen" });
    source.kind = "sensor";
    const reading = () => {
      if (sensor.quaternion)
        onAim(quaternionToAim(sensor.quaternion), performance.now());
    };
    const failed = () => {
      sensor.stop();
      sensor.removeEventListener("reading", reading);
      if (!stopped) orientation();
    };
    sensor.addEventListener("reading", reading);
    sensor.addEventListener("error", failed, { once: true });
    stopCurrent = () => {
      sensor.removeEventListener("error", failed);
      sensor.removeEventListener("reading", reading);
      sensor.stop();
    };
    sensor.start();
  } catch {
    // Permissions policy or a missing gyroscope throws on construction.
    orientation();
  }
  return source;
}
