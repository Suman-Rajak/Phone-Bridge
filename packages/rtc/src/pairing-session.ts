import { LocalIdentity, newSecret } from "./local-identity.ts";
import {
  parseIceServers,
  keepalivePing,
  keepalivePong,
  decodeMessage,
  decodeChunk,
  deviceLabelSchema,
  decodeSignalServer,
  deriveSas,
  normalizeFingerprint,
  protocolVersion,
  roomTokenSchema,
} from "@phonebridge/protocol";
import type {
  BulkChunk,
  Message,
  SignalClientMessage,
  SignalRole,
  SignalServerMessage,
} from "@phonebridge/protocol";
import { chooseClock, measureClock } from "./clock.ts";
import type { ClockEstimate } from "./clock.ts";
import { channelNames, connectionStats } from "./diagnostics.ts";
import type { ChannelName } from "./diagnostics.ts";
import {
  acceptRemoteDescription,
  FingerprintError,
  readDtlsFingerprint,
} from "./fingerprint.ts";
import { initialPairing } from "./pairing-state.ts";
import type {
  PairingFailure,
  PairingSnapshot,
  PhoneMode,
} from "./pairing-state.ts";
import { sendBulk } from "./bulk-transfer.ts";

export type TransferMessage = Extract<
  Message,
  {
    type:
      | "scan.meta"
      | "scan.retake"
      | "file.offer"
      | "file.accept"
      | "file.reject"
      | "file.done"
      | "file.cancel"
      | "scan.show"
      | "clip.text";
  }
>;

type ControlPayload<Control extends Message> = Control extends Message
  ? Omit<Control, "v" | "id" | "t">
  : never;
type TransferObserver = {
  control?(message: TransferMessage): void;
  bulk?(chunk: BulkChunk): void;
};

/** Presenter commands, slide updates and ink on the ordered control channel. */
export type PresenterMessage = Extract<
  Message,
  {
    type:
      | "slide.state"
      | "slide.next"
      | "slide.prev"
      | "slide.goto"
      | "laser.set"
      | "pointer.recenter"
      | "surface.info"
      | "ink.begin"
      | "ink.points"
      | "ink.end"
      | "ink.undo"
      | "ink.clear";
  }
>;
/** One orientation sample on the unreliable `rt` channel. */
export type PointerSample = Extract<Message, { type: "pointer.sample" }>;
type PresenterObserver = {
  control?(message: PresenterMessage): void;
  /** `latencyMs` is clock-synced one-way delay, or null before clock sync. */
  sample?(message: PointerSample, latencyMs: number | null): void;
};

type PairingOptions = {
  role: SignalRole;
  signaling: URL;
  siteOrigin: string;
  publish(snapshot: PairingSnapshot): void;
  /** A short label for this device, sent to the peer in `hello`. */
  deviceName?: string;
};

const stallMs = 5_000;
// Below the idle timeout of most mobile carrier NATs.
const keepaliveMs = 20_000;
const statsIntervalMs = 2_000;
const clockIntervalMs = 30_000;
const fallbackIceServers: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
];
const iceFetchMs = 3_000;

/** Own a role's signaling socket, WebRTC connection, and pairing diagnostics. */
export class PairingSession {
  private room = "";
  private identity?: LocalIdentity;
  private iceServers: RTCIceServer[] = [];
  private deadline = Infinity;
  private secret?: string;
  private pendingSecret?: string;
  private armed = false;
  private fresh = false;
  private offered = false;
  private verifying = false;
  private retryTimer?: ReturnType<typeof setTimeout>;
  private waitTimer?: ReturnType<typeof setTimeout>;
  private readyTimer?: ReturnType<typeof setTimeout>;
  private retryDelay = 200;
  private peer: RTCPeerConnection | undefined;
  private socket: WebSocket | undefined;
  private state: PairingSnapshot;
  private closed = false;
  private hasPeer = false;
  private makingOffer = false;
  private ignoreOffer = false;
  private descriptionSent = false;
  private pin: string | undefined;
  private remoteFingerprint: string | undefined;
  private queuedRemoteIce: (RTCIceCandidateInit | null)[] = [];
  private queuedLocalIce: RTCIceCandidateInit[] = [];
  private incoming = Promise.resolve();
  private readonly abort = new AbortController();
  private readonly channels = new Map<ChannelName, RTCDataChannel>();
  private readonly transferObservers = new Set<TransferObserver>();
  private mode: PhoneMode | undefined;
  private readonly presenterObservers = new Set<PresenterObserver>();
  private statsTimer: ReturnType<typeof setInterval> | undefined;
  private clockTimer: ReturnType<typeof setInterval> | undefined;
  private restartTimer: ReturnType<typeof setTimeout> | undefined;
  private restartAttempts = 0;
  private keepaliveTimer: ReturnType<typeof setInterval> | undefined;
  private pingSequence = 0;
  private clock: ClockEstimate | null = null;
  private readonly pendingPings = new Map<number, number>();

