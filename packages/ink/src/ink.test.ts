import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { afterEach, expect, test, vi } from "vitest";
import { png, pixels, rasterize } from "../test/raster.ts";
import {
  drawStrokes,
  inkBatchMax,
  InkStore,
  inkLimits,
  PointBatcher,
  pressureFactor,
  speedFactor,
  strokeGeometry,
} from "./index.ts";
import type { InkContext, InkPoint, Stroke } from "./index.ts";

const trace = JSON.parse(
  readFileSync(new URL("../test/trace.json", import.meta.url), "utf8"),
) as { size: { width: number; height: number }; strokes: Stroke[] };
const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

afterEach(() => vi.useRealTimers());

function goldenCheck(name: string, strokes: readonly Stroke[]) {
  const image = rasterize(strokes, trace.size);
  const file = new URL("../test/golden/" + name + ".png", import.meta.url);
  // Regenerate deliberately with UPDATE_GOLDEN=1 after reviewing the change.
  if (process.env.UPDATE_GOLDEN || !existsSync(file))
    writeFileSync(file, png(image));
  expect(
    Buffer.from(image.data).equals(Buffer.from(pixels(readFileSync(file)))),
  ).toBe(true);
}

test("draws the recorded trace exactly like the golden image", () => {
  goldenCheck("trace", trace.strokes);
});

test("draws each recorded stroke on its own like its golden image", () => {
  for (const stroke of trace.strokes) goldenCheck(stroke.id, [stroke]);
});

test("undo restores the previous image exactly", () => {
  const store = new InkStore();
  const replay = (stroke: Stroke) => {
    store.apply(
      {
        type: "ink.begin",
        strokeId: stroke.id,
        color: stroke.color,
        baseWidth: stroke.baseWidth,
      },
      "board",
    );
    store.apply(
      { type: "ink.points", strokeId: stroke.id, pts: stroke.points },
      "board",
    );
    store.apply({ type: "ink.end", strokeId: stroke.id }, "board");
  };
  const [first, second, third] = trace.strokes;
  replay(first);
  replay(second);
  const before = rasterize(store.strokes("board"), trace.size).data;
  replay(third);
  expect(rasterize(store.strokes("board"), trace.size).data).not.toEqual(
    before,
  );
  expect(store.apply({ type: "ink.undo" }, "board")).toBe(true);
  expect(
    Buffer.from(rasterize(store.strokes("board"), trace.size).data).equals(
      Buffer.from(before),
    ),
  ).toBe(true);
});

test("slow strokes draw thicker than fast ones, and pressure scales width", () => {
  expect(speedFactor(0)).toBe(1.4);
  expect(speedFactor(1)).toBeCloseTo(0.9);
  expect(speedFactor(10)).toBe(0.5);
  expect(pressureFactor(0.5)).toBe(1);
  expect(pressureFactor(1)).toBe(1.5);
  expect(pressureFactor(-3)).toBe(0.5);
  const size = { width: 1000, height: 500 };
  const line = (ms: number): InkPoint[] =>
    Array.from(
      { length: 10 },
      (_, i) => [0.1 + i * 0.05, 0.5, i * ms, 0.5] as InkPoint,
    );
  const width = (ms: number) =>
    strokeGeometry({ baseWidth: 0.01, points: line(ms) }, size).segments.at(-1)!
      .width;
  // 0.05 widths per step: 10 ms per step is 5 widths/s (thin), 500 ms is 0.1 widths/s.
  expect(width(10)).toBeLessThan(width(500));
  expect(width(500)).toBeLessThanOrEqual(14);
  expect(width(10)).toBeGreaterThanOrEqual(5);
});

test("passes through every sample, turns a tap into a dot, and ignores repeats", () => {
  const size = { width: 200, height: 100 };
  const { segments } = strokeGeometry(
    {
      baseWidth: 0.01,
      points: [
        [0, 0, 0, 0.5],
        [0.5, 0.5, 10, 0.5],
        [0.5, 0.5, 20, 0.5],
        [1, 0, 30, 0.5],
      ],
    },
    size,
  );
  expect(segments.map(({ from, to }) => [from, to])).toEqual([
    [
      { x: 0, y: 0 },
      { x: 100, y: 50 },
    ],
    [
      { x: 100, y: 50 },
      { x: 200, y: 0 },
    ],
  ]);
  expect(
    strokeGeometry({ baseWidth: 0.01, points: [[0.5, 0.5, 0, 0.5]] }, size)
      .dots,
  ).toEqual([{ x: 100, y: 50, radius: 1.4 }]);
  expect(strokeGeometry({ baseWidth: 0.01, points: [] }, size)).toEqual({
    segments: [],
    dots: [],
  });
});

test("renders through the canvas calls it expects", () => {
  const calls: string[] = [];
  const context = new Proxy({} as InkContext, {
    get:
      (_, name) =>
      (...args: number[]) =>
        calls.push(`${String(name)}(${args.length})`),
    set: (_, name, value) => (calls.push(`${String(name)}=${value}`), true),
  });
  drawStrokes(
    context,
    [
      trace.strokes[3],
      { ...trace.strokes[2], points: trace.strokes[2].points.slice(0, 2) },
    ],
    trace.size,
  );
  expect(calls).toEqual([
    "lineCap=round",
    "lineJoin=round",
    "strokeStyle=#18a058",
    "fillStyle=#18a058",
    "beginPath(0)",
    "arc(5)",
    "fill(0)",
    "lineCap=round",
    "lineJoin=round",
    "strokeStyle=#111111",
    "fillStyle=#111111",
    "beginPath(0)",
    expect.stringMatching(/^lineWidth=/),
    "moveTo(2)",
    "bezierCurveTo(6)",
    "stroke(0)",
  ]);
});

