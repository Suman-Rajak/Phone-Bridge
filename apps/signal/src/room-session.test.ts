import { expect, test, vi } from "vitest";
import type { SignalRole } from "@phonebridge/protocol";
import { RoomSession } from "./room-session.ts";

const token = "A".repeat(22);
const join = (role: SignalRole, room = token) =>
  JSON.stringify({ type: "join", role, room });
const offer = { type: "sdp", description: { type: "offer", sdp: "v=0\r\n" } };
const candidate = {
  type: "ice",
  candidate: { candidate: "candidate:1", sdpMid: "0" },
};

function fakeSocket() {
  let attachment: unknown;
  const messages: unknown[] = [];
  const socket = {
    messages,
    readyState: 1,
    send: vi.fn((message: string) => messages.push(JSON.parse(message))),
    close: vi.fn((_code: number) => {
      socket.readyState = 3;
    }),
    deserializeAttachment: () => attachment,
    serializeAttachment: (role: unknown) => {
      attachment = role;
    },
  };
  return socket;
}

function setup() {
  let now = 0;
  const host = fakeSocket();
  const phone = fakeSocket();
  const extra = fakeSocket();
  let stored: import("./room-session").RoomState;
  const ports = {
    sockets: () => [host, phone, extra],
    matchesRoom: (value: string) => value === token,
    now: () => now,
    scope: token,
    save: vi.fn(async (state: import("./room-session").RoomState) => {
      stored = structuredClone(state);
    }),
    clearRoom: vi.fn(async () => {}),
  };
  const room = new RoomSession(ports);
  room.open(600_000);
  return {
    room,
    ports,
    host,
    phone,
    extra,
    saved: () => stored,
    setTime: (value: number) => {
      now = value;
    },
  };
}

test("joins two roles, rejects a second phone, and relays separately in both directions", async () => {
  const { room, ports, host, phone, extra } = setup();
  await room.receive(phone, join("phone"));
  expect(phone.messages).toEqual([]);
  await room.receive(host, join("host"));
  expect(ports.save).toHaveBeenCalledTimes(2);
  expect(host.messages).toEqual([{ type: "peer-joined" }]);
  expect(phone.messages).toEqual([{ type: "peer-joined" }]);

  await room.receive(extra, join("phone"));
  expect(extra.messages).toEqual([{ type: "error", code: "room_full" }]);
  expect(extra.close).toHaveBeenCalledWith(1008);
  await room.receive(host, JSON.stringify(offer));
  await room.receive(phone, JSON.stringify(candidate));
  expect(phone.messages).toEqual([{ type: "peer-joined" }, offer]);
  expect(host.messages).toEqual([{ type: "peer-joined" }, candidate]);
  expect(extra.messages).toHaveLength(1);
});

test("refuses wrong rooms and frames that are invalid or arrive before a peer", async () => {
  const { room, host, phone, extra } = setup();
  await room.receive(extra, join("phone", "B".repeat(22)));
  await room.receive(phone, JSON.stringify(candidate));
  expect(phone.messages).toEqual([{ type: "error", code: "join_required" }]);
  expect(extra.messages).toEqual([{ type: "error", code: "room_missing" }]);

  await room.receive(host, join("host"));
  await room.receive(host, JSON.stringify(offer));
  await room.receive(host, JSON.stringify({ ...offer, content: true }));
  expect(host.messages).toEqual([
    { type: "error", code: "peer_missing" },
    { type: "error", code: "invalid_message" },
  ]);
  expect(phone.messages).toHaveLength(1);
});

test("expires an unpaired room at its deadline and clears its storage once", async () => {
  const { room, ports, host, setTime } = setup();
  await room.receive(host, join("host"));
  setTime(599_999);
  await room.expire();
  expect(room.isActive).toBe(true);
  setTime(600_000);
  await room.expire();
  await room.expire();
  expect(host.messages).toEqual([{ type: "error", code: "room_expired" }]);
  expect(room.isActive).toBe(false);
  expect(ports.clearRoom).toHaveBeenCalledTimes(1);
});

