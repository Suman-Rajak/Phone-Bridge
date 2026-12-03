# Questions

## H2 and H3 — Real-device pairing (T07)

Run the two pairing checks on a physical phone and laptop, then paste back the result for each network. Include the OS and browser versions, the connection time, whether the verification codes matched, and whether all three channels opened on both devices. [HTTPS setup](../ship/dev-https.md#enable-pairing-from-the-https-page) · [Device matrix](../test/device-matrix.md)

## H3 — Physical pointer and document camera measurements (T21)

Pair the devices on the same Wi-Fi with the laptop page open at `/?debug=1`. Open a slide in Present and select **Record pointer trace** on the laptop. Hold **Hold for laser** on the phone and keep it still for the ten-second recording. Run `pnpm bench:rt <path-to-pointer-trace.json>` and share the output and the trace. The targets are jitter ≤ 2 px RMS and p95 latency ≤ 60 ms.

In document camera mode, share the phone camera and frame a page. Read the render frame rate beside the flattened view on the laptop (target ≥ 24 fps). Send the observed fps, device models, operating systems and browser versions with the trace. [Device setup](../ship/dev-https.md)

## H4 — TURN provider account (T22)

Confirm which TURN provider account you can use and whether you can set its credentials as Wrangler secrets for the signaling Worker. Share the provider name only. Once the Worker can issue temporary credentials, pair the phone on mobile data with the laptop on Wi-Fi and record the connection type shown in Advanced.

## H5 — SmartDoc sample access (T03 benchmark)

Resolved on 2026-11-29. The official Zenodo API delivered the checksum-verified sample. Two preview runs measured 0.789064 mean IoU on nine frames. [Results and target](../test/results/smartdoc.md)

## H6 — Codex GitHub code review (T15)

Enable the Codex GitHub integration’s code review for `Suman-Rajak/Phone-Bridge`, then confirm in the workspace that the repository is enabled. Codex can then request `@codex review` on the T15 review PR. The security review PR requires a human merge. [Repository](https://github.com/Suman-Rajak/Phone-Bridge) · [Human checkpoints](../ROADMAP.md#part-4--human-checkpoints-only-the-human-can-do-these)