  constructor(private readonly options: PairingOptions) {
    this.state = initialPairing(options.role);
  }

  /** Relay credentials from the Worker; STUN alone if they are slow or absent. */
  private async loadIceServers(): Promise<RTCIceServer[]> {
    // A manual timer rather than AbortSignal.any, which older iOS lacks.
    const controller = new AbortController();
    const stop = () => controller.abort();
    const timer = setTimeout(stop, iceFetchMs);
    this.abort.signal.addEventListener("abort", stop, { once: true });
    try {
      const response = await fetch(new URL("/ice", this.options.signaling), {
        signal: controller.signal,
        cache: "no-store",
        credentials: "omit",
        redirect: "error",
      });
      if (!response.ok) return fallbackIceServers;
      const servers = parseIceServers(await response.json());
      return servers.length ? servers : fallbackIceServers;
    } catch {
      // Same-network pairing still works over STUN, so carry on.
      return fallbackIceServers;
    } finally {
      clearTimeout(timer);
      this.abort.signal.removeEventListener("abort", stop);
    }
  }

  async start(room?: string, fragment?: string): Promise<void> {
    if (
      typeof RTCPeerConnection !== "function" ||
      typeof WebSocket !== "function" ||
      typeof globalThis.crypto?.randomUUID !== "function" ||
      !globalThis.crypto.subtle
    ) {
      this.fail("unsupported");
      return;
    }
    try {
      if (this.options.role === "phone") {
        if (!roomTokenSchema.safeParse(room).success) {
          this.fail("room_missing");
          return;
        }
        try {
          this.pin = normalizeFingerprint(fragment ?? "");
        } catch {
          this.fail("pairing_not_secure");
          return;
        }
      }

      const ice = this.loadIceServers();
      const host = this.options.role === "host";
      // A fresh page asks for its room straight away, so the request overlaps
      // identity setup and WebRTC start-up (both slow on a cold browser) and
      // the QR code is not delayed. Only a tab holding a rejoin ticket waits.
      const freshRoom =
        host && !LocalIdentity.mayRejoin() ? this.createRoom() : undefined;
      // Handled below; this only stops an early setup error leaving it unhandled.
      freshRoom?.catch(() => undefined);
      this.identity = await LocalIdentity.prepare(host);
      if (this.closed) {
        this.identity?.dispose();
        return;
      }
      const ticket = this.identity?.ticket;
      if (ticket) {
        this.pin = this.identity?.saved?.identity.remote;
        if (!this.pin) throw new FingerprintError();
        room = ticket.room;
        this.secret = ticket.secret;
        this.armed = true;
        this.fresh = true;
        this.deadline = this.identity!.saved!.identity.expires;
        this.publish({ phase: "connecting" });
        this.waitForReturn();
      }
      // A ticket that turned out unusable still needs a new room.
      const roomRequest =
        host && !ticket ? (freshRoom ?? this.createRoom()) : undefined;
      roomRequest?.catch(() => undefined);
      this.iceServers = await ice;
      if (this.closed) return;
      try {
        this.createPeer();
      } catch (error) {
        if (ticket || !this.identity) throw error;
        this.disableRecovery();
        this.createPeer();
      }
      if (this.options.role === "host") {
        const peer = this.peer!;
        for (const name of channelNames) {
          this.registerChannel(
            peer.createDataChannel(
              name,
              name === "rt"
                ? { ordered: false, maxRetransmits: 0 }
                : { ordered: true },
            ),
          );
        }
        await this.makeOffer();
        if (this.closed) return;
        const fingerprint = readDtlsFingerprint(
          peer.localDescription?.sdp ?? "",
        );
        if (ticket) {
          if (fingerprint !== this.identity?.saved?.identity.local)
            throw new FingerprintError();
        } else {
          room = await roomRequest;
          if (this.closed) return;
          const pairingUrl = new URL("/p/" + room, this.options.siteOrigin);
          pairingUrl.hash = "fp=" + fingerprint;
          this.publish({ url: pairingUrl.href });
        }
      }
      this.room = roomTokenSchema.parse(room);
      if (this.identity) {
        this.deadline = Math.min(this.deadline, Date.now() + 600_000);
        this.identity.schedule(this.deadline, this.expireRecovery);
        globalThis.addEventListener?.("pageshow", this.checkExpiry);
        globalThis.addEventListener?.("focus", this.checkExpiry);
      }
      this.openSignal();
    } catch (error) {
      this.handleFailure(error);
    }
  }

