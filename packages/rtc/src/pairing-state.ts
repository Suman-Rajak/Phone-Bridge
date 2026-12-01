import type { Message, SignalRole } from "@phonebridge/protocol";
import { emptyDiagnostics } from "./diagnostics.ts";
import type { Diagnostics } from "./diagnostics.ts";

export type PairingFailure =
  | "unsupported"
  | "pairing_not_secure"
  | "server_unavailable"
  | "room_full"
  | "room_missing"
  | "disconnected";

/** The tool selected on the phone, sent as `mode.set`. */
export type PhoneMode = Extract<Message, { type: "mode.set" }>["mode"];

export type PairingSnapshot = {
  phase: "waiting" | "connecting" | "connected" | "error";
  url: string | null;
  sas: string | null;
  failure: PairingFailure | null;
  /** The peer's device label from its `hello`, if it sent one. */
  peerName?: string;
  /** The phone's selected tool, so the laptop can show the matching workspace. */
  peerMode?: PhoneMode;
  cameraLocked?: boolean;
  /** Resolution divisor the phone currently applies to its shared camera. */
  cameraScale?: number;
  cameraStream?: MediaStream;
  diagnostics: Diagnostics;
};

/** Provide the state shown while the pairing session starts. */
export function initialPairing(role: SignalRole): PairingSnapshot {
  return {
    phase: role === "host" ? "waiting" : "connecting",
    url: null,
    sas: null,
    failure: null,
    diagnostics: emptyDiagnostics(),
  };
}
