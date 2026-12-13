# PhoneBridge architecture

![The laptop and phone exchange signaling through the Worker and content through a direct encrypted WebRTC connection](architecture.svg)

| Component                                | Responsibility                                                                                                                                                                                                                                                                                           |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web frontend                             | Cloudflare Pages serves the TypeScript, React, and Tailwind browser application. The laptop route is `/`, the phone opens `/p/:token`, `/diagnostics` reports browser capabilities, `/built-with-codex` displays the Git evidence snapshot and `/results` presents measurements generated at build time. |
| Signaling Worker and room Durable Object | A short-lived room coordinates one laptop and one phone. WebSockets relay SDP and ICE. Close or expire the room according to the [roadmap](../ROADMAP.md#t05--signaling-worker).                                                                                                                         |
| Direct WebRTC connection                 | Native RTCPeerConnection carries an ordered reliable control channel, an ordered reliable binary bulk channel, and an unordered unreliable pointer channel. Show on screen uses the verified scan JPEG on the bulk channel.                                                                              |
| Browser workers                          | Vision uses OpenCV.js. PDF assembly, image dimension checks and file hashing also run off the main thread.                                                                                                                                                                                               |
| Package boundaries                       | `protocol` defines and validates data channel messages, binary framing, and SAS. `rtc` coordinates peers and transfers. `vision`, `pdf`, `ink` and `sensors` hold feature logic outside React.                                                                                                           |

## Pairing sequence

1. The laptop gathers its local DTLS fingerprint and acquires a room token. It puts the token in the QR URL path and the SHA-256 fingerprint in the fragment.
2. The phone joins the room. It checks the fingerprint from the QR against the laptop SDP before accepting the remote description.
3. The peers finish negotiating a direct or relayed connection and show a verification code derived from the two negotiated fingerprints. WebRTC carries user content after pairing.
4. Either peer can end the connection and room. The laptop connection menu can start a new pairing. The phone shows recovery steps when its link expires.

STUN supports candidate discovery. The signaling Worker supplies short-lived [Cloudflare TURN credentials](adr/0005-turn-relay.md) for networks that block a direct connection. TURN forwards encrypted WebRTC packets. The data channel and pairing contracts are in the [protocol](protocol.md) and [threat model](threat-model.md). [WebRTC security architecture](https://www.rfc-editor.org/rfc/rfc8827.html)

## Reloading the laptop

The original laptop tab can rejoin during a 30-second grace period within the room’s ten-minute lifetime. A Web Lock guards the certificate in IndexedDB. The tab keeps its rejoin token in session storage and verifies the phone fingerprint during renegotiation. A new pairing clears the saved identity. Reloading clears the in-memory workspace. [Rejoin protocol](protocol.md) · [Threat model](threat-model.md#t37-proposal--rejoin-after-a-laptop-refresh)