  private createPeer() {
    const config: RTCConfiguration = { iceServers: this.iceServers };
    if (this.identity) config.certificates = [this.identity.certificate];
    const peer = new RTCPeerConnection(config);
    this.peer = peer;
    peer.onicecandidate = ({ candidate }) => {
      if (candidate && this.queuedLocalIce.length < 128) {
        this.queuedLocalIce.push(candidate.toJSON());
        this.flushLocalIce();
      }
    };
    peer.ondatachannel = ({ channel }) => this.registerChannel(channel);
    peer.onconnectionstatechange = () => this.updateConnection();
    peer.oniceconnectionstatechange = () => this.updateIce();
    peer.onnegotiationneeded = () => {
      if (this.hasPeer)
        void this.makeOffer().catch((error: unknown) =>
          this.handleFailure(error),
        );
    };
  }
  private readonly checkExpiry = () => {
    if (Date.now() >= this.deadline) this.expireRecovery();
  };
  private readonly expireRecovery = () => {
    const waiting = !!this.waitTimer;
    const failure = this.roomEnded();
    this.disableRecovery();
    if (waiting && !this.isPeerLinkUp()) this.fail(failure);
  };
  /** A laptop whose paired phone never returned says so, not that its link expired. */
  private roomEnded(): PairingFailure {
    return this.options.role === "host" && (this.hasPeer || this.armed)
      ? "disconnected"
      : "room_missing";
  }
  private disableRecovery() {
    this.identity?.dispose();
    this.identity = undefined;
    this.secret = this.pendingSecret = undefined;
    this.armed = this.offered = false;
    clearTimeout(this.retryTimer);
    clearTimeout(this.waitTimer);
    clearTimeout(this.readyTimer);
    this.waitTimer = undefined;
    globalThis.removeEventListener?.("pageshow", this.checkExpiry);
    globalThis.removeEventListener?.("focus", this.checkExpiry);
  }
  private waitForReturn() {
    this.waitTimer ??= setTimeout(
      this.expireRecovery,
      Math.max(0, Math.min(30_000, this.deadline - Date.now())),
    );
  }
  private linkLost() {
    if (this.closed) return;
    if (!this.armed || Date.now() >= this.deadline) {
      this.fail("disconnected");
      return;
    }
    this.waitForReturn();
    this.publish({ phase: "connecting" });
  }
  private resetPhonePeer() {
    const previous = this.peer!;
    previous.onconnectionstatechange =
      previous.oniceconnectionstatechange =
      previous.onnegotiationneeded =
      previous.ondatachannel =
      previous.onicecandidate =
        null;
    for (const channel of this.channels.values()) {
      channel.onopen = channel.onclose = channel.onmessage = null;
    }
    previous.close();
    this.channels.clear();
    this.queuedRemoteIce = [];
    this.queuedLocalIce = [];
    this.descriptionSent = this.ignoreOffer = this.makingOffer = false;
    this.remoteFingerprint = undefined;
    this.pendingPings.clear();
    this.clock = null;
    clearTimeout(this.restartTimer);
    this.restartTimer = undefined;
    this.restartAttempts = 0;
    this.publish(initialPairing("phone"));
    this.createPeer();
  }
  private async enableRecovery() {
    const identity = this.identity!;
    const secret = newSecret();
    try {
      await identity.save(
        this.room,
        secret,
        readDtlsFingerprint(this.peer!.localDescription?.sdp ?? ""),
        this.remoteFingerprint!,
        this.deadline,
      );
      if (this.closed || this.identity !== identity) return;
      this.secret = secret;
      this.sendSignal({ type: "ready", secret });
    } catch {
      this.disableRecovery();
      this.updateConnection();
    }
  }
  private async createRoom(): Promise<string> {
    const response = await fetch(new URL("/rooms", this.options.signaling), {
      method: "POST",
      signal: this.abort.signal,
    });
    if (!response.ok) throw new Error("Room creation failed");
    const payload = (await response.json()) as { room?: unknown };
    return roomTokenSchema.parse(payload.room);
  }

