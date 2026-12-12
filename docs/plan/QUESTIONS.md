# Questions

## H8 — Codex interface screenshots (T27E)

The Windows capture helper could not initialize on 2026-12-13, including after a restart. The [model and effort screenshot](../evidence/screenshots/codex/T31-model.png) is indexed. Please supply cropped screenshots of the PhoneBridge cloud tasks, skills and scheduled-task settings if available. Exclude unrelated chats, account details and secrets.

## H2 and H3 — Real-device pairing (T07)

**Resolved for T07 on 2026-12-13.** The tester confirmed matching codes and all three channels open on both devices over same Wi-Fi and phone hotspot. [Device matrix](../test/device-matrix.md)

## H5 — SmartDoc sample access (T03 benchmark)

Resolved on 2026-11-29. The official Zenodo API delivered the checksum-verified sample. Two preview runs measured 0.789064 mean IoU on nine frames. [Results and target](../test/results/smartdoc.md)

## H6 — Codex GitHub code review (T15)

Enable the Codex GitHub integration’s code review for `Suman-Rajak/Phone-Bridge`, then confirm in the workspace that the repository is enabled. Codex can then request `@codex review` on the T15 review PR. The security review PR requires a human merge. [Repository](https://github.com/Suman-Rajak/Phone-Bridge) · [Human checkpoints](../ROADMAP.md#part-4--human-checkpoints-only-the-human-can-do-these)

## H3 — Physical presenter and scanner measurements (T21)

**Resolved for T21 on 2026-12-13.** The tester supplied three pointer traces and approximate timings for Show on screen and an 11 MB slide deck. [Device results](../test/results/device-timings.md)

Use a build that includes Show on screen and Open slides from this phone. Pair a physical phone and laptop on the same Wi-Fi. Record each device model, OS and browser version. Use a non-sensitive PDF and test pages.

1. Open the laptop site with `?debug=1`, pair the phone, open slides and hold the laser still. Choose **Record pointer trace** on the laptop and keep holding for ten seconds. Run `pnpm bench:rt <trace.json>` with the downloaded path. Report the RMS jitter and p50 and p95 latency.
2. In Scan, enable **Show on screen**. Time a new page from entering the camera view to appearing flattened on the laptop.
3. In Present, use **Open slides from this phone**. Time a 10 MB PDF from selection to the first visible laptop slide.

Send the measurements and any failures, excluding QR links and credentials. The targets are 2 px RMS, 60 ms p95, 3 seconds for the page and 5 seconds for the deck.

## H4 — TURN setup and cross-network check (T22)

**Resolved on 2026-12-12.** The tester confirmed successful pairing over a TURN relay with the phone on mobile data and the laptop on Wi-Fi. [Device results](../test/device-matrix.md#t22--cross-network-pairing)

On 2026-12-06, Wrangler listed both required secret names on the signaling Worker. Once the TURN build is deployed, leave the laptop on Wi-Fi and disable Wi-Fi on the phone. Scan a fresh QR code over mobile data, compare the verification digits and open **Advanced**. Report whether pairing succeeded, which connection type was selected and whether all three channels opened. A direct connection does not prove relay use. Keep secret values private.
