# T21 · Physical device measurements

## Show on screen · 2026-12-13

The tester reported **about 3 seconds** from a printed page entering the iPhone 16 camera view to the flattened page appearing on the Windows 11 laptop. Both devices used Brave on the same Wi-Fi. This single estimate is close to the 3-second target. Its precision is insufficient to determine whether the time exceeded the threshold.

## Slides from phone · 2026-12-13

The tester estimated **about 3 seconds** from PDF selection to the first visible slide. Confirm the file size before comparing with the 5-second target for a 10 MB deck.

## Laser pointer · 2026-12-13

Codex ran `pnpm bench:rt` on the supplied trace. The [benchmark result](pointer-2026-12-13.json) covers 518 samples over 8.683 seconds at 59.54 Hz on a 377 × 581 px surface.

- Median latency was 6.05 ms. The 95th percentile was 7.15 ms, within the 60 ms target.
- Jitter was 2.41 px RMS, above the 2 px target. Mean position moved from (187.06, 291.31) in the first second to (183.86, 285.87) in the final partial second.

Open follow-up — repeat with the phone supported and the laser active before recording through download. The recorder runs for ten seconds and measures only incoming samples. A full stationary run is needed to investigate the drift before tuning the filter.