  close(): void {
    if (this.closed) return;
    if (this.armed || this.offered) this.sendSignal({ type: "end" });
    this.closed = true;
    this.disableRecovery();
    this.abort.abort();
    clearInterval(this.statsTimer);
    clearInterval(this.clockTimer);
    clearInterval(this.keepaliveTimer);
    clearTimeout(this.restartTimer);
    this.socket?.close();
    this.peer?.close();
    this.pendingPings.clear();
    this.transferObservers.clear();
    this.presenterObservers.clear();
  }

  /** Observe transfer messages after wire validation. */
  observeTransfers(observer: TransferObserver): () => void {
    this.transferObservers.add(observer);
    return () => this.transferObservers.delete(observer);
  }

  /** Send one typed transfer message over the ordered control channel. */
  sendTransferControl(payload: ControlPayload<TransferMessage>): void {
    if (
      this.state.phase !== "connected" ||
      this.channels.get("control")?.readyState !== "open"
    ) {
      throw new Error("The transfer connection closed.");
    }
    this.sendControl(payload);
  }

  /**
   * Phone only: tell the laptop which tool is open. The latest choice is also
   * sent as soon as the connection opens, so the laptop starts in step.
   */
  sendMode(mode: PhoneMode): void {
    if (this.options.role !== "phone") return;
    this.mode = mode;
    if (this.state.phase === "connected")
      this.sendControl({ type: "mode.set", mode });
  }

  /** Observe presenter commands and pointer samples after wire validation. */
  observePresenter(observer: PresenterObserver): () => void {
    this.presenterObservers.add(observer);
    return () => this.presenterObservers.delete(observer);
  }

  /** Send one presenter command over the ordered control channel. */
  sendPresenter(payload: ControlPayload<PresenterMessage>): void {
    if (
      this.state.phase !== "connected" ||
      this.channels.get("control")?.readyState !== "open"
    ) {
      throw new Error("The presenter connection closed.");
    }
    this.sendControl(payload);
  }

  /**
   * Send a pointer sample on the unreliable, unordered `rt` channel only.
   * Returns false when the sample was dropped; a later sample supersedes it.
   */
  sendPointerSample(payload: ControlPayload<PointerSample>): boolean {
    const channel = this.channels.get("rt");
    if (this.state.phase !== "connected" || channel?.readyState !== "open")
      return false;
    // Never queue stale positions behind a congested link.
    if (channel.bufferedAmount > 4096) return false;
    channel.send(
      JSON.stringify({
        v: protocolVersion,
        id: crypto.randomUUID(),
        t: performance.now(),
        ...payload,
      }),
    );
    return true;
  }

  /** Stream blob bytes over the reliable bulk channel. */
  sendTransferBytes(
    source: Blob,
    transferId: string,
    signal: AbortSignal,
    progress?: (bytes: number) => void,
  ): Promise<void> {
    const channel = this.channels.get("bulk");
    if (this.state.phase !== "connected" || !channel) {
      return Promise.reject(new Error("The transfer connection closed."));
    }
    return sendBulk(channel, source, transferId, signal, progress);
  }

