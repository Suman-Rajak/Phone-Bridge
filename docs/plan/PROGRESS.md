# Progress

## T01 · Repo foundation

Merged in [PR #1](https://github.com/Suman-Rajak/Phone-Bridge/pull/1) with [passing CI](https://github.com/Suman-Rajak/Phone-Bridge/actions/runs/45605684064/job/139175814338). Frozen-lockfile install, lint, typecheck, one Vitest test, the production build, and a Chromium browser check passed locally.

The workspace uses Node.js 24 and pnpm 11.25.0. See the [session evidence](../evidence/sessions/T01.md) and [decisions](../design/decisions.md).

## T01D · Design system and app shell

Delivered in [PR #2](https://github.com/Suman-Rajak/Phone-Bridge/pull/2). Two Vitest and three Chromium tests passed, with zero serious or critical axe violations. The phone mode bar fits at 360 px, and the gallery is excluded from production assets. See the [UI specification](../design/ui.md) and [session evidence](../evidence/sessions/T01D.md).

## T02 · Capability diagnostics and HTTPS development guide

Delivered in [PR #3](https://github.com/Suman-Rajak/Phone-Bridge/pull/3). The diagnostics route checks ten capabilities. Twenty-six unit tests and six Chromium tests passed locally, with zero serious or critical axe findings. Local HTTPS and the tunnel hostname configuration passed server checks. See the [browser capability matrix](../understand/browser-capabilities.md), [HTTPS development guide](../ship/dev-https.md), and [session evidence](../evidence/sessions/T02.md).

## T03 · Vision research and document detection

Delivered the OpenCV package, worker, detector, and SmartDoc benchmark runner in [PR #4](https://github.com/Suman-Rajak/Phone-Bridge/pull/4). Maximum refine corner error was 1.452 px across six synthetic pages. The SmartDoc baseline is blocked on [H5](QUESTIONS.md#h5--smartdoc-sample-access-t03-benchmark). See the [session evidence](../evidence/sessions/T03.md).

## T04 · Plan, design docs, and protocol package

Delivered the product requirements, architecture, threat model, and versioned protocol package in [PR #5](https://github.com/Suman-Rajak/Phone-Bridge/pull/5). Local verification passed with 69 unit tests and seven Chromium tests. See the [session evidence](../evidence/sessions/T04.md).

## T04S · Repository skills

Authored and discovered all three repository skills in [PR #6](https://github.com/Suman-Rajak/Phone-Bridge/pull/6). The protocol and bug-fix workflows passed isolated exercises. The live vision benchmark exercise is blocked on [H5](QUESTIONS.md#h5--smartdoc-sample-access-t03-benchmark). See the [session evidence](../evidence/sessions/T04S.md).

## T05 · Signaling Worker

Delivered the local Wrangler Worker, typed signaling contract, and Durable Object rooms in [PR #7](https://github.com/Suman-Rajak/Phone-Bridge/pull/7). Verified real loopback WebSocket relay and cleanup. Local Wrangler required no Cloudflare login. See the [session evidence](../evidence/sessions/T05.md).

## T06 · WebRTC pairing

Delivered QR pairing, the pinned DTLS fingerprint, all three data channels, clock sync, and the connection diagnostics drawer in [PR #8](https://github.com/Suman-Rajak/Phone-Bridge/pull/8). Local verification passed with 91 unit tests and nine browser tests. Separate browser contexts connected within five seconds after QR setup. See the [session evidence](../evidence/sessions/T06.md).

## T07 · Real-device pairing

Both [physical pairing checks](../test/device-matrix.md) passed on Brave with an iPhone 16 and Windows 11. On 2026-12-13 the tester confirmed matching codes and all three channels open on both devices. The hotspot paired in about two seconds. T21 measurements and the broader T29 browser matrix remain open.

## T08 · Phone scanner preview

Added rear-camera preview and document detection on the paired phone in [PR #10](https://github.com/Suman-Rajak/Phone-Bridge/pull/10). The Chromium fixture showed four detected corners, roughly 15 fps, and zero main-thread tasks over 50 ms during startup and detection. The laptop and dark phone passed axe with no serious or critical findings. The SmartDoc benchmark remains blocked on H5. See the [session evidence](../evidence/sessions/T08.md).

## T09 · Scan capture and delivery

Delivered automatic and manual capture and verified scan delivery in [PR #11](https://github.com/Suman-Rajak/Phone-Bridge/pull/11). Local verification passed with 97 unit tests and eleven browser tests. The phone and laptop reported matching JPEG dimensions and SHA-256, and a digest mismatch preserved the previous scan. See the [session evidence](../evidence/sessions/T09.md).

## T10 · Page rectification and tray

Delivered page straightening, four appearance modes, and tray editing in [PR #12](https://github.com/Suman-Rajak/Phone-Bridge/pull/12). Four synthetic landmarks landed within two pixels. All four appearance goldens matched, and 106 unit tests and twelve Chromium tests passed locally. The tray preserves verified pages during a disconnect. See the [session evidence](../evidence/sessions/T10.md).

## T11 · Size-targeted PDF export

Delivered ordered PDF export in [PR #13](https://github.com/Suman-Rajak/Phone-Bridge/pull/13). The browser exported five pages into 479,236 bytes against a 500,000-byte target, and PDF.js verified their order. Local verification passed with 109 unit tests and fourteen browser tests. See the [session evidence](../evidence/sessions/T11.md).

T12 is waiting on the SmartDoc archive and baseline in [H5](QUESTIONS.md#h5--smartdoc-sample-access-t03-benchmark).

## T13 · Bidirectional file transfer

Delivered file pickers, laptop drag and drop, confirmation, progress, verified saving, and cancellation in [PR #14](https://github.com/Suman-Rajak/Phone-Bridge/pull/14). Chromium transferred and downloaded 100 MB each way with matching SHA-256. The optimized focused loopback run measured 2.70 MB/s laptop to phone and 2.97 MB/s in reverse. The same-Wi-Fi goal still needs a physical-device run. See the [session evidence](../evidence/sessions/T13.md).

## T14 · Text clipboard

Delivered two-way text sharing in [PR #15](https://github.com/Suman-Rajak/Phone-Bridge/pull/15). The browser test round-tripped Hindi, emoji, and literal markup over WebRTC. It verified automatic copy when focused, an explicit Copy action when unfocused, and manual selection on permission denial. All 114 unit tests and sixteen browser tests passed locally. See the [session evidence](../evidence/sessions/T14.md).

T15 subsequently cleared [H6](QUESTIONS.md#h6--codex-github-code-review-t15).

## T16 · Live document camera

The phone streams its camera to the laptop, which flattens the page and offers contrast and brightness controls. The pixel check, OpenCV matrix comparison and graphics-loss fallback passed. Next is T17, live page tracking, lock and pop-out. [PR #16](https://github.com/Suman-Rajak/Phone-Bridge/pull/16) · [Session evidence](../evidence/sessions/T16.md)

## T17 · Live page tracking, lock and pop-out

The laptop follows the page every 200 ms, the phone can lock the corners, and **Pop out** opens a shareable live view. Corner error was 0.35% of the diagonal against a 2% limit, and still-page jitter was 0 against 1%. [PR #17](https://github.com/Suman-Rajak/Phone-Bridge/pull/17). [Session evidence](../evidence/sessions/T17.md)

## T18 · Adaptive quality

The phone lowers the shared camera's resolution in steps of 1, 1.5 and 2 when the encoder is bandwidth-limited or loss exceeds 5%, and steps back after 10 s of good conditions. CDP throttling does not reach WebRTC in Chromium, so the approved E2E caps the encoder's bitrate through a dev-only hook; the stream kept playing at a lower resolution and recovered to full width. [PR #17](https://github.com/Suman-Rajak/Phone-Bridge/pull/17).

## T19 · Presenter

The laptop presents a PDF with fit-to-screen, full screen and keyboard control; the phone has large Previous and Next buttons and **Hold for laser**. The E2E changed slides from the phone and keyboard, verified each slide's pixels, and entered and left full screen. Axe found no serious or critical issues on either device. [PR #17](https://github.com/Suman-Rajak/Phone-Bridge/pull/17).

## T20 · Sensor pipeline and laser

`packages/sensors` reads `RelativeOrientationSensor`, falls back to `deviceorientation`, filters each axis with a One Euro filter, and the phone streams `pointer.sample` at 60 Hz on `rt` only. On the synthetic at-rest trace the filter cut jitter by more than 70%. In the E2E, a 7.5° turn moved the dot to three quarters of the slide width, and every pointer sample went over `rt`. `pnpm bench:rt` reports jitter and latency from a recorded trace; real-device numbers wait for T21. [PR #17](https://github.com/Suman-Rajak/Phone-Bridge/pull/17).

## T23 · Image clipboard

Images travel as verified `clip-image` transfers. A focused laptop writes them to the clipboard as PNG, an unfocused one offers **Copy image**, and either device can download them. The E2E converted a phone JPEG to a 64 × 48 PNG on the laptop clipboard, downloaded a laptop image on the phone byte for byte, and rejected an SVG. [PR #17](https://github.com/Suman-Rajak/Phone-Bridge/pull/17).

## T21 · Physical measurements (2026-12-13)

The iPhone 16 and Windows 11 laptop running Brave recorded 0.123 px RMS jitter and 18.30 ms p95 latency in the ten-second run. The tester estimated about 3 seconds each for Show on screen and the first slide of an 11 MB deck. The scanner estimate sits at the target boundary. The wider T29 browser matrix remains open. [Results](../test/results/device-timings.md) · [PR #36](https://github.com/Suman-Rajak/Phone-Bridge/pull/36)

## Roadmap update · 2026-11-29

The updated roadmap reset every status to `todo`; statuses were restored from merged PRs and this log. It added a pairing moment to T06, a before/after view to T17, and a new T27R results page (blocked behind T27 and T21).

## T06 addition · Pairing moment

The laptop home centres the QR card with the promise line and a live status. On connect, the card morphs into "Connected to Pixel 8" and the phone shows "Connected to Windows PC" before landing in Scan. On a production build over loopback, the QR appeared after a median 837 ms (target 1 s) and pairing took a median 3.65 s (target 5 s); same-Wi-Fi device timings wait for H2 and H3. [Timings](../test/results/pairing-moment.md). [PR #17](https://github.com/Suman-Rajak/Phone-Bridge/pull/17).

## T17 addition · Before and after

Doc-cam sessions open on a split of the camera picture, with the tracked outline, beside the flattened page, then switch to the clean output 10 s after the first flatten unless the user chose a view. [PR #17](https://github.com/Suman-Rajak/Phone-Bridge/pull/17).

Next: T26, the judge flow and landing page.

## T26 · Judge flow and landing page

The laptop home now offers a 60-second guided demo with sample slides and a printable page, and after pairing a checklist ticks itself off as each step happens. The site has a favicon, app icons, a manifest and a social preview image, all generated by `pnpm assets:demo`. Polish pass: the unbuilt Draw tab is hidden, the phone's failure card fits its message, generic devices read "your phone", and the slide area no longer shows black slivers. axe found no serious or critical violations on any route in either theme. The throttled lab check brought layout shift from 0.124 to 0. LCP and blocking time depend on Chrome's first WebRTC start-up, which took about 2 s on this machine's fresh browser. [Results](../test/results/lighthouse.md).

Waiting on the human: the Lighthouse run in Chrome DevTools, and a first-time user completing the judge flow without help. [PR #17](https://github.com/Suman-Rajak/Phone-Bridge/pull/17).

Next: T27 (automation and the Evidence Pack generator).

## T28 · Security review

Codex completed the source review and recorded the maintainer’s 16-megapixel decision. The browser regression verified the download-only path. On 2026-12-07 the maintainer requested the merge. Codex reviewed the T26R changes against 0f0629a and checked the release bundle. The separate H6 checkpoint tracks GitHub review. [Review #18](https://github.com/Suman-Rajak/Phone-Bridge/pull/18) · [Fix #21](https://github.com/Suman-Rajak/Phone-Bridge/pull/21)

## T12 · SmartDoc gate

The official nine-frame reference is 0.789064 mean IoU. GitHub Actions rejected the temporary 0.710158 score and passed again after the probe was reverted. T27 can now use this gate for nightly checks. [PR #20](https://github.com/Suman-Rajak/Phone-Bridge/pull/20) · [Failure and recovery](../evidence/sessions/T12.md)

## T27 · Automation and evidence

The evidence page and generator, nightly measurement workflow, Codex scheduled review and browser checks are in [PR #22](https://github.com/Suman-Rajak/Phone-Bridge/pull/22). Live preview and production release verification await the maintainer’s Cloudflare setup. [Session evidence](../evidence/sessions/T27.md)

## T29 · Production deploy (in progress)

The deploy runbook (first deploy, release workflow, checks and rollback) is in [docs/ship/runbook.md](../ship/runbook.md), and the site now ships Cloudflare Pages headers that stop pairing links leaking as referrers. Production is live at <https://phonebridge.dpdns.org/>, with the signaling Worker at `phonebridge-signal.rajaksuman670.workers.dev`. Checked from Node: every route returns 200 with the new headers, fingerprinted assets are cached as immutable, the Worker creates rooms for the site's origin and rejects other origins with 403, and the social preview uses an absolute URL. Chrome on the development laptop gets a connection reset from `pages.dev`, so a browser pairing check on the live site still needs another network or the phone. Waiting on the human: the device matrix (H3) and the GitHub release variables from the runbook.

## Device run fixes and redesign (2026-12-01)

The first real-device run (iPhone with a Windows laptop on the live site) paired, scanned and streamed, and found three bugs, now fixed and logged in the [bug log](../test/bug-log.md): before/after showed the same picture twice before a page was found, the phone drew a sliver along a notebook binding as the page, and Clean colour turned real photos black. The laptop UI was rebuilt as a tool sidebar with one focused stage that follows the phone's open tool (`mode.set`), with CSS motion throughout. [PR #23](https://github.com/Suman-Rajak/Phone-Bridge/pull/23).

## Midnight redesign (2026-12-01)

The interface was rebuilt in a dark midnight style with electric-blue glows and a matching light version: a one-screen home page, a full-height paired app with pill tabs and header menus (no long scrolling), and a floating glass tab bar on the phone. [PR #23](https://github.com/Suman-Rajak/Phone-Bridge/pull/23).

## Device-run UX fixes (2026-12-01)

Live tracking now holds a steady page (median, dead zone and confirmed jumps), the laptop can pair a new phone from its connection menu, a phone whose link stops working gets a clear reconnect screen, secondary pages have a back button, and press and menu motion was tightened. [PR #23](https://github.com/Suman-Rajak/Phone-Bridge/pull/23).

Codex verified the production domain returned HTTP 200 on 2026-12-02. The full physical device matrix remains open under H3. [Redesign verification and screenshots](../evidence/sessions/T26R.md)

## T30 · Documentation set (2026-12-04)

Codex wrote the product walkthrough, mode guide, troubleshooting and contributing instructions, checked package exports and tested a clean installation, build and development startup. The README links measured results while T27R and H3 remain open. [Session](../evidence/sessions/T30.md) · [PR #24](https://github.com/Suman-Rajak/Phone-Bridge/pull/24)

## T31 · Submission check (2026-12-04)

Codex verified public visibility and live pairing, captured the demo and both presenter screens, indexed screenshots and checked task records. Remaining checkpoints include physical results, T27E, T27R, H6, H7 and H8. [Submission checklist](../evidence/sessions/T31.md) · [PR #25](https://github.com/Suman-Rajak/Phone-Bridge/pull/25)

## Roadmap update (2026-12-04)

The maintainer reviewed the live site and reopened feature work as Phase 4b (T32–T40) of the [roadmap](../ROADMAP.md). The live document camera will be folded into Scanner as Show on screen (T32); T22 (TURN) is written locally and waits on H4. T32 started the new phase.

## T32 · Show on screen (2026-12-04)

Codex replaced the Live tool with a full-size scanner display and hands-free page changes. The worker compares page content before a new 500 ms hold. The new display control keeps the JSON v1 envelope. [PR #26](https://github.com/Suman-Rajak/Phone-Bridge/pull/26) SmartDoc passed its unchanged gate at 0.789064 mean IoU across nine frames. [Session and screenshots](../evidence/sessions/T32.md) · [ADR 0006](../design/adr/0006-show-on-screen.md)

Next is T33, opening slides from the phone, at medium effort. T22 stays local pending H4.

## T33 · Present slides sent from the phone (2026-12-04)

Codex added a phone PDF picker, a 50 MB cap and a verified in-memory transfer to the laptop presenter. The sample opened on slide 1 and advanced from the phone. All 160 unit tests passed. [PR #27](https://github.com/Suman-Rajak/Phone-Bridge/pull/27) [Session and screenshots](../evidence/sessions/T33.md) · [Decisions](../design/decisions.md#t33--present-slides-sent-from-the-phone)

Next is T34, the phone speaker view. Physical deck timing remains in T21.

## T34 · Speaker view (2026-12-04)

Codex synchronized the phone previews and timer with laptop navigation. The Edge fixture verified the 40,000-byte JPEG limit and recorded zero laptop tasks over 50 ms during the measured slide change. [PR #28](https://github.com/Suman-Rajak/Phone-Bridge/pull/28) · [Session and screenshots](../evidence/sessions/T34.md) · [Decisions](../design/decisions.md#t34--speaker-view-on-the-phone-clicker)

The next Phase 4b task is T35 at high effort. It belongs to Stretch, so the remaining Should checks come first, including T21 device measurements and T22 cross-network pairing. On 2026-12-06 Wrangler listed both TURN secret names. [Remaining device checks](QUESTIONS.md#h3--physical-presenter-and-scanner-measurements-t21)

## T22 · TURN and cross-network pairing (2026-12-06)

Codex integrated Cloudflare TURN with the chosen origin checks and per-IP limit. All 30 Edge tests and 172 unit tests passed, including startup cancellation and direct pairing after a rejected lookup. [PR #29 and rollout results](https://github.com/Suman-Rajak/Phone-Bridge/pull/29) · [Session evidence](../evidence/sessions/T22.md) · [ADR 0005](../design/adr/0005-turn-relay.md)

On 2026-12-12 the tester confirmed cross-network pairing via TURN with all three channels open and 218.0 ms RTT. This completes T22. [Device matrix](../test/device-matrix.md)

## T35 · Drawing tablet (2026-12-07)

The phone has a Draw tab; strokes appear live on the laptop over the current slide or on a whiteboard, stay with their slide, undo exactly, and the whiteboard saves as a PNG. Stroke smoothing, rendering and the per-surface store live in the new `packages/ink`, with golden images from a fixed point trace. Unit tests (183) and the new `e2e/ink.spec.ts` pass. [T35 evidence](../evidence/sessions/T35.md)

## T41 · Air drawing (skipped)

Hold to draw was built and deployed for a trial on 2026-12-07; the maintainer found it not feasible, so it was removed and T41 is skipped. T36 (signing) is next.

## T36 · Signing (2026-12-07)

**Sign** on a scanned page and **Sign a PDF** turn the phone into a signature pad; the signature is then placed by dragging or with the keyboard, exported inside the scan PDF or saved into an existing PDF (sideways pages included). Unit tests (191) and `e2e/sign.spec.ts` pass, including the exported position and that nothing is stored. [T36 evidence](../evidence/sessions/T36.md) Next is T37 (rejoin without a new QR), which needs the maintainer’s security approval first.

## T37 · Rejoin design (2026-12-07, [PR #30](https://github.com/Suman-Rajak/Phone-Bridge/pull/30))

Codex proposed a 30-second grace period within the original ten-minute room lifetime. Both WebRTC identities must match. The [threat model](../design/threat-model.md#t37-proposal--rejoin-after-a-laptop-refresh) explains the storage, cleanup and role checks. The maintainer must approve the exception to rule 6 before implementation. [Design evidence](../evidence/sessions/T37.md)

## T37 · Rejoin after a laptop refresh (2026-12-08, [PR #30](https://github.com/Suman-Rajak/Phone-Bridge/pull/30))

Built to the approved design. Reloading the laptop tab now reconnects the open phone within 10 seconds, with the same verification code and no new QR, for up to 10 minutes after the code appears. The Worker holds a verified pair's room for 30 seconds after an unexpected drop. The laptop keeps its certificate in IndexedDB behind a Web Lock and checks the saved phone fingerprint before accepting the answer. **Pair a new phone** ends the room and deletes the stored identity. A phone reload, copied link, old secret or new tab still needs a fresh QR. All 215 unit tests pass, plus the four `e2e/pairing-rejoin.spec.ts` cases: two reloads, a changed fingerprint refused, a duplicated tab and a phone reload. Deployed on 2026-12-08 (Worker and site). On the live site, two laptop reloads reconnected in 1.6 and 1.7 seconds with the same code, and **Pair a new phone** expired the old link. Pairing still takes about 2.0 seconds, the same as before T37. CI first failed on two browser tests: the drawing test compared Undo with a half-drawn stroke, and the rejoin setup delayed the first QR code because the room request waited for it. Both are fixed and logged in the [bug log](../test/bug-log.md). With every check green, PR #30 was merged into `main` on 2026-12-08 and the site was redeployed from it. On the live site, two laptop reloads then reconnected in 1.0 and 1.6 seconds with the same code. Rejoin timing on physical devices joins H3. Next are T38 (OCR) and T39 (corner refinement).

## T15 · First security review (2026-12-12)

Codex reviewed pairing and peer inputs. The frame-length finding was fixed in a separate PR. On 2026-12-14 the [Codex connector](https://github.com/Suman-Rajak/Phone-Bridge/pull/31#issuecomment-7677922984) requested documentation of the effort exception. Codex recorded the instruction in the [T15 session](../evidence/sessions/T15.md). The maintainer merged the report on 2026-12-14. [Report #31](https://github.com/Suman-Rajak/Phone-Bridge/pull/31) · [Fix #32](https://github.com/Suman-Rajak/Phone-Bridge/pull/32) · [Review request](https://github.com/Suman-Rajak/Phone-Bridge/pull/31#issuecomment-7651944198)

## T39 · Corner refinement (2026-12-12)

Codex raised mean IoU on the nine-frame SmartDoc sample from 0.789064 to 0.959978. Median local detection time on 320-pixel inputs fell from 23.659 to 1.731 ms/frame. The baseline update follows in its own PR. [Detector PR #33](https://github.com/Suman-Rajak/Phone-Bridge/pull/33) · [Session evidence](../evidence/sessions/T39.md)

## T27R · Public results (2026-12-13)

Codex published the measurement sources and built the results route. The physical estimates are separate from loopback runs. Lighthouse performance scored 86 and phone-to-laptop loopback throughput was 1.8 MB/s. Next is T27E. [PR #38](https://github.com/Suman-Rajak/Phone-Bridge/pull/38)

## T27E · Automated evidence screenshots (2026-12-13)

Codex ran 17 Playwright tests and captured 16 app views and eight public GitHub pages. The weekly job refreshes the indexed images on Mondays at 06:30 UTC. The remaining Codex interface screenshots need H8. [Index](../evidence/screenshots/README.md) · [PR #39](https://github.com/Suman-Rajak/Phone-Bridge/pull/39)

## T30 · Documentation verification (2026-12-13)

Codex verified the public clone, paired local browser contexts and updated setup, results, privacy, recovery and automation guidance. The remaining H3 combinations are listed in the [browser matrix](../test/device-matrix.md#t29--browser-coverage). Next is the T31 evidence refresh. [PR #40](https://github.com/Suman-Rajak/Phone-Bridge/pull/40)

## T31 · Submission audit (2026-12-13)

Codex refreshed the 63-commit ledger through the T30 merge, checked 45 roadmap records, captured five live views and scanned 1,041 text blobs and 194 commit messages. A fresh clone passed 224 unit tests and 38 browser tests. Human checkpoints remain for the browser matrix, security review, video, desktop screenshots and ownership confirmation. [Checklist](../evidence/sessions/T31.md) · [PR #41](https://github.com/Suman-Rajak/Phone-Bridge/pull/41)

## T31 · Submission video (2026-12-13)

Codex produced a [three-minute narrated demo](../evidence/screenshots/phonebridge-3min.mp4) with captions and verified all 4,320 frames decoded. The maintainer confirmed project ownership, dates and historical media review. The [submission checkpoints](../evidence/sessions/T31.md#submission-checkpoints) cover physical browsers and desktop captures. [PR #42](https://github.com/Suman-Rajak/Phone-Bridge/pull/42)

## T15 and T31 · Merge verification (2026-12-14)

The maintainer merged [PR #31](https://github.com/Suman-Rajak/Phone-Bridge/pull/31) as [033dced](https://github.com/Suman-Rajak/Phone-Bridge/commit/033dced0a779cae77eba198dd4bea6f360a749f8). Codex verified three connector reviews and four resolved threads, then regenerated the [Evidence Pack](../evidence/EVIDENCE.md) through the merge. The ledger covers 66 commits, 57 with stage attribution, across all eight stages. [T15 attribution](../evidence/sessions/T15.md#review-and-merge-evidence) · [Evidence refresh PR #43](https://github.com/Suman-Rajak/Phone-Bridge/pull/43)

Next are the [T29 physical runs](../test/device-matrix.md#t29--browser-coverage) needed for T30 and the [H8 interface captures](QUESTIONS.md#h8--codex-interface-screenshots-t27e) for T31.

## T29 · Safari pairing (2026-12-14)

The [Safari run](../test/device-matrix.md#t29--browser-coverage) passed on the same Wi-Fi with Windows 11 Brave. Pairing took about 2 seconds and the reported RTT was 25.0 ms. [PR #44](https://github.com/Suman-Rajak/Phone-Bridge/pull/44)

## T29 · Android Chrome on Wi-Fi (2026-12-14)

The [Redmi 15C and Windows Chrome run](../test/device-matrix.md#t29--browser-coverage) passed in about 1–2 seconds. The laptop reported 42.0 ms RTT and the phone reported 185.0 ms RTT. The last H3 check pairs Android Chrome with Windows Edge over the phone’s hotspot. [PR #45](https://github.com/Suman-Rajak/Phone-Bridge/pull/45)

## T29 and T30 · Browser coverage complete (2026-12-14)

The tester paired Chrome on a Redmi 15C with Windows Edge over the phone’s hotspot in about 2–3 seconds. Both reported through NAT, with RTT of 45.0 ms on the laptop and 170.0 ms on the phone. Matching codes and three open channels on each device completed [H3](../test/device-matrix.md#t29--browser-coverage). This closes T29 and the remaining dependency for [T30](../evidence/sessions/T30.md). [PR #46](https://github.com/Suman-Rajak/Phone-Bridge/pull/46)

Codex refreshed the [Evidence Pack](../evidence/EVIDENCE.md) through PR #45. The next step for T31 is [H8](QUESTIONS.md#h8--codex-interface-screenshots-t27e).

## T31 · Interface evidence complete (2026-12-14)

Codex indexed the maintainer’s [skills](../evidence/screenshots/codex/T31-skills.png) and [scheduled review](../evidence/screenshots/codex/T31-scheduled.png) captures, verified both copies and refreshed the [Evidence Pack](../evidence/EVIDENCE.md) through PR #46. The schedule was paused at capture time. The maintainer skipped cloud task evidence. This closes [H8 and T31](../evidence/sessions/T31.md#submission-checkpoints). [PR #47](https://github.com/Suman-Rajak/Phone-Bridge/pull/47)
