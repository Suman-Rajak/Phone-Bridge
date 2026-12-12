# Security review of pairing and the post-T14 features

Codex reviewed the feature branch through `a9445af` on 2026-11-29 for T28. The review follows the [threat model](../design/threat-model.md). T15's independent GitHub review and the physical-device checks are still open.

## Finding — clipboard image dimensions

The receiver limits image offers to 20 MB and four raster MIME types. Once transfer verification finishes, the receiver can display the image in a thumbnail and convert it to PNG for the clipboard. The conversion decodes the image and allocates a canvas using its dimensions. Neither path checks a decoded-pixel budget. The transfer limit therefore leaves device memory use during preview and conversion unbounded by application policy. This finding comes from source inspection. Peak memory on phones has yet to be measured. [Transfer policy and conversion](../../apps/web/src/clipboard/clip-image.ts) · [Thumbnail and clipboard handling](../../apps/web/src/clipboard/image-clipboard.tsx)

**Maintainer decision.** Images above 16,000,000 pixels are download-only. Codex implemented header checks in a worker before preview and clipboard conversion. A paired browser test sent a 4001 × 4000 PNG, observed no preview and no extra clipboard write, and downloaded identical bytes. Images with unreadable dimensions also use the download fallback. [Separate fix PR #21](https://github.com/Suman-Rajak/Phone-Bridge/pull/21)

## Controls reviewed on 2026-11-29

- **Pairing and signaling.** The phone compares the QR fingerprint with the effective SHA-256 fingerprint across the SDP media sections before setting the remote description. The Worker checks browser origins and stores the room expiry. Setup frames travel through the room relay. [Fingerprint verification](../../packages/rtc/src/fingerprint.ts) · [Pairing tests](../../packages/rtc/src/pairing.test.ts) · [Signaling Worker](../../apps/signal/src/index.ts)
- **Peer messages.** The RTC receiver supplies the actual data channel and expected sender to the decoder. Presenter commands use the ordered control channel. The pointer receiver accepts validated pointer samples on the unreliable channel. [Receiver](../../packages/rtc/src/pairing-session.ts) · [Protocol validation](../../packages/protocol/src/messages.ts) · [Protocol tests](../../packages/protocol/src/messages.test.ts)
- **Files and clipboard.** Incoming offers pass through filename sanitization, size and transfer-state checks. The receiver verifies the digest before delivery. The image clipboard uses a generated filename. The text clipboard's browser test round-trips literal markup. [Transfers](../../apps/web/src/files/file-transfers.ts) · [Image clipboard](../../apps/web/src/clipboard/clip-image.ts) · [Text clipboard test](../../e2e/clipboard.spec.ts)
- **Camera, motion and slides.** The phone opens the camera after the user selects Share live camera, stops tracks on cleanup and stops a late-arriving stream after cancellation. Releasing the laser, hiding the tab or leaving the clicker stops the motion source. The presenter renders user-selected PDFs to canvas with XFA disabled. The pop-out displays a video backed by the local media stream. [Camera](https://github.com/Suman-Rajak/Phone-Bridge/blob/a9445af/apps/web/src/live/live-camera.tsx) · [Motion](../../apps/web/src/present/clicker.tsx) · [PDF loader](../../apps/web/src/present/pdf-deck.ts) · [Pop-out](https://github.com/Suman-Rajak/Phone-Bridge/blob/a9445af/apps/web/src/live/page-popout.ts)
- **Test hooks.** The production build contained 25 JavaScript assets. A text search of the build output found no occurrences of `__pbTestSensor` or `__pbTestCamera`. [Sensor hook](../../apps/web/src/present/clicker.tsx) · [Encoder hook](https://github.com/Suman-Rajak/Phone-Bridge/blob/a9445af/apps/web/src/test-hooks.ts)

## Redesign follow-up

Codex checked the T26R changes against [0f0629a](https://github.com/Suman-Rajak/Phone-Bridge/commit/0f0629a) on 2026-12-07. T32 replaced the older live camera flow with scanner pages. The camera links above point to the historical revision.

- **Paper detection.** The [detector](../../packages/vision/src/detect.ts) passes the [paper mask](../../packages/vision/src/paper-mask.ts) a frame with a longest side of at most 320 pixels for previews or 1,000 for refinement. The mask works on local pixels and releases OpenCV allocations in cleanup blocks. This bound applies to detection, not the original camera image.
- **Theme.** The [inline script](../../apps/web/index.html) accepts only light and dark from local storage and sets a data attribute. It never evaluates stored text. The [Pages headers](../../apps/web/public/_headers) omit a Content Security Policy. If one is introduced, hash the inline script or move it to a same-origin file instead of allowing arbitrary inline scripts.
- **Pair a new phone.** The [pairing effect](../../apps/web/src/pairing.tsx) changes generation and closes the prior session. [Session cleanup](../../packages/rtc/src/pairing-session.ts) aborts pending requests and closes both the socket and peer. The replacement host requests a fresh room. Losing signaling alone can leave healthy data channels open, so the explicit peer close matters.
- **Tool synchronization.** The [protocol](../../packages/protocol/src/messages.ts) restricts `mode.set` to the phone and four named modes. The receiver validates the control channel and sender before the [laptop shell](../../apps/web/src/shell.tsx) maps the mode to a local tool. The message carries no executable text or URL.

All 173 unit tests passed. The production build passed and a search of the resulting JavaScript found neither `__pbTestSensor` nor `__pbTestCamera`. Physical device measurements remain tracked in [H3](../plan/QUESTIONS.md#h3--physical-presenter-and-scanner-measurements-t21).

## T37 rejoin after a laptop refresh

Reviewed on 2026-12-08 against the approved [rejoin design](../design/threat-model.md#t37-proposal--rejoin-after-a-laptop-refresh). This is the only exception to rule 6.

- **Room lifetime.** [RoomSession](../../apps/signal/src/room-session.ts) records one deadline 10 minutes after creation. Pairing, reconnecting and partial returns never move it. The Worker checks expiry before every admission and message, and again when the Durable Object wakes. An alarm clears the room. [Worker tests](../../apps/signal/src/room-session.test.ts) cover the boundary just before and at the deadline, hibernation, and a late first pairing.
- **Reserved roles.** Recovery is armed only after both clients advertise support, open a pinned connection and send a fresh 256-bit secret. The Worker stores a SHA-256 digest scoped to the room and role, and never the secret itself. After an unexpected drop, both roles are held for 30 seconds from the first loss. A second loss cannot restart that timer. A return must present the current secret, which is replaced in the same step. A copied link, a swapped role, an old secret or a second claimant gets `room_expired` and cannot evict the member. The tests check that the saved state never contains a raw secret.
- **Identity.** Only the laptop keeps a certificate, in IndexedDB, behind an exclusive [Web Lock](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API). The round-tripped certificate is used for the offer, and its fingerprint must equal the saved one. The phone keeps its certificate and the QR pin in memory only, so a phone reload needs a new QR. On a rejoin the laptop takes the phone pin from its saved record and never from signaling. Both sides check it before `setRemoteDescription`. [LocalIdentity](../../packages/rtc/src/local-identity.ts) · [Pairing session](../../packages/rtc/src/pairing-session.ts)
- **Cleanup.** **Pair a new phone** and a normal end send `end`, so the Worker clears the room at once. They also delete the IndexedDB record and the tab ticket. Expired records are swept on startup. Recovery restores the connection only. Scans, signatures, files, slides, clipboard data and ink are not saved for it.
- **Fallback.** A browser without `generateCertificate`, IndexedDB or Web Locks, or one that fails the storage check, pairs as before with no recovery.

[Rejoin browser tests](../../e2e/pairing-rejoin.spec.ts):

- Two laptop reloads each reconnect within 10 seconds and show the same verification code.
- **Pair a new phone** expires the old link and deletes the stored certificate record.
- A changed phone fingerprint is refused with "Pairing not secure".
- A duplicated laptop tab pairs on its own and leaves the original connected and able to rejoin.
- A phone reload gets the expired screen. The laptop shows "Connection lost" after the 30-second grace.

**Residual risk.** A compromised script on the same origin could use the stored certificate during its 10-minute life. A malicious signaling service can still deny service. Physical-device rejoin timing is not yet measured and joins [H3](../plan/QUESTIONS.md#h3--physical-presenter-and-scanner-measurements-t21).

## T15 · Pairing, incoming data and browser permissions

Codex reviewed main at `985e298` on 2026-12-12. The review covers the first pairing, transfers and clipboard features as they run after T37.

| Area                     | Control checked                                                                                                                                                                                                                        | Evidence                                                                                                                   |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Pairing                  | The phone checks the QR pin before applying remote SDP. On return the laptop also checks its saved phone pin. Conflicting or missing effective fingerprints fail closed.                                                               | [Fingerprint validation](../../packages/rtc/src/fingerprint.ts) · [Pairing tests](../../packages/rtc/src/pairing.test.ts)  |
| Message validation       | The receiver supplies the actual channel and expected sender. Strict Zod schemas check the parsed envelope. Signaling bounds its frames before parsing. PR #32 added the early check to the data-channel decoder.                           | [Message decoder](../../packages/protocol/src/messages.ts) · [Signaling decoder](../../packages/protocol/src/signaling.ts) |
| File names and transfers | The receiver converts offered names into a normalized leaf, removes controls and path separators, handles reserved Windows names and caps the UTF-8 length. The file policy checks declared size and verifies content before delivery. | [File names](../../apps/web/src/files/file-details.ts) · [File transfers](../../apps/web/src/files/file-transfers.ts)      |
| Received text            | React renders clipboard content as text. Automatic desktop clipboard writes require focus, and a failed write offers a manual Copy action. The browser test includes literal markup.                                                   | [Clipboard](../../apps/web/src/clipboard/clipboard-panel.tsx) · [Browser test](../../e2e/clipboard.spec.ts)                |
| Permissions              | Scanner startup follows the Start camera action. The camera effect stops late-arriving streams on cleanup. Orientation permission is requested during the presenter gesture. Clipboard reads follow the Paste action.                  | [Scanner](../../apps/web/src/scanner/scan-preview.tsx) · [Orientation](../../packages/sensors/src/orientation-source.ts)   |

**Finding T15-1 — Frame length before JSON parsing.** The RTC text decoder calls `JSON.parse` before the schema sees the message. Rejected input can consume main-thread time and memory. **Fixed.** The receiver now checks 1,024 UTF-16 code units for pointer messages and 6,001,024 for control. A maximal, fully escaped clipboard payload still passes. Both regression tests observed parsing before the fix and an early rejection afterward. All five active GitHub checks passed. [Fix #32](https://github.com/Suman-Rajak/Phone-Bridge/pull/32)

The approved threat model covers first-pair QR possession and same-origin script access to a short-lived stored certificate. Independent GitHub review and the maintainer's merge remain the H6 checkpoint.