  private publish(update: Partial<PairingSnapshot>): void {
    if (this.closed) return;
    this.state = { ...this.state, ...update };
    this.options.publish(this.state);
  }

  private isPeerLinkUp(): boolean {
    return (
      this.state.phase === "connected" &&
      this.peer?.connectionState === "connected"
    );
  }

  private fail(failure: PairingFailure): void {
    if (this.closed) return;
    this.publish({ phase: "error", failure, url: null, sas: null });
    this.close();
  }

  private handleFailure(error: unknown): void {
    this.fail(
      error instanceof FingerprintError
        ? "pairing_not_secure"
        : "server_unavailable",
    );
  }

  private openSignal(): void {
    const room = this.room;
    const url = new URL("/rooms/" + room, this.options.signaling);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    if (this.identity) url.searchParams.set("recovery", "1");
    const socket = new WebSocket(url);
    this.socket = socket;
    socket.onopen = () => {
      if (this.closed) return;
      if (this.armed && this.secret) {
        if (Date.now() >= this.deadline) {
          this.expireRecovery();
          socket.close();
          return;
        }
        this.pendingSecret = newSecret();
        this.sendSignal({
          type: "resume",
          role: this.options.role,
          room,
          secret: this.secret,
          next: this.pendingSecret,
          fresh: this.fresh,
        });
      } else this.sendSignal({ type: "join", role: this.options.role, room });
      this.keepaliveTimer = setInterval(() => {
        if (socket.readyState === WebSocket.OPEN)
          socket.send(keepalivePing.value);
      }, keepaliveMs);
    };
    socket.onmessage = ({ data }) => {
      // The Worker answers keepalives itself; they are not signaling messages.
      if (keepalivePong.safeParse(data).success) return;
      const message =
        typeof data === "string" ? decodeSignalServer(data) : null;
      if (message) {
        this.incoming = this.incoming
          .then(() => this.handleSignal(message))
          .catch((error: unknown) => this.handleFailure(error));
      } else {
        this.fail("server_unavailable");
      }
    };
    socket.onclose = () => {
      clearInterval(this.keepaliveTimer);
      if (this.closed || socket !== this.socket) return;
      if (this.armed && Date.now() < this.deadline) {
        this.waitForReturn();
        this.retryTimer = setTimeout(() => {
          if (!this.closed && this.armed) this.openSignal();
        }, this.retryDelay);
        this.retryDelay = Math.min(this.retryDelay * 2, 3000);
        return;
      }
      if (!this.isPeerLinkUp())
        this.fail(this.hasPeer ? "disconnected" : "room_missing");
    };
    // A failed handshake is followed by close. Let that handler own retries.
    socket.onerror = () => {
      if (!this.armed && !this.isPeerLinkUp())
        this.fail(
          this.options.role === "phone" ? "room_missing" : "server_unavailable",
        );
    };
  }

  private sendSignal(message: SignalClientMessage): void {
    if (!this.closed && this.socket?.readyState === WebSocket.OPEN)
      this.socket.send(JSON.stringify(message));
  }

