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