test("keeps strokes per surface and undoes or clears only the named surface", () => {
  const store = new InkStore();
  const seen = vi.fn();
  store.subscribe(seen);
  store.apply(
    { type: "ink.begin", strokeId: id(1), color: "#111111", baseWidth: 0.01 },
    "d1-p1",
  );
  store.apply(
    { type: "ink.points", strokeId: id(1), pts: [[0.1, 0.1, 0, 0.5]] },
    "d1-p2",
  );
  expect(store.isActive(id(1))).toBe(true);
  store.apply({ type: "ink.end", strokeId: id(1) }, "d1-p1");
  expect(store.isActive(id(1))).toBe(false);
  // Points after the stroke ended are ignored.
  expect(
    store.apply(
      { type: "ink.points", strokeId: id(1), pts: [[0.2, 0.2, 5, 0.5]] },
      "d1-p1",
    ),
  ).toBe(false);
  store.apply(
    { type: "ink.begin", strokeId: id(2), color: "#111111", baseWidth: 0.01 },
    "board",
  );
  expect(store.strokes("d1-p1")[0].points).toEqual([[0.1, 0.1, 0, 0.5]]);
  expect(store.apply({ type: "ink.undo" }, "d1-p2")).toBe(false);
  expect(store.apply({ type: "ink.clear" }, "board")).toBe(true);
  expect(store.isActive(id(2))).toBe(false);
  expect(store.strokes("d1-p1")).toHaveLength(1);
  store.forget("d1-");
  expect(store.strokes("d1-p1")).toEqual([]);
  expect(
    store.apply(
      { type: "ink.begin", strokeId: id(3), color: "#111111", baseWidth: 0.01 },
      null,
    ),
  ).toBe(false);
  expect(seen).toHaveBeenCalledTimes(store.version);
});

test("bounds what a peer can make it keep", () => {
  const store = new InkStore();
  store.apply(
    { type: "ink.begin", strokeId: id(1), color: "#111111", baseWidth: 0.01 },
    "board",
  );
  const many = Array.from(
    { length: inkLimits.pointsPerStroke + 10 },
    (_, i) => [0.5, 0.5, i, 0.5] as InkPoint,
  );
  store.apply({ type: "ink.points", strokeId: id(1), pts: many }, "board");
  expect(store.strokes("board")[0].points).toHaveLength(
    inkLimits.pointsPerStroke,
  );
  expect(
    store.apply(
      { type: "ink.begin", strokeId: id(1), color: "#111111", baseWidth: 0.01 },
      "board",
    ),
  ).toBe(false);
  for (let n = 2; n <= inkLimits.strokesPerSurface + 5; n++)
    store.apply(
      { type: "ink.begin", strokeId: id(n), color: "#111111", baseWidth: 0.01 },
      "board",
    );
  expect(store.strokes("board")).toHaveLength(inkLimits.strokesPerSurface);
  for (let n = 0; n < inkLimits.surfaces + 5; n++)
    store.apply(
      {
        type: "ink.begin",
        strokeId: id(10_000 + n),
        color: "#111111",
        baseWidth: 0.01,
      },
      "s" + n,
    );
  expect(store.strokes("s" + (inkLimits.surfaces + 2))).toEqual([]);
});

test("batches samples every 16 ms in protocol-sized messages", () => {
  vi.useFakeTimers();
  const sent: InkPoint[][] = [];
  const batcher = new PointBatcher((points) => sent.push(points));
  batcher.push([0, 0, 0, 0.5]);
  batcher.push([0.1, 0, 4, 0.5]);
  expect(sent).toEqual([]);
  vi.advanceTimersByTime(16);
  expect(sent).toEqual([
    [
      [0, 0, 0, 0.5],
      [0.1, 0, 4, 0.5],
    ],
  ]);
  for (let i = 0; i < inkBatchMax + 3; i++) batcher.push([0, 0, i, 0.5]);
  batcher.flush();
  expect(sent.slice(1).map((batch) => batch.length)).toEqual([inkBatchMax, 3]);
  batcher.push([0, 0, 1, 0.5]);
  batcher.cancel();
  vi.advanceTimersByTime(50);
  expect(sent).toHaveLength(3);
});

test("strokes runs of similar width as one path so joints stay smooth", () => {
  let paths = 0;
  const context = new Proxy({} as InkContext, {
    get: (_, name) => () => {
      if (name === "stroke") paths++;
    },
    set: () => true,
  });
  const fine = trace.strokes.find((stroke) => stroke.id === "fine")!;
  const pieces = strokeGeometry(fine, trace.size).segments.length;
  drawStrokes(context, [fine], trace.size);
  expect(paths).toBeGreaterThan(0);
  expect(paths).toBeLessThan(pieces / 2);
});
