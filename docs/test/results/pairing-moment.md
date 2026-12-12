# Pairing moment timings

Targets from T06: the QR code is visible within 1 s of page load, and scan to connected takes under 5 s on the same Wi-Fi.

## Loopback, production build (2026-11-29)

Measured by `e2e/pairing-moment.spec.ts` against the production preview server (`vite build` + `vite preview`) and the local signaling Worker, with both devices as Chrome pages on one Windows 11 laptop. The test loads the page once first, as a returning visitor would. The test ran alone in each of three runs.

| Run    | QR visible after load   | Phone link opened to laptop connected |
| ------ | ----------------------- | ------------------------------------- |
| 1      | 1,264 ms                | 3.80 s                                |
| 2      | 837 ms                  | 3.65 s                                |
| 3      | 759 ms                  | 1.56 s                                |
| Median | **837 ms** (target 1 s) | **3.65 s** (target 5 s)               |

The first run is the slowest, most likely while the local signaling Worker warms up. When the whole E2E suite runs in parallel on a busy machine, the same measurement can exceed 4 s, so the suite only guards against hangs (5 s and 10 s).

Reproduce:

```sh
PLAYWRIGHT_EVIDENCE_DIR=out pnpm test:e2e pairing-moment
```

The numbers are written to `out/pairing-timings.json`.

## Same Wi-Fi, real devices

Brave on an iPhone 16 and a Windows 11 laptop passed the [same-Wi-Fi pairing check](../device-matrix.md). QR display time and same-Wi-Fi pairing time remain unmeasured. The approximately two-second pairing time applies to the phone hotspot.
