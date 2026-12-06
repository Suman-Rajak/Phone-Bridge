# ADR 0006 · Display verified scanner pages

Accepted for T32 on 2026-12-04. Supersedes [ADR 0003](0003-webgl2-first.md).

The device trial showed blur from encoding camera video and movement in the live page outline. For reading and sharing paper, the maintainer prioritised legibility and stability.

Use the existing full-resolution scan transfer, verification and worker rectification. Display the selected JPEG in the laptop and optional page window. A page stays visible until its replacement decodes. The phone detects a change of content within the outline and waits for a stable, sharp page. Motion between captures stays on the phone.

This retires video transmission, adaptive bitrate, the WebGL warp and the Live tool. Viewers see successive still pages. Very similar sheets can need a manual shutter press. The browser diagnostics retain their graphics capability probes.
