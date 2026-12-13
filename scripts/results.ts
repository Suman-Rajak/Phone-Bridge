import { readFileSync } from "node:fs";
import { join } from "node:path";

const directory = "docs/test/results/";
const date = "2026-12-13";
const devices = "iPhone 16 and Windows 11 · Brave";
const lab = "Windows 11 · Edge loopback";

export function buildResults(root: string) {
  function read(path: string) {
    return readFileSync(join(root, path), "utf8");
  }
  function number(value: unknown, label: string): number {
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0)
      throw new Error("Missing or invalid measurement: " + label);
    return value;
  }
  function extract(text: string, pattern: RegExp) {
    return number(Number(pattern.exec(text)?.[1]), String(pattern));
  }
  const timings = read(directory + "device-timings.md");
  const scan = extract(timings, /about ([\d.]+) seconds\*\* from a printed/);
  const slides = extract(
    timings,
    /first slide on the Windows 11 laptop after \*\*about ([\d.]+) seconds/,
  );
  const size = extract(timings, /selected an \*\*([\d.]+) MB PDF/);
  const pointerFile = "pointer-2026-12-13-full.json";
  const pointer = JSON.parse(read(directory + pointerFile));
  const vision = JSON.parse(read("bench/baseline.json"));
  const local = JSON.parse(read(directory + "loopback.json"));
  const audit = JSON.parse(read(directory + "lighthouse.json"));
  const unit = JSON.parse(read(directory + "unit.json"));
  const total = number(unit.numTotalTests, "test count");
  const passed = number(unit.numPassedTests, "passed tests");
  if (!total || passed > total) throw new Error("Inconsistent test counts");
  const rate = (text: string) => extract(text, /([\d.]+) MB\/s/);
  let section = "On real devices";
  const rows: {
    section: string;
    name: string;
    value: number;
    unit: string;
    goal: number | null;
    direction: "≤" | "≥";
    source: string;
    device: string;
    date: string;
    method: string;
    estimated: boolean;
  }[] = [];
  function add(
    name: string,
    value: number,
    unit: string,
    goal: number | null,
    device: string,
    file: string,
    method: string,
    direction: "≤" | "≥" = "≤",
    estimated = false,
  ) {
    rows.push({
      section,
      name,
      value: number(value, name),
      unit,
      goal,
      device,
      source: file.startsWith("bench/") ? file : directory + file,
      date,
      method,
      direction,
      estimated,
    });
  }
  add(
    "Show on screen",
    scan,
    "s",
    3,
    devices,
    "device-timings.md",
    "From a printed page entering the camera view to the flattened page appearing on the laptop.",
    "≤",
    true,
  );
  add(
    "Slides from phone",
    slides,
    "s",
    5,
    devices,
    "device-timings.md",
    "From choosing an " +
      size +
      " MB PDF to seeing its first slide. The target uses a 10 MB deck.",
    "≤",
    true,
  );
  add(
    "Pointer jitter",
    pointer.jitterRmsPx,
    "px",
    2,
    devices,
    pointerFile,
    "Root mean square distance from the average position during a stationary recording.",
  );
  add(
    "Pointer latency",
    pointer.latencyP95Ms,
    "ms",
    60,
    devices,
    pointerFile,
    "95th percentile of clock-synced pointer delays. Median " +
      number(pointer.latencyP50Ms, "median").toFixed(2) +
      " ms.",
  );
  section = "Local benchmarks";
  add(
    "Corner detection",
    vision.meanIoU,
    "IoU",
    0.9,
    "Windows 11 · SmartDoc",
    "bench/baseline.json",
    "Mean overlap with marked page outlines on " +
      number(vision.frames, "frame count") +
      " preview frames, also used for tuning.",
    "≥",
  );
  add(
    "Scan arrival",
    local.arrivalMs / 1000,
    "s",
    3,
    lab,
    "loopback.json",
    "From the shutter click to an updated laptop image with a synthetic camera. The target is for same Wi-Fi.",
  );
  add(
    "File transfer",
    rate(local.phoneToLaptop),
    "MB/s",
    5,
    lab,
    "loopback.json",
    "Phone to laptop with a verified " +
      number(local.megabytes, "file size") +
      " MB file. Reverse speed was " +
      rate(local.laptopToPhone) +
      " MB/s. The target is for same Wi-Fi.",
    "≥",
  );
  section = "Lighthouse";
  for (const category of [
    "Performance",
    "Accessibility",
    "Best Practices",
    "SEO",
  ]) {
    add(
      category,
      audit.scores[category],
      "/ 100",
      category === "SEO" ? null : 90,
      "Windows 11 · Chrome " + audit.chrome,
      "lighthouse.json",
      "Lighthouse navigation audit of the live home page in headless Chrome DevTools.",
      "≥",
    );
  }
  section = "Test suite";
  add(
    "Unit tests",
    (100 * passed) / total,
    "%",
    100,
    "Windows 11 · Vitest",
    "unit.json",
    passed + " of " + total + " tests passed in the recorded workspace run.",
    "≥",
  );
  return rows;
}
