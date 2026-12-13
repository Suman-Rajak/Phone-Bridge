# Decisions

## T01 · Workspace and checks

- Use Node.js 24 for local development and CI. The evidence script runs directly with Node.js and reads Git trailers with `git log`.
- Use ESLint for JavaScript, strict TypeScript with unused-code checks for TypeScript, and Prettier for formatting. This keeps the initial setup within the roadmap's dependency list.
- Render the React component to static markup in Vitest to check the starter heading without a browser runtime. Use Playwright for the browser screenshot.

Followed the official [Tailwind Vite installation guide](https://tailwindcss.com/docs/installation/using-vite) and [ESLint parser configuration](https://eslint.org/docs/latest/use/configure/parser).

## T01D · Design system and app shell

- Use semantic Tailwind theme colors with system light and dark values. The gallery previews an explicit theme without changing the application preference.
- Use native dialogs for both overlays so supporting browsers manage focus and Escape consistently. Keep the same close control in the basic fallback.
- Keep shell mode selection local until pairing is implemented. The laptop pairing card uses a decorative icon and tells the user that pairing is unavailable.
- Load the gallery through Vite’s development flag. Playwright tests both themes, the overlays, keyboard interaction, and the phone shell at 360 px.

See the [UI specification](ui.md), [Tailwind theme variables](https://tailwindcss.com/docs/theme), [Vite environment flags](https://vite.dev/guide/env-and-mode), and [Playwright accessibility testing](https://playwright.dev/docs/accessibility-testing).

## T02 · Browser diagnostics and local HTTPS

- Separate browser feature checks from React and test them with supplied browser globals. Check API availability without invoking protected APIs. WebGL2 is the exception because context creation can fail even when the interface exists.
- Display secure-context failures separately from missing APIs. Use separate rows for clipboard read and write because support can differ.
- Keep Vite’s default HTTP development startup. Enable HTTPS when both certificate paths are provided and use Vite’s exact hostname allowlist when running behind a tunnel. [Vite server options](https://vite.dev/config/server-options)

## T03 · Vision research and detector

- Pin the same OpenCV.js build in Node and the browser. Keep browser detection in a dedicated worker so scanner integration can load it independently of the main application. [ADR 0002](adr/0002-opencv-js.md)
- Return source-image pixels. The preview resize rounds dimensions independently, so convert each axis back with its own scale.
- Sample three positions per annotated SmartDoc sequence and count misses as zero. Preserve any existing baseline to keep follow-up benchmark runs reproducible. [SmartDoc setup](../understand/datasets.md)

## T04 · Protocol and design

- Use strict, flat versioned JSON objects. Validate expected sender and channel at the receive boundary.
- Use UTF-8 byte length for clipboard limits and explicit UUID byte ordering for binary frames.
- Canonicalize both fingerprints before sorting and hashing so the four-digit comparison code is stable across formatting and peer order. [Wire protocol](protocol.md)

## T05 · Signaling

- Validate signaling separately from the peer data channel. Use the same schemas for client and Worker parsing. [Wire protocol](protocol.md#signaling)
- Persist only the deadline or paired marker and each socket’s role. The local room logic accepts injected sockets and time so expiry and relay rules can be verified without waiting for alarms.
- Accept browser requests from explicit configured origins. The room token still controls access to the specific room.
- Allow the exact locked esbuild and workerd binary setup hooks needed by Wrangler. [pnpm build settings](https://pnpm.io/settings/build#allowbuilds)

## T06 · WebRTC pairing

- Check the effective SHA-256 fingerprint across SDP media sections before applying a remote description. The phone pins the laptop fingerprint from the QR fragment. Once the host accepts the first phone fingerprint, reuse that pin on later negotiations. Both devices display the existing four-digit SAS for comparison. [Pairing threat model](threat-model.md) · [WebRTC security architecture](https://www.rfc-editor.org/rfc/rfc8827.html)
- Create the three channels on the laptop. Mark both interfaces Connected only after DTLS connects, all three channels open, and the SAS is available. Use the host as the impolite peer to resolve simultaneous offers on ICE restart. [WebRTC perfect negotiation](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Perfect_negotiation)
- Use monotonic clocks for the eight-sample sync and a selected ICE pair for diagnostics. Copy the same status fields shown in the drawer so the report contains no room data or network addresses. [WebRTC statistics](https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/getStats)

## T08 · Phone scanner preview

- Ask for camera access when the user chooses Start camera in Scan. Run the detector on one frame at a time at up to 15 fps. Cap the preview’s longer side at 320 px and transfer resized bitmaps to the worker for pixel readback. Use a small canvas to supply RGBA data when the browser cannot transfer resized bitmaps. [Browser bitmap API](https://developer.mozilla.org/en-US/docs/Web/API/Window/createImageBitmap)
- Keep OpenCV in the lazily loaded worker bundle. Vite names the production worker asset by content hash, so the browser can reuse a cached copy until it changes. The progress bar advances as the camera, worker runtime, and first detection result become available.
- Smooth normalized corners with alpha 0.4 and reset the smoother when detection switches between a page lock and fallback. The preview stops the track and terminates the worker when leaving Scan.

## T09 · Scan capture and delivery

- Check sharpness with the grayscale Laplacian in the vision worker and compare unsmoothed corners against the start of the 500 ms hold. Rearm automatic capture when the page moves or leaves the view. Keep the manual shutter available whenever the camera has a frame and no capture is in progress.
- Try native still capture first and fall back to a full-resolution video frame. Encode at JPEG quality 0.92. If the still camera uses a different aspect ratio, omit preview corners because the captured pixels may have a different crop. [Image Capture](https://developer.mozilla.org/en-US/docs/Web/API/ImageCapture) · [Worker JPEG encoding](https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas/convertToBlob)
- Use `scanId` for the existing transfer messages and bulk framing, cap the receiver at one scan, and show the scan only after validating its JPEG dimensions and digest in a worker. [Scan transfer contract](protocol.md#scan-transfer)

## T10 · Page rectification and tray

- Refine the corners at 1000 px in the laptop’s vision worker. When the phone reported a quadrilateral, apply refinement only if every corner stays within 3% of the image diagonal. Use the full frame when neither source provides a reliable quadrilateral. [OpenCV geometric transformations](https://github.com/opencv/opencv/blob/4.x/doc/js_tutorials/js_imgproc/js_geometric_transformations/js_geometric_transformations.markdown)
- Keep each original JPEG for corner edits. Process one page at a time in the worker and encode a separate thumbnail. Original preserves colour after straightening, and each of the other modes uses the corrected background.
- Offer keyboard reordering alongside drag and drop. Retaking requests a replacement by page ID, and the old page stays available until the replacement passes verification. [Scan transfer contract](protocol.md#scan-transfer)
- Keep verified pages and the editor in the laptop tab when the phone disconnects. End the pending transfer and release its buffers while allowing local edits to continue.

## T11 · Size-targeted PDF export

- Capture the tray’s page order and appearance when opening the export drawer. JPEG downscaling changes encoded resolution while keeping the PDF page’s A4 or 200 DPI dimensions.
- Treat 1 KB as 1,000 bytes. Reserve 4 KB per page for document overhead and allocate the remaining bytes by the pages’ quality-0.8 JPEG weights. The worker verifies the complete PDF length and reports the exact size.
- Produce PDF files locally with the browser’s JPEG encoder and use PDF.js to check their page order in tests. [ADR 0004](adr/0004-pdf-export-and-verification.md)

## T13 · File transfer

- Reuse the scanner’s ordered frame validation and WebRTC backpressure. Keep one active incoming file and one active outgoing file per device. Canceling the upload also clears the remaining selections in that batch. [File transfer contract](protocol.md#file-transfer)
- Hash the file in a dedicated worker before saving it. Retain a verified Blob until the user removes it or leaves the page. On browsers that support the native save picker, offer it from the Save file button and offer browser download if saving fails. [File picker](https://developer.mozilla.org/en-US/docs/Web/API/Window/showSaveFilePicker) · [Web Crypto digest](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest)
- Show rate calculated from received or queued bytes since acceptance. The browser test records verified receiver throughput for both directions separately.
- Read each outgoing file in blocks of 64 wire chunks. Hand the receiver's chunks to its hash worker in small batches so large file reads and verification keep the interface responsive.

## T14 · Text clipboard

- Read the device clipboard on the Paste button’s user gesture. Keep the text box available when the browser declines clipboard access. [Clipboard permissions and activation](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard_API)
- Write validated incoming text automatically on a focused laptop when the browser permits it. Otherwise show a Copy action. On the phone, show the received text and let the user choose Copy. Select the read-only text when the browser declines the write. [Document focus](https://developer.mozilla.org/en-US/docs/Web/API/Document/hasFocus)
- Keep the current received text in the tab and render it through a read-only text field. Use the protocol’s existing 1 MB UTF-8 limit in both directions.

## T16 · Live document camera

- Add the video track on the existing pinned connection when the user starts sharing. Leaving Live releases the hardware and removes the sender. [WebRTC track negotiation](https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/addTrack)
- Acquire page corners from a downscaled received frame in the existing vision worker. The GPU samples the original video with a bilinear texture and a column-major inverse homography. Keep the video playing for the unflattened fallback during graphics context loss. [Video textures](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/Tutorial/Animating_textures_in_WebGL)

## T17 · Live page tracking

- Sample at most one frame every 200 ms and keep only one worker request in flight. Smooth each valid normalized corner with an EMA of 0.3. A missed detection keeps the previous transform. A phone lock also discards worker replies that arrive while the page is locked.
- The laptop mirrors the rendered canvas into a Document Picture-in-Picture window when supported and otherwise opens a regular window. The pop-out owns its captured output track and releases it on close. [Document Picture-in-Picture](https://developer.mozilla.org/en-US/docs/Web/API/Document_Picture-in-Picture_API/Using) · [Canvas capture](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/captureStream)
- The phone shows the lock as a pressed toggle with the accent style and changes its status line to “Page locked on your laptop”. Pressed Flashlight and Lock page buttons share this style.

## T18 · Adaptive quality

- Adapt inside `PairingSession.shareCamera` so every camera share gets it without UI wiring. Poll the video sender's own `getStats()` every 2 s. Loss is the change in the receiver's RTCP `packetsLost` over the change in packets sent and lost.
- Ignore the `bandwidth` limitation until the encoder first reports no limit or 30 s pass (_tune_). Chrome reports `bandwidth` for about 20 s while bandwidth estimation ramps up after the track starts; reacting to it would drop quality at every start. Packet loss still counts during the ramp.
- The phone shows one plain sentence while quality is reduced. The laptop needs no change.
- CDP network emulation (throughput, latency, `packetLoss`, and `emulateNetworkConditionsByRule`) had no effect on WebRTC between two pages of one Chromium in three attempts. With the human's approval, the E2E caps the encoder's `maxBitrate` through a dev-only `window.__pbTestCamera` hook, so Chrome itself reports a real `bandwidth` limitation. The hook is passed only when `import.meta.env.DEV`, and the production bundle contains no `__pbTest` strings. The test uses Chrome's animated fake camera because the static page fixture encodes in a few kbit/s and never hits the cap.

## T19 · Presenter

- The presenter replaces the scanner column while a PDF is open; the tray stays mounted and hidden so no pages are lost. Closing the presentation returns to the scanner or live view.
- PDF.js parses in its own worker. Slides render to a canvas at device resolution and re-render on resize and in full screen. XFA stays disabled.
- Full screen applies to the slide stage only, so the audience sees just the slide. An exit button inside the stage fades until hovered; Esc also works.
- Keys: Right, Down, Page Down and Space go forward; Left, Up and Page Up go back; Home and End jump. Keys are ignored while typing in a field.
- Where `DeviceOrientationEvent.requestPermission` exists, the phone shows **Turn on laser pointer** first, because a touch `pointerdown` does not count as a user gesture for that permission.

## T20 · Sensor pipeline and laser

- Aim is yaw (positive to the right) and pitch (positive up). Yaw is the negated DeviceOrientation alpha, so turning right moves the dot right. The quaternion conversion follows the W3C Z-X'-Y'' convention and is unit-tested against the Euler path.
- `pointer.sample` uses only the `rt` channel. The sender drops a sample when more than 4 KB is buffered, since a newer position supersedes it.
- The laptop eases toward the newest sample with a 12 ms half-life per animation frame, so 60 Hz input renders smoothly at any display rate.
- The One Euro jitter test uses a deterministic synthetic at-rest trace (white noise plus a 9 Hz tremor) until device recordings exist. Replace it with a real `bench/rt` trace in T21.
- `bench/rt` reads a trace from the presenter's debug-only **Record pointer trace** button (`?debug=1`). Latency uses the existing clock-sync offset.

## T23 · Image clipboard

- `FileTransfers` takes a transfer kind. The clipboard panel runs its own `clip-image` instance beside the Files panel's `file` instance; each ignores offers of the other kind.
- Only PNG, JPEG, GIF and WebP up to 20 MB are offered or accepted. SVG is excluded because it can carry script. Received images get a neutral name (`clipboard-image.<ext>`) instead of the sender's file name.
- Non-PNG images are converted to PNG before writing, since browsers reliably accept only `image/png` on the clipboard. A promise is passed to `ClipboardItem` to keep Safari's gesture check.
- The phone's clipboard card stays mounted while hidden, so images arrive while another tool is open, and **View clipboard** appears.

## T06 addition · Pairing moment

- The laptop home centres one QR card with the promise "Scan with your phone camera. No app needed." and a live status line; the how-it-works steps sit below. After a disconnect with pages in the tray, the workspace layout stays.
- `hello` carries an optional `name` (1–40 characters, no control or bidirectional override characters), so the laptop can say "Connected to Pixel 8". Names come from the user agent: iPhone, iPad, the Android model when the browser reveals it (`userAgentData.getHighEntropyValues`, capped at 300 ms), or a platform label such as "Windows PC". The field is optional and no v1 peer has shipped yet, so the envelope version stays 1. Receivers render it as text only.
- The switch to connected runs inside `document.startViewTransition` where available, so the QR card morphs into the connected card over 600 ms. Hidden tabs and reduced motion skip it. The state update also runs after 250 ms even if the transition has not, because an occluded tab may not render soon and pairing must never wait on an animation.
- The phone shows a "Connected to Windows PC" banner for 3 s above Scan, which stays the default tool.
- Timing targets are measured against a production build served by `vite preview` on port 4174 (built into `node_modules/.e2e-preview` so the dev server's file watcher ignores it). The dev server's unbundled module waterfall alone takes about 1 s and would not reflect what users load. The laptop also starts loading the QR library alongside the session code instead of after the room exists.

## T17 addition · Before and after

- Every doc-cam session opens on a split view: the camera picture with the tracked page outline beside the flattened output. A range slider sets the split from 20% to 80%, and a **Before and after** toggle switches views.
- The 10 s intro starts at the first flatten, not when the stream starts, so the comparison is visible even when detection takes a few seconds. If the user toggles or drags the split first, the view stays as they chose.
- The outline is a 2D canvas over the video, drawn from the same normalized corners as the warp, and redrawn on resize.

## T26 · Judge flow and landing page

- The landing page stays the laptop route `/` (no router). Under the QR card and the three pairing steps, "Try it in 60 seconds" lists four things to try after pairing, with downloads for sample slides and a printable page, a privacy line and a link to `/diagnostics`.
- After pairing, a "Quick demo" checklist ticks steps off from what the laptop already observes: the connection, a received `scan.meta`, the incoming camera stream, an open deck, and a received `clip.text` or `clip-image` offer. Nothing new goes on the wire. **Open sample slides** loads the bundled deck straight into the presenter. **Hide demo** is remembered in `localStorage` when storage is available.
- The sample PDFs, favicon, app icons, maskable icon and 1200 × 630 social preview are generated by `pnpm assets:demo` (pdf-lib and Playwright's Chromium) and committed under `apps/web/public/`, so the site serves them without a build step. The brand mark reuses Lucide's link glyph (ISC) to match the header. The social image's code pattern is decorative, not scannable.
- `og:image` is a relative path until the production URL exists (T29), then it should become absolute.
- The Draw tab is hidden from the phone tool bar: the drawing tablet (T24, Stretch) was not built before the feature freeze, and an empty tab fails "every state designed".
- When pairing fails, the phone's workspace card shrinks to fit the error instead of framing it in a tall empty card. The tool bar stays, as `docs/design/ui.md` requires.
- `friendlyDeviceName` returns nothing when it knows nothing specific, so the peer reads "Connected to your phone" rather than "Connected to Phone".
- The presenter's slide area uses the subtle surface colour in the page and black only in full screen, so rounding gaps around the slide no longer show as black lines.
- Lighthouse is run by hand in Chrome DevTools, because it is not an allowed dependency. A throttled lab check in the E2E suite records paint timings, layout shift and blocking time from the production build, and fails on layout shift.
- Layout shift: the QR placeholder now reserves the code's exact footprint. Load time: the host requests its room before creating the peer connection, so the request overlaps WebRTC start-up.

## T29 · Production deploy

- The site relies on the Cloudflare Pages single-page fallback: with no top-level `404.html`, unknown paths such as `/p/<room>` and `/diagnostics` serve `index.html`.
- `apps/web/public/_headers` sends `Referrer-Policy: no-referrer` on every page, so pairing links (which carry the room token) never leak as referrers, as the threat model asks. It also sends `X-Content-Type-Options: nosniff` and `X-Frame-Options: DENY`, and marks the fingerprinted `/assets/*` files immutable for a year. A unit test keeps these rules in place.
- No Content Security Policy yet: the threat model does not cover one, and the OpenCV WebAssembly, pdf.js and blob workers would need a policy tested against every mode. Raise it in the next security review.
- The first deploy runs from a laptop with `wrangler login` (see `docs/ship/runbook.md`), because the Worker URL must exist before the site can be built against it. Later releases use the tag workflow from T27.
- The Pages project name `phonebridge` resolved to `phonebridge-1hk.pages.dev`. `og:image` points at that absolute URL, and the landing E2E checks the same file by path so tests never depend on the live site.

## UI redesign and device-run fixes (2026-12-01)

- The connected laptop is a two-column workspace: a sidebar with the four tools, the connected device and the demo checklist, and one focused stage. Every panel stays mounted while hidden, so the tray, transfers and clipboard keep working in the background.
- The phone now sends `mode.set` (already in the protocol, unused until now) on connect and on every tool change, and the laptop follows it. A camera stream or an opened deck also switches the laptop. When sharing stops, the laptop stays on Live camera with an empty state while the phone is still on Live.
- The phone shows the verification code once, as a compact chip beside the tool heading, instead of a large block inside every tool.
- The live doc-cam shows only the camera, with a hint to fit all four corners, until a page is found. The before/after split and its toggle appear only once a page is flattened, because before that both halves are the same picture.
- Detection rejects a fallback estimate longer than 4:1 or with a corner more than 5% outside the frame (a spiral binding, a table edge). The SmartDoc score is unchanged.
- Clean colour stretches between the darkest 1% and brightest 5% of background ratios instead of the absolute extremes, so a bright speck on a dark table can no longer turn the page black.
- Motion is CSS only (no animation library), uses the design tokens, and stops under reduced motion.

## Midnight redesign (2026-12-01)

- At the maintainer's request, after reference designs, the whole interface moved to a dark "midnight" look with electric-blue glows, glass bars and pill controls. Dark is the main design and a matching light version follows the device setting, so the roadmap's light-and-dark rule still holds. The accent changed from green to blue, and the icons, social preview and sample PDFs were regenerated with `pnpm assets:demo`.
- No laptop screen scrolls as a long page: the home page fits one screen (a test checks the page height at 1440 × 900), and the paired app is a full-height frame whose tools scroll inside their own panels. The demo moved into a dialog on the home page and a Quick demo menu after pairing; connection details moved into a header menu that opens for six seconds after pairing and stays open while disconnected.
- Tool tabs replace the sidebar. Switching tools runs inside a View Transition, so the active pill glides to the new tab; skipped transitions are expected and their promise rejections are ignored.
- The serif accent uses the system serif stack, so no web font or new dependency is needed.
- The device chip uses its visible text (phone name and code) as its accessible name, and reads "Not connected" while disconnected so it never shares a name with the Reconnect button.

## Scanning real notebook photos (2026-12-01)

- Detection keeps the edge method first, so frames it already handles (and the SmartDoc gate) are unchanged. Only when it finds no outline does it try the paper mask: HSV saturation below 45 and brightness above 60% of the frame's 90th percentile, opened with an ellipse 8% of the shorter side, largest region, convex hull reduced to four points, then trimmed twice to the run of rectified columns and rows that are at least 60% paper (trimming at most 35% per side). Its result counts as a real detection, not an estimate.
- The paper mask always runs at a 320 px longest side, the preview size: handwriting blurs into pale grey there while a binding stays dark, and the phone and laptop reach the same corners (the laptop only accepts refined corners within 3% of the phone's).
- Black-and-white uses a 4%-of-width threshold window, an offset of 22 and a 3 px median filter. Very thick dark areas wider than the window come out hollow, an accepted trade-off for text documents.

## Device-run UX fixes (2026-12-01)

- Live tracking stabiliser: dead zone 0.006, jump threshold 0.12 with three confirmations, two confirmations before the first page, median of three, smoothing α from 0.3 (the roadmap's tunable EMA) up to 0.8 for fast motion, sampling every 120 ms.
- The laptop's connection menu offers **Pair a new phone**, which drops the current phone and shows a fresh code in the same menu.
- When a phone's link stops working, it shows a dedicated screen (what happened, three steps to pair again, and **Try this link again**) instead of an error card above an unusable tool bar.
- Secondary pages (Built with Codex, Browser diagnostics) share a header with **Back to PhoneBridge**.
- Interaction polish follows Emil Kowalski's design-engineering principles: buttons, tabs and chips scale to 0.97 on press; entering elements use a strong ease-out (cubic-bezier(0.23, 1, 0.32, 1)) in 160–240 ms; menus and dialogs grow from 96–97% scale with a fade, never from zero; hover styles only apply on hover-capable devices; codes use tabular numbers; empty tools show a centred, designed state.

## Theme switch and calmer home (2026-12-01)

- A sun/moon switch in every header flips between light and dark. The choice is stored in `localStorage` (`phonebridge.theme`) and applied by a tiny inline script before the first paint, so there is no flash; without a choice the device setting applies and is followed live. The dark media query is guarded with `:root:not([data-theme="light"])` so a light choice wins on a dark device.
- At the maintainer's request the breathing glow and orbiting ring behind the home QR card were removed; the card keeps its soft shadow glow.
- On phones narrower than 26rem the header shows only the logo mark (the name stays for screen readers) so the switch and status fit.

## Live camera folded into Scanner; features reopened after the freeze (2026-12-04)

- The maintainer chose to replace the live document camera with **Show on screen** in Scanner (T32), instead of tuning live flattening or adding a sharp-freeze mode. Device runs showed live flattening was soft (the video encoder favours frame rate over detail, and the laptop then enlarges the frame) and its corners wobbled when hand-held; full-resolution scans are sharp, and holding still between pages removes the wobble.
- Feature work reopened after the T26 freeze as Phase 4b of the roadmap (T32–T40): Show on screen, slides sent from the phone, a speaker view on the clicker, the drawing tablet, signing, rejoining without a new QR, OCR, corner refinement and a Hindi interface. T24 and T25's OCR option are reopened as T35 and T38; dewarping stays out of scope. T27E and T27R now wait for Phase 4b so screenshots and results show the final product.
- A Web Share Target was considered and left out, because it works only after installing the site as an app, against the no-install pitch.

## T32 · Show on screen

- Use the selected scan and tray for navigation. Keep the previous image during processing and fade in the decoded replacement over 200 ms unless the viewer prefers reduced motion.
- The worker samples a 16 × 16 grid inside the detected quadrilateral. Ignore global exposure shifts. A change of more than 20 luminance levels in at least 4% of cells distinguishes a new page. Require the existing 500 ms stability hold again. Losing the outline alone cannot rearm capture in this mode.
- Keep the phone shutter available for similar sheets. Pausing suspends auto-capture. Leaving the laptop Scanner suspends book mode, and returning restores it.
- The laptop sends a validated boolean on the ordered control channel. Keep v1 under the Phase 4b rule. An older peer discards the unknown `scan.show` type and every shared message keeps its existing meaning.

## T33 · Present slides sent from the phone

- Use the existing file channel with a phone-only deck kind. The decimal 50 MB limit matches the automatic acceptance threshold. Check the five-byte PDF header on each device, even when the picker reports a different type. The laptop confirms receipt only after worker verification and the header check.
- Keep the current deck until a replacement verifies. Drop the transferred file on disconnect, and cancel an outgoing transfer if the phone leaves Present. Keep the laptop picker and sample deck available.

## T34 · Speaker view on the phone clicker

- Publish page and count from the laptop so keyboard and phone navigation agree. The pair of zeroes closes the view. Keep the latest two verified thumbnails on the phone while paired, including when switching tools.
- Fit previews into 320 × 200 pixels. Schedule PDF.js work on animation frames, encode JPEGs asynchronously and lower quality as needed to stay within 40,000 bytes. Cancel obsolete work and reuse file transfer verification and the image dimension check.
- Use the first observed page change as the start of the talk. Calculate time from a monotonic clock to avoid accumulating interval drift. A countdown changes only the display. Show warnings in both themes and use a short vibration where supported.
- Request the screen lock only in a visible speaker view. Release it on exit and request it again on return. [Screen Wake Lock](https://developer.mozilla.org/en-US/docs/Web/API/WakeLock/request) · [Vibration](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate) · [Canvas encoding](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob)

## T22 · TURN and cross-network pairing

- Retain ADR 0005 because ADR 0004 belongs to PDF export. Use Cloudflare Realtime TURN and a four-hour credential lifetime. Validate provider responses at both ends and keep a three-second client deadline.
- The maintainer chose per-IP rate limiting plus origin checks. Allow 12 lookups per minute per location to accommodate two peers and retries behind one NAT. Unavailable or exhausted issuance falls back to direct connectivity.
- Keep the existing selected-pair diagnostics. A relay candidate counts only if its pair is selected. Keep established data channels alive on signaling loss, and stop startup when the session closes during credential lookup.

## T35 · Drawing tablet

- Put stroke geometry, rendering, the per-surface store and the 16 ms point batcher in the new framework-free `packages/ink`. Both devices run the same commands through an `InkStore`: the laptop holds the truth and the phone mirrors its own strokes per surface key, so Undo and Clear stay in step.
- Extend `surface.info` with optional `surface` (opaque key such as `d2-p5` or `whiteboard`) and `kind`. The laptop assigns each stroke to the surface it is showing when the stroke begins; undo and clear act on that surface. Ink stays per slide until cleared, and a closed deck forgets its surfaces.
- Define `baseWidth` as a fraction of the surface width: Fine 0.004 and Bold 0.012 (tune). Pressure is 0.5 for fingers and the width factor is 0.5 + pressure, so fingers draw at 1× and a stylus between 0.5× and 1.5×. Speed is measured over at least 24 ms and the width eases by 0.3 per sample, because touch samples arrive with uneven timing (tune).
- Draw runs of pieces whose width stays within 8% (or 0.35 px) as one path; stroking each Bézier piece alone left beads at the joints. Finished strokes are cached in a bitmap and only the active stroke repaints per frame; undo rebuilds the cache, so the image after Undo matches the earlier one exactly.
- Bound memory against a misbehaving peer: 200 surfaces, 500 strokes per surface and 5,000 points per stroke.
- Golden images come from a deterministic software rasterizer in `packages/ink/test` (arithmetic and square roots only) over a fixed trace with slow and fast sections, a pressure stroke and a tap, and compare decoded pixels so zlib versions do not matter. Regenerate deliberately with `UPDATE_GOLDEN=1`. The browser test checks the real canvas: synthetic pointer strokes appear on the laptop, survive a slide change, and Undo restores the exact pixels.
- The whiteboard is white and 16:9 in both themes and saves at 1920 × 1080. Opening Draw with no slides opens it on the laptop; changing slides from either device leaves it. [Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/PointerEvent/getCoalescedEvents) · [Canvas toBlob](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob)

## Air drawing added to the roadmap (2026-12-07)

- The maintainer asked to draw by moving the phone, like the laser pointer. Added as T41 right after T35. The laptop builds air strokes from the laser samples it already receives on `rt`, framed by a new `ink.air` start and stop message on the control channel, so ink stays on the laptop surface model from T35 and Undo and Clear behave the same. Expect it to suit circling, underlining and arrows rather than handwriting, because hand tremor and sensor drift limit precision.

## Hindi interface skipped (2026-12-07)

- The maintainer decided the Hindi interface (T40) is not needed, so it is skipped and checkpoint H9 falls away. The interface stays English only. Hindi text recognition in T38 is a separate choice and still depends on its ADR.

## T41 · Air drawing skipped

- T41 was built (Hold to draw in Present, a new `ink.air` message, laptop-built strokes from the laser’s motion samples) and deployed for a trial. The maintainer judged it not feasible and asked for it to be removed, so the code, the `ink.air` message and its tests were taken out and T41 is skipped. Pen colour and width stay shared across phone tools, which T35 benefits from.

## T36 · Sign a page from the phone

- Signatures go into the PDF as a transparent PNG rather than vector paths: it matches the on-screen ink exactly (variable width, round joins) and pdf-lib embeds it once per document however many pages carry it. The PNG is trimmed to the ink with a 12 px margin from a 1200 × 400 render.
- Signing reuses T35 ink. The laptop puts a temporary `signature-<n>` surface over whatever is on screen, and `surface.info` gains the kinds `signature` and `none`. The phone opens its pad by itself and returns to its previous tool afterwards; the laptop stops following the phone’s tool while signing. When the laptop shows no surface it now says so (`none`), and the phone shows an empty state instead of a pad that draws nowhere. Surface announcements are coalesced in a microtask so swapping views sends one message.
- Placement is stored as fractions of the page as the reader sees it, from the top left, and refitted whenever the page or signature shape changes. `fitStamp` keeps the box on the page and between 8% and 90% of its width. For existing PDFs, `stampDrawing` maps the box through the page’s crop box and `/Rotate`, and draws the image turned back so it reads upright on pages shown sideways.
- One signature per tab, kept in memory only (never storage); **Sign again** replaces it on every page. The scan PDF size target subtracts the signature image bytes before budgeting the JPEGs. Signing an existing PDF runs in the PDF worker; protected or damaged PDFs get one plain sentence.
- The interface states that this is a picture of a signature, not a certified digital signature.

## T37 · Rejoin after a laptop refresh

- Only the laptop can rejoin. It keeps its certificate in IndexedDB, with the phone fingerprint, the expiry and an exclusive Web Lock. The phone keeps its certificate and the QR pin in memory, so a phone reload needs a new QR. This is the approved design's scope and avoids storing anything on the phone.
- The client asks for recovery with `?recovery=1` on the WebSocket URL. Recovery runs only when both clients send it, so an older client pairs as before. If the Worker hasn't confirmed `armed` within 2 seconds of the channels opening, the session continues without recovery instead of holding up Connected.
- Lost signaling is retried with backoff from 200 ms, doubling up to 3 seconds, and only while the 30-second grace and the 10-minute deadline both allow it.
- When the phone never returns, the laptop shows "Connection lost" (as it did before T37) rather than "Pairing link expired", which tells the reader to scan a code on the laptop they are already looking at.
- A stored room from before T37 has a null deadline and no recovery state. The Worker deletes it when it wakes instead of trying to upgrade it.

## T39 · Corner refinement

Codex tuned on the official nine-frame SmartDoc preview sample. A five-pixel search band raised mean IoU to 0.851406. Widening the band and permitting quadrilateral candidates covering 7.5% of the image reached 0.871855. Lowering the paper-mask area threshold selected background clutter and reduced the score to 0.848529, so the mask retains its original thresholds.

The final detector retries Canny at 0.20 and 0.42 times median intensity when a nonempty contour list tops out below 4.5% of the working image and median intensity exceeds 20. The retry recovered the page around a sharp illustration. Each side uses 24 evenly spaced samples in its middle 84%, with a half-band of 16% of the shortest side clamped to 2–14 pixels. At least half the samples must support a line within 1.5 pixels. A strength cap limits the influence of a single high-contrast mark. The least-squares fit must improve the original weighted support score by more than 12. Guarded intersections preserve winding and cap corner displacement.

Mean IoU reached 0.959978. The lower quadrilateral area cutoff lets the fast contour path handle more sample frames before the paper-mask fallback. [Measurements and tests](../evidence/sessions/T39.md)

## T27R · Results snapshots

Generate the browser data and results.json together in Vite. A missing input or invalid metric stops generation. Retain dated test counts and measured values until the next recorded run. Label tester estimates as approximate and distinguish local browser transfers from Wi-Fi measurements.

## T27E · Repeatable captures

Reuse the existing Playwright flows so each screenshot is backed by the same assertions as CI. Stage the files outside the repository and check every expected capture and historical caption before publishing. Run GitHub in a fresh signed-out context. Keep historical images and Codex interface evidence outside the weekly replacement set. Give only the separate publish job permission to write to the repository.