  private async handleSignal(message: SignalServerMessage): Promise<void> {
    if (this.closed || !this.peer) return;
    switch (message.type) {
      case "recovery":
        if (this.identity && !this.hasPeer) {
          this.offered = true;
          this.deadline = Math.min(
            this.deadline,
            Date.now() + message.remaining,
          );
          this.identity.schedule(this.deadline, this.expireRecovery);
        }
        return;
      case "armed":
        if (this.identity && this.secret) {
          this.armed = true;
          this.offered = false;
          clearTimeout(this.readyTimer);
          this.updateConnection();
        }
        return;
      case "reserved":
        if (this.armed) this.waitForReturn();
        return;
      case "resumed":
        if (!this.pendingSecret || !this.identity) {
          this.fail("room_missing");
          return;
        }
        this.secret = this.pendingSecret;
        this.pendingSecret = undefined;
        this.identity.rotate(this.room, this.secret);
        this.retryDelay = 200;
        return;
      case "rejoined":
        if (!this.armed || Date.now() >= this.deadline) {
          this.fail("room_missing");
          return;
        }
        this.hasPeer = true;
        this.verifying = true;
        if (message.fresh) {
          if (this.options.role === "phone") this.resetPhonePeer();
          else this.sendLocalDescription();
        } else if (this.isPeerLinkUp()) this.confirmReturn();
        else if (this.options.role === "host") this.peer.restartIce?.();
        return;
      case "ended":
        this.fail("room_missing");
        return;
      case "peer-joined":
        this.hasPeer = true;
        this.publish({ phase: "connecting" });
        if (this.options.role === "host") this.sendLocalDescription();
        return;
      case "peer-left":
        // The other side's signaling socket dropped; its WebRTC link may not.
        if (this.isPeerLinkUp()) return;
        this.fail("disconnected");
        return;
      case "error":
        if (
          (message.code === "room_expired" ||
            message.code === "room_missing") &&
          this.isPeerLinkUp()
        ) {
          this.disableRecovery();
          return;
        }
        this.fail(
          message.code === "room_full"
            ? "room_full"
            : message.code === "room_expired" || message.code === "room_missing"
              ? this.roomEnded()
              : "server_unavailable",
        );
        return;
      case "sdp":
        await this.handleDescription(message.description);
        return;
      case "ice":
        if (this.ignoreOffer) return;
        if (!this.peer.remoteDescription) {
          if (this.queuedRemoteIce.length < 128)
            this.queuedRemoteIce.push(message.candidate);
        } else {
          await this.addCandidate(message.candidate);
        }
    }
  }

  private async makeOffer(): Promise<void> {
    const peer = this.peer;
    if (
      !peer ||
      this.closed ||
      this.makingOffer ||
      peer.signalingState !== "stable"
    )
      return;
    this.makingOffer = true;
    this.descriptionSent = false;
    try {
      await peer.setLocalDescription();
      if (this.hasPeer) this.sendLocalDescription();
    } finally {
      this.makingOffer = false;
    }
  }

  private sendLocalDescription(): void {
    const description = this.peer?.localDescription;
    if (
      !description ||
      (description.type !== "offer" && description.type !== "answer")
    )
      return;
    this.sendSignal({
      type: "sdp",
      description: { type: description.type, sdp: description.sdp },
    });
    this.descriptionSent = true;
    this.flushLocalIce();
  }

  private flushLocalIce(): void {
    if (!this.hasPeer || !this.descriptionSent) return;
    for (const candidate of this.queuedLocalIce.splice(0))
      this.sendSignal({
        type: "ice",
        candidate: { ...candidate, candidate: candidate.candidate ?? "" },
      });
  }

  private async handleDescription(
    description: RTCSessionDescriptionInit,
  ): Promise<void> {
    const peer = this.peer!;
    const collision =
      description.type === "offer" &&
      (this.makingOffer || peer.signalingState !== "stable");
    this.ignoreOffer = this.options.role === "host" && collision;
    if (this.ignoreOffer) return;

    // The phone always compares the QR pin before setRemoteDescription. The host
    // also holds the first phone fingerprint fixed for the lifetime of its room.
    this.remoteFingerprint = await acceptRemoteDescription(
      peer,
      description,
      this.pin ?? this.remoteFingerprint,
    );
    if (this.closed) return;
    for (const candidate of this.queuedRemoteIce.splice(0))
      await this.addCandidate(candidate);
    if (description.type === "offer") {
      this.descriptionSent = false;
      await peer.setLocalDescription();
      this.sendLocalDescription();
    }
    const sas = await deriveSas(
      readDtlsFingerprint(peer.localDescription?.sdp ?? ""),
      this.remoteFingerprint,
    );
    this.publish({ sas });
    this.updateConnection();
  }

  private async addCandidate(
    candidate: RTCIceCandidateInit | null,
  ): Promise<void> {
    const peer = this.peer!;
    const fragment = candidate?.usernameFragment;
    if (
      fragment &&
      !peer.remoteDescription?.sdp
        .split(/\r?\n/)
        .includes("a=ice-ufrag:" + fragment)
    )
      return;
    await peer.addIceCandidate(candidate ?? undefined);
  }

