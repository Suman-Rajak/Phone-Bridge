# Landing page performance and Lighthouse

Target from T26: Lighthouse scores of at least 90 for Performance, Accessibility and Best Practices on the landing page.

## Lighthouse (Chrome DevTools)

Lighthouse is not an allowed dependency, so it is run by hand in Chrome DevTools against the production build.

1. Build and serve the production site: `pnpm --filter @phonebridge/web build`, then `pnpm --filter @phonebridge/web exec vite preview --port 5173` (the local signaling Worker accepts that port) or use the deployed site once T29 is live. Start the signaling Worker with `pnpm dev:signal` so the QR code appears, and open `http://localhost:5173`.
2. Open the page in a Guest or Incognito window, so extensions and injected scripts do not affect the result.
3. Open DevTools, then **Lighthouse**. Select **Navigation**, device **Mobile**, and the Performance, Accessibility and Best Practices categories. Select **Analyze page load**.
4. Record the scores below with the date, Chrome version and machine. Save the report (⋮ > Save as JSON) next to this file.

| Date       | Chrome        | Machine                              | Performance | Accessibility | Best Practices |
| ---------- | ------------- | ------------------------------------ | ----------- | ------------- | -------------- |
| 2026-12-13 | 159.0.8154.58 | Windows 11, headless Chrome DevTools | 86          | 100           | 100            |

Codex ran the built-in Lighthouse panel against the live landing page. The [category scores](lighthouse.json) show performance below the target. This single lab run predates the Results link.

## Lab check in the E2E suite (2026-11-29)

`e2e/landing.spec.ts` ("loads fast and without layout shift on a throttled phone") loads the production preview build in Chrome with a mobile viewport. It disables the cache and throttles the network (150 ms latency, 1.6 Mbps down) and the CPU (4×), similar to the Lighthouse mobile profile. It then reads the browser's own performance entries. These are not Lighthouse scores. They show what Lighthouse will weigh, and the test fails if layout shift reaches 0.1.

Measured on one Windows 11 laptop:

| Run                                  | First paint | Largest paint | Layout shift | Blocking time | Transferred |
| ------------------------------------ | ----------- | ------------- | ------------ | ------------- | ----------- |
| Before fixes, fresh browser (median) | 2.90 s      | 6.05 s        | 0.124        | 2.57 s        | 130 KB      |
| After fixes, fresh browser (run 1)   | 2.86 s      | 6.27 s        | 0            | 2.96 s        | 131 KB      |
| After fixes, fresh browser (run 2)   | 2.91 s      | 6.47 s        | 0            | 3.21 s        | 131 KB      |
| After fixes, browser already warm    | 2.71 s      | 3.61 s        | 0            | 0.36 s        | 131 KB      |

Findings and fixes:

- **Layout shift (fixed):** the QR placeholder was smaller than the QR code that replaced it. The placeholder now reserves the code's exact footprint, and the shift is 0 in every run.
- **Slow QR code (improved):** the room request used to wait for the WebRTC offer. It now starts before the peer connection is created, so the two overlap.
- **Blocking time on a fresh browser (not fixed, environment-dependent):** creating the first `RTCPeerConnection` in a newly launched Chrome held the main thread for about 2 s on this machine, even unthrottled. `RTCPeerConnection.generateCertificate()` blocked just as long. In another Chromium on the same machine the same call took 69 ms, and once the browser had created one connection, later pages took under 40 ms. This machine runs security software that injects scripts into Chrome's traffic, which may explain the outlier. The QR code needs the connection's fingerprint, so the connection cannot be deferred until after the code is drawn. Check this against the DevTools Lighthouse run and a second machine before deciding whether more work is needed.

Reproduce:

```sh
PLAYWRIGHT_EVIDENCE_DIR=out pnpm test:e2e landing -g throttled
```

The numbers are written to `out/landing-vitals.json`.

## Accessibility

axe reports zero serious or critical violations on `/` (light and dark, 1440 and 360 px), `/diagnostics` and the phone route (light and dark, 1440 and 390 px), and on the paired laptop with the demo checklist open (`e2e/landing.spec.ts`).
