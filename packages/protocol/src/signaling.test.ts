import { expect, test } from "vitest";
import { decodeSignalClient, decodeSignalServer } from "./signaling.ts";

const room = "A".repeat(22);
const cases = [
  { type: "join", role: "host", room },
  { type: "sdp", description: { type: "offer", sdp: "v=0\r\n" } },
  {
    type: "ice",
    candidate: {
      candidate: "candidate:1",
      sdpMid: "0",
      sdpMLineIndex: 0,
      usernameFragment: null,
    },
  },
  { type: "ice", candidate: null },
];

test.each(cases)(
  "accepts the $type signaling payload and rejects unknown fields",
  (message) => {
    expect(decodeSignalClient(JSON.stringify(message))).toEqual(message);
    expect(
      decodeSignalClient(JSON.stringify({ ...message, content: "unexpected" })),
    ).toBeNull();
    if (message.type !== "join")
      expect(decodeSignalServer(JSON.stringify(message))).toEqual(message);
  },
);

test.each([
  { type: "peer-joined" },
  { type: "peer-left" },
  { type: "error", code: "room_full" },
])("accepts the $type notification only in the server direction", (message) => {
  expect(decodeSignalServer(JSON.stringify(message))).toEqual(message);
  expect(decodeSignalClient(JSON.stringify(message))).toBeNull();
  expect(
    decodeSignalServer(JSON.stringify({ ...message, data: true })),
  ).toBeNull();
});

test("rejects malformed or oversized signaling frames", () => {
  expect(decodeSignalClient("{")).toBeNull();
  expect(decodeSignalClient(new ArrayBuffer(8))).toBeNull();
  expect(
    decodeSignalClient(
      JSON.stringify({ type: "join", role: "host", room: "short" }),
    ),
  ).toBeNull();
  expect(
    decodeSignalClient(
      JSON.stringify({
        type: "sdp",
        description: { type: "rollback", sdp: "v=0" },
      }),
    ),
  ).toBeNull();
  expect(
    decodeSignalClient(
      JSON.stringify({
        type: "sdp",
        description: { type: "offer", sdp: "x".repeat(65537) },
      }),
    ),
  ).toBeNull();
});

const secret = "a".repeat(64);
const resume = {
  type: "resume",
  role: "host",
  room,
  secret,
  next: "b".repeat(64),
  fresh: true,
};
test.each([
  resume,
  { ...resume, role: "phone", fresh: false },
  { type: "ready", secret },
  { type: "verified" },
  { type: "end" },
])("validates client-only $type recovery messages", (message) => {
  expect(decodeSignalClient(JSON.stringify(message))).toEqual(message);
  expect(decodeSignalServer(JSON.stringify(message))).toBeNull();
  expect(
    decodeSignalClient(JSON.stringify({ ...message, extra: true })),
  ).toBeNull();
});
test.each([
  { ...resume, next: secret },
  { ...resume, secret: "x".repeat(64) },
  { ...resume, role: "phone" },
  { ...resume, role: "laptop" },
  { type: "ready", secret: "a".repeat(63) },
])("rejects invalid $type credentials", (message) => {
  expect(decodeSignalClient(JSON.stringify(message))).toBeNull();
});
test.each([
  { type: "armed" },
  { type: "recovery", remaining: 600000 },
  { type: "reserved" },
  { type: "resumed" },
  { type: "ended" },
  { type: "rejoined", fresh: false },
])("validates server-only $type recovery messages", (message) => {
  expect(decodeSignalServer(JSON.stringify(message))).toEqual(message);
  expect(decodeSignalClient(JSON.stringify(message))).toBeNull();
  expect(decodeSignalServer(JSON.stringify({ ...message, secret }))).toBeNull();
});
test.each([0, 600001, 1.5])(
  "rejects an invalid recovery window of %i",
  (remaining) => {
    expect(
      decodeSignalServer(JSON.stringify({ type: "recovery", remaining })),
    ).toBeNull();
  },
);
