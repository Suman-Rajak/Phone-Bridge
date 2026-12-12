# T21 · Physical device measurements

## Show on screen · 2026-12-13

The tester reported **about 3 seconds** from a printed page entering the iPhone 16 camera view to the flattened page appearing on the Windows 11 laptop. Both devices used Brave on the same Wi-Fi. This single estimate is close to the 3-second target. Its precision is insufficient to determine whether the time exceeded the threshold.

## Slides from phone · 2026-12-13

The tester selected an **11 MB PDF** on the iPhone 16 and saw the first slide on the Windows 11 laptop after **about 3 seconds**. This was within the 5-second target for a 10 MB deck. The measured file was 1 MB larger than the reference size.

## Laser pointer · 2026-12-13

Codex ran `pnpm bench:rt` on all three traces from the iPhone 16 and Windows 11 laptop running Brave. The [ten-second recording](pointer-2026-12-13-full.json) contained 595 samples at 59.50 Hz on a 377 × 581 px surface. The first and last samples were 9.983 seconds apart, within one sampling interval of the recorder window.

| Metric                  | Result       | Target     |
| ----------------------- | ------------ | ---------- |
| Jitter at rest          | 0.123 px RMS | ≤ 2 px RMS |
| Median latency          | 16.50 ms     | —          |
| 95th percentile latency | 18.30 ms     | ≤ 60 ms    |

### Shorter runs

The [initial benchmark result](pointer-2026-12-13.json) covers 518 samples over 8.683 seconds at 59.54 Hz on the same surface.

- Median latency was 6.05 ms. The 95th percentile was 7.15 ms, within the 60 ms target.
- Jitter was 2.41 px RMS, above the 2 px target. Mean position moved from (187.06, 291.31) in the first second to (183.86, 285.87) in the final partial second.

A [shorter recording](pointer-2026-12-13-short.json) on the same size surface contained 310 samples over 5.129 seconds at 60.24 Hz. Jitter was 0.30 px RMS. Median latency was 7.95 ms and p95 was 28.35 ms. Both targets were met during that interval.

The excess jitter in the 8.683-second recording did not recur in the full run. The cause of the earlier movement remains undetermined.