  private registerChannel(channel: RTCDataChannel): void {
    const name = channelNames.find((entry) => entry === channel.label);
    if (
      !name ||
      this.channels.has(name) ||
      channel.maxPacketLifeTime !== null ||
      (name === "rt"
        ? channel.ordered || channel.maxRetransmits !== 0
        : !channel.ordered || channel.maxRetransmits !== null)
    ) {
      channel.close();
      return;
    }
    this.channels.set(name, channel);
    if (name === "bulk") {
      channel.binaryType = "arraybuffer";
      channel.onmessage = ({ data }) => {
        if (!(data instanceof ArrayBuffer)) return;
        let chunk: BulkChunk;
        try {
          chunk = decodeChunk(new Uint8Array(data));
        } catch {
          // Malformed frames must never reach a transfer consumer.
          return;
        }
        for (const observer of this.transferObservers) observer.bulk?.(chunk);
      };
    }
    channel.onopen = () => this.updateConnection();
    channel.onclose = () => {
      if (this.state.phase === "connected") this.linkLost();
    };
    if (name === "control")
      channel.onmessage = ({ data }) => {
        if (typeof data === "string") this.handleControl(data);
      };
    if (name === "rt")
      channel.onmessage = ({ data }) => {
        if (typeof data === "string") this.handleRealtime(data);
      };
    this.updateConnection();
  }

  private confirmReturn() {
    if (!this.verifying) return;
    this.verifying = false;
    this.fresh = false;
    clearTimeout(this.waitTimer);
    this.waitTimer = undefined;
    this.sendSignal({ type: "verified" });
  }
  private updateConnection(): void {
    if (this.closed || !this.peer) return;
    const channels = this.state.diagnostics.channels;
    const states = { ...channels };
    for (const name of channelNames)
      states[name] = this.channels.get(name)?.readyState ?? "unavailable";
    this.publish({
      diagnostics: { ...this.state.diagnostics, channels: states },
    });
    if (
      !this.state.sas ||
      this.peer.connectionState !== "connected" ||
      !channelNames.every((name) => states[name] === "open")
    )
      return;
    if (this.offered && !this.armed && this.identity) {
      if (!this.readyTimer) {
        this.readyTimer = setTimeout(() => {
          this.disableRecovery();
          this.updateConnection();
        }, 2000);
        void this.enableRecovery();
      }
      return;
    }
    this.confirmReturn();
    if (this.state.phase === "connected") return;
    this.publish({ phase: "connected" });
    this.sendControl({
      type: "hello",
      device: this.options.role === "host" ? "laptop" : "phone",
      caps: [],
      ...(this.options.deviceName &&
      deviceLabelSchema.safeParse(this.options.deviceName).success
        ? { name: this.options.deviceName }
        : {}),
    });
    if (this.mode) this.sendControl({ type: "mode.set", mode: this.mode });
    this.syncClock();
    this.clockTimer ??= setInterval(() => this.syncClock(), clockIntervalMs);
    void this.readStats();
    this.statsTimer ??= setInterval(
      () => void this.readStats(),
      statsIntervalMs,
    );
  }

  private updateIce(): void {
    if (!this.peer || this.closed) return;
    const state = this.peer.iceConnectionState;
    if (state === "connected" || state === "completed") {
      clearTimeout(this.restartTimer);
      this.restartTimer = undefined;
      this.restartAttempts = 0;
      this.updateConnection();
    } else if (
      (state === "disconnected" || state === "failed") &&
      this.hasPeer
    ) {
      this.publish({ phase: "connecting" });
      this.restartTimer ??= setTimeout(() => this.restartIce(), stallMs);
    }
  }

  private restartIce(): void {
    const peer = this.peer;
    if (!peer || this.closed) return;
    this.restartTimer = undefined;
    if (
      peer.iceConnectionState === "connected" ||
      peer.iceConnectionState === "completed"
    )
      return;
    if (this.restartAttempts >= 3 || typeof peer.restartIce !== "function") {
      this.fail("disconnected");
      return;
    }
    this.restartAttempts++;
    peer.restartIce();
    this.restartTimer = setTimeout(() => this.restartIce(), stallMs);
  }

