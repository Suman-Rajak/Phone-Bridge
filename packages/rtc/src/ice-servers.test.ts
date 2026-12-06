import { describe, expect, it, vi } from "vitest";
import { parseIceServers } from "@phonebridge/protocol";
import { connectionStats } from "./diagnostics.ts";
import { PairingSession } from "./pairing-session.ts";

describe("parseIceServers", () => {
  it("keeps TURN entries with credentials", () => {
    expect(
      parseIceServers({
        iceServers: [
          {
            urls: [
              "turn:turn.cloudflare.com:3478?transport=udp",
              "turns:turn.cloudflare.com:5349",
            ],
            username: "u",
            credential: "c",
          },
        ],
      }),
    ).toEqual([
      {
        urls: [
          "turn:turn.cloudflare.com:3478?transport=udp",
          "turns:turn.cloudflare.com:5349",
        ],
        username: "u",
        credential: "c",
      },
    ]);
  });

  it("drops malformed and non-ICE entries", () => {
    expect(
      parseIceServers({
        iceServers: [{ urls: "https://evil.example" }, { urls: [] }, null, 5],
      }),
    ).toEqual([]);
    expect(parseIceServers({})).toEqual([]);
    expect(parseIceServers(null)).toEqual([]);
  });
});

it("rejects incomplete credentials, unusable URLs and blocked ports", () => {
  for (const urls of [
    "turn:turn.cloudflare.com:3478",
    "turn:",
    "turns:bad host",
    "stun:stun.cloudflare.com:53",
    "stun:example.org:99999",
  ]) {
    expect(parseIceServers({ iceServers: [{ urls }] })).toEqual([]);
  }
});

it("does not create a peer after closing during ICE lookup", async () => {
  const peer = vi.fn(function () {});
  vi.stubGlobal("RTCPeerConnection", peer);
  vi.stubGlobal("WebSocket", vi.fn());
  const lookup = vi.fn(async () => Response.json({ iceServers: [] }));
  vi.stubGlobal("fetch", lookup);
  try {
    const session = new PairingSession({
      role: "phone",
      signaling: new URL("https://signal.example"),
      siteOrigin: "https://app.example",
      publish: vi.fn(),
    });
    const start = session.start("a".repeat(22), "a".repeat(64));
    expect(lookup).toHaveBeenCalledOnce();
    session.close();
    await start;
    expect(peer).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});

it("reports a relay on either side only when its pair is selected", () => {
  for (const side of ["local", "remote"]) {
    expect(
      connectionStats([
        { id: "transport", type: "transport", selectedCandidatePairId: "used" },
        {
          id: "used",
          type: "candidate-pair",
          localCandidateId: "local",
          remoteCandidateId: "remote",
        },
        { id: side, type: side + "-candidate", candidateType: "relay" },
      ]).connection,
    ).toBe("relay");
  }
  expect(
    connectionStats([
      { id: "unused", type: "local-candidate", candidateType: "relay" },
    ]).connection,
  ).toBe("unknown");
});
