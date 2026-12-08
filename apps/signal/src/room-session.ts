import { decodeSignalClient, signalRoleSchema } from "@phonebridge/protocol";
import type {
  SignalErrorCode,
  SignalRole,
  SignalServerMessage,
} from "@phonebridge/protocol";

interface RoomSocket {
  readyState: number;
  send(message: string): void;
  close(code: number): void;
  deserializeAttachment(): unknown;
  serializeAttachment(attachment: unknown): void;
}

export type RoomState = {
  deadline: number;
  grace?: number;
  generation: Record<SignalRole, number>;
  digests: Partial<Record<SignalRole, string>>;
  verified: Partial<Record<SignalRole, boolean>>;
  fresh: boolean;
  capable: boolean;
};
type RoomPorts = {
  sockets(): RoomSocket[];
  matchesRoom(token: string): boolean;
  now(): number;
  scope: string;
  save(state: RoomState): Promise<void>;
  clearRoom(): Promise<void>;
};
function send(socket: RoomSocket, message: SignalServerMessage) {
  if (socket.readyState === 1) socket.send(JSON.stringify(message));
}
function fail(socket: RoomSocket, code: SignalErrorCode, close = false) {
  send(socket, { type: "error", code });
  if (close && socket.readyState === 1) socket.close(1008);
}
function other(role: SignalRole) {
  return role === "host" ? "phone" : "host";
}
function capable(socket: RoomSocket) {
  const data = socket.deserializeAttachment();
  return (
    data === "recovery" ||
    (!!data &&
      typeof data === "object" &&
      "capable" in data &&
      data.capable === true)
  );
}

/** Serialize admission across digest awaits so a credential has one winner. */
export class RoomSession {
  private state?: RoomState;
  private queue = Promise.resolve();
  constructor(private readonly ports: RoomPorts) {}
  private run(operation: () => Promise<void>) {
    const result = this.queue.then(operation);
    this.queue = result.catch(() =>
      this.close({ type: "error", code: "room_missing" }),
    );
    return result;
  }
  get isActive() {
    return !!this.state;
  }
  open(value: number | RoomState) {
    this.state =
      typeof value === "number"
        ? {
            deadline: value,
            generation: { host: 0, phone: 0 },
            digests: {},
            verified: {},
            fresh: false,
            capable: false,
          }
        : value;
  }
  private role(socket: RoomSocket): SignalRole | undefined {
    const data = socket.deserializeAttachment();
    if (
      !data ||
      typeof data !== "object" ||
      !("role" in data) ||
      !("generation" in data)
    )
      return;
    const role = signalRoleSchema.safeParse(data.role).data;
    return role && this.state?.generation[role] === data.generation
      ? role
      : undefined;
  }
  private member(role: SignalRole) {
    return this.ports
      .sockets()
      .find((socket) => socket.readyState === 1 && this.role(socket) === role);
  }
  private async digest(role: SignalRole, secret: string) {
    const bytes = new TextEncoder().encode(
      this.ports.scope + ":" + role + ":" + secret,
    );
    return Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      (b) => b.toString(16).padStart(2, "0"),
    ).join("");
  }
  private async expired() {
    const state = this.state;
    if (!state) return true;
    if (this.ports.now() < (state.grace ?? state.deadline)) return false;
    await this.close({ type: "error", code: "room_expired" });
    return true;
  }
  expire() {
    return this.run(async () => {
      await this.expired();
    });
  }
  private reserve(state: RoomState) {
    state.grace ??= Math.min(this.ports.now() + 30_000, state.deadline);
    state.verified = {};
  }
  receive(socket: RoomSocket, raw: string | ArrayBuffer) {
    return this.run(async () => {
      const state = this.state;
      if (!state || (await this.expired())) {
        fail(socket, "room_missing", true);
        return;
      }
      const message = decodeSignalClient(raw);
      if (!message) {
        fail(socket, "invalid_message");
        return;
      }
      const role = this.role(socket);
      if (message.type === "join" || message.type === "resume") {
        const name = message.role;
        if (!this.ports.matchesRoom(message.room)) {
          fail(socket, "room_missing", true);
          return;
        }
        if (role) {
          if (role !== name || message.type !== "join")
            fail(socket, "invalid_message");
          return;
        }
        const current = this.member(name);
        const peer = this.member(other(name));
        if (message.type === "join") {
          if (current) {
            fail(socket, "room_full", true);
            return;
          }
          if (state.grace || state.digests[name] || state.generation[name]) {
            fail(socket, "room_expired", true);
            return;
          }
          const supported = capable(socket);
          socket.serializeAttachment({
            role: name,
            generation: ++state.generation[name],
            capable: supported,
          });
          state.capable = !!peer && capable(peer) && supported;
          await this.ports.save(state);
          if (peer) {
            if (await this.expired()) return;
            for (const target of [peer, socket]) {
              if (state.capable)
                send(target, {
                  type: "recovery",
                  remaining: Math.max(1, state.deadline - this.ports.now()),
                });
              send(target, { type: "peer-joined" });
            }
          }
          return;
        }
        if (
          !state.digests.host ||
          !state.digests.phone ||
          !capable(socket) ||
          (await this.digest(name, message.secret)) !== state.digests[name]
        ) {
          fail(socket, "room_expired", true);
          return;
        }
        const next = await this.digest(name, message.next);
        if (await this.expired()) return;
        this.reserve(state);
        state.fresh ||= message.fresh;
        state.digests[name] = next;
        socket.serializeAttachment({
          role: name,
          generation: ++state.generation[name],
          capable: true,
        });
        await this.ports.save(state);
        current?.close(1000);
        if (await this.expired()) return;
        send(socket, { type: "resumed" });
        if (peer && peer.readyState === 1) {
          for (const target of [peer, socket])
            send(target, { type: "rejoined", fresh: state.fresh });
        }
        return;
      }
      if (!role) {
        fail(socket, "join_required");
        return;
      }
      const peer = this.member(other(role));
      switch (message.type) {
        case "end":
          await this.close({ type: "ended" });
          return;
        case "ready":
          if (!state.capable || !peer || state.digests[role]) {
            fail(socket, "invalid_message");
            return;
          }
          state.digests[role] = await this.digest(role, message.secret);
          if (await this.expired()) return;
          await this.ports.save(state);
          if (state.digests[other(role)]) {
            send(peer, { type: "armed" });
            send(socket, { type: "armed" });
          }
          return;
        case "verified":
          if (!state.grace || !peer) return;
          state.verified[role] = true;
          if (state.verified[other(role)]) {
            delete state.grace;
            state.fresh = false;
            state.verified = {};
          }
          await this.ports.save(state);
          return;
        default:
          if (peer) send(peer, message);
          else if (!state.grace) fail(socket, "peer_missing");
      }
    });
  }
  leave(socket: RoomSocket) {
    return this.run(async () => {
      const state = this.state;
      const role = this.role(socket);
      if (!state || !role || (await this.expired())) return;
      if (!state.digests.host || !state.digests.phone) {
        await this.close({ type: "peer-left" }, socket);
        return;
      }
      state.generation[role]++;
      this.reserve(state);
      await this.ports.save(state);
      const peer = this.member(other(role));
      if (peer) send(peer, { type: "reserved" });
    });
  }
  private async close(message: SignalServerMessage, departing?: RoomSocket) {
    this.state = undefined;
    for (const socket of this.ports.sockets()) {
      if (socket === departing || socket.readyState !== 1) continue;
      send(socket, message);
      socket.close(1000);
    }
    await this.ports.clearRoom();
  }
}