  private sendControl(
    payload:
      | ControlPayload<
          Extract<
            Message,
            { type: "hello" | "ping" | "pong" | "error" | "mode.set" }
          >
        >
      | ControlPayload<TransferMessage>
      | ControlPayload<PresenterMessage>,
    t = performance.now(),
  ): void {
    const channel = this.channels.get("control");
    if (channel?.readyState === "open") {
      channel.send(
        JSON.stringify({
          v: protocolVersion,
          id: crypto.randomUUID(),
          t,
          ...payload,
        }),
      );
    }
  }

  private syncClock(): void {
    if (this.state.phase !== "connected") return;
    this.pendingPings.clear();
    this.clock = null;
    for (let sample = 0; sample < 8; sample++) {
      this.pingSequence = (this.pingSequence + 1) >>> 0;
      const t = performance.now();
      this.pendingPings.set(this.pingSequence, t);
      this.sendControl({ type: "ping", seq: this.pingSequence }, t);
    }
  }

  private handleRealtime(raw: string): void {
    const arrival = performance.now();
    const received = decodeMessage(raw, {
      channel: "rt",
      from: this.options.role === "host" ? "phone" : "laptop",
    });
    if (!received.ok || received.message.type !== "pointer.sample") return;
    const message = received.message;
    // The sample time is on the phone clock; the offset maps it onto ours.
    const latencyMs = this.clock
      ? arrival - (message.t - this.clock.offsetMs)
      : null;
    for (const observer of this.presenterObservers)
      observer.sample?.(message, latencyMs);
  }

  private handleControl(raw: string): void {
    const arrival = performance.now();
    const received = decodeMessage(raw, {
      channel: "control",
      from: this.options.role === "host" ? "phone" : "laptop",
    });
    if (!received.ok) {
      if (received.code === "version_mismatch") {
        if (received.reply) this.sendControl(received.reply);
        this.fail("disconnected");
      }
      return;
    }
    const message = received.message;
    switch (message.type) {
      case "hello":
        if (message.name) this.publish({ peerName: message.name });
        return;
      case "mode.set":
        this.publish({ peerMode: message.mode });
        return;
      case "scan.show":
        this.publish({ showOnScreen: message.enabled });
        return;
      case "slide.state":
      case "slide.next":
      case "slide.prev":
      case "slide.goto":
      case "laser.set":
      case "pointer.recenter":
      case "surface.info":
      case "ink.begin":
      case "ink.points":
      case "ink.end":
      case "ink.undo":
      case "ink.clear":
        for (const observer of this.presenterObservers)
          observer.control?.(message);
        return;
      case "scan.meta":
      case "scan.retake":
      case "file.offer":
      case "file.accept":
      case "file.reject":
      case "file.done":
      case "file.cancel":
      case "clip.text":
        for (const observer of this.transferObservers)
          observer.control?.(message);
        return;
    }
    if (message.type === "ping") {
      const reply = performance.now();
      this.sendControl(
        {
          type: "pong",
          seq: message.seq,
          sentAt: message.t,
          receivedAt: arrival,
          repliedAt: reply,
        },
        reply,
      );
    } else if (
      message.type === "pong" &&
      this.pendingPings.get(message.seq) === message.sentAt
    ) {
      this.pendingPings.delete(message.seq);
      this.clock = chooseClock(
        this.clock,
        measureClock(
          message.sentAt,
          message.receivedAt,
          message.repliedAt,
          arrival,
        ),
      );
    }
  }

  private async readStats(): Promise<void> {
    if (!this.peer || this.closed || this.state.phase !== "connected") return;
    try {
      const report = await this.peer.getStats();
      const rows: { id: string; type: string }[] = [];
      report.forEach((row) => rows.push(row));
      const stats = connectionStats(rows);
      this.publish({
        diagnostics: {
          ...this.state.diagnostics,
          ...stats,
          rttMs: stats.rttMs ?? this.clock?.rttMs ?? null,
        },
      });
    } catch {
      this.publish({
        diagnostics: {
          ...this.state.diagnostics,
          connection: "unknown",
          outgoingBps: null,
          rttMs: this.clock?.rttMs ?? null,
        },
      });
    }
  }
}
