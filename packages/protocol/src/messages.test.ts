import { expect, test, vi } from "vitest";
import {
  clipboardMaxBytes,
  decodeMessage,
  messageSchemas,
  validateMessage,
} from "./messages.ts";
import type { Device, Message, MessageChannel } from "./messages.ts";

const id = "00112233-4455-4677-8899-aabbccddeeff";
const base = { v: 1, id, t: 30.25 };
type Case = {
  from: Device;
  valid: Record<string, unknown>;
  invalid: Record<string, unknown>;
};
const phone = "phone";
const laptop = "laptop";
const samples = {
  hello: {
    from: phone,
    valid: { device: phone, caps: ["camera"], name: "Pixel 8" },
    invalid: { caps: [], name: "Phone‮" },
  },
  ping: { from: laptop, valid: { seq: 0 }, invalid: { seq: -1 } },
  pong: {
    from: phone,
    valid: { seq: 0, sentAt: 10, receivedAt: 34, repliedAt: 35 },
    invalid: { repliedAt: null },
  },
  "mode.set": {
    from: phone,
    valid: { mode: "scan" },
    invalid: { mode: "camera" },
  },
  "surface.info": {
    from: laptop,
    valid: { aspect: 3, surface: "signature-1", kind: "signature" },
    invalid: { aspect: 1, surface: "Slide 3" },
  },
  "scan.meta": {
    from: phone,
    valid: {
      scanId: id,
      width: 1920,
      height: 1080,
      mime: "image/jpeg",
      bytes: 10,
      capturedAt: 3,
      corners: [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
    },
    invalid: {
      corners: [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1.01],
      ],
    },
  },
  "scan.show": {
    from: laptop,
    valid: { enabled: true },
    invalid: { enabled: 1 },
  },
  "scan.retake": {
    from: laptop,
    valid: { scanId: id },
    invalid: { scanId: "invalid" },
  },
  "file.offer": {
    from: laptop,
    valid: {
      transferId: id,
      name: "scan.jpg",
      size: 0,
      mime: "image/jpeg",
      kind: "file",
    },
    invalid: { kind: "url" },
  },
  "file.accept": {
    from: phone,
    valid: { transferId: id },
    invalid: { transferId: "" },
  },
  "file.reject": {
    from: laptop,
    valid: { transferId: id, reason: "Declined" },
    invalid: { reason: 2 },
  },
  "file.done": {
    from: phone,
    valid: { transferId: id, sha256: "fe".repeat(32) },
    invalid: { sha256: "gg".repeat(32) },
  },
  "file.cancel": {
    from: laptop,
    valid: { transferId: id },
    invalid: { transferId: 5 },
  },
  "clip.text": {
    from: phone,
    valid: { text: "नमस्ते 🌱" },
    invalid: { text: [] },
  },
  "pointer.sample": {
    from: phone,
    valid: { seq: 5, dx: -3.5, dy: 11.9 },
    invalid: { dx: Infinity },
  },
  "pointer.recenter": { from: phone, valid: {}, invalid: { dx: 0 } },
  "laser.set": { from: phone, valid: { on: true }, invalid: { on: "yes" } },
  "slide.state": {
    from: laptop,
    valid: { page: 2, count: 3 },
    invalid: { page: 4 },
  },
  "slide.next": { from: phone, valid: {}, invalid: { page: 1 } },
  "slide.prev": { from: phone, valid: {}, invalid: { page: 1 } },
  "slide.goto": { from: phone, valid: { page: 2 }, invalid: { page: 0 } },
  "ink.begin": {
    from: phone,
    valid: { strokeId: id, color: "#ff00de", baseWidth: 2 },
    invalid: { color: "blue" },
  },
  "ink.points": {
    from: phone,
    valid: { strokeId: id, pts: [[0.25, 0.75, 4, 1]] },
    invalid: { pts: [[0, 0, 4, -1]] },
  },
  "ink.end": {
    from: phone,
    valid: { strokeId: id },
    invalid: { strokeId: "missing" },
  },
  "ink.undo": { from: phone, valid: {}, invalid: { steps: 3 } },
  "ink.clear": { from: phone, valid: {}, invalid: { all: true } },
  error: {
    from: laptop,
    valid: { code: "room_closed", message: "The session ended." },
    invalid: { code: "" },
  },
} satisfies Record<Message["type"], Case>;

for (const [type, { from, valid, invalid }] of Object.entries(samples)) {
  test(type + " accepts a valid payload and rejects an invalid payload", () => {
    const channel: MessageChannel =
      type === "pointer.sample" ? "rt" : "control";
    const message = { ...base, type, ...valid };
    expect(decodeMessage(JSON.stringify(message), { from, channel })).toEqual({
      ok: true,
      message,
    });
    expect(
      validateMessage({ ...message, ...invalid }, { from, channel }),
    ).toEqual({ ok: false, code: "invalid_message" });
  });
}

test("enforces the UTF-8 clipboard boundary with multibyte text", () => {
  const context = { from: phone, channel: "control" } as const;
  const text = "🌱".repeat(clipboardMaxBytes / 4);
  const message = { ...base, type: "clip.text", text };
  expect(validateMessage(message, context).ok).toBe(true);
  expect(validateMessage({ ...message, text: text + "x" }, context)).toEqual({
    ok: false,
    code: "invalid_message",
  });
});

