# Bug log

## T02 · Lint after a Windows checkout

- Symptom — `pnpm lint` flags unchanged files on Windows after switching branches.
- Reproduction — Check out the merged foundation with `core.autocrlf=true`, then run `pnpm lint`.
- Cause — Git materializes CRLF in the working tree while Prettier defaults to LF.
- Fix — Let Prettier follow each file’s line endings while still checking its formatting.
- PR — [#3](https://github.com/Suman-Rajak/Phone-Bridge/pull/3).

## T02 · Diagnostics table at 360 px

- Symptom — Hosted Chromium reported a 390 px document after resizing the diagnostics page to 360 px.
- Reproduction — Run the diagnostics phone test in the [first hosted CI run](https://github.com/Suman-Rajak/Phone-Bridge/actions/runs/45612508903/job/139199404617).
- Cause — The table relied on intrinsic column widths and the test sampled layout immediately after resizing.
- Fix — Constrain the table columns, let long labels wrap, and check layout once the viewport resize is reflected in the page.
- PR — [#3](https://github.com/Suman-Rajak/Phone-Bridge/pull/3).

## T04 · Chromium gallery reload during worker startup

- Symptom — The gallery’s axe scan loses its page context while the vision worker test is running.
- Reproduction — Run the full Playwright suite with a cold Vite dependency cache and the default parallel workers.
- Cause — Vite discovers the worker’s OpenCV dependency and reloads active development pages.
- Fix — Disable Vite hot updates on the Playwright-owned server.
- PR — [#5](https://github.com/Suman-Rajak/Phone-Bridge/pull/5).

## T06 · Lint includes Wrangler bundles

- Symptom — `pnpm lint` reports unused variables and empty blocks in generated Worker code.
- Reproduction — Run the pairing browser tests, then run `pnpm lint` with the generated Wrangler directory present.
- Cause — ESLint and Prettier traversed Wrangler’s local build output.
- Fix — Exclude Wrangler’s generated directories from source checks.
- PR — [#8](https://github.com/Suman-Rajak/Phone-Bridge/pull/8).

## T11 · Tray assertion timed out during a corner edit

- Symptom — The full suite timed out after five seconds with the previous image still visible after Save corners.
- Reproduction — Run all Chromium tests with four Playwright workers while the source checks are also running. Inspect the retained tray trace.
- Cause — The trace shows Straightening page after the drawer closed. The browser test exhausted its five-second assertion while the worker was processing the new image.
- Fix — Give the corner-edit assertion the same 30-second window as the other worker-dependent steps and continue requiring a new image.
- PR — [#13](https://github.com/Suman-Rajak/Phone-Bridge/pull/13).

## T14 · Scan capture readiness timed out in CI

- Symptom — The scan-capture browser test timed out on the empty tray before the camera started.
- Reproduction — Run the full Playwright suite with a fresh Vite cache on the [hosted Chromium runner](https://github.com/Suman-Rajak/Phone-Bridge/actions/runs/45680461602/job/139439327036).
- Cause — The empty tray appears after both WebRTC pairing and loading the scanner panel. The assertion gave this combined step five seconds.
- Fix — Wait up to 15 seconds for the same tray readiness signal, matching the scanner detection test’s startup window.
- PR — [#15](https://github.com/Suman-Rajak/Phone-Bridge/pull/15).

## T11 · Tray briefly showed the deleted page

- Symptom — Hosted Chromium read the deleted page’s old preview before the remaining page became visible.
- Reproduction — Delete the selected page in the two-page tray and inspect the preview immediately, as in the hosted disconnect-retention test.
- Cause — The Blob URL hook returned its previous URL for one render after the selected Blob changed.
- Fix — Associate each URL with its Blob and display it only for the current selection. Check that the remaining page’s preview is active before disconnecting.
- PR — [#13](https://github.com/Suman-Rajak/Phone-Bridge/pull/13).

## T16 · File test timed out while a large transfer was progressing

- Reproduction — Run the complete Edge browser suite with four workers and again with two. One receiver reached 96.4 MB at 1.62 MB/s. The other reached 100 MB at 1.67 MB/s while verification was still pending.
- Cause — The download assertion allowed only 60 seconds for both transport and final verification. At those rates transfer alone takes about 60 seconds.
- Fix — Allow 90 seconds per direction and four minutes for the two-way flow. Continue verifying both downloaded hashes, file sizes, cancellation, and the measured throughput. [PR #16](https://github.com/Suman-Rajak/Phone-Bridge/pull/16)

## T03 · Official SmartDoc sample could not be scored

Running `pnpm bench:vision` on the checksum-verified archive failed to find background00/datasheet001.mp4. The XML names the original MP4 clips and the archive ships their AVI equivalents. The reader now prefers the exact path and falls back to a unique AVI in the matching background. The regression test failed on the original lookup and passed after the fix. [PR #19](https://github.com/Suman-Rajak/Phone-Bridge/pull/19) · [Benchmark tests](../../bench/vision/benchmark.test.ts)

## T17 · Hosted browser checks for the accumulated feature branch

The first hosted run counted all seven instructions on the home page instead of the three pairing steps and audited the download buttons while their colors were changing. The gallery assertion now scopes its count to How it works. Dark mode loads before the second accessibility audit. The doc-cam intro duration uses the browser's DOM transition times, and the hosted suite runs serially so the WebRTC timing checks share the runner predictably. [Failed run](https://github.com/Suman-Rajak/Phone-Bridge/actions/runs/46287346494) · [PR #17](https://github.com/Suman-Rajak/Phone-Bridge/pull/17)

## T28 · Large clipboard images opened automatically

A 4001 × 4000 PNG below the 20 MB transfer limit reached the thumbnail and automatic clipboard paths. The paired-browser regression initially failed because the laptop offered no download-only state. The receiver now inspects the image headers in a worker before previewing or copying it. Above 16 million pixels, it offers the verified original for download. The test also compares the downloaded bytes and checks that the clipboard write count stays unchanged. [Browser regression](../../e2e/image-clipboard.spec.ts)

## T10 · Clean colour scans came out black on real photos

- Symptom — A phone scan of a handwritten notebook page showed a black page in **Clean colour** (and grey in Grayscale).
- Reproduction — Rectify a page photo where a dark area (a tablecloth, a spiral binding, a shadow) holds a single bright speck. `packages/vision/src/rectify.test.ts` ("keeps the paper white when a bright speck sits on a dark background") measured the paper at 19 of 255.
- Cause — `cleanColour` divides each pixel by a blurred background and then stretched between the smallest and largest ratio in the whole image. A bright speck on a near-black background has a ratio near 255, so the stretch mapped all the paper close to zero. The synthetic fixture never contained such an outlier.
- Fix — Stretch between robust points of a ratio histogram: the darkest 1% maps to black and the brightest 5% (always paper on a document) to white. The new test passes, the real notebook photo comes out white with legible coloured ink, and the clean, grayscale and black-and-white golden images were regenerated.
- PR — [PR #23](https://github.com/Suman-Rajak/Phone-Bridge/pull/23)

## T08 · Phone drew a sliver as the estimated page

- Symptom — With a notebook page whose bottom edge was out of frame, the phone and laptop showed a thin outline along the spiral binding, or one reaching outside the picture.
- Reproduction — Run `detectDocument` on the camera frame from the user's screenshot: preview mode returned a 13 × 541 px fallback strip; refine mode returned a corner at x = −334.
- Cause — The fallback (`minAreaRect` of the largest contour) was used whatever its shape.
- Fix — Reject a fallback longer than 4:1 or with a corner more than 5% outside the frame; the scanner then asks for the whole page with all four corners in view. A unit test covers the strip. The SmartDoc score is unchanged at 0.789064.
- PR — [PR #23](https://github.com/Suman-Rajak/Phone-Bridge/pull/23)

## T17 · Before and after showed the same picture twice

- Symptom — The doc-cam split showed identical "Camera" and "Flattened" halves.
- Reproduction — Share the live camera with a page that has a corner out of frame.
- Cause — Until a page is found, the warp uses the full frame, so the flattened view is the raw camera image; the split was shown anyway.
- Fix — Show only the camera, with a hint to fit all four corners, until a page is found; the split and its toggle appear once the page is flattened.
- PR — [PR #23](https://github.com/Suman-Rajak/Phone-Bridge/pull/23)

## T08 · Notebook page on a patterned cloth was never cropped

- Symptom — Scans of a spiral notebook page lying on a colourful tablecloth came out uncropped in every mode: the whole photo, cloth included.
- Reproduction — Run `detectDocument` on the user's 1500 × 2000 photo: preview and refine both found no four-sided outline and fell back to almost the whole frame, so the laptop used the full image.
- Cause — The edge method traces outlines in a Canny edge map. The cloth's busy pattern touched the page border, so the page's outline merged with the background and never closed as a quadrilateral.
- Fix — When no outline is found, `detectPaperQuad` looks for the page as the largest bright, colourless region, opened to cut thin bridges to the cloth, and trims it back to the solid run of paper in rectified space, which stops at a spiral binding instead of including the facing page. It always works at 320 px, so phone preview and laptop refine agree. On the photo it now crops the page and leaves out the cloth and the facing page; a synthetic notebook test covers it, and the SmartDoc score is unchanged at 0.789064.
- PR — [PR #23](https://github.com/Suman-Rajak/Phone-Bridge/pull/23)

## T10 · Black-and-white scans were full of specks

- Symptom — Black-and-white scans showed paper texture and mirrored writing from the back of the page as black specks.
- Reproduction — Rectify the user's notebook photo in black-and-white mode.
- Cause — The adaptive threshold used a window of 1.5% of the page width and an offset of 10, so faint, low-contrast show-through counted as ink.
- Fix — Use a window of 4% of the page width and an offset of 22, then a 3 px median filter. At full resolution handwriting stays solid and almost all show-through disappears. The black-and-white golden image was regenerated.
- PR — [PR #23](https://github.com/Suman-Rajak/Phone-Bridge/pull/23)

## T17 · Live page outline jumped and lost the page

- Symptom — On real devices the live doc-cam's page outline jumped around, and the flattened view flickered between the page and the whole frame.
- Reproduction — Feed the tracker detections with small noise and an occasional wrong quad (a patch of cloth, or a switch between the edge and paper methods); `apps/web/src/live/page-tracker.test.ts` covers both.
- Cause — Every detection moved the corners 30% of the way towards it, so a single wrong quad yanked the warp and detector noise made it shimmer.
- Fix — `createPageStabilizer`: a dead zone ignores changes under 0.6% of the frame, a per-corner median of the last three detections removes single-frame spikes, a jump of more than 12% is accepted only after three agreeing detections, the first page needs two, smoothing speeds up for real movement, and a missed detection keeps the last page. Still-page jitter in the test stays under 1% of the diagonal. Detection now runs every 120 ms instead of 200 ms.
- PR — [PR #23](https://github.com/Suman-Rajak/Phone-Bridge/pull/23)

## T26R · Browser checks sampled unfinished screens

The Edge presenter test read a blank slide while the phone was on Scan. The hosted axe checks sampled partially transparent text during entrance animations. Codex reproduced the failures, switched the phone to Present and verified the laptop action before loading the PDF. The landing and pairing audits now wait for finite entrance animations while continuous indicators keep running. All seven focused Edge tests passed. [Failed CI run](https://github.com/Suman-Rajak/Phone-Bridge/actions/runs/46734120477) · [PR #23](https://github.com/Suman-Rajak/Phone-Bridge/pull/23)

## T26R · SmartDoc could not read the PR base

The [hosted gate](https://github.com/Suman-Rajak/Phone-Bridge/actions/runs/47178419515) stopped at the baseline comparison with a missing Git object after a nightly main commit. The checkout fetched two levels of history. Codex switched it to full history so the comparison can read the event’s base revision. [PR #23](https://github.com/Suman-Rajak/Phone-Bridge/pull/23)

## T30 · Theme reload assertion sampled a transition

[CI](https://github.com/Suman-Rajak/Phone-Bridge/actions/runs/47179931841) observed the correct dark background at 0.996 opacity immediately after reload. The check now waits for the exact opaque colour on both initial load and reload, as it does after a manual toggle. Codex ran the theme test three times in Edge and all three passed. [PR #24](https://github.com/Suman-Rajak/Phone-Bridge/pull/24)

## T30 · Presenter test moved the simulated phone before calibration

The [hosted presenter test](https://github.com/Suman-Rajak/Phone-Bridge/actions/runs/47190236197) saw the laser stay at the centre after moving the phone. The control message can centre the dot before the first orientation sample establishes the origin. Codex made the test wait for the first real-time sample before changing the simulated aim. All three consecutive Edge runs passed with the original accuracy and send-rate assertions. [PR #24](https://github.com/Suman-Rajak/Phone-Bridge/pull/24)

## T33 · Connection menu closed during the slide demo

In Edge, the demo reached **Pair a new phone** and lost the button during the click. Close and reopen the connection menu within six seconds of pairing, then wait for the initial notice to expire. The original timer closed the manually opened panel. The focused `pairing-moment` test observed `aria-expanded="false"` at that point. Codex cancels the notice timer when the user changes the menu state. The demo passed after the fix and the focused Edge test passed twice. [PR #27](https://github.com/Suman-Rajak/Phone-Bridge/pull/27)

## T22 · Invalid ICE entries and late peer creation

The initial credential parser accepted a TURN URL without credentials. A canceled phone session also constructed a new peer after the lookup returned. Codex reproduced both failures in `pnpm exec vitest run packages/rtc/src/ice-servers.test.ts` with malformed responses and a stubbed peer constructor. Shared schema validation now filters the endpoints and credentials, and startup checks the closed state after awaiting ICE configuration. Both tests passed after the fix. [PR #29](https://github.com/Suman-Rajak/Phone-Bridge/pull/29)

In Edge, `e2e/tray.spec.ts` expected Reconnect in five seconds after closing the phone. ICE can still be retrying then. Codex allowed time for recovery and kept the retained-page assertion. The full suite passed. A separate test switches tools after signaling loss to check the healthy link stays usable. [PR #29](https://github.com/Suman-Rajak/Phone-Bridge/pull/29)

In `pnpm exec vitest run apps/signal/src/turn.test.ts`, a fixture with surrounding whitespace produced an encoded newline in the key URL. Codex trimmed both secret values and verified that provider rejection reports only a fixed warning and numeric status. The test passed. This fixture does not establish the cause of the initial production fallback. [PR #29](https://github.com/Suman-Rajak/Phone-Bridge/pull/29)

## T22 · Production never issued relay credentials

After T22 shipped, direct pairing worked but relay-only pairing (`pnpm check:turn`) failed. With an allowed origin, production `/ice` returned only `stun:stun.cloudflare.com:3478`, although both TURN secrets were set. `wrangler tail` showed the Worker's own fallback warning, `TURN fallback during provider`, meaning the credential request threw before any response arrived.

Cause: the provider request used `redirect: "error"`. Node and browsers accept it, so the unit tests passed, but the Workers runtime throws a `TypeError` for anything other than `follow` or `manual`. The catch block turned that into a silent STUN fallback on every request.

Fix: the Worker now sends `redirect: "manual"`, so a redirect comes back unfollowed and the existing `response.ok` check refuses it. A new test in `apps/signal/src/turn.test.ts` stubs `fetch` with the runtime's rule and fails on the old option; it also checks that a 302 falls back to STUN without being followed. Locally, `wrangler dev` with dummy keys now reaches the provider (which answers 404) instead of throwing. After the Worker was redeployed on 2026-12-07, production `/ice` returned Cloudflare's TURN URLs with credentials (other origins still get 403), and `pnpm check:turn` passed both runs: direct pairing chose the same network, and relay-only pairing showed **TURN relay** on both devices with matching codes and three open channels. PR: pending.

## T36 · Phone drawing pad stayed zero-width

In the full E2E run, `e2e/ink.spec.ts` found the phone’s whiteboard pad present but hidden. Since T36 the laptop tells the phone when nothing is on screen (`kind: "none"`); if that arrived before the phone opened Draw, the pad was not rendered at first, so its size observer never attached and the pad kept zero width once the whiteboard appeared. It depended on message timing, which is why the test passed alone.

Fix: the size observer re-attaches when the pad appears. The ink and signing specs and the full suite (32 tests) pass. [Fix in 8211c47](https://github.com/Suman-Rajak/Phone-Bridge/commit/8211c4757415ad727c2e43e215f875fb44f6045b)

## T36 · Page squashed in the signing dialogs

Symptom: in **Sign this page** and **Sign a PDF**, the page picture looked squashed and stopped short of its frame, so the signature box seemed to sit below the page. The exported PDF was still right, because placements are stored as fractions of the frame.

Reproduction: on a 1440 × 900 laptop, sign a scanned page and compare the page image with the placement frame. `e2e/sign.spec.ts` now checks that their heights match. Before the fix the image was 19 px short, and more in taller windows.

Cause: both dialogs open inside the scan tray, whose `.scan-inbox img` rule caps every image at 20rem and adds a border. The rule also reached the page picture and the signature image in the dialogs.

Fix: the placer's page image and the signature image now set `max-height: none`, and the signature image drops the border. The sign and ink specs pass. PR: pending.

## T35 · Drawing test compared Undo with a half-drawn stroke

Symptom: on GitHub's CI runner, `e2e/ink.spec.ts` failed at the Undo check. The whiteboard after Undo did not match the image saved before the second stroke. It failed on [run 47886411076](https://github.com/Suman-Rajak/Phone-Bridge/actions/runs/47886411076), whose commit changed only documentation, and passed on the run before it. It always passed locally.

Cause: the test saved the "before" image as soon as more than 50 pixels were inked. A stroke arrives in batches, so on a slow machine that image could hold only part of the first stroke. After Undo the laptop correctly shows the whole first stroke, which then differs from the partial image. The slide check later in the same test had the same race.

Fix: both snapshots are now taken once the ink stops changing, from a new `settledInk` helper. The app's Undo was already exact.

## T37 · Rejoin setup delayed the first QR code

Symptom: on CI, the first browser test (`e2e/clipboard.spec.ts`) timed out after 15 seconds waiting for the laptop's QR code, on [run 48049470356](https://github.com/Suman-Rajak/Phone-Bridge/actions/runs/48049470356). That is the first CI run that includes the T37 code. It did not reproduce on the faster local machine.

Cause: before T37 the laptop requested its pairing room at once, so the request overlapped WebRTC start-up. T37 made the room request wait for the rejoin identity setup (an IndexedDB sweep, a Web Lock, a new certificate and a storage round trip). On a cold, slow browser that added to the wait before the QR code could appear.

Fix: a fresh page requests its room straight away again. Only a tab holding a rejoin ticket waits for the identity setup, since it reuses its old room. The pairing, rejoin, clipboard and drawing tests pass.

## T15 · RTC text frames parsed before checking length

Two Vitest cases in `packages/protocol/src/messages.test.ts` observed JSON parsing on input over the channel limit. The receiver relied on schema checks after decoding. Codex added a length check before parsing. Both cases and a fully escaped one-megabyte clipboard case passed. [Review #31](https://github.com/Suman-Rajak/Phone-Bridge/pull/31)