test("the original deadline survives pairing and hibernation", async () => {
  const { room, ports, host, phone, setTime, saved } = setup();
  await room.receive(host, join("host"));
  await room.receive(phone, join("phone"));
  const restored = new RoomSession(ports);
  restored.open(saved());
  setTime(600000);
  await restored.expire();
  expect(restored.isActive).toBe(false);
  expect(ports.clearRoom).toHaveBeenCalledOnce();
});
const secret = "a".repeat(64);
const next = "b".repeat(64);
const resume = (value = secret, role: SignalRole = "host") =>
  JSON.stringify({
    type: "resume",
    room: token,
    role,
    secret: value,
    next,
    fresh: role === "host",
  });
async function pair(time = 10) {
  const fixture = setup();
  const { host, phone, extra, room, setTime } = fixture;
  for (const s of [host, phone, extra]) s.serializeAttachment("recovery");
  setTime(time);
  await room.receive(host, join("host"));
  await room.receive(phone, join("phone"));
  await room.receive(host, JSON.stringify({ type: "ready", secret }));
  await room.receive(
    phone,
    JSON.stringify({ type: "ready", secret: "c".repeat(64) }),
  );
  expect(host.messages.at(-1)).toEqual({ type: "armed" });
  return fixture;
}
test("a reserved role refuses a copied link, wrong role and replay, even after waking", async () => {
  const { room, ports, host, phone, extra, saved } = await pair();
  await room.leave(host);
  expect(JSON.stringify(saved())).not.toContain(secret);
  const restored = new RoomSession(ports);
  restored.open(saved());
  const claim = async (raw: string) => {
    const intruder = fakeSocket();
    intruder.serializeAttachment("recovery");
    await restored.receive(intruder, raw);
    expect(intruder.messages).toContainEqual({
      type: "error",
      code: "room_expired",
    });
  };
  await claim(join("host"));
  await claim(resume(secret, "phone"));
  await restored.receive(extra, resume());
  expect(phone.messages.at(-1)).toEqual({ type: "rejoined", fresh: true });
  await claim(resume());
  await restored.leave(host);
  await restored.receive(extra, JSON.stringify({ type: "verified" }));
  await restored.receive(phone, JSON.stringify({ type: "verified" }));
  expect(saved().grace).toBeUndefined();
  await restored.receive(extra, JSON.stringify({ type: "end" }));
  expect(restored.isActive).toBe(false);
});
test("only one concurrent claimant can consume a credential", async () => {
  const { room, host, extra, phone } = await pair();
  const other = fakeSocket();
  other.serializeAttachment("recovery");
  await Promise.all([
    room.receive(extra, resume()),
    room.receive(other, resume()),
  ]);
  expect(other.messages).toEqual([{ type: "error", code: "room_expired" }]);
  await room.leave(host);
  await room.receive(extra, JSON.stringify(offer));
  expect(phone.messages.at(-1)).toEqual(offer);
});
test.each([
  [10, 30010],
  [599900, 600000],
])("partial returns never extend the deadline from %i", async (time, limit) => {
  const { room, host, phone, extra, setTime, saved } = await pair(time);
  await room.leave(host);
  setTime(limit - 1);
  await room.leave(phone);
  await room.receive(extra, resume());
  expect(saved().grace).toEqual(limit);
  expect(extra.messages).toContainEqual({ type: "resumed" });
  setTime(limit);
  await room.receive(extra, JSON.stringify(offer));
  expect(room.isActive).toBe(false);
});
test("an unarmed pair closes immediately", async () => {
  const { room, host, phone } = setup();
  await room.receive(host, join("host"));
  await room.receive(phone, join("phone"));
  await room.leave(host);
  expect(room.isActive).toBe(false);
});
