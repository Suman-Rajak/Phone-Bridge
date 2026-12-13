import { normalizeFingerprint, roomTokenSchema } from "@phonebridge/protocol";
const algorithm: EcKeyGenParams = { name: "ECDSA", namedCurve: "P-256" };
const key = "phonebridge.rejoin";
type Identity = {
  certificate: RTCCertificate;
  expires: number;
  local?: string;
  remote?: string;
};
type Ticket = { id: string; room: string; secret: string };
/** Generate a fresh 256-bit hexadecimal identifier or room rejoin secret. */
export function newSecret() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
function openStore(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(key, 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("identities");
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Storage unavailable"));
    request.onsuccess = () => resolve(request.result);
  });
}
async function record(
  id: string,
  value?: Identity | null,
): Promise<Identity | undefined> {
  const db = await openStore();
  try {
    return await new Promise<Identity | undefined>((resolve, reject) => {
      const transaction = db.transaction("identities", "readwrite");
      const store = transaction.objectStore("identities");
      if (value === null) store.delete(id);
      else if (value) store.put(value, id);
      const request = store.get(id);
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}
async function sweep() {
  const db = await openStore();
  try {
    const transaction = db.transaction("identities", "readwrite");
    const request = transaction.objectStore("identities").openCursor();
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return;
      if (!(cursor.value?.expires > Date.now())) cursor.delete();
      cursor.continue();
    };
  } finally {
    db.close();
  }
}
function lock(id: string): Promise<(() => void) | undefined> {
  return new Promise((resolve, reject) => {
    void navigator.locks
      .request(key + "." + id, { ifAvailable: true }, (owner) => {
        if (!owner) {
          resolve(undefined);
          return;
        }
        return new Promise<void>((release) => resolve(release));
      })
      .catch(reject);
  });
}
function forget(id: string) {
  try {
    if (JSON.parse(sessionStorage.getItem(key) ?? "null")?.id === id)
      sessionStorage.removeItem(key);
  } catch {
    /* The in-memory owner is still revoked if storage is disabled. */
  }
  void record(id, null).catch(() => {
    /* Sweep again on next startup. */
  });
}

/** Only the laptop has a persistent identity. A tab owns it until unload or explicit disposal. */
export class LocalIdentity {
  private disposed = false;
  private timer?: ReturnType<typeof setTimeout>;
  private constructor(
    readonly certificate: RTCCertificate,
    readonly saved?: { id: string; release: () => void; identity: Identity },
    readonly ticket?: Ticket,
  ) {}
  /** Whether this tab holds a rejoin ticket. Synchronous, so a fresh page can request its room before setup finishes. */
  static mayRejoin(): boolean {
    try {
      return sessionStorage.getItem(key) !== null;
    } catch {
      // Storage is disabled, so there is no ticket to reuse.
      return false;
    }
  }
  static async prepare(host: boolean): Promise<LocalIdentity | undefined> {
    let owner: { id: string; release: () => void } | undefined;
    try {
      if (typeof RTCPeerConnection.generateCertificate !== "function") return;
      if (!host)
        return new LocalIdentity(
          await RTCPeerConnection.generateCertificate(algorithm),
        );
      if (!globalThis.indexedDB || !navigator.locks?.request) return;
      await sweep();
      const raw = sessionStorage.getItem(key);
      const navigation = performance.getEntriesByType("navigation")[0] as
        PerformanceNavigationTiming | undefined;
      if (raw) {
        sessionStorage.removeItem(key);
        const ticket: Ticket = JSON.parse(raw);
        if (typeof ticket.id === "string" && /^[a-f0-9]{64}$/.test(ticket.id)) {
          const release = await lock(ticket.id);
          if (release) {
            owner = { id: ticket.id, release };
            const identity = await record(ticket.id);
            if (
              navigation?.type === "reload" &&
              identity?.remote &&
              identity.local &&
              identity.expires > Date.now() &&
              identity.expires <= Date.now() + 600_000 &&
              identity.certificate.expires > Date.now() &&
              roomTokenSchema.safeParse(ticket.room).success &&
              /^[a-f0-9]{64}$/.test(ticket.secret)
            ) {
              normalizeFingerprint(identity.remote);
              normalizeFingerprint(identity.local);
              return new LocalIdentity(
                identity.certificate,
                { ...owner, identity },
                ticket,
              );
            }
            forget(ticket.id);
            release();
            owner = undefined;
          }
        }
      }
      const id = newSecret();
      const release = await lock(id);
      if (!release) return;
      owner = { id, release };
      const cert = await RTCPeerConnection.generateCertificate(algorithm);
      // Use the round-tripped object for the actual offer, never serialize raw key material.
      const identity = await record(id, {
        certificate: cert,
        expires: Date.now() + 600_000,
      });
      if (!identity || identity.certificate.expires !== cert.expires)
        throw new Error("Unusable certificate");
      return new LocalIdentity(identity.certificate, { ...owner, identity });
    } catch {
      if (owner) {
        forget(owner.id);
        owner.release();
      }
      return;
    }
  }
  async save(
    room: string,
    secret: string,
    local: string,
    remote: string,
    expires: number,
  ) {
    if (!this.saved) return;
    const { id, identity } = this.saved;
    identity.expires = Math.min(identity.expires, expires);
    identity.local = local;
    identity.remote = remote;
    await record(id, identity);
    if (this.disposed) {
      forget(id);
      return;
    }
    this.rotate(room, secret);
  }
  rotate(room: string, secret: string) {
    if (this.saved && !this.disposed)
      sessionStorage.setItem(
        key,
        JSON.stringify({ id: this.saved.id, room, secret }),
      );
  }
  schedule(deadline: number, expire: () => void) {
    clearTimeout(this.timer);
    this.timer = setTimeout(expire, Math.max(0, deadline - Date.now()));
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    clearTimeout(this.timer);
    if (this.saved) {
      forget(this.saved.id);
      this.saved.release();
    }
  }
}