test("rejects messages on the wrong channel or from the wrong peer", () => {
  expect(
    validateMessage(
      { ...base, type: "scan.retake", scanId: id },
      { from: phone, channel: "control" },
    ),
  ).toEqual({ ok: false, code: "wrong_sender" });
  expect(
    validateMessage(
      { ...base, type: "pointer.sample", ...samples["pointer.sample"].valid },
      { from: phone, channel: "control" },
    ),
  ).toEqual({ ok: false, code: "wrong_channel" });
  expect(
    validateMessage(
      { ...base, type: "ping", seq: 0 },
      { from: laptop, channel: "rt" },
    ),
  ).toEqual({ ok: false, code: "wrong_channel" });
  expect(
    validateMessage(
      { ...base, type: "slide.next" },
      { from: laptop, channel: "control" },
    ),
  ).toEqual({ ok: false, code: "wrong_sender" });
  expect(
    validateMessage(
      { ...base, type: "hello", device: phone, caps: [] },
      { from: laptop, channel: "control" },
    ),
  ).toEqual({ ok: false, code: "wrong_sender" });
  expect(
    validateMessage(
      { ...base, type: "surface.info", aspect: 1 },
      { from: phone, channel: "control" },
    ),
  ).toEqual({ ok: false, code: "wrong_sender" });
});

test("validates the optional replacement ID on scan metadata", () => {
  const message = { ...base, type: "scan.meta", ...samples["scan.meta"].valid };
  const context = { from: phone, channel: "control" } as const;
  expect(validateMessage({ ...message, replacesScanId: id }, context).ok).toBe(
    true,
  );
  expect(
    validateMessage({ ...message, replacesScanId: "invalid" }, context),
  ).toEqual({ ok: false, code: "invalid_message" });
});

test("returns a v1 error payload for an unsupported version without creating an error loop", () => {
  const context = { from: phone, channel: "control" } as const;
  const result = validateMessage({ ...base, v: 2, type: "hello" }, context);
  expect(result).toMatchObject({
    ok: false,
    code: "version_mismatch",
    reply: { type: "error", code: "version_mismatch" },
  });
  if (result.ok || result.code !== "version_mismatch")
    throw new Error("Expected a version rejection");
  expect(
    messageSchemas.error.safeParse({ ...base, ...result.reply }).success,
  ).toBe(true);
  expect(validateMessage({ ...base, v: 2, type: "error" }, context)).toEqual({
    ok: false,
    code: "version_mismatch",
    reply: null,
  });
  expect(
    validateMessage({ ...base, v: "1", type: "slide.next" }, context),
  ).toEqual({ ok: false, code: "invalid_message" });
  expect(decodeMessage("{", context)).toEqual({
    ok: false,
    code: "invalid_message",
  });
});

test("only the laptop can request screen display on control", () => {
  const show = { ...base, type: "scan.show", enabled: false };
  expect(validateMessage(show, { from: phone, channel: "control" })).toEqual({
    ok: false,
    code: "wrong_sender",
  });
  expect(validateMessage(show, { from: laptop, channel: "rt" })).toEqual({
    ok: false,
    code: "wrong_channel",
  });
  expect(
    validateMessage(
      { ...base, type: "mode.set", mode: "doccam" },
      { from: phone, channel: "control" },
    ).ok,
  ).toBe(false);
});

test("only a phone offers slide decks over control", () => {
  const deck = {
    ...base,
    type: "file.offer",
    ...samples["file.offer"].valid,
    kind: "deck",
    name: "slides.pdf",
    mime: "application/pdf",
    size: 1234,
  };
  expect(validateMessage(deck, { from: phone, channel: "control" }).ok).toBe(
    true,
  );
  expect(validateMessage(deck, { from: laptop, channel: "control" })).toEqual({
    ok: false,
    code: "wrong_sender",
  });
  expect(validateMessage(deck, { from: phone, channel: "rt" })).toEqual({
    ok: false,
    code: "wrong_channel",
  });
});

test("slide state and previews come from the laptop and use ordered control", () => {
  const closed = { ...base, type: "slide.state", page: 0, count: 0 };
  const preview = {
    ...base,
    type: "file.offer",
    ...samples["file.offer"].valid,
    kind: "slide-preview",
  };
  for (const value of [closed, preview]) {
    expect(
      validateMessage(value, { from: laptop, channel: "control" }).ok,
    ).toBe(true);
    expect(validateMessage(value, { from: phone, channel: "control" })).toEqual(
      { ok: false, code: "wrong_sender" },
    );
    expect(validateMessage(value, { from: laptop, channel: "rt" }).ok).toBe(
      false,
    );
  }
  expect(
    validateMessage(
      { ...closed, count: 4 },
      { from: laptop, channel: "control" },
    ).ok,
  ).toBe(false);
});

test.each([
  ["rt", 1024],
  ["control", 6 * clipboardMaxBytes + 1024],
] as const)(
  "rejects oversized %s frames before JSON decoding",
  (channel, limit) => {
    const parse = vi.spyOn(JSON, "parse");
    try {
      const result = decodeMessage(" ".repeat(limit + 1), {
        from: "phone",
        channel,
      });
      expect(parse).not.toHaveBeenCalled();
      expect(result).toEqual({ ok: false, code: "invalid_message" });
    } finally {
      parse.mockRestore();
    }
  },
);
test("accepts the full clipboard budget even when every byte needs escaping", () => {
  const raw = JSON.stringify({
    ...base,
    type: "clip.text",
    text: "\u0000".repeat(clipboardMaxBytes),
  });
  expect(decodeMessage(raw, { from: "phone", channel: "control" }).ok).toBe(
    true,
  );
});
